"""Endpoints CRUD y consulta filtrada del catálogo inmobiliario."""

from decimal import Decimal, InvalidOperation

from rest_framework import filters, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated

from usuarios.models import PerfilUsuario
from usuarios.permissions import EsAdministrador, EsGestorPropietario

from .models import Inmueble
from .serializers import InmuebleSerializer


class InmuebleViewSet(viewsets.ModelViewSet):
    """Publica inmuebles disponibles y restringe las modificaciones por rol."""

    serializer_class = InmuebleSerializer
    filter_backends = (filters.SearchFilter, filters.OrderingFilter)
    search_fields = ('titulo', 'descripcion', 'direccion', 'ciudad')
    ordering_fields = ('precio', 'superficie_m2', 'creado_en')
    ordering = ('-creado_en',)

    def get_queryset(self):
        user = self.request.user
        queryset = Inmueble.objects.select_related('propietario').prefetch_related('imagenes')

        # Los gestores consultan su inventario; el resto ve solo lo disponible.
        is_admin = user.is_authenticated and EsAdministrador().has_permission(
            self.request, self
        )
        is_gestor = user.is_authenticated and PerfilUsuario.objects.filter(
            user=user, rol='Gestor'
        ).exists()
        if not is_admin:
            if is_gestor:
                queryset = queryset.filter(propietario=user)
            else:
                queryset = queryset.filter(estado=Inmueble.Estado.DISPONIBLE)

        params = self.request.query_params
        for field in ('tipo', 'operacion', 'estado'):
            value = params.get(field)
            if value:
                queryset = queryset.filter(**{field: value})

        ciudad = params.get('ciudad')
        if ciudad:
            queryset = queryset.filter(ciudad__iexact=ciudad)

        for parameter, lookup in (
            ('precio_min', 'precio__gte'),
            ('precio_max', 'precio__lte'),
        ):
            raw_value = params.get(parameter)
            if raw_value is not None:
                try:
                    value = Decimal(raw_value)
                except InvalidOperation as error:
                    raise ValidationError(
                        {parameter: 'Debe ser un importe decimal válido.'}
                    ) from error
                if not value.is_finite() or value < 0:
                    raise ValidationError(
                        {parameter: 'Debe ser un importe decimal no negativo.'}
                    )
                queryset = queryset.filter(**{lookup: value})

        raw_habitaciones = params.get('habitaciones')
        if raw_habitaciones is not None:
            try:
                habitaciones = int(raw_habitaciones)
            except ValueError as error:
                raise ValidationError(
                    {'habitaciones': 'Debe ser un número entero no negativo.'}
                ) from error
            if habitaciones < 0:
                raise ValidationError(
                    {'habitaciones': 'Debe ser un número entero no negativo.'}
                )
            queryset = queryset.filter(habitaciones__gte=habitaciones)

        return queryset

    def get_permissions(self):
        # El catálogo puede consultarse sin cuenta; las acciones de escritura requieren rol.
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [AllowAny()]
        return [IsAuthenticated(), EsGestorPropietario()]

    def perform_create(self, serializer):
        serializer.save(propietario=self.request.user)
