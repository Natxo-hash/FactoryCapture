import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getOrdenesBC, getOrdenDetalleBC } from "../services/bcService";

export default function OrdenesTablero() {
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [ordenSeleccionada, setOrdenSeleccionada] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    cargarOrdenes();
  }, []);

  const cargarOrdenes = () => {
    setCargando(true);
    setError(null);
    getOrdenesBC()
      .then(data => setOrdenes(data))
      .catch(() => setError("No se pudieron cargar las ordenes"))
      .finally(() => setCargando(false));
  };

  const seleccionarOrden = async (orden) => {
    if (ordenSeleccionada?.numero === orden.numero) {
      setOrdenSeleccionada(null);
      setDetalle(null);
      return;
    }
    setOrdenSeleccionada(orden);
    setDetalle(null);
    setCargandoDetalle(true);
    try {
      const d = await getOrdenDetalleBC(orden.numero);
      setDetalle(d);
    } catch {
      setDetalle({ error: true });
    } finally {
      setCargandoDetalle(false);
    }
  };

  const iniciarParte = (e, orden) => {
    e.stopPropagation();
    navigate("/nuevo", { state: { orden } });
  };

  const estadoClass = (estado) => {
    if (!estado) return "";
    if (estado.toLowerCase().includes("released")) return "released";
    if (estado.toLowerCase().includes("firm") || estado.toLowerCase().includes("planned")) return "planned";
    return "";
  };

  const estadoLabel = (estado) => {
    if (!estado) return estado;
    if (estado.toLowerCase().includes("released")) return "Lanzada";
    if (estado.toLowerCase().includes("firm")) return "Planificada";
    return estado;
  };

  const diasRestantes = (fecha) => {
    if (!fecha) return null;
    return Math.ceil((new Date(fecha) - new Date()) / (1000 * 60 * 60 * 24));
  };

  const diasBadgeClass = (dias) => {
    if (dias === null) return "";
    if (dias < 0) return "dias-urgent";
    if (dias < 30) return "dias-warning";
    return "dias-ok";
  };

  const lanzadas = ordenes.filter(o => o.estado?.toLowerCase().includes("released")).length;
  const planificadas = ordenes.filter(o => !o.estado?.toLowerCase().includes("released")).length;

  if (cargando) return (
    <div className="loading-container">
      <div className="spinner" />
      <span className="loading-text">Cargando ordenes de produccion...</span>
    </div>
  );

  if (error) return (
    <div className="error-state">
      <div className="error-icon">⚠️</div>
      <div className="error-title">No se pudieron cargar las ordenes</div>
      <div className="error-desc">Comprueba la conexion con Business Central e intentalo de nuevo.</div>
      <button className="btn-retry" onClick={cargarOrdenes}>Reintentar</button>
    </div>
  );

  if (ordenes.length === 0) return (
    <div className="empty-state">
      <div className="empty-icon">📭</div>
      <div className="empty-title">Sin ordenes pendientes</div>
      <div className="empty-desc">No hay ordenes de produccion lanzadas o planificadas en este momento.</div>
    </div>
  );

  return (
    <div className="tablero">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Ordenes de produccion</h1>
          <p className="page-subtitle">Selecciona una orden para ver el detalle y registrar partes</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary btn-sm" onClick={cargarOrdenes}>
            ↻ Actualizar
          </button>
        </div>
      </div>

      {/* Stats chips */}
      <div className="tablero-stats">
        <div className="stat-chip">
          <div className="stat-chip-dot" style={{ background: "#2563eb" }} />
          <span className="stat-chip-count">{ordenes.length}</span>
          <span>total</span>
        </div>
        {lanzadas > 0 && (
          <div className="stat-chip">
            <div className="stat-chip-dot" style={{ background: "#16a34a" }} />
            <span className="stat-chip-count">{lanzadas}</span>
            <span>lanzadas</span>
          </div>
        )}
        {planificadas > 0 && (
          <div className="stat-chip">
            <div className="stat-chip-dot" style={{ background: "#d97706" }} />
            <span className="stat-chip-count">{planificadas}</span>
            <span>planificadas</span>
          </div>
        )}
      </div>

      {/* Cards */}
      <div className="tablero-grid">
        {ordenes.map(orden => {
          const dias = diasRestantes(orden.fechaVencimiento);
          const seleccionada = ordenSeleccionada?.numero === orden.numero;
          const stClass = estadoClass(orden.estado);

          return (
            <div
              key={orden.numero}
              className={`orden-card ${seleccionada ? "expanded" : ""}`}
            >
              {/* Card Header */}
              <div className="orden-card-header" onClick={() => seleccionarOrden(orden)}>
                <div className={`orden-status-bar ${stClass}`} />

                <div className="orden-main">
                  <div className="orden-numero">{orden.numero}</div>
                  <div className="orden-descripcion">{orden.descripcion || "Sin descripcion"}</div>
                  <div className="orden-articulo">{orden.articulo}</div>
                </div>

                <div className="orden-meta">
                  <div className="orden-meta-item">
                    <div className="orden-meta-label">Cantidad</div>
                    <div className="orden-meta-value">
                      {orden.cantidad?.toLocaleString("es-ES")}
                      {orden.unidad ? <span style={{ fontSize: 11, color: "var(--text-muted)", marginLeft: 4 }}>{orden.unidad}</span> : null}
                    </div>
                  </div>

                  <div className="orden-meta-item">
                    <div className="orden-meta-label">Vencimiento</div>
                    <div className="orden-meta-value" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {orden.fechaVencimiento
                        ? new Date(orden.fechaVencimiento).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
                        : "—"}
                      {dias !== null && (
                        <span className={`dias-badge ${diasBadgeClass(dias)}`}>
                          {dias < 0 ? `${Math.abs(dias)}d` : `${dias}d`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="orden-meta-item">
                    <div className="orden-meta-label">Estado</div>
                    <span className={`badge badge-${stClass}`}>
                      {estadoLabel(orden.estado)}
                    </span>
                  </div>
                </div>

                <span className={`orden-chevron ${seleccionada ? "open" : ""}`}>▾</span>
              </div>

              {/* Detalle expandido */}
              {seleccionada && (
                <div className="orden-detalle">
                  {cargandoDetalle ? (
                    <div className="loading-container" style={{ padding: "20px" }}>
                      <div className="spinner" style={{ width: 24, height: 24, borderWidth: 2 }} />
                      <span className="loading-text">Cargando detalle...</span>
                    </div>
                  ) : detalle?.error ? (
                    <div className="detalle-error">
                      ⚠️ No se pudo cargar el detalle de esta orden
                    </div>
                  ) : detalle ? (
                    <>
                      <div className="detalle-cols">
                        {/* Operaciones */}
                        <div>
                          <div className="detalle-section-title">Operaciones de ruta</div>
                          {detalle.operaciones?.length > 0 ? (
                            <table className="operaciones-tabla">
                              <thead>
                                <tr>
                                  <th>Op.</th>
                                  <th>Tipo</th>
                                  <th>Descripcion</th>
                                  <th>Centro</th>
                                  <th>Tiempo</th>
                                </tr>
                              </thead>
                              <tbody>
                                {detalle.operaciones.map(op => (
                                  <tr key={op.numero}>
                                    <td style={{ fontWeight: 600 }}>{op.numero}</td>
                                    <td>
                                      <span className="badge" style={{ background: "#f1f5f9", color: "#475569", fontSize: 10 }}>
                                        {op.tipo === "Work Center" ? "CT" : "CM"}
                                      </span>
                                    </td>
                                    <td>{op.descripcion}</td>
                                    <td style={{ color: "var(--accent)", fontWeight: 500 }}>{op.centro}</td>
                                    <td style={{ color: "var(--text-secondary)" }}>{op.tiempoPrep + op.tiempoEjec} min</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          ) : (
                            <div className="detalle-empty">Sin operaciones de ruta</div>
                          )}
                        </div>

                        {/* Componentes */}
                        <div>
                          <div className="detalle-section-title">Componentes</div>
                          {detalle.componentes?.length > 0 ? (
                            <div className="componentes-lista">
                              {detalle.componentes.map((c, i) => (
                                <div key={i} className="componente-item">
                                  <span className="componente-cod">{c.articulo}</span>
                                  <span className="componente-desc">{c.descripcion}</span>
                                  <span className="componente-qty">{c.cantidad} {c.unidad}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="detalle-empty">Sin componentes</div>
                          )}
                        </div>
                      </div>

                      <div className="detalle-footer">
                        <button className="btn-iniciar" onClick={(e) => iniciarParte(e, orden)}>
                          ＋ Registrar parte
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="detalle-empty">Sin datos de detalle</div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
