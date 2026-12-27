import { useEffect, useState } from "react";
import { api } from "./api.js";
import Reservas from "./componentes/Reservas.jsx";
import Habitaciones from "./componentes/Habitaciones.jsx";
import Huespedes from "./componentes/Huespedes.jsx";
import Login from "./componentes/Login.jsx";
import Panel from "./componentes/Panel.jsx";

const PESTANAS = ["Inicio", "Reservas", "Habitaciones", "Huéspedes"];

export default function App() {
  const [pestana, setPestana] = useState("Inicio");
  const [token, setToken] = useState(sessionStorage.getItem("token"));

  const [esAdmin, setEsAdmin] = useState(false);

  useEffect(() => {
    if (!token) return;
    api.yo().then((d) => setEsAdmin(d.es_admin)).catch(() => setEsAdmin(false));
  }, [token]);

  if (!token) return <Login alEntrar={setToken} />;

  function salir() {
    sessionStorage.removeItem("token");
    setToken(null);
    setEsAdmin(false);
  }

  return (
    <div className="app">
      <header>
        <h1>🏨 Reservas de Hotel</h1>
        <nav>
          {PESTANAS.map((nombre) => (
            <button
              key={nombre}
              className={nombre === pestana ? "activa" : ""}
              onClick={() => setPestana(nombre)}
            >
              {nombre}
            </button>
          ))}
          <button onClick={salir}>Cerrar sesión</button>
        </nav>
      </header>
      <main>
        {pestana === "Inicio" && <Panel />}
        {pestana === "Reservas" && <Reservas esAdmin={esAdmin} />}
        {pestana === "Habitaciones" && <Habitaciones esAdmin={esAdmin} />}
        {pestana === "Huéspedes" && <Huespedes esAdmin={esAdmin} />}
      </main>
    </div>
  );
}