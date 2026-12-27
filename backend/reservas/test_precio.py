from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APITestCase

from .models import Habitacion, Huesped


class PrecioYPersonasTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(User.objects.create_user(username="recepcion"))
        self.habitacion = Habitacion.objects.create(
            numero="101", tipo="doble", precio_noche=100, capacidad=2
        )
        self.huesped = Huesped.objects.create(nombre="Ana", apellido="Perez", documento="1")

    def reservar(self, personas):
        hoy = timezone.localdate()
        return self.client.post("/api/reservas/", {
            "habitacion": self.habitacion.id, "huesped": self.huesped.id,
            "personas": personas, "fecha_entrada": hoy,
            "fecha_salida": hoy + timedelta(days=2),
        }, format="json")

    def test_guarda_acompanantes_sin_pasar_el_numero(self):
        respuesta = self.reservar(2)
        url = f"/api/reservas/{respuesta.data['id']}/"
        maria = {"nombre": "Maria", "apellido": "Quinto"}
        bien = self.client.patch(url, {"acompanantes": [maria]}, format="json")
        self.assertEqual(bien.data["acompanantes"][0]["nombre"], "Maria")
        mal = self.client.patch(url, {"acompanantes": [maria, maria]}, format="json")
        self.assertEqual(mal.status_code, 400)

    def test_no_supera_la_capacidad(self):
        self.assertEqual(self.reservar(3).status_code, 400)
        self.assertEqual(self.reservar(0).status_code, 400)

    def test_el_total_no_cambia_si_sube_el_precio(self):
        numero = self.reservar(2).data["id"]
        self.habitacion.precio_noche = 150
        self.habitacion.save()
        respuesta = self.client.patch(
            f"/api/reservas/{numero}/", {"estado": "confirmada"}, format="json"
        )
        self.assertEqual(float(respuesta.data["total_estimado"]), 200)
