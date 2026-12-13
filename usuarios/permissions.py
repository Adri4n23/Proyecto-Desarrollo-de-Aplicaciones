"""Permisos reutilizables basados en los roles del perfil de usuario."""

from rest_framework.permissions import BasePermission, SAFE_METHODS

from .models import PerfilUsuario


class EsAdministrador(BasePermission):
    """Permite el acceso de administración al personal o rol Administrador."""

    def has_permission(self, request, view):
        user = request.user
        return user.is_authenticated and (
            user.is_staff
            or PerfilUsuario.objects.filter(user=user, rol='Administrador').exists()
        )


class EsGestorPropietario(BasePermission):
    """Permite a gestores administrar sus inmuebles y a administradores todos."""

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        return (
            EsAdministrador().has_permission(request, view)
            or PerfilUsuario.objects.filter(user=user, rol='Gestor').exists()
        )

    def has_object_permission(self, request, view, obj):
        if EsAdministrador().has_permission(request, view):
            return True
        return (
            PerfilUsuario.objects.filter(user=request.user, rol='Gestor').exists()
            and obj.propietario_id == request.user.pk
        )


class SoloLectura(BasePermission):
    """Autoriza únicamente los métodos HTTP que no modifican datos."""

    def has_permission(self, request, view):
        return request.method in SAFE_METHODS
