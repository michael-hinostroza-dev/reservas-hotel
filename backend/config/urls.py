"""
Rutas principales del proyecto.
Aquí se decide qué dirección (URL) abre qué cosa.
"""
# Panel de administración de Django
from django.contrib import admin

# CORREGIDO: se agrega include, que faltaba.
# path crea una ruta, e include conecta las rutas de otra app (reservas)
from django.urls import include, path
from rest_framework.authtoken.views import obtain_auth_token

# Vistas de drf-spectacular: generan la descripción de la API y la página de Swagger
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    # http://127.0.0.1:8000/admin/ -> panel de administración
    path('admin/', admin.site.urls),

    # http://127.0.0.1:8000/api/schema/ -> descripción de la API en formato técnico.
    # Swagger la lee por detrás, y tú no la usas directamente
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),

    # http://127.0.0.1:8000/api/docs/ -> la página de Swagger, para ver y probar la API
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),

    # AGREGADO: conecta las rutas de la app reservas bajo /api/.
    # Con esto existen /api/habitaciones/, /api/huespedes/ y /api/reservas/
    path('api/login/', obtain_auth_token, name='login'),
    path('api/', include('reservas.urls')),
]