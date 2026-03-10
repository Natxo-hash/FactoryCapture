import { useState, useRef } from "react";

const API_BASE = process.env.REACT_APP_API_URL;

const TIPOS_FACTURA = ["Electricidad", "Gas", "Gasoil"];

const TIPO_ICONS = {
  Electricidad: "⚡",
  Gas: "🔥",
  Gasoil: "🛢️"
};

const normalizar = (obj) => Object.fromEntries(
  Object.entries(obj).map(([k, v]) => [
    k === 'NIF' ? 'nif' :
    k === 'IVA' ? 'iva' :
    k.charAt(0).toLowerCase() + k.slice(1),
    v
  ])
);

export default function CargarFacturas() {
  const [paso, setPaso] = useState("subir"); // subir | analizando | revisar | guardando | ok | error
  const [tipoFactura, setTipoFactura] = useState("Electricidad");
  const [archivo, setArchivo] = useState(null);
  const [archivoBase64, setArchivoBase64] = useState(null);
  const [datos, setDatos] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [dragging, setDragging] = useState(false);
  const [facturas, setFacturas] = useState([]);
  const [mostrandoHistorico, setMostrandoHistorico] = useState(false);
  const [bcResult, setBcResult] = useState(null);
  const fileRef = useRef();

  // ---- Drag & Drop ----
  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);
  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) procesarArchivo(file);
  };

  

  const onFileChange = (e) => {
    const file = e.target.files[0];
    if (file) procesarArchivo(file);
  };

  const procesarArchivo = (file) => {
    if (file.type !== "application/pdf") {
      setErrorMsg("Solo se admiten archivos PDF");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg("El archivo no puede superar 10 MB");
      return;
    }
    setErrorMsg("");
    setArchivo(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target.result.split(",")[1];
      setArchivoBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  // ---- Analizar ----
  const analizar = async () => {
    if (!archivoBase64) return;
    setPaso("analizando");
    setErrorMsg("");
    try {
      const resp = await fetch(`${API_BASE}/sostenibilidad/analizar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          archivo: archivoBase64,
          nombreArchivo: archivo.name,
          tipoFactura
        })
      });
      if (!resp.ok) throw new Error(await resp.text());
      
      //const data = await resp.json();
      //setDatos(data);
      //setPaso("revisar");

      const data = await resp.json();
      // Normalizar claves a minúscula
      const normalizado = Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k.charAt(0).toLowerCase() + k.slice(1), v]));
      console.log("Datos normalizados:", normalizado);
      //setDatos(normalizado);
      setDatos(normalizar(data));
      setPaso("revisar");

    } catch (ex) {
      setErrorMsg(ex.message);
      setPaso("error");
    }
  };

  // ---- Guardar ----
  const guardar = async () => {
    setPaso("guardando");
    try {
      const resp = await fetch(`${API_BASE}/sostenibilidad/guardar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...datos, archivoNombre: archivo?.name })
      });
      if (!resp.ok) throw new Error(await resp.text());
      setPaso("ok");
    } catch (ex) {
      setErrorMsg(ex.message);
      setPaso("error");
    }
  };
  const enviarBC = async () => {
  try {
    const resp = await fetch(`${API_BASE}/sostenibilidad/enviar-bc`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...datos, archivoNombre: archivo?.name })
    });
    const result = await resp.json();
    if (!resp.ok) throw new Error(result);
    setBcResult(result.bcNo);
    alert(`✅ Factura creada en BC: ${result.bcNo}`);
  } catch (ex) {
    alert(`❌ Error: ${ex.message}`);
  }
};

  // ---- Resetear ----
  const resetear = () => {
    setPaso("subir");
    setArchivo(null);
    setArchivoBase64(null);
    setDatos(null);
    setErrorMsg("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const cargarHistorico = async () => {
  try {
      const resp = await fetch(`${API_BASE}/sostenibilidad/facturas`);
      const data = await resp.json();
      const normalizado = data.map(f =>
        Object.fromEntries(Object.entries(f).map(([k, v]) => [k.charAt(0).toLowerCase() + k.slice(1), v]))
      );
      //setFacturas(normalizado);
      setFacturas(data.map(normalizar))
      setMostrandoHistorico(true);
    } catch {
      setFacturas([]);
      setMostrandoHistorico(true);
    }
  };

  const cambiarDato = (campo, valor) => {
    setDatos(prev => ({ ...prev, [campo]: valor }));
  };

  // ============ RENDER ============

  if (mostrandoHistorico) return (
    <div className="tablero">
      <div className="page-header">
        <div>
          <h1 className="page-title">Facturas de sostenibilidad</h1>
          <p className="page-subtitle">Historial de facturas procesadas</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => setMostrandoHistorico(false)}>
            ← Volver
          </button>
        </div>
      </div>

      {facturas.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <div className="empty-title">Sin facturas registradas</div>
        </div>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Proveedor</th>
              <th>Nº Factura</th>
              <th>Fecha</th>
              <th>Consumo</th>
              <th>Total</th>
              <th>CO₂ (kg)</th>
              <th>Archivo</th>
            </tr>
          </thead>
          <tbody>
            {facturas.map(f => (
              <tr key={f.id}>
                <td><span className="badge badge-ok">{TIPO_ICONS[f.tipoFactura]} {f.tipoFactura}</span></td>
                <td>{f.proveedor || "—"}</td>
                <td>{f.numeroFactura || "—"}</td>
                <td>{f.fechaFactura ? new Date(f.fechaFactura + "T00:00:00").toLocaleDateString("es-ES") : "—"}</td>
                <td>{f.consumo != null ? `${f.consumo} ${f.unidadConsumo || ""}` : "—"}</td>
                <td>{f.total != null ? `${f.total.toLocaleString("es-ES", { minimumFractionDigits: 2 })} €` : "—"}</td>
                <td>{f.emisionesCO2 != null ? f.emisionesCO2.toLocaleString("es-ES") : "—"}</td>
                <td style={{ fontSize: 11, color: "var(--text-muted)" }}>{f.archivoNombre || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );

  return (
    <div className="tablero">
      <div className="page-header">
        <div>
          <h1 className="page-title">Cargar factura energética</h1>
          <p className="page-subtitle">Sube un PDF y el sistema extraerá los datos automáticamente</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary btn-sm" onClick={cargarHistorico}>
            📋 Ver historial
          </button>
        </div>
      </div>

      {/* ---- PASO 1: Subir ---- */}
      {(paso === "subir" || paso === "error") && (
        <div style={{ maxWidth: 640 }}>
          {/* Selector tipo */}
          <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
            {TIPOS_FACTURA.map(tipo => (
              <button
                key={tipo}
                onClick={() => setTipoFactura(tipo)}
                style={{
                  flex: 1,
                  padding: "12px 16px",
                  borderRadius: "var(--radius-md)",
                  border: tipoFactura === tipo ? "2px solid var(--accent)" : "1px solid var(--border)",
                  background: tipoFactura === tipo ? "var(--accent-soft)" : "var(--white)",
                  color: tipoFactura === tipo ? "var(--accent)" : "var(--text-secondary)",
                  fontWeight: tipoFactura === tipo ? 700 : 400,
                  fontSize: 13,
                  fontFamily: "inherit",
                  cursor: "pointer",
                  transition: "all var(--transition)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8
                }}
              >
                <span style={{ fontSize: 18 }}>{TIPO_ICONS[tipo]}</span>
                {tipo}
              </button>
            ))}
          </div>

          {/* Drop zone */}
          <div
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            style={{
              border: `2px dashed ${dragging ? "var(--accent)" : archivo ? "var(--status-released)" : "var(--border)"}`,
              borderRadius: "var(--radius-lg)",
              background: dragging ? "var(--accent-soft)" : archivo ? "var(--ok-bg)" : "var(--white)",
              padding: "40px 24px",
              textAlign: "center",
              cursor: "pointer",
              transition: "all var(--transition)",
              marginBottom: 16
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 12 }}>
              {archivo ? "✅" : "📄"}
            </div>
            {archivo ? (
              <>
                <div style={{ fontWeight: 600, color: "var(--status-released)", fontSize: 15, marginBottom: 4 }}>
                  {archivo.name}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {(archivo.size / 1024).toFixed(0)} KB — Haz clic para cambiar
                </div>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 600, fontSize: 15, color: "var(--text-primary)", marginBottom: 6 }}>
                  Arrastra el PDF aquí o haz clic para seleccionar
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  Solo archivos PDF · Máximo 10 MB
                </div>
              </>
            )}
          </div>

          <input ref={fileRef} type="file" accept=".pdf" style={{ display: "none" }} onChange={onFileChange} />

          {errorMsg && (
            <div className="detalle-error" style={{ marginBottom: 16 }}>
              ⚠️ {errorMsg}
            </div>
          )}

          <button
            className="btn btn-primary"
            onClick={analizar}
            disabled={!archivo}
            style={{ width: "100%", justifyContent: "center", padding: "12px", fontSize: 14, opacity: archivo ? 1 : 0.5 }}
          >
            ✨ Analizar con IA
          </button>
        </div>
      )}

      {/* ---- PASO 2: Analizando ---- */}
      {paso === "analizando" && (
        <div className="loading-container" style={{ padding: "60px 24px" }}>
          <div className="spinner" />
          <div className="loading-text">Analizando factura con IA...</div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 8 }}>
            Extrayendo proveedor, consumo, importes y emisiones
          </div>
        </div>
      )}

      {/* ---- PASO 3: Revisar ---- */}
      {paso === "revisar" && datos && (
        <div style={{ maxWidth: 720 }}>
          <div style={{
            background: "var(--accent-soft)",
            border: "1px solid #bfdbfe",
            borderRadius: "var(--radius-md)",
            padding: "12px 16px",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
            color: "var(--accent)"
          }}>
            ✨ <strong>IA ha extraído los datos.</strong> Revisa y corrige si es necesario antes de guardar.
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
            <Campo label="Tipo de factura" value={datos.tipoFactura} onChange={v => cambiarDato("tipoFactura", v)} />
            <Campo label="Proveedor" value={datos.proveedor} onChange={v => cambiarDato("proveedor", v)} />
            <Campo label="NIF / CIF" value={datos.nif} onChange={v => cambiarDato("nif", v)} />
            <Campo label="Número de factura" value={datos.numeroFactura} onChange={v => cambiarDato("numeroFactura", v)} />
            <Campo label="Fecha factura" value={datos.fechaFactura} onChange={v => cambiarDato("fechaFactura", v)} type="date" />
            <Campo label="Período desde" value={datos.periodoDesde} onChange={v => cambiarDato("periodoDesde", v)} type="date" />
            <Campo label="Período hasta" value={datos.periodoHasta} onChange={v => cambiarDato("periodoHasta", v)} type="date" />
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 2 }}>
                <Campo label="Consumo" value={datos.consumo} onChange={v => cambiarDato("consumo", v)} type="number" />
              </div>
              <div style={{ flex: 1 }}>
                <Campo label="Unidad" value={datos.unidadConsumo} onChange={v => cambiarDato("unidadConsumo", v)} />
              </div>
            </div>
            <Campo label="Base imponible (€)" value={datos.baseImponible} onChange={v => cambiarDato("baseImponible", v)} type="number" />
            <Campo label="IVA (€)" value={datos.iva} onChange={v => cambiarDato("iva", v)} type="number" />
            <Campo label="Total (€)" value={datos.total} onChange={v => cambiarDato("total", v)} type="number" />
            <Campo label="Emisiones CO₂ (kg)" value={datos.emisionesCO2} onChange={v => cambiarDato("emisionesCO2", v)} type="number" />
          </div>

          <div style={{ marginBottom: 20 }}>
            <Campo label="Observaciones" value={datos.observaciones} onChange={v => cambiarDato("observaciones", v)} />
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button className="btn btn-secondary" onClick={resetear}>← Volver a subir</button>
            <button className="btn btn-secondary" onClick={guardar} style={{ gap: 8 }}>
              💾 Guardar
            </button>
            <button className="btn btn-primary" onClick={enviarBC} style={{ gap: 8 }}>
              🏭 Enviar a BC
            </button>
          </div>
        </div>
      )}

      {/* ---- PASO 4: Guardando ---- */}
      {paso === "guardando" && (
        <div className="loading-container" style={{ padding: "60px 24px" }}>
          <div className="spinner" />
          <div className="loading-text">Guardando factura...</div>
        </div>
      )}

      {/* ---- PASO 5: OK ---- */}
      {paso === "ok" && (
        <div className="empty-state">
          <div style={{ fontSize: 52 }}>✅</div>
          <div className="empty-title">Factura guardada correctamente</div>
          <div className="empty-desc">Los datos han sido extraídos y almacenados en la base de datos.</div>
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button className="btn btn-secondary" onClick={cargarHistorico}>Ver historial</button>
            <button className="btn btn-primary" onClick={resetear}>Cargar otra factura</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Campo({ label, value, onChange, type = "text" }) {
  return (
    <div className="form-group" style={{ marginBottom: 0 }}>
      <label className="form-label">{label}</label>
      <input
        className="form-control"
        type={type}
        value={value ?? ""}
        onChange={e => onChange(e.target.value === "" ? null : e.target.value)}
        step={type === "number" ? "0.01" : undefined}
      />
    </div>
  );
}