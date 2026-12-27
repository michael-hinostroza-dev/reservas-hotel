import { useState } from "react";
import { api } from "../api.js";
import useLista from "../useLista.js";

const VACIO = {
  numero: "",
  tipo: "simple",
  precio_noche: "",
  capacidad: 1,
  descripcion: "",
  disponible: true,
};

export default function Habitaciones({ esAdmin }) {
  const { datos, cargando, error, recargar } = useLista("habitaciones");
  const [form, setForm] = useState(VACIO);
  const [mensaje, setMensaje] = useState("");
  const [editando, setEditando] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const cambiar = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  async function guardar(e) {
    e.preventDefault();
    setMensaje("");
    const payload = {
      ...form,
      numero: form.numero.trim(),
      precio_noche: form.precio_noche,
      capacidad: Number(form.capacidad),
      descripcion: form.descripcion.trim(),
    };
    if (Number(payload.precio_noche) <= 0) {
      setMensaje("El precio por noche debe ser mayor a 0.");
      return;
    }
    setGuardando(true);
    try {
      if (editando) await api.editar("habitaciones", editando, payload);
      else await api.crear("habitaciones", payload);
      setEditando(null);
      setForm(VACIO);
      await recargar();
    } catch (err) {
      setMensaje(err.message);
    } finally {
      setGuardando(false);
    }
  }

  function editar(h) {
    const { id, ...campos } = h;
    setEditando(id);
    setForm({
      numero: campos.numero ?? "",
      tipo: campos.tipo ?? "simple",
      precio_noche: campos.precio_noche ?? "",
      capacidad: campos.capacidad ?? 1,
      descripcion: campos.descripcion ?? "",
      disponible: Boolean(campos.disponible),
    });
    setMensaje("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelar() {
    setEditando(null);
    setForm(VACIO);
    setMensaje("");
  }

  async function borrar(h) {
    if (!window.confirm(`¿Borrar la habitación ${h.numero}?`)) return;
    setMensaje("");
    try {
      await api.borrar("habitaciones", h.id);
      if (editando === h.id) cancelar();
      await recargar();
    } catch (err) {
      setMensaje(err.message);
    }
  }

  async function alternar(h) {
    setMensaje("");
    try {
      await api.editar("habitaciones", h.id, { disponible: !h.disponible });
      await recargar();
    } catch (err) {
      setMensaje(err.message);
    }
  }

  return (
    <section>
      <h2>Habitaciones</h2>

      {esAdmin && (
        <form className="formulario" onSubmit={guardar}>
          <label>
            Número
            <input
              name="numero"
              placeholder="Ej. 101"
              value={form.numero}
              onChange={cambiar}
              required
            />
          </label>

          <label>
            Tipo
            <select name="tipo" value={form.tipo} onChange={cambiar}>
              <option value="simple">Simple</option>
              <option value="doble">Doble</option>
              <option value="suite">Suite</option>
            </select>
          </label>

          <label>
            Precio por noche (S/)
            <input
              name="precio_noche"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={form.precio_noche}
              onChange={cambiar}
              required
            />
          </label>

          <label>
            Capacidad
            <input
              name="capacidad"
              type="number"
              min="1"
              placeholder="Personas"
              value={form.capacidad}
              onChange={cambiar}
              required
            />
          </label>

          <label>
            Descripción
            <input
              name="descripcion"
              placeholder="Opcional"
              value={form.descripcion}
              onChange={cambiar}
            />
          </label>

          <label className="checkbox-etiqueta">
            <input
              name="disponible"
              type="checkbox"
              checked={form.disponible}
              onChange={cambiar}
            />
            Disponible
          </label>

          <button type="submit" disabled={guardando}>
            {guardando ? "Guardando..." : editando ? "Guardar cambios" : "Agregar habitación"}
          </button>
          {editando && (
            <button type="button" className="secundario" onClick={cancelar}>
              Cancelar
            </button>
          )}
        </form>
      )}

      {mensaje && <p className="error">{mensaje}</p>}
      {error && <p className="error">{error}</p>}
      {cargando && <p>Cargando...</p>}
      {!cargando && !error && datos.length === 0 && (
        <p className="vacio">Todavía no hay habitaciones.</p>
      )}

      <div className="tarjetas">
        {datos.map((h) => (
          <article key={h.id} className="tarjeta">
            <h3>Habitación {h.numero}</h3>
            <p>
              {h.tipo} · {h.capacidad} persona(s)
            </p>
            <p className="precio">S/ {h.precio_noche} por noche</p>
            {h.descripcion && <p>{h.descripcion}</p>}
            <p>
              <span className={h.disponible ? "etiqueta verde" : "etiqueta roja"}>
                {h.disponible ? "Disponible" : "No disponible"}
              </span>
            </p>
            <div className="botones">
              {esAdmin && (
                <button onClick={() => editar(h)}>Editar</button>
              )}
              <button className="secundario" onClick={() => alternar(h)}>
                {h.disponible ? "Marcar no disponible" : "Marcar disponible"}
              </button>
              {esAdmin && (
                <button className="peligro" onClick={() => borrar(h)}>
                  Borrar
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
