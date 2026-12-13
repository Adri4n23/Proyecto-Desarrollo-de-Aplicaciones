"""Pruebas de acceso y validación del catálogo inmobiliario."""

from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework.test import APITestCase

from usuarios.models import PerfilUsuario

from .models import Inmueble


class InmuebleAPITests(APITestCase):
    def setUp(self):
        self.gestor = User.objects.create_user(username='gestor', password='ClaveSegura123!')
        PerfilUsuario.objects.create(user=self.gestor, rol='Gestor')
        self.url = reverse('inmueble-list')

    def crear_inmueble(self, **overrides):
        defaults = {
            'titulo': 'Casa céntrica',
            'descripcion': 'Casa amplia en zona céntrica.',
            'tipo': Inmueble.Tipo.CASA,
            'operacion': Inmueble.Operacion.VENTA,
            'direccion': 'Calle 1',
            'ciudad': 'Quito',
            'precio': '120000.00',
            'superficie_m2': '95.00',
            'propietario': self.gestor,
        }
        defaults.update(overrides)
        return Inmueble.objects.create(**defaults)

    def test_public_catalog_only_returns_available_properties(self):
        disponible = self.crear_inmueble()
        self.crear_inmueble(estado=Inmueble.Estado.VENDIDO, titulo='Vendida')

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data['results']], [disponible.id])

    def test_gestor_create_assigns_request_user_as_owner(self):
        self.client.force_authenticate(user=self.gestor)
        payload = {
            'titulo': 'Departamento nuevo',
            'descripcion': 'Departamento cerca del centro.',
            'tipo': Inmueble.Tipo.DEPARTAMENTO,
            'operacion': Inmueble.Operacion.RENTA,
            'direccion': 'Avenida 2',
            'ciudad': 'Quito',
            'precio': '800.00',
            'superficie_m2': '70.00',
        }

        response = self.client.post(self.url, payload, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['propietario'], self.gestor.username)

    def test_non_gestor_cannot_create_property(self):
        usuario = User.objects.create_user(username='cliente', password='ClaveSegura123!')
        PerfilUsuario.objects.create(user=usuario, rol='Usuario')
        self.client.force_authenticate(user=usuario)

        response = self.client.post(self.url, {}, format='json')

        self.assertEqual(response.status_code, 403)

    def test_invalid_price_filter_returns_bad_request(self):
        response = self.client.get(self.url, {'precio_min': 'no-es-un-precio'})

        self.assertEqual(response.status_code, 400)

    def test_manager_cannot_update_another_managers_property(self):
        inmueble = self.crear_inmueble()
        otro_gestor = User.objects.create_user(username='otro', password='ClaveSegura123!')
        PerfilUsuario.objects.create(user=otro_gestor, rol='Gestor')
        self.client.force_authenticate(user=otro_gestor)

        response = self.client.patch(
            reverse('inmueble-detail', args=[inmueble.id]),
            {'titulo': 'Cambio no autorizado'},
            format='json',
        )

        self.assertEqual(response.status_code, 404)

    def test_token_endpoint_returns_jwt_pair(self):
        response = self.client.post(
            reverse('token_obtain_pair'),
            {'username': self.gestor.username, 'password': 'ClaveSegura123!'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_swagger_documentation_is_public(self):
        response = self.client.get(reverse('swagger-ui'))

        self.assertEqual(response.status_code, 200)
