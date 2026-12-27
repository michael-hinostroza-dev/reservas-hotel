// Aquí se habla con Django. Todas las pantallas usan estas funciones.
const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

// Convierte los errores de Django en una frase que se pueda leer
function mensajeError(datos) {
  if (!datos) return "Ocurrió un error en el servidor.";
  if (typeof datos === "string") return datos;
  if (datos.detail) return datos.detail;
  return Object.entries(datos)
    .map(([campo, msg]) => {
      const texto = Array.isArray(msg) ? msg.join(" ") : String(msg);
      return campo === "non_field_errors" ? texto : `${campo}: ${texto}`;
    })
    .join(" | ");
}

async function pedir(ruta, opciones = {}) {
  let respuesta;
  const token = sessionStorage.getItem("token");
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Token ${token}` }),
      },
      ...opciones,
    });
  } catch {
    throw new Error("No se pudo conectar con el servidor. ¿Está encendido Django?");
  }
  if (respuesta.status === 204) return null;
  // Si la sesión ya no vale, vuelve a la pantalla de ingreso
  if (respuesta.status === 401 && token) {
    sessionStorage.removeItem("token");
    window.location.reload();
  }
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new Error(mensajeError(datos));
  return datos;
}

export const api = {
  login: (username, password) =>
    pedir("/login/", { method: "POST", body: JSON.stringify({ username, password }) }),
  yo: () => pedir("/yo/"),
  listar: (recurso) => pedir(`/${recurso}/`),
  crear: (recurso, datos) =>
    pedir(`/${recurso}/`, { method: "POST", body: JSON.stringify(datos) }),
  editar: (recurso, id, datos) =>
    pedir(`/${recurso}/${id}/`, { method: "PATCH", body: JSON.stringify(datos) }),
  // Para botones especiales, como "checkin" y "checkout"
  accion: (recurso, id, nombre) =>
    pedir(`/${recurso}/${id}/${nombre}/`, { method: "POST" }),
  borrar: (recurso, id) => pedir(`/${recurso}/${id}/`, { method: "DELETE" }),
};