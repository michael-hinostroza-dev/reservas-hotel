from decimal import Decimal
from django.utils import timezone
from rest_framework import serializers

from .models import Habitacion, Huesped, Reserva


class HabitacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Habitacion
        fields = "__all__"

    def validate_precio_noche(self, valor):
        if valor <= 0:
            raise serializers.ValidationError("El precio debe ser mayor a 0.")
        return valor

    def validate_capacidad(self, valor):
        if valor < 1:
            raise serializers.ValidationError("La capacidad mínima es 1.")
        return valor


class HuespedSerializer(serializers.ModelSerializer):
    class Meta:
        model = Huesped
        fields = "__all__"


class AcompananteSerializer(serializers.Serializer):
    nombre = serializers.CharField(max_length=100)
    apellido = serializers.CharField(max_length=100)
    documento = serializers.CharField(max_length=20, required=False, allow_blank=True)


class ReservaSerializer(serializers.ModelSerializer):
    acompanantes = AcompananteSerializer(many=True, required=False)
    noches = serializers.SerializerMethodField(read_only=True)
    total_estimado = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Reserva
        fields = "__all__"
        # Solo los botones de check-in y check-out pueden llenar estas horas
        read_only_fields = ["hora_checkin", "hora_checkout"]

    def get_noches(self, obj):
        if obj.fecha_entrada and obj.fecha_salida and obj.fecha_salida > obj.fecha_entrada:
            return (obj.fecha_salida - obj.fecha_entrada).days
        return 0

    def get_total_estimado(self, obj):
        noches = self.get_noches(obj)
        if obj.precio_noche is not None and noches > 0:
            return obj.precio_noche * Decimal(noches)
        return Decimal("0.00")

    def validate(self, datos):
        entrada = datos.get("fecha_entrada", getattr(self.instance, "fecha_entrada", None))
        salida = datos.get("fecha_salida", getattr(self.instance, "fecha_salida", None))
        habitacion = datos.get("habitacion", getattr(self.instance, "habitacion", None))
        estado = datos.get("estado", getattr(self.instance, "estado", "pendiente"))

        if self.instance and self.instance.hora_checkout:
            raise serializers.ValidationError(
                "Esta reserva ya terminó y no se puede cambiar."
            )
        if self.instance and self.instance.hora_checkin:
            if (
                estado != "confirmada"
                or habitacion != self.instance.habitacion
                or entrada != self.instance.fecha_entrada
            ):
                raise serializers.ValidationError(
                    "El huésped ya hizo check-in: solo puedes cambiar la fecha de salida."
                )

        if not habitacion:
            raise serializers.ValidationError({"habitacion": "Debes seleccionar una habitación."})
        if not entrada or not salida:
            raise serializers.ValidationError("Debes indicar las fechas de entrada y salida.")

        fecha_nueva = self.instance is None or entrada != self.instance.fecha_entrada
        if fecha_nueva and entrada < timezone.localdate():
            raise serializers.ValidationError("La fecha de entrada no puede ser pasada.")

        if salida <= entrada:
            raise serializers.ValidationError(
                "La fecha de salida debe ser posterior a la de entrada."
            )

        cambia_habitacion = self.instance is None or habitacion != self.instance.habitacion
        if cambia_habitacion and not habitacion.disponible and estado != "cancelada":
            raise serializers.ValidationError(
                "La habitación no está disponible para nuevas reservas."
            )

        personas = datos.get("personas", getattr(self.instance, "personas", 1))
        if cambia_habitacion or "personas" in datos:
            if not 1 <= personas <= habitacion.capacidad:
                raise serializers.ValidationError(
                    {"personas": f"Esta habitación admite de 1 a {habitacion.capacidad}."}
                )
        acompanantes = datos.get("acompanantes", getattr(self.instance, "acompanantes", []))
        if ("acompanantes" in datos or "personas" in datos) and len(acompanantes) > personas - 1:
            raise serializers.ValidationError(
                "Hay más acompañantes que personas en la reserva."
            )
        # Si cambia de habitación, se toma la tarifa de la nueva
        if cambia_habitacion:
            datos["precio_noche"] = habitacion.precio_noche

        if estado != "cancelada":
            # Bloquea la habitación hasta que termine de guardar: si llega otra
            # reserva de la misma habitación al mismo tiempo, debe esperar.
            Habitacion.objects.select_for_update().get(pk=habitacion.pk)

            choques = Reserva.objects.filter(
                habitacion=habitacion,
                estado__in=["pendiente", "confirmada"],
                fecha_entrada__lt=salida,
                fecha_salida__gt=entrada,
                # si ya hizo check-out, la habitación quedó libre
                hora_checkout__isnull=True,
            )
            if self.instance:
                choques = choques.exclude(pk=self.instance.pk)
            if choques.exists():
                raise serializers.ValidationError(
                    "La habitación ya está reservada en esas fechas."
                )

        return datos