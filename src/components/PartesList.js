import { useState, useEffect, useCallback } from "react";
import { listarPartes } from "../services/apiService";
import { format } from "date-fns";
import { es } from "date-fns/locale";

const TURNO_LABEL = { Manana: "🌅 Mañana", Tarde: "🌆 Tarde", Noche: "🌙 Noche" };
const ESTADO_COLOR = {
  Sincronizado: "#2e7d32",
  PendienteBC:  "#e65100",
  EnBC:         "#1565C0",
};

export default function PartesList() {
  const [partes, setPartes]         = useState([]);
  const [total, setTotal]           = useState(0);
  const [cargando, setCargando]     = useState(false);
  const [error, setError]           = useState(null);
  const [filtros, setFiltros]       = useState({ pagina: 1 });
  const [expandido, setExpandido]   = useState(null);

  const cargarPartes = useCallback(async () => {
    if (!navigator.onLine) {
      setError("Sin conexión. No se pueden consultar partes ahora.");
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const res = await listarPartes(filtros);
      setPartes(res.items);
      setTotal(res.total);
    } catch (e) {
      setError(`Error al cargar: ${e.message}`);
    } finally {
      setCargando(false);
    }
  }, [filtros]);

  useEffect(() => { cargarPartes(); }, [cargarPartes]);

  // ─── FILTROS ──────────────────────────────────────────────────────────────
  function handleFiltro(e) {
    const { name, value } = e.target;
    setFiltros(f => ({ ...f, [name]: value || undefined, pagina: 1 }));
  }

  return (
    <div style={styles.wrapper}>
      <h2 style={styles.title}>Partes de producción</h2>

      {/* Filtros */}
      <div style={styles.filtros}>
        <input style={styles.filterInput}
          name="ordenFabricacion" placeholder="Buscar por orden..."
          onChange={handleFiltro} />
        <input type="date" style={styles.filterInput}
          name="desde" onChange={handleFiltro} />
        <input type="date" style={styles.filterInput}
          name="hasta" onChange={handleFiltro} />
        <button style={styles.refreshBtn} onClick={cargarPartes} disabled={cargando}>
          {cargando ? "..." : "↻"}
        </button>
      </div>

      {/* Total */}
      {!cargando && (
        <p style={styles.totalText}>
          {total} {total === 1 ? "parte encontrado" : "partes encontrados"}
        </p>
      )}

      {error && <div style={styles.errorBox}>{error}</div>}

      {/* Lista */}
      {cargando ? (
        <div style={styles.loading}>Cargando partes...</div>
      ) : (
        <div style={styles.lista}>
          {partes.map(parte => (
            <div key={parte.id} style={styles.card}
              onClick={() => setExpandido(expandido === parte.id ? null : parte.id)}>
              {/* Cabecera tarjeta */}
              <div style={styles.cardHeader}>
                <div>
                  <span style={styles.orden}>{parte.ordenFabricacion}</span>
                  <span style={styles.maquina}>{parte.maquina}</span>
                </div>
                <div style={styles.rightInfo}>
                  <span style={styles.cantidad}>{parte.cantidadProducida} uds</span>
                  <span style={{ ...styles.estadoBadge, background: ESTADO_COLOR[parte.estado] }}>
                    {parte.estado === "PendienteBC" ? "Pendiente BC" :
                     parte.estado === "EnBC" ? "En BC" : "Sync"}
                  </span>
                </div>
              </div>

              {/* Info básica */}
              <div style={styles.cardMeta}>
                <span>{TURNO_LABEL[parte.turnoNombre] || parte.turnoNombre}</span>
                <span>👤 {parte.operarioNombre}</span>
                <span>🕐 {formatHora(parte.horaInicio)} – {formatHora(parte.horaFin)}</span>
              </div>

              {/* Detalles expandibles */}
              {expandido === parte.id && (
                <div style={styles.detalle}>
                  {parte.loteNumeroSerie && (
                    <p><strong>Lote / Serie:</strong> {parte.loteNumeroSerie}</p>
                  )}
                  {parte.observaciones && (
                    <p><strong>Observaciones:</strong> {parte.observaciones}</p>
                  )}
                  <p style={styles.metaText}>
                    Creado {format(new Date(parte.fechaCreacionLocal), "dd/MM/yyyy HH:mm", { locale: es })}
                    {" · "} Sync {format(new Date(parte.fechaSync), "HH:mm", { locale: es })}
                  </p>
                </div>
              )}
            </div>
          ))}

          {partes.length === 0 && !cargando && (
            <div style={styles.empty}>No hay partes que coincidan con los filtros</div>
          )}
        </div>
      )}

      {/* Paginación */}
      {total > 50 && (
        <div style={styles.paginacion}>
          <button style={styles.pageBtn}
            disabled={filtros.pagina === 1}
            onClick={() => setFiltros(f => ({ ...f, pagina: f.pagina - 1 }))}>
            ← Anterior
          </button>
          <span style={styles.pageInfo}>
            Página {filtros.pagina} de {Math.ceil(total / 50)}
          </span>
          <button style={styles.pageBtn}
            disabled={filtros.pagina >= Math.ceil(total / 50)}
            onClick={() => setFiltros(f => ({ ...f, pagina: f.pagina + 1 }))}>
            Siguiente →
          </button>
        </div>
      )}
    </div>
  );
}

