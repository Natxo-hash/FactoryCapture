import { useSyncStatus } from "../hooks/useSyncStatus";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default function SyncStatusBar() {
  const { isOnline, pendientes, sincronizando, ultimaSync, sincronizar } = useSyncStatus();

  return (
    <div style={{
      ...styles.bar,
      background: isOnline ? "#1b5e20" : "#b71c1c",
    }}>
      {/* Estado conexión */}
      <div style={styles.left}>
        <span style={styles.dot(isOnline)} />
        <span style={styles.label}>
          {isOnline ? "Online" : "Sin conexión"}
        </span>
      </div>

      {/* Partes pendientes */}
      {pendientes > 0 && (
        <div style={styles.center}>
          <span style={styles.badge}>{pendientes}</span>
          <span style={styles.label}>
            {pendientes === 1 ? "parte pendiente" : "partes pendientes"}
          </span>
        </div>
      )}

      {/* Botón sync manual / estado */}
      <div style={styles.right}>
        {sincronizando ? (
          <span style={styles.label}>⟳ Sincronizando...</span>
        ) : ultimaSync ? (
          <span style={styles.subtle}>
            Sync {format(ultimaSync, "HH:mm", { locale: es })}
          </span>
        ) : null}

        {isOnline && pendientes > 0 && !sincronizando && (
          <button style={styles.syncBtn} onClick={sincronizar}>
            Sincronizar ahora
          </button>
        )}
      </div>
    </div>
  );
}

const styles = {
  bar: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "6px 16px", minHeight: 36,
    transition: "background 0.3s",
  },
  left:   { display: "flex", alignItems: "center", gap: 6 },
  center: { display: "flex", alignItems: "center", gap: 6 },
  right:  { display: "flex", alignItems: "center", gap: 10 },
  dot: (online) => ({
    width: 8, height: 8, borderRadius: "50%",
    background: online ? "#69F0AE" : "#FF5252",
    boxShadow: `0 0 6px ${online ? "#69F0AE" : "#FF5252"}`,
  }),
  label:  { color: "#fff", fontSize: 12, fontWeight: 500 },
  subtle: { color: "rgba(255,255,255,0.6)", fontSize: 11 },
  badge: {
    background: "#FF9800", color: "#000",
    borderRadius: "50%", width: 20, height: 20,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 11, fontWeight: 700,
  },
  syncBtn: {
    background: "rgba(255,255,255,0.15)", color: "#fff",
    border: "1px solid rgba(255,255,255,0.3)",
    borderRadius: 6, padding: "3px 10px",
    fontSize: 11, cursor: "pointer",
  },
};
