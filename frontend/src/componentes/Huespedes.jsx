import { useState } from "react";
import { api } from "../api.js";
import useLista from "../useLista.js";

const VACIO = {
  nombre: "",
  apellido: "",
  documento: "",
  correo: "",
  telefono: "",
};

export default function Huespedes({ esAdmin }) {
  const { datos, cargando, error, recargar } = useLista("huespedes");
  const [form, setForm] = useState(VACIO);
  const [mensaje, setMensaje] = useState("");
  const [editando, setEditando] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setMensaje("");
    const payload = {
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      documento: form.documento.trim(),
      correo: form.correo.trim(),
      telefono: form.telefono.trim(),
    };
    setGuardando(true);
    try {
      if (editando) await api.editar("huespedes", editando, payload);
      else await api.crear("huespedes", payload);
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
      nombre: campos.nombre ?? "",
      apellido: campos.apellido ?? "",
      documento: campos.documento ?? "",
      correo: campos.correo ?? "",
      telefono: campos.telefono ?? "",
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
    if (!window.confirm(`¿Borrar a ${h.nombre} ${h.apellido}?`)) return;
    setMensaje("");
    try {
      await api.borrar("huespedes", h.id);
      if (editando === h.id) cancelar();
      await recargar();
    } catch (err) {
      setMensaje(err.message);
    }
  }

  return (
    <section>
      <h2>Huéspedes</h2>

      <form className="formulario" onSubmit={guardar}>
        <label>
          Nombre
          <input
            name="nombre"
            placeholder="Nombre"
            value={form.nombre}
            onChange={cambiar}
            required
          />
        </label>

        <label>
          Apellido
          <input
            name="apellido"
            placeholder="Apellido"
            value={form.apellido}
            onChange={cambiar}
            required
          />
        </label>

        <label>
          Documento
          <input
            name="documento"
            placeholder="DNI o documento"
            value={form.documento}
            onChange={cambiar}
            required
          />
        </label>

        <label>
          Correo
          <input
            name="correo"
            type="email"
            placeholder="Opcional"
            value={form.correo}
            onChange={cambiar}
          />
        </label>

        <label>
          Teléfono
          <input
            name="telefono"
            placeholder="Opcional"
            value={form.telefono}
            onChange={cambiar}
          />
        </label>

        <button type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : editando ? "Guardar cambios" : "Agregar huésped"}
        </button>
        {editando && (
          <button type="button" className="secundario" onClick={cancelar}>
            Cancelar
          </button>
        )}
      </form>

      {mensaje && <p className="error">{mensaje}</p>}
      {error && <p className="error">{error}</p>}
      {cargando && <p>Cargando...</p>}
      {!cargando && !error && datos.length === 0 && (
        <p className="vacio">Todavía no hay huéspedes.</p>
      )}

      {datos.length > 0 && (
        <div className="tabla-caja">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Documento</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {datos.map((h) => (
                <tr key={h.id}>
                  <td>
                    {h.nombre} {h.apellido}
                  </td>
                  <td>{h.documento}</td>
                  <td>{h.correo || "-"}</td>
                  <td>{h.telefono || "-"}</td>
                  <td>
                    <button onClick={() => editar(h)}>Editar</button>{" "}
                    {esAdmin && (
                      <button className="peligro" onClick={() => borrar(h)}>
                        Borrar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
