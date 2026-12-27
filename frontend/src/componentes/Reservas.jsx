import { useMemo, useState } from "react";
import { api } from "../api.js";
import useLista from "../useLista.js";

const VACIO = {
  habitacion: "",
  huesped: "",
  personas: 1,
  acompanantes: [],
  fecha_entrada: "",
  fecha_salida: "",
  estado: "pendiente",
};

const NOMBRE_ESTADO = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
};

function calcularNoches(entrada, salida) {
  if (!entrada || !salida) return 0;
  const d1 = new Date(`${entrada}T00:00:00`);
  const d2 = new Date(`${salida}T00:00:00`);
  const diff = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

// Muestra la hora en formato corto, por ejemplo: 23/12, 14:05
function fechaHora(valor) {
  return new Date(valor).toLocaleString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Reservas({ esAdmin }) {
  const reservas = useLista("reservas");
  const habitaciones = useLista("habitaciones");
  const huespedes = useLista("huespedes");
  const [form, setForm] = useState(VACIO);
  const [mensaje, setMensaje] = useState("");
  const [editando, setEditando] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const hoy = new Date().toLocaleDateString("en-CA"); // AAAA-MM-DD

  const cambiar = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const siguiente = { ...prev, [name]: value };
      if (name === "fecha_entrada" && siguiente.fecha_salida && siguiente.fecha_salida <= value) {
        siguiente.fecha_salida = "";
      }
      return siguiente;
    });
  };

  const nombreHabitacion = (id) => {
    const h = habitaciones.datos.find((x) => x.id === id);
    return h ? `Habitación ${h.numero}` : `#${id}`;
  };

  const nombreHuesped = (id) => {
    const h = huespedes.datos.find((x) => x.id === id);
    return h ? `${h.nombre} ${h.apellido}` : `#${id}`;
  };

  const habitacionSeleccionada = useMemo(
    () => habitaciones.datos.find((h) => String(h.id) === String(form.habitacion)),
    [habitaciones.datos, form.habitacion]
  );

  // Un bloque de datos por cada persona además del titular
  const extras = Math.max(
    0,
    Math.min(Number(form.personas) || 1, habitacionSeleccionada?.capacidad ?? 1) - 1
  );
  const acompanantes = Array.from(
    { length: extras },
    (_, i) => form.acompanantes[i] ?? { nombre: "", apellido: "", documento: "" }
  );

  function cambiarAcompanante(i, campo, valor) {
    setForm((prev) => {
      const lista = [...prev.acompanantes];
      lista[i] = { nombre: "", apellido: "", documento: "", ...lista[i], [campo]: valor };
      return { ...prev, acompanantes: lista };
    });
  }

  const noches = useMemo(
    () => calcularNoches(form.fecha_entrada, form.fecha_salida),
    [form.fecha_entrada, form.fecha_salida]
  );

  // Al editar sin cambiar de habitación se respeta el precio guardado
  const tarifa =
    editando && String(editando.habitacion) === String(form.habitacion)
      ? editando.precio_noche
      : habitacionSeleccionada?.precio_noche;

  const totalEstimado = useMemo(() => {
    if (!habitacionSeleccionada || noches <= 0) return null;
    return (Number(tarifa) * noches).toFixed(2);
  }, [habitacionSeleccionada, tarifa, noches]);

  const choqueDetectado = useMemo(() => {
    if (!form.habitacion || !form.fecha_entrada || !form.fecha_salida || noches <= 0) return false;
    if (form.estado === "cancelada") return false;
    return reservas.datos.some((r) => {
      if (editando && r.id === editando.id) return false;
      if (String(r.habitacion) !== String(form.habitacion)) return false;
      if (r.estado === "cancelada" || r.hora_checkout) return false;
      return r.fecha_entrada < form.fecha_salida && r.fecha_salida > form.fecha_entrada;
    });
  }, [reservas.datos, form.habitacion, form.fecha_entrada, form.fecha_salida, form.estado, noches, editando]);

  async function guardar(e) {
    e.preventDefault();
    setMensaje("");

    if (noches <= 0) {
      setMensaje("La fecha de salida debe ser posterior a la fecha de entrada.");
      return;
    }

    const datos = {
      habitacion: Number(form.habitacion),
      huesped: Number(form.huesped),
      personas: Number(form.personas),
      acompanantes,
      fecha_entrada: form.fecha_entrada,
      fecha_salida: form.fecha_salida,
      estado: form.estado,
    };

    setGuardando(true);
    try {
      if (editando) await api.editar("reservas", editando.id, datos);
      else await api.crear("reservas", datos);
      cancelarEdicion();
      await reservas.recargar();
    } catch (err) {
      setMensaje(err.message);
    } finally {
      setGuardando(false);
    }
  }

  function editar(r) {
    setEditando(r);
    setForm({
      habitacion: r.habitacion,
      huesped: r.huesped,
      personas: r.personas,
      acompanantes: r.acompanantes ?? [],
      fecha_entrada: r.fecha_entrada,
      fecha_salida: r.fecha_salida,
      estado: r.estado || "pendiente",
    });
    setMensaje("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelarEdicion() {
    setEditando(null);
    setForm(VACIO);
    setMensaje("");
  }

  async function cambiarEstado(r, estado) {
    setMensaje("");
    try {
      await api.editar("reservas", r.id, { estado });
      await reservas.recargar();
    } catch (err) {
      setMensaje(err.message);
    }
  }

  async function marcar(r, accion) {
    const texto = accion === "checkin" ? "check-in" : "check-out";
    if (!window.confirm(`¿Registrar el ${texto} de la reserva #${r.id}?`)) return;
    setMensaje("");
    try {
      await api.accion("reservas", r.id, accion);
      if (editando?.id === r.id) cancelarEdicion();
      await reservas.recargar();
    } catch (err) {
      setMensaje(err.message);
    }
  }

  async function borrar(r) {
    if (!window.confirm(`¿Borrar la reserva #${r.id}?`)) return;
    setMensaje("");
    try {
      await api.borrar("reservas", r.id);
      if (editando?.id === r.id) cancelarEdicion();
      await reservas.recargar();
    } catch (err) {
      setMensaje(err.message);
    }
  }

  const sinDatos = habitaciones.datos.length === 0 || huespedes.datos.length === 0;
  const errorCarga = reservas.error || habitaciones.error || huespedes.error;

  return (
    <section>
      <h2>Reservas</h2>

      {sinDatos && !errorCarga && (
        <p className="aviso">Para reservar primero agrega al menos una habitación y un huésped.</p>
      )}

      <form className="formulario" onSubmit={guardar}>
        <label>
          Habitación
          <select name="habitacion" value={form.habitacion} onChange={cambiar} required>
            <option value="">Elige habitación</option>
            {habitaciones.datos
              .filter((h) => h.disponible || h.id === editando?.habitacion)
              .map((h) => (
                <option key={h.id} value={h.id}>
                  #{h.numero} · {h.tipo} · Cap. {h.capacidad} · S/ {h.precio_noche}
                </option>
              ))}
          </select>
        </label>

        <label>
          Huésped
          <select name="huesped" value={form.huesped} onChange={cambiar} required>
            <option value="">Elige huésped</option>
            {huespedes.datos.map((h) => (
              <option key={h.id} value={h.id}>
                {h.nombre} {h.apellido} ({h.documento})
              </option>
            ))}
          </select>
        </label>

        <label>
          Personas
          <input
            name="personas"
            type="number"
            min="1"
            max={habitacionSeleccionada?.capacidad}
            value={form.personas}
            onChange={cambiar}
            required
          />
        </label>

        {acompanantes.map((a, i) => (
          <fieldset key={i} style={{ flexBasis: "100%", display: "flex", flexWrap: "wrap", gap: 12 }}>
            <legend>Acompañante {i + 1}</legend>
            <label>
              Nombre
              <input value={a.nombre} onChange={(e) => cambiarAcompanante(i, "nombre", e.target.value)} required />
            </label>
            <label>
              Apellido
              <input value={a.apellido} onChange={(e) => cambiarAcompanante(i, "apellido", e.target.value)} required />
            </label>
            <label>
              Documento
              <input placeholder="DNI (opcional)" value={a.documento ?? ""} onChange={(e) => cambiarAcompanante(i, "documento", e.target.value)} />
            </label>
          </fieldset>
        ))}

        <label>
          Entrada
          <input
            name="fecha_entrada"
            type="date"
            min={editando ? undefined : hoy}
            value={form.fecha_entrada}
            onChange={cambiar}
            required
          />
        </label>

        <label>
          Salida
          <input
            name="fecha_salida"
            type="date"
            min={form.fecha_entrada || undefined}
            value={form.fecha_salida}
            onChange={cambiar}
            required
          />
        </label>

        <label>
          Estado
          <select name="estado" value={form.estado} onChange={cambiar}>
            <option value="pendiente">Pendiente</option>
            <option value="confirmada">Confirmada</option>
            <option value="cancelada">Cancelada</option>
          </select>
        </label>

        <button type="submit" disabled={sinDatos || guardando || choqueDetectado}>
          {guardando ? "Guardando..." : editando ? "Guardar cambios" : "Reservar"}
        </button>
        {editando && (
          <button type="button" className="secundario" onClick={cancelarEdicion}>
            Salir sin guardar
          </button>
        )}
      </form>

      {habitacionSeleccionada && noches > 0 && (
        <p className="aviso">
          Estancia: <strong>{noches} {noches === 1 ? "noche" : "noches"}</strong> · Tarifa: S/{" "}
          {tarifa} · Total estimado: <strong>S/ {totalEstimado}</strong>
        </p>
      )}

      {choqueDetectado && (
        <p className="error">
          La habitación seleccionada ya tiene una reserva activa en ese rango de fechas.
        </p>
      )}

      {mensaje && <p className="error">{mensaje}</p>}
      {errorCarga && <p className="error">{errorCarga}</p>}
      {reservas.cargando && <p>Cargando...</p>}
      {!reservas.cargando && !errorCarga && reservas.datos.length === 0 && (
        <p className="vacio">Todavía no hay reservas.</p>
      )}

      {reservas.datos.length > 0 && (
        <div className="tabla-caja">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Habitación</th>
                <th>Huésped</th>
                <th>Personas</th>
                <th>Entrada</th>
                <th>Salida</th>
                <th>Noches</th>
                <th>Total</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reservas.datos.map((r) => {
                const n = r.noches ?? calcularNoches(r.fecha_entrada, r.fecha_salida);
                const hab = habitaciones.datos.find((x) => x.id === r.habitacion);
                const tot =
                  r.total_estimado ??
                  (hab && n > 0 ? (Number(hab.precio_noche) * n).toFixed(2) : "0.00");
                const hospedado = r.hora_checkin && !r.hora_checkout;
                const terminada = Boolean(r.hora_checkout);
                const puedeEntrar =
                  r.estado === "confirmada" &&
                  !r.hora_checkin &&
                  r.fecha_entrada <= hoy &&
                  hoy < r.fecha_salida;
                return (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td>{nombreHabitacion(r.habitacion)}</td>
                    <td>{nombreHuesped(r.huesped)}</td>
                    <td>
                      {r.personas}
                      {r.acompanantes?.map((a, i) => (
                        <div key={i}>+ {a.nombre} {a.apellido}</div>
                      ))}
                    </td>
                    <td>{r.fecha_entrada}</td>
                    <td>{r.fecha_salida}</td>
                    <td>{n}</td>
                    <td>S/ {Number(tot).toFixed(2)}</td>
                    <td>
                      <span className={`etiqueta ${r.estado}`}>
                        {terminada ? "Finalizada" : hospedado ? "Hospedado" : NOMBRE_ESTADO[r.estado]}
                      </span>
                      {r.hora_checkin && <div>Entró: {fechaHora(r.hora_checkin)}</div>}
                      {r.hora_checkout && <div>Salió: {fechaHora(r.hora_checkout)}</div>}
                    </td>
                    <td className="botones">
                      {!terminada && <button onClick={() => editar(r)}>Editar</button>}
                      {puedeEntrar && (
                        <button onClick={() => marcar(r, "checkin")}>Check-in</button>
                      )}
                      {hospedado && (
                        <button onClick={() => marcar(r, "checkout")}>Check-out</button>
                      )}
                      {r.estado === "pendiente" && (
                        <button className="secundario" onClick={() => cambiarEstado(r, "confirmada")}>
                          Confirmar
                        </button>
                      )}
                      {r.estado !== "cancelada" && !r.hora_checkin && (
                        <button className="secundario" onClick={() => cambiarEstado(r, "cancelada")}>
                          Cancelar
                        </button>
                      )}
                      {esAdmin && !hospedado && (
                        <button className="peligro" onClick={() => borrar(r)}>
                          Borrar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}