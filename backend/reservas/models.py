from django.db import models


class Habitacion(models.Model):
    TIPOS = [
        ("simple", "Simple"),
        ("doble", "Doble"),
        ("suite", "Suite"),
    ]

    numero = models.CharField(max_length=10, unique=True)
    tipo = models.CharField(max_length=10, choices=TIPOS)
    precio_noche = models.DecimalField(max_digits=8, decimal_places=2)
    capacidad = models.PositiveIntegerField(default=1)
    descripcion = models.TextField(blank=True)
    disponible = models.BooleanField(default=True)

    # CORREGIDO: nombres correctos en español para el panel admin
    class Meta:
        verbose_name = "Habitación"
        verbose_name_plural = "Habitaciones"

    def __str__(self):
        return f"Habitación {self.numero} ({self.get_tipo_display()})"


class Huesped(models.Model):
    nombre = models.CharField(max_length=100)
    apellido = models.CharField(max_length=100)
    documento = models.CharField(max_length=20, unique=True)
    correo = models.EmailField(blank=True)
    telefono = models.CharField(max_length=20, blank=True)

    # CORREGIDO: nombres correctos en español para el panel admin
    class Meta:
        verbose_name = "Huésped"
        verbose_name_plural = "Huéspedes"

    def __str__(self):
        return f"{self.nombre} {self.apellido}"


class Reserva(models.Model):
    ESTADOS = [
        ("pendiente", "Pendiente"),
        ("confirmada", "Confirmada"),
        ("cancelada", "Cancelada"),
    ]

    habitacion = models.ForeignKey(
        Habitacion, on_delete=models.PROTECT, related_name="reservas"
    )
    huesped = models.ForeignKey(
        Huesped, on_delete=models.PROTECT, related_name="reservas"
    )
    fecha_entrada = models.DateField()
    fecha_salida = models.DateField()
    estado = models.CharField(max_length=12, choices=ESTADOS, default="pendiente")
    creada_en = models.DateTimeField(auto_now_add=True)
    personas = models.PositiveIntegerField(default=1)
    # Lista de acompañantes del titular: nombre, apellido y documento
    acompanantes = models.JSONField(default=list, blank=True)
    # Precio por noche al momento de reservar: no cambia si sube la tarifa
    precio_noche = models.DecimalField(
        max_digits=8, decimal_places=2, null=True, blank=True, editable=False
    )
    # Se llenan al hacer check-in y check-out
    hora_checkin = models.DateTimeField(null=True, blank=True)
    hora_checkout = models.DateTimeField(null=True, blank=True)

    # CORREGIDO: nombres correctos en español para el panel admin
    class Meta:
        verbose_name = "Reserva"
        verbose_name_plural = "Reservas"

    def save(self, *args, **kwargs):
        if self.precio_noche is None:
            self.precio_noche = self.habitacion.precio_noche
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Reserva {self.id}: {self.huesped} - {self.habitacion}"