function formatHora(iso) {
  if (!iso) return "–";
  return format(new Date(iso), "HH:mm");
}

const styles = {
  wrapper:     { padding: "0 0 40px" },
  title:       { fontSize: 20, fontWeight: 700, color: "#1565C0", marginBottom: 16 },
  filtros:     { display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" },
  filterInput: { flex: 1, minWidth: 120, padding: "10px 12px", border: "2px solid #e0e0e0",
                 borderRadius: 8, fontSize: 14 },
  refreshBtn:  { padding: "10px 16px", background: "#1565C0", color: "#fff",
                 border: "none", borderRadius: 8, fontSize: 18, cursor: "pointer" },
  totalText:   { color: "#666", fontSize: 13, marginBottom: 8 },
  errorBox:    { background: "#ffebee", color: "#c62828", padding: "12px 16px",
                 borderRadius: 8, marginBottom: 16 },
  loading:     { textAlign: "center", color: "#666", padding: 40 },
  lista:       { display: "flex", flexDirection: "column", gap: 10 },
  card: {
    background: "#fff", borderRadius: 10, padding: 14,
    border: "1px solid #e0e0e0", cursor: "pointer",
    boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
    transition: "box-shadow 0.15s",
  },
  cardHeader:  { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 },
  orden:       { fontWeight: 700, fontSize: 15, color: "#1565C0", marginRight: 8 },
  maquina:     { fontSize: 13, color: "#666", background: "#f5f5f5",
                 padding: "2px 8px", borderRadius: 4 },
  rightInfo:   { display: "flex", alignItems: "center", gap: 8 },
  cantidad:    { fontWeight: 700, fontSize: 16 },
  estadoBadge: { color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 7px",
                 borderRadius: 10 },
  cardMeta:    { display: "flex", gap: 14, fontSize: 12, color: "#666", flexWrap: "wrap" },
  detalle:     { marginTop: 10, paddingTop: 10, borderTop: "1px dashed #e0e0e0",
                 fontSize: 13, color: "#555" },
  metaText:    { color: "#999", fontSize: 11, marginTop: 6 },
  empty:       { textAlign: "center", color: "#999", padding: 40 },
  paginacion:  { display: "flex", justifyContent: "center", alignItems: "center",
                 gap: 16, marginTop: 20 },
  pageBtn:     { padding: "8px 16px", background: "#1565C0", color: "#fff",
                 border: "none", borderRadius: 8, cursor: "pointer",
                 "&:disabled": { opacity: 0.4 } },
  pageInfo:    { color: "#666", fontSize: 13 },
};
