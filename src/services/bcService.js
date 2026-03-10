const API_BASE = process.env.REACT_APP_API_URL;

async function apiFetch(path) {
  const response = await fetch(`${API_BASE}${path}`);
  if (!response.ok) throw new Error(`Error ${response.status}`);
  return response.json();
}

export async function getOrdenesBC() {
  return apiFetch("/bc/ordenes");
}

export async function getCentrosTrabajoBC() {
  return apiFetch("/bc/centrostrabajo");
}

export async function getOrdenDetalleBC(numero) {
  return apiFetch(`/bc/ordenes/${numero}`);
}
