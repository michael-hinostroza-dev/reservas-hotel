import useLista from "../useLista.js";

export default function Panel() {
  const reservas = useLista("reservas");
  const habitaciones = useLista("habitaciones");
  const huespedes = useLista("huespedes");

  const hoy = new Date().toLocaleDateString("en-CA"); // AAAA-MM-DD
  const error = reservas.error || habitaciones.error || huespedes.error;
  const cargando = reservas.cargando || habitaciones.cargando || huespedes.cargando;

  // Hospedados: hicieron check-in y todavía no hacen check-out
  const hospedados = reservas.datos.filter((r) => r.hora_checkin && !r.hora_checkout);
  const ocupadas = habitaciones.datos.filter((h) =>
    hospedados.some((r) => r.habitacion === h.id)
  );
  const libres = habitaciones.datos.filter((h) => h.disponible && !ocupadas.includes(h));
  const noDisponibles = habitaciones.datos.length - ocupadas.length - libres.length;

  // Llegan hoy y todavía no hacen check-in
  const llegadas = reservas.datos.filter(
    (r) => r.fecha_entrada === hoy && r.estado !== "cancelada" && !r.hora_checkin
  );
  // Deben salir hoy (o ya se pasaron de su fecha)
  const salidas = hospedados.filter((r) => r.fecha_salida <= hoy);

  const describir = (r) => {
    const habitacion = habitaciones.datos.find((h) => h.id === r.habitacion);
    const huesped = huespedes.datos.find((h) => h.id === r.huesped);
    return `Habitación ${habitacion?.numero} · ${huesped?.nombre} ${huesped?.apellido}`;
  };

  const lista = (titulo, filas, vacio) => (
    <div className="caja-lista">
      <h3>{titulo}</h3>
      {filas.length === 0 ? (
        <p className="vacio">{vacio}</p>
      ) : (
        <ul>
          {filas.map((r) => (
            <li key={r.id}>{describir(r)}</li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <section>
      <h2>Inicio</h2>
      {error && <p className="error">{error}</p>}
      {cargando && <p>Cargando...</p>}
      {!cargando && !error && (
        <>
          <div className="resumen">
            <div className="dato libre">
              <strong>{libres.length}</strong> Habitaciones libres
            </div>
            <div className="dato ocupada">
              <strong>{ocupadas.length}</strong> Habitaciones ocupadas
            </div>
            <div className="dato">
              <strong>{noDisponibles}</strong> No disponibles
            </div>
            <div className="dato">
              <strong>{llegadas.length}</strong> Llegan hoy
            </div>
            <div className="dato">
              <strong>{salidas.length}</strong> Salen hoy
            </div>
          </div>
          <div className="listas">
            {lista("Llegadas de hoy", llegadas, "Nadie llega hoy.")}
            {lista("Salidas de hoy", salidas, "Nadie sale hoy.")}
          </div>
        </>
      )}
    </section>
  );
}