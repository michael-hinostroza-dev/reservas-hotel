from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Habitacion, Huesped, Reserva


class ReservaTests(APITestCase):
    """Comprueba que no se puedan cruzar las reservas."""

    def setUp(self):
        # Se ejecuta antes de CADA prueba: crea datos de ejemplo
        usuario = User.objects.create_user(username="recepcion")
        self.client.force_authenticate(user=usuario)  # entra sin contraseña

        self.habitacion = Habitacion.objects.create(
            numero="101", tipo="simple", precio_noche=100
        )
        self.huesped = Huesped.objects.create(
            nombre="Ana", apellido="Perez", documento="12345678"
        )
        # Reserva que ya existe: del día 10 al día 15 a partir de hoy
        Reserva.objects.create(
            habitacion=self.habitacion,
            huesped=self.huesped,
            fecha_entrada=self.dia(10),
            fecha_salida=self.dia(15),
        )

    def dia(self, n):
        return timezone.localdate() + timedelta(days=n)

    def reservar(self, entrada, salida):
        datos = {
            "habitacion": self.habitacion.id,
            "huesped": self.huesped.id,
            "fecha_entrada": self.dia(entrada),
            "fecha_salida": self.dia(salida),
        }
        return self.client.post("/api/reservas/", datos, format="json")

    def test_no_permite_fechas_cruzadas(self):
        # 400 significa "rechazado"
        self.assertEqual(self.reservar(12, 17).status_code, 400)  # empieza en medio
        self.assertEqual(self.reservar(8, 11).status_code, 400)   # termina en medio
        self.assertEqual(self.reservar(11, 14).status_code, 400)  # queda dentro
        self.assertEqual(self.reservar(9, 16).status_code, 400)   # la cubre toda
        self.assertEqual(Reserva.objects.count(), 1)

    def test_permite_entrar_el_dia_que_otro_sale(self):
        # 201 significa "creado"
        self.assertEqual(self.reservar(15, 18).status_code, 201)
        self.assertEqual(self.reservar(7, 10).status_code, 201)

    def test_reserva_cancelada_no_bloquea(self):
        Reserva.objects.update(estado="cancelada")
        self.assertEqual(self.reservar(10, 15).status_code, 201)

    def test_salida_debe_ser_despues_de_entrada(self):
        self.assertEqual(self.reservar(20, 20).status_code, 400)