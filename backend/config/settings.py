"""
Configuración principal del proyecto de reservas de hotel (Django 6.1.4).

Guía oficial de todas las opciones:
https://docs.djangoproject.com/en/6.1/ref/settings/
"""
# "os" sirve para leer las variables de entorno
import os
# "Path" sirve para manejar rutas de carpetas
from pathlib import Path

# "load_dotenv" carga los datos del archivo .env
from dotenv import load_dotenv

# Carpeta principal del backend (donde está manage.py)
BASE_DIR = Path(__file__).resolve().parent.parent

# Carga el .env. Va después de BASE_DIR porque necesita saber dónde está
load_dotenv(BASE_DIR / ".env")


# ---------- SEGURIDAD ----------

# Clave secreta de Django. Se lee del .env; nunca la escribas aquí
SECRET_KEY = os.getenv("SECRET_KEY")

# Muestra errores detallados. Debe ser False cuando publiques el proyecto
DEBUG = os.getenv("DEBUG") == "True"

# Dominios que pueden abrir el proyecto. Vacío sirve para desarrollo con DEBUG=True
ALLOWED_HOSTS = []


# ---------- APLICACIONES ----------

INSTALLED_APPS = [
    # Apps que trae Django
    'django.contrib.admin',          # Panel de administración
    'django.contrib.auth',           # Usuarios y permisos
    'django.contrib.contenttypes',   # Registro de los tipos de modelos
    'django.contrib.sessions',       # Sesiones de usuario
    'django.contrib.messages',       # Mensajes de aviso
    'django.contrib.staticfiles',    # Archivos CSS, JavaScript e imágenes
    # Apps instaladas y propias
    'rest_framework',                # Para crear la API
    'rest_framework.authtoken',      # Inicio de sesión con token
    'drf_spectacular',               # Documentación Swagger
    'corsheaders',                   # Permite la conexión desde React
    'reservas',                      # Tu app del hotel
]


# ---------- MIDDLEWARE (filtros por los que pasa cada petición) ----------

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',                    # CORS, va primero
    'django.middleware.security.SecurityMiddleware',            # Mejoras de seguridad
    'django.contrib.sessions.middleware.SessionMiddleware',     # Maneja las sesiones
    'django.middleware.common.CommonMiddleware',                # Ajustes comunes de las URL
    'django.middleware.csrf.CsrfViewMiddleware',                # Protege los formularios
    'django.contrib.auth.middleware.AuthenticationMiddleware',  # Identifica al usuario
    'django.contrib.messages.middleware.MessageMiddleware',     # Maneja los mensajes
    'django.middleware.clickjacking.XFrameOptionsMiddleware',   # Evita el "clickjacking"
]


# ---------- RUTAS Y PLANTILLAS ----------

# Archivo principal de las rutas (URL)
ROOT_URLCONF = 'config.urls'

# Cómo Django genera las páginas HTML (lo usa, por ejemplo, el panel admin)
TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

# Punto de entrada para publicar el proyecto en un servidor
WSGI_APPLICATION = 'config.wsgi.application'


# ---------- BASE DE DATOS ----------

# PostgreSQL. Todos los datos de conexión se leen del .env
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.getenv("DB_NAME"),          # Nombre de la base de datos
        'USER': os.getenv("DB_USER"),          # Usuario
        'PASSWORD': os.getenv("DB_PASSWORD"),  # Contraseña
        'HOST': os.getenv("DB_HOST"),          # Servidor
        'PORT': os.getenv("DB_PORT"),          # Puerto
    }
}


# ---------- REGLAS PARA LAS CONTRASEÑAS ----------

AUTH_PASSWORD_VALIDATORS = [
    # Que no se parezca a los datos del usuario
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    # Que tenga un largo mínimo
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    # Que no sea una contraseña muy común
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    # Que no sea solo números
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# ---------- IDIOMA Y HORA ----------

LANGUAGE_CODE = 'es-pe'      # Español de Perú
TIME_ZONE = 'America/Lima'   # Hora de Perú
USE_I18N = True              # Activa las traducciones
USE_TZ = True                # Guarda las fechas con zona horaria


# ---------- ARCHIVOS ESTÁTICOS ----------

# Dirección para los archivos CSS, JavaScript e imágenes
STATIC_URL = 'static/'


# ---------- CORREO ----------

# En desarrollo los correos se muestran en la terminal, no se envían
MAILERS = {
    "default": {
        "BACKEND": "django.core.mail.backends.console.EmailBackend",
    },
}


# ---------- API ----------

REST_FRAMEWORK = {
    # Formas de identificarse: con token o con sesión
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.TokenAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    # Por defecto, solo entran usuarios que iniciaron sesión
    'DEFAULT_PERMISSION_CLASSES': ['rest_framework.permissions.IsAuthenticated'],
    # Genera el esquema para Swagger
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
}

# Datos que aparecen en la documentación Swagger
SPECTACULAR_SETTINGS = {
    'TITLE': 'API de Reservas de Hotel',
    'DESCRIPTION': 'Habitaciones, huéspedes y reservas',
    'VERSION': '1.0.0',
}


# ---------- CONEXIÓN CON REACT ----------

# Direcciones del frontend que pueden usar la API
CORS_ALLOWED_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173']