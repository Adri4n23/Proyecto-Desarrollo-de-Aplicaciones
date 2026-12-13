"""Serializadores para registro de usuarios y lectura segura de perfiles."""

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from .models import PerfilUsuario

User = get_user_model()


class RegistroUsuarioSerializer(serializers.ModelSerializer):
    """Crea usuarios nuevos con contraseña validada y rol Visitante."""

    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password')
        read_only_fields = ('id',)

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages) from error
        return value

    @transaction.atomic
    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User.objects.create_user(password=password, **validated_data)
        PerfilUsuario.objects.create(user=user, rol='Visitante')
        return user


class PerfilUsuarioSerializer(serializers.ModelSerializer):
    """Expone datos básicos del usuario sin permitir cambiar su rol."""

    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = PerfilUsuario
        fields = ('id', 'username', 'email', 'rol')
        read_only_fields = fields
