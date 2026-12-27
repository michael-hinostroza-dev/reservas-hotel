from rest_framework.permissions import SAFE_METHODS, IsAuthenticated


class PermisoPorRol(IsAuthenticated):
    """El administrador hace todo. La recepcionista no puede borrar."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.is_staff:
            return True
        return request.method != "DELETE"


class PermisoHabitacion(PermisoPorRol):
    """La recepcionista solo puede ver y cambiar la disponibilidad."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.is_staff or request.method in SAFE_METHODS:
            return True
        return request.method == "PATCH" and set(request.data.keys()) == {"disponible"}