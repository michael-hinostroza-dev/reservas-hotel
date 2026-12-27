from django.db import transaction
from django.db.models import ProtectedError
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view
from rest_framework.response import Response

from .models import Habitacion, Huesped, Reserva
from .permisos import PermisoHabitacion, PermisoPorRol
from .serializers import HabitacionSerializer, HuespedSerializer, ReservaSerializer


# CORREGIDO: antes, borrar una habitación o un huésped que ya tenía reservas
# daba un error 500 feo. Ahora responde 400 con un mensaje claro.
class BorrarSeguroMixin:
    mensaje_protegido = "No se puede borrar porque tiene reservas."

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": self.mensaje_protegido},
                status=status.HTTP_400_BAD_REQUEST,
            )


class HabitacionViewSet(BorrarSeguroMixin, viewsets.ModelViewSet):
    queryset = Habitacion.objects.all().order_by("numero")
    serializer_class = HabitacionSerializer
    permission_classes = [PermisoHabitacion]
    mensaje_protegido = "No se puede borrar la habitación porque tiene reservas."


class HuespedViewSet(BorrarSeguroMixin, viewsets.ModelViewSet):
    queryset = Huesped.objects.all().order_by("apellido")
    serializer_class = HuespedSerializer
    permission_classes = [PermisoPorRol]
    mensaje_protegido = "No se puede borrar el huésped porque tiene reservas."


class ReservaViewSet(viewsets.ModelViewSet):
    queryset = Reserva.objects.select_related("habitacion", "huesped").order_by("-creada_en")
    serializer_class = ReservaSerializer
    permission_classes = [PermisoPorRol]

    # "atomic": revisar y guardar se hacen como un solo paso
    @transaction.atomic
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        reserva = self.get_object()
        if reserva.hora_checkin and not reserva.hora_checkout:
            return self.rechazar("No se puede borrar: el huésped está hospedado.")
        return super().destroy(request, *args, **kwargs)

    def rechazar(self, mensaje):
        return Response({"detail": mensaje}, status=status.HTTP_400_BAD_REQUEST)

    def reserva_bloqueada(self):
        # Busca la reserva y bloquea su habitación y la reserva mientras se guarda
        reserva = self.get_object()
        Habitacion.objects.select_for_update().get(pk=reserva.habitacion_id)
        return Reserva.objects.select_for_update().get(pk=reserva.pk)

    # Crea la ruta POST /api/reservas/<id>/checkin/
    @action(detail=True, methods=["post"])
    @transaction.atomic
    def checkin(self, request, pk=None):
        reserva = self.reserva_bloqueada()
        hoy = timezone.localdate()

        if reserva.estado != "confirmada":
            return self.rechazar("Primero confirma la reserva.")
        if reserva.hora_checkin:
            return self.rechazar("El check-in ya se hizo.")
        if hoy < reserva.fecha_entrada:
            return self.rechazar("Todavía no llega la fecha de entrada.")
        if hoy >= reserva.fecha_salida:
            return self.rechazar("La fecha de esta reserva ya pasó.")
        ocupada = Reserva.objects.filter(
            habitacion_id=reserva.habitacion_id,
            hora_checkin__isnull=False,
            hora_checkout__isnull=True,
        ).exists()
        if ocupada:
            return self.rechazar("La habitación todavía está ocupada.")

        reserva.hora_checkin = timezone.now()
        reserva.save(update_fields=["hora_checkin"])
        return Response(self.get_serializer(reserva).data)

    # Crea la ruta POST /api/reservas/<id>/checkout/
    @action(detail=True, methods=["post"])
    @transaction.atomic
    def checkout(self, request, pk=None):
        reserva = self.reserva_bloqueada()

        if not reserva.hora_checkin:
            return self.rechazar("Primero haz el check-in.")
        if reserva.hora_checkout:
            return self.rechazar("El check-out ya se hizo.")

        reserva.hora_checkout = timezone.now()
        reserva.save(update_fields=["hora_checkout"])
        return Response(self.get_serializer(reserva).data)


@api_view(["GET"])
def yo(request):
    return Response({"es_admin": request.user.is_staff})