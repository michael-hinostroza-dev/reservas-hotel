# Reservas de Hotel

Sistema web para gestionar habitaciones, huéspedes y reservas.

## Funciones
- Inicio de sesión con roles: administrador y recepción
- Registro de habitaciones, huéspedes y reservas
- Check-in y check-out
- Control de fechas cruzadas y cálculo del total
- Panel con habitaciones libres y ocupadas, llegadas y salidas

## Tecnologías
React, Vite, Django, Django REST Framework y PostgreSQL.

## Capturas
![Inicio](capturas/inicio.png)
![Reservas](capturas/reservas.png)
![Habitaciones](capturas/habitaciones.png)

## Instalación (Windows)
Requisitos: Python 3.12 o superior, Node.js y PostgreSQL.

Crea una base de datos y un archivo `backend/.env`:

```
SECRET_KEY=cambia-esta-clave
DEBUG=True
DB_NAME=
DB_USER=
DB_PASSWORD=
DB_HOST=localhost
DB_PORT=5432
```

Backend:

```
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Frontend (en otra terminal):

```
cd frontend
npm install
npm run dev
```