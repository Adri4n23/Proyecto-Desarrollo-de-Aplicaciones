"""Modelos para el catálogo inmobiliario y sus imágenes externas."""

from django.conf import settings
from django.db import models


class Inmueble(models.Model):
    """Propiedad publicada por un gestor para consulta en el catálogo."""

    class Tipo(models.TextChoices):
        CASA = 'casa', 'Casa'
        DEPARTAMENTO = 'departamento', 'Departamento'
        TERRENO = 'terreno', 'Terreno'
        LOCAL = 'local', 'Local comercial'
        OFICINA = 'oficina', 'Oficina'
        OTRO = 'otro', 'Otro'

    class Operacion(models.TextChoices):
        VENTA = 'venta', 'Venta'
        RENTA = 'renta', 'Renta'

    class Estado(models.TextChoices):
        DISPONIBLE = 'disponible', 'Disponible'
        RESERVADO = 'reservado', 'Reservado'
        VENDIDO = 'vendido', 'Vendido'
        RENTADO = 'rentado', 'Rentado'

    titulo = models.CharField(max_length=160)
    descripcion = models.TextField()
    tipo = models.CharField(max_length=20, choices=Tipo.choices)
    operacion = models.CharField(max_length=10, choices=Operacion.choices)
    direccion = models.CharField(max_length=255)
    ciudad = models.CharField(max_length=120, db_index=True)
    precio = models.DecimalField(max_digits=12, decimal_places=2)
    superficie_m2 = models.DecimalField(max_digits=10, decimal_places=2)
    habitaciones = models.PositiveSmallIntegerField(default=0)
    banos = models.PositiveSmallIntegerField(default=0)
    estacionamientos = models.PositiveSmallIntegerField(default=0)
    estado = models.CharField(
        max_length=12,
        choices=Estado.choices,
        default=Estado.DISPONIBLE,
        db_index=True,
    )
    propietario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='inmuebles',
    )
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-creado_en',)
        verbose_name = 'inmueble'
        verbose_name_plural = 'inmuebles'

    def __str__(self):
        return self.titulo


class ImagenInmueble(models.Model):
    """Referencia a una imagen alojada en una URL externa."""

    inmueble = models.ForeignKey(
        Inmueble,
        on_delete=models.CASCADE,
        related_name='imagenes',
    )
    url = models.URLField(max_length=500)
    descripcion = models.CharField(max_length=160, blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('creado_en',)
        verbose_name = 'imagen de inmueble'
        verbose_name_plural = 'imágenes de inmuebles'

    def __str__(self):
        return f'Imagen de {self.inmueble}'
