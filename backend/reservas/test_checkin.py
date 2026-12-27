from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Habitacion, Huesped, Reserva


class CheckinTests(APITestCase):
    def setUp(self):
        usuario = User.objects.create_user(username="recepcion")
        self.client.force_authenticate(user=usuario)
        habitacion = Habitacion.objects.create(
            numero="101", tipo="simple", precio_noche=100
        )
        huesped = Huesped.objects.create(
            nombre="Ana", apellido="Perez", documento="12345678"
        )
        hoy = timezone.localdate()
        self.reserva = Reserva.objects.create(
            habitacion=habitacion,
            huesped=huesped,
            fecha_entrada=hoy,
            fecha_salida=hoy + timedelta(days=2),
            estado="confirmada",
        )

    def marcar(self, accion):
        url = f"/api/reservas/{self.reserva.id}/{accion}/"
        return self.client.post(url).status_code

    def test_checkin_y_luego_checkout(self):
        self.assertEqual(self.marcar("checkin"), 200)
        self.assertEqual(self.marcar("checkout"), 200)

    def test_no_permite_checkout_sin_checkin(self):
        self.assertEqual(self.marcar("checkout"), 400)

    def test_no_permite_checkin_dos_veces(self):
        self.marcar("checkin")
        self.assertEqual(self.marcar("checkin"), 400)

    def test_no_permite_checkin_sin_confirmar(self):
        Reserva.objects.update(estado="pendiente")
        self.assertEqual(self.marcar("checkin"), 400)

    def test_no_permite_cancelar_con_huesped_dentro(self):
        self.marcar("checkin")
        url = f"/api/reservas/{self.reserva.id}/"
        respuesta = self.client.patch(url, {"estado": "cancelada"}, format="json")
        self.assertEqual(respuesta.status_code, 400)