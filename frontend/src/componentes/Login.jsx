import { useState } from "react";
import { api } from "../api.js";

export default function Login({ alEntrar }) {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setMensaje("");
    setEnviando(true);
    try {
      const { token } = await api.login(usuario.trim(), clave);
      sessionStorage.setItem("token", token);
      alEntrar(token);
    } catch (err) {
      setMensaje(err.message || "No se pudo iniciar sesión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="app">
      <section>
        <h2>🏨 Iniciar sesión</h2>
        <form className="formulario" onSubmit={entrar}>
          <label>
            Usuario
            <input
              placeholder="Usuario"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              required
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              placeholder="Contraseña"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              required
            />
          </label>
          <button type="submit" disabled={enviando}>
            {enviando ? "Ingresando..." : "Entrar"}
          </button>
        </form>
        {mensaje && <p className="error">{mensaje}</p>}
      </section>
    </div>
  );
}
