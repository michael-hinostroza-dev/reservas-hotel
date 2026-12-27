import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";

// Carga una lista desde la API ("habitaciones", "huespedes" o "reservas")
export default function useLista(recurso) {
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const recargar = useCallback(async () => {
    try {
      setError("");
      setDatos(await api.listar(recurso));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [recurso]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { datos, cargando, error, recargar };
}
