import { useState, useEffect, useCallback } from "react";
import { contarPartesPendientes } from "../services/offlineDB";
import { sincronizarPartesPendientes } from "../services/apiService";
/**
 * Hook que gestiona el estado de sincronización offline.
 * - Cuenta los partes pendientes
 * - Escucha eventos online/offline
 * - Lanza la sincronización automáticamente al recuperar conexión
 */
export function useSyncStatus() {
  const [isOnline, setIsOnline]           = useState(navigator.onLine);
  const [pendientes, setPendientes]       = useState(0);
  const [sincronizando, setSincronizando] = useState(false);
  const [ultimaSync, setUltimaSync]       = useState(null);

  const actualizarContador = useCallback(async () => {
    const count = await contarPartesPendientes();
    setPendientes(count);
  }, []);

  const sincronizar = useCallback(async () => {
    if (!navigator.onLine || sincronizando) return;
    setSincronizando(true);
    try {
      const resultado = await sincronizarPartesPendientes();
      setUltimaSync(new Date());
      await actualizarContador();
      return resultado;
    } catch (error) {
      console.error("Error en sincronización:", error);
      throw error;
    } finally {
      setSincronizando(false);
    }
  }, [sincronizando, actualizarContador]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      sincronizar(); // Auto-sync al recuperar conexión
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Verificar al montar
    actualizarContador();

    // Polling cada 30s en segundo plano
    const interval = setInterval(actualizarContador, 30_000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, [sincronizar, actualizarContador]);

  return { isOnline, pendientes, sincronizando, ultimaSync, sincronizar };
}
