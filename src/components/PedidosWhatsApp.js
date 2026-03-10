import { useState, useEffect, useCallback } from "react";

const API_BASE = process.env.REACT_APP_API_URL;

const ESTADO_LABELS = {
  pendiente: { label: "Pendiente", color: "#f59e0b", bg: "#fef3c7" },
  confirmado: { label: "Confirmado", color: "#10b981", bg: "#d1fae5" },
  rechazado: { label: "Rechazado", color: "#ef4444", bg: "#fee2e2" },
};

export default function PedidosWhatsApp() {
  const [vista, setVista] = useState("bandeja"); // bandeja | historial
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [pedidoEditando, setPedidoEditando] = useState(null);

  const cargarPedidos = useCallback(async () => {
    setCargando(true);
    setErrorMsg("");
    try {
      const estado = vista === "bandeja" ? "pendiente" : "";
      const url = `${API_BASE}/whatsapp/pedidos?fecha=${fecha}${estado ? `&estado=${estado}` : ""}`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Error ${resp.status}`);
      const data = await resp.json();
      setPedidos(data.pedidos ?? []);
    } catch (e) {
      setErrorMsg("No se pudieron cargar los pedidos: " + e.message);
    } finally {
      setCargando(false);
    }
  }, [vista, fecha]);

  // Polling cada 15 segundos cuando estamos en bandeja
  useEffect(() => {
    cargarPedidos();
    if (vista !== "bandeja") return;
    const interval = setInterval(cargarPedidos, 15000);
    return () => clearInterval(interval);
  }, [cargarPedidos, vista]);

  const confirmarPedido = async (pedido) => {
    try {
      const lineas = pedidoEditando?.rowKey === pedido.rowKey
        ? pedidoEditando.lineas
        : pedido.lineas;

      const resp = await fetch(`${API_BASE}/whatsapp/confirmar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partitionKey: pedido.partitionKey,
          rowKey: pedido.rowKey,
          lineas,
        }),
      });
      if (!resp.ok) throw new Error(`Error ${resp.status}`);
      setPedidoEditando(null);
      await cargarPedidos();
    } catch (e) {
      setErrorMsg("Error al confirmar: " + e.message);
    }
  };

  const rechazarPedido = async (pedido) => {
    if (!window.confirm("¿Rechazar este pedido?")) return;
    try {
      const resp = await fetch(`${API_BASE}/whatsapp/rechazar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partitionKey: pedido.partitionKey, rowKey: pedido.rowKey }),
      });
      if (!resp.ok) throw new Error(`Error ${resp.status}`);
      await cargarPedidos();
    } catch (e) {
      setErrorMsg("Error al rechazar: " + e.message);
    }
  };

  const editarLinea = (pedido, idx, campo, valor) => {
    const base = pedidoEditando?.rowKey === pedido.rowKey
      ? pedidoEditando
      : { ...pedido, lineas: pedido.lineas.map(l => ({ ...l })) };

    base.lineas[idx] = { ...base.lineas[idx], [campo]: valor };
    setPedidoEditando({ ...base });
  };

  const pedidoMostrado = (pedido) =>
    pedidoEditando?.rowKey === pedido.rowKey ? pedidoEditando : pedido;

  return (
    <div style={{ padding: "24px 32px", maxWidth: 900, margin: "0 auto" }}>

      {/* ── Cabecera ── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <span style={{ fontSize: 28 }}>💬</span>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", margin: 0 }}>
            Pedidos WhatsApp
          </h1>
          <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>
            Gestión de pedidos recibidos por WhatsApp
          </p>
        </div>
      </div>

      {/* ── Tabs + Filtro fecha ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 4, background: "#f1f5f9", borderRadius: 8, padding: 4 }}>
          {[
            { id: "bandeja", label: "📥 Bandeja de entrada" },
            { id: "historial", label: "📋 Historial" },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setVista(tab.id)}
              style={{
                padding: "7px 16px", borderRadius: 6, border: "none", cursor: "pointer",
                fontSize: 13, fontWeight: 600, transition: "all 150ms",
                background: vista === tab.id ? "white" : "transparent",
                color: vista === tab.id ? "#2563eb" : "#64748b",
                boxShadow: vista === tab.id ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label style={{ fontSize: 13, color: "#64748b" }}>Fecha:</label>
          <input
            type="date"
            value={fecha}
            onChange={e => setFecha(e.target.value)}
            style={{
              padding: "6px 10px", border: "1px solid #e2e8f0", borderRadius: 6,
              fontSize: 13, color: "#0f172a"
            }}
          />
          <button
            onClick={cargarPedidos}
            style={{
              padding: "6px 14px", background: "#2563eb", color: "white",
              border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: "pointer"
            }}
          >
            ↻ Actualizar
          </button>
        </div>
      </div>

      {/* ── Error ── */}
      {errorMsg && (
        <div style={{
          background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: 8,
          padding: "12px 16px", marginBottom: 16, color: "#991b1b", fontSize: 13
        }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {/* ── Estado carga ── */}
      {cargando && (
        <div style={{ textAlign: "center", padding: 40, color: "#64748b", fontSize: 14 }}>
          Cargando pedidos...
        </div>
      )}

      {/* ── Sin pedidos ── */}
      {!cargando && pedidos.length === 0 && (
        <div style={{
          textAlign: "center", padding: "60px 20px",
          background: "#f8fafc", borderRadius: 12, border: "1px dashed #cbd5e1"
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "#475569" }}>
            {vista === "bandeja" ? "No hay pedidos pendientes" : "No hay pedidos en el historial"}
          </div>
          <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>
            para el {fecha}
          </div>
        </div>
      )}

      {/* ── Lista de pedidos ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {pedidos.map(pedido => {
          const p = pedidoMostrado(pedido);
          const editando = pedidoEditando?.rowKey === pedido.rowKey;
          const estado = ESTADO_LABELS[pedido.estado] ?? ESTADO_LABELS.pendiente;

          return (
            <div key={pedido.rowKey} style={{
              background: "white", borderRadius: 12,
              border: `1px solid ${editando ? "#bfdbfe" : "#e2e8f0"}`,
              boxShadow: editando ? "0 0 0 3px #dbeafe" : "0 1px 3px rgba(0,0,0,0.06)",
              overflow: "hidden", transition: "all 150ms"
            }}>

              {/* Cabecera tarjeta */}
              <div style={{
                padding: "14px 20px", background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex", alignItems: "center", justifyContent: "space-between"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: "50%",
                    background: "#25d366", display: "flex", alignItems: "center",
                    justifyContent: "center", fontSize: 18
                  }}>👤</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>
                      {pedido.nombreCliente}
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      📞 {pedido.telefono} · {new Date(pedido.fechaCreacion).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {pedido.salesOrderNo && (
                    <span style={{ fontSize: 11, color: "#2563eb", background: "#dbeafe", padding: "3px 8px", borderRadius: 20 }}>
                      SO: {pedido.salesOrderNo}
                    </span>
                  )}
                  <span style={{
                    fontSize: 12, fontWeight: 600, padding: "4px 10px", borderRadius: 20,
                    color: estado.color, background: estado.bg
                  }}>
                    {estado.label}
                  </span>
                </div>
              </div>

              {/* Líneas de pedido */}
              <div style={{ padding: "16px 20px" }}>
                {p.lineas?.length > 0 ? (
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead>
                      <tr style={{ color: "#64748b" }}>
                        <th style={{ textAlign: "left", padding: "4px 8px", fontWeight: 600 }}>Artículo BC</th>
                        <th style={{ textAlign: "left", padding: "4px 8px", fontWeight: 600 }}>Texto original</th>
                        <th style={{ textAlign: "center", padding: "4px 8px", fontWeight: 600, width: 80 }}>Cantidad</th>
                        <th style={{ textAlign: "center", padding: "4px 8px", fontWeight: 600, width: 60 }}>Confianza</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.lineas.map((linea, idx) => (
                        <tr key={idx} style={{ borderTop: "1px solid #f1f5f9" }}>
                          <td style={{ padding: "8px 8px" }}>
                            {editando ? (
                              <input
                                value={linea.bCItemDescription || linea.bcItemDescription || ""}
                                onChange={e => editarLinea(pedido, idx, "bCItemDescription", e.target.value)}
                                style={{
                                  width: "100%", padding: "4px 8px", border: "1px solid #bfdbfe",
                                  borderRadius: 6, fontSize: 13
                                }}
                              />
                            ) : (
                              <span style={{ fontWeight: 600, color: linea.bCItemNo || linea.bcItemNo ? "#0f172a" : "#ef4444" }}>
                                {linea.bCItemDescription || linea.bcItemDescription || "⚠️ Sin mapear"}
                              </span>
                            )}
                            {(linea.bCItemNo || linea.bcItemNo) && (
                              <span style={{ fontSize: 11, color: "#94a3b8", marginLeft: 6 }}>
                                ({linea.bCItemNo || linea.bcItemNo})
                              </span>
                            )}
                          </td>
                          <td style={{ padding: "8px 8px", color: "#64748b", fontStyle: "italic" }}>
                            "{linea.textoOriginal}"
                          </td>
                          <td style={{ padding: "8px 8px", textAlign: "center" }}>
                            {editando ? (
                              <input
                                type="number"
                                value={linea.cantidad}
                                onChange={e => editarLinea(pedido, idx, "cantidad", parseFloat(e.target.value))}
                                style={{
                                  width: 70, padding: "4px 6px", border: "1px solid #bfdbfe",
                                  borderRadius: 6, fontSize: 13, textAlign: "center"
                                }}
                              />
                            ) : (
                              <span style={{ fontWeight: 600 }}>{linea.cantidad} {linea.unidad}</span>
                            )}
                          </td>
                          <td style={{ padding: "8px 8px", textAlign: "center" }}>
                            {linea.mapeadoConfianza
                              ? <span title="Mapeo seguro">✅</span>
                              : <span title={linea.notaMapeo || "Revisar"}>⚠️</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div style={{ color: "#94a3b8", fontSize: 13, fontStyle: "italic" }}>
                    Sin líneas extraídas
                  </div>
                )}
              </div>

              {/* Acciones — solo en bandeja/pendiente */}
              {pedido.estado === "pendiente" && (
                <div style={{
                  padding: "12px 20px", background: "#f8fafc",
                  borderTop: "1px solid #e2e8f0",
                  display: "flex", gap: 8, justifyContent: "flex-end"
                }}>
                  {editando ? (
                    <button
                      onClick={() => setPedidoEditando(null)}
                      style={{
                        padding: "7px 16px", border: "1px solid #e2e8f0", borderRadius: 8,
                        background: "white", color: "#64748b", fontSize: 13, cursor: "pointer"
                      }}
                    >
                      Cancelar edición
                    </button>
                  ) : (
                    <button
                      onClick={() => setPedidoEditando({ ...pedido, lineas: pedido.lineas.map(l => ({ ...l })) })}
                      style={{
                        padding: "7px 16px", border: "1px solid #e2e8f0", borderRadius: 8,
                        background: "white", color: "#374151", fontSize: 13, cursor: "pointer"
                      }}
                    >
                      ✏️ Editar
                    </button>
                  )}
                  <button
                    onClick={() => rechazarPedido(pedido)}
                    style={{
                      padding: "7px 16px", border: "1px solid #fca5a5", borderRadius: 8,
                      background: "white", color: "#ef4444", fontSize: 13, cursor: "pointer", fontWeight: 600
                    }}
                  >
                    ✗ Rechazar
                  </button>
                  <button
                    onClick={() => confirmarPedido(pedido)}
                    style={{
                      padding: "7px 20px", border: "none", borderRadius: 8,
                      background: "#2563eb", color: "white", fontSize: 13,
                      cursor: "pointer", fontWeight: 600
                    }}
                  >
                    ✓ Confirmar pedido
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}