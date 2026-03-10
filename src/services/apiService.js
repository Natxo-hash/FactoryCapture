import { msalInstance, apiScopes } from "../config/authConfig";
import {
  guardarPartePendiente,
  obtenerPartesPendientes,
  marcarParteComoSincronizado,
  marcarParteConError,
  cachearMaquinas,
  obtenerMaquinasCache,
} from "./offlineDB";

const API_BASE = process.env.REACT_APP_API_URL;

// ─── TOKEN HELPER ─────────────────────────────────────────────────────────────
async function getToken() {
  const accounts = msalInstance.getAllAccounts();
  if (!accounts.length) throw new Error("No hay sesión activa");

  const response = await msalInstance.acquireTokenSilent({
    ...apiScopes,
    account: accounts[0],
  });
  return response.accessToken;
}

async function apiFetch(path, options = {}) {
  const token = await getToken();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error ${response.status}: ${errorText}`);
  }

  return response.json();
}

// ─── PARTES DE PRODUCCIÓN ─────────────────────────────────────────────────────

/**
 * Envía un parte al servidor.
 * Si no hay conexión, lo guarda en IndexedDB para sincronizar después.
 */
export async function crearParte(datosParte) {
  const parteConId = {
    ...datosParte,
    clientId: crypto.randomUUID(),
    fechaCreacionLocal: new Date().toISOString(),
  };

  if (!navigator.onLine) {
    // Sin conexión → guardar localmente
    await guardarPartePendiente(parteConId);
    return { offline: true, clientId: parteConId.clientId };
  }

  try {
    const resultado = await apiFetch("/partes", {
      method: "POST",
      body: JSON.stringify(parteConId),
    });
    return { offline: false, ...resultado };
  } catch (error) {
    // Error de red → guardar localmente igualmente
    await guardarPartePendiente(parteConId);
    console.warn("Error de red, parte guardado offline:", error);
    return { offline: true, clientId: parteConId.clientId };
  }
}

/**
 * Sincroniza todos los partes pendientes en IndexedDB.
 * Llamado automáticamente cuando se recupera la conexión.
 */
export async function sincronizarPartesPendientes() {
  const pendientes = await obtenerPartesPendientes();
  if (!pendientes.length) return { sincronizados: 0 };

  try {
    const resultado = await apiFetch("/partes/batch", {
      method: "POST",
      body: JSON.stringify(pendientes),
    });

    // Marcar todos como sincronizados
    await Promise.all(
      pendientes.map((p) => marcarParteComoSincronizado(p.clientId))
    );

    return resultado;
  } catch (error) {
    // Marcar error individual si falla el lote
    await Promise.all(
      pendientes.map((p) => marcarParteConError(p.clientId, error.message))
    );
    throw error;
  }
}

export async function listarPartes(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.ordenFabricacion) params.set("ordenFabricacion", filtros.ordenFabricacion);
  if (filtros.maquina) params.set("maquina", filtros.maquina);
  if (filtros.desde) params.set("desde", filtros.desde);
  if (filtros.hasta) params.set("hasta", filtros.hasta);
  if (filtros.pagina) params.set("pagina", filtros.pagina);

  return apiFetch(`/partes?${params}`);
}

// ─── MÁQUINAS ─────────────────────────────────────────────────────────────────

export async function obtenerMaquinas() {
  if (!navigator.onLine) {
    // Offline → devolver caché
    const cache = await obtenerMaquinasCache();
    return cache.length ? cache : [];
  }

  try {
    const maquinas = await apiFetch("/maquinas");
    // Actualizar caché para próximo uso offline
    await cachearMaquinas(maquinas);
    return maquinas;
  } catch {
    // Fallback al caché si la llamada falla
    return obtenerMaquinasCache();
  }
}
