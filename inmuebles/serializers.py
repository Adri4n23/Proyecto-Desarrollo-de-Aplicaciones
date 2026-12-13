"""Serializadores de lectura y escritura para el catálogo inmobiliario."""

from rest_framework import serializers

from .models import ImagenInmueble, Inmueble


class ImagenInmuebleSerializer(serializers.ModelSerializer):
    """Representa una imagen asociada a un inmueble."""

    class Meta:
        model = ImagenInmueble
        fields = ('id', 'url', 'descripcion', 'creado_en')
        read_only_fields = fields


class InmuebleSerializer(serializers.ModelSerializer):
    """Evita que el cliente cambie el propietario y anida las imágenes."""

    propietario = serializers.ReadOnlyField(source='propietario.username')
    imagenes = ImagenInmuebleSerializer(many=True, read_only=True)

    class Meta:
        model = Inmueble
        fields = (
            'id',
            'titulo',
            'descripcion',
            'tipo',
            'operacion',
            'direccion',
            'ciudad',
            'precio',
            'superficie_m2',
            'habitaciones',
            'banos',
            'estacionamientos',
            'estado',
            'propietario',
            'imagenes',
            'creado_en',
            'actualizado_en',
        )
        read_only_fields = ('id', 'propietario', 'imagenes', 'creado_en', 'actualizado_en')
