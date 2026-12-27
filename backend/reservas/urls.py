from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import HabitacionViewSet, HuespedViewSet, ReservaViewSet, yo

# AGREGADO: rutas de la API de reservas
router = DefaultRouter()
router.register("habitaciones", HabitacionViewSet)
router.register("huespedes", HuespedViewSet)
router.register("reservas", ReservaViewSet)

urlpatterns = [path("yo/", yo)] + router.urls