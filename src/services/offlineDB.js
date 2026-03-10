import { openDB } from "idb";

const DB_NAME = "factory-capture";
const DB_VERSION = 1;
const STORE_PARTES = "partes_pendientes";
const STORE_MAQUINAS = "maquinas_cache";

// ─── INICIALIZACIÓN ──────────────────────────────────────────────────────────
export async function initDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Partes pendientes de sincronizar
      if (!db.objectStoreNames.contains(STORE_PARTES)) {
        const store = db.createObjectStore(STORE_PARTES, { keyPath: "clientId" });
        store.createIndex("estado", "estado");
        store.createIndex("fechaCreacion", "fechaCreacionLocal");
      }
      // Cache de máquinas para uso offline
      if (!db.objectStoreNames.contains(STORE_MAQUINAS)) {
        db.createObjectStore(STORE_MAQUINAS, { keyPath: "id" });
      }
    },
  });
}

// ─── PARTES PENDIENTES ───────────────────────────────────────────────────────

export async function guardarPartePendiente(parte) {
  const db = await initDB();
  await db.put(STORE_PARTES, {
    ...parte,
    estado: "pendiente",
    intentos: 0,
  });
}

export async function obtenerPartesPendientes() {
  const db = await initDB();
  return db.getAllFromIndex(STORE_PARTES, "estado", "pendiente");
}

export async function marcarParteComoSincronizado(clientId) {
  const db = await initDB();
  const parte = await db.get(STORE_PARTES, clientId);
  if (parte) {
    await db.put(STORE_PARTES, { ...parte, estado: "sincronizado" });
  }
}

export async function marcarParteConError(clientId, error) {
  const db = await initDB();
  const parte = await db.get(STORE_PARTES, clientId);
  if (parte) {
    await db.put(STORE_PARTES, {
      ...parte,
      intentos: (parte.intentos || 0) + 1,
      ultimoError: error,
      estado: parte.intentos >= 4 ? "error_permanente" : "pendiente",
    });
  }
}

export async function contarPartesPendientes() {
  const db = await initDB();
  const pendientes = await db.getAllFromIndex(STORE_PARTES, "estado", "pendiente");
  return pendientes.length;
}

// ─── CACHE DE MÁQUINAS ───────────────────────────────────────────────────────

export async function cachearMaquinas(maquinas) {
  const db = await initDB();
  const tx = db.transaction(STORE_MAQUINAS, "readwrite");
  await Promise.all([
    ...maquinas.map((m) => tx.store.put(m)),
    tx.done,
  ]);
}

export async function obtenerMaquinasCache() {
  const db = await initDB();
  return db.getAll(STORE_MAQUINAS);
}
