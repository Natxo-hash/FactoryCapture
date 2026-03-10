import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import Scanner from "./Scanner";
import { crearParte, obtenerMaquinas } from "../services/apiService";
import { getCentrosTrabajoBC } from "../services/bcService";

const TURNOS = [
  { value: 1, label: "🌅 Mañana (06:00 – 14:00)" },
  { value: 2, label: "🌆 Tarde  (14:00 – 22:00)" },
  { value: 3, label: "🌙 Noche  (22:00 – 06:00)" },
];

export default function ParteForm({ onSuccess }) {
  const [maquinas, setMaquinas]       = useState([]);
  const [scanTarget, setScanTarget]   = useState(null); // "orden" | "lote"
  const [guardando, setGuardando]     = useState(false);
  const [resultado, setResultado]     = useState(null); // { ok, offline }

  const {
    register, handleSubmit, setValue, reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      turno: turnoActual(),
      horaInicio: horaActual(),
      horaFin: "",
    },
  });

  useEffect(() => {
  getCentrosTrabajoBC()
    .then(data => setMaquinas(data.map(c => ({
      id: c.codigo,
      codigo: c.codigo,
      descripcion: c.nombre,
      centroTrabajo: c.grupo ?? "",
    }))))
    .catch(() => {
      obtenerMaquinas().then(setMaquinas);
    });
}, []);

  // ─── ESCÁNER ──────────────────────────────────────────────────────────────
  function handleScanResult(text) {
    setValue(scanTarget, text.trim());
    setScanTarget(null);
  }

  // ─── SUBMIT ──────────────────────────────────────────────────────────────
  async function onSubmit(data) {
    setGuardando(true);
    setResultado(null);
    try {
      const res = await crearParte({
        ordenFabricacion:  data.ordenFabricacion,
        maquina:           data.maquina,
        turno:             parseInt(data.turno),
        cantidadProducida: parseInt(data.cantidadProducida),
        horaInicio:        new Date(`${today()}T${data.horaInicio}`).toISOString(),
        horaFin:           new Date(`${today()}T${data.horaFin}`).toISOString(),
        loteNumeroSerie:   data.loteNumeroSerie || null,
        observaciones:     data.observaciones   || null,
      });

      setResultado({ ok: true, offline: res.offline });
      reset({ turno: turnoActual(), horaInicio: horaActual(), horaFin: "" });
      onSuccess?.(res);
    } catch (e) {
      setResultado({ ok: false, error: e.message });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div style={styles.wrapper}>
      <h2 style={styles.title}>Nuevo parte de producción</h2>

      {/* Feedback resultado */}
      {resultado && (
        <div style={resultado.ok ? styles.alertOk : styles.alertError}>
          {resultado.ok
            ? resultado.offline
              ? "✓ Guardado localmente. Se enviará al recuperar conexión."
              : "✓ Parte registrado correctamente."
            : `✗ Error: ${resultado.error}`
          }
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>

        {/* Orden de fabricación */}
        <Field label="Orden de fabricación *" error={errors.ordenFabricacion}>
          <div style={styles.inputRow}>
            <input
              style={styles.input}
              placeholder="Ej: OF-2024-00123"
              {...register("ordenFabricacion", {
                required: "Campo obligatorio",
                maxLength: { value: 50, message: "Máx. 50 caracteres" },
              })}
            />
            <button type="button" style={styles.scanBtn}
              onClick={() => setScanTarget("ordenFabricacion")}>
              📷
            </button>
          </div>
        </Field>

        {/* Máquina */}
        <Field label="Máquina / Centro de trabajo *" error={errors.maquina}>
          <select style={styles.input}
            {...register("maquina", { required: "Selecciona una máquina" })}>
            <option value="">-- Seleccionar --</option>
            {/* Agrupar por centro de trabajo */}
            {Object.entries(groupBy(maquinas, "centroTrabajo")).map(([centro, mqs]) => (
              <optgroup key={centro} label={centro || "Sin asignar"}>
                {mqs.map(m => (
                  <option key={m.id} value={m.codigo}>
                    {m.codigo} – {m.descripcion}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>

        {/* Turno */}
        <Field label="Turno *" error={errors.turno}>
          <div style={styles.turnos}>
            {TURNOS.map(t => (
              <label key={t.value} style={styles.turnoLabel}>
                <input type="radio" value={t.value}
                  {...register("turno", { required: true })} />
                {t.label}
              </label>
            ))}
          </div>
        </Field>

        {/* Horas */}
        <div style={styles.row2}>
          <Field label="Hora inicio *" error={errors.horaInicio}>
            <input type="time" style={styles.input}
              {...register("horaInicio", { required: "Obligatorio" })} />
          </Field>
          <Field label="Hora fin *" error={errors.horaFin}>
            <input type="time" style={styles.input}
              {...register("horaFin", { required: "Obligatorio" })} />
          </Field>
        </div>

        {/* Cantidad */}
        <Field label="Cantidad producida *" error={errors.cantidadProducida}>
          <input type="number" min="0" max="999999" style={styles.input}
            placeholder="0"
            {...register("cantidadProducida", {
              required: "Campo obligatorio",
              min: { value: 0, message: "No puede ser negativo" },
              valueAsNumber: true,
            })} />
        </Field>

        {/* Lote */}
        <Field label="Lote / Número de serie" error={errors.loteNumeroSerie}>
          <div style={styles.inputRow}>
            <input style={styles.input}
              placeholder="Ej: LOTE-2024-001"
              {...register("loteNumeroSerie", {
                maxLength: { value: 100, message: "Máx. 100 caracteres" },
              })} />
            <button type="button" style={styles.scanBtn}
              onClick={() => setScanTarget("loteNumeroSerie")}>
              📷
            </button>
          </div>
        </Field>

        {/* Observaciones */}
        <Field label="Observaciones">
          <textarea rows={3} style={{ ...styles.input, resize: "vertical" }}
            placeholder="Incidencias, notas del turno..."
            {...register("observaciones", {
              maxLength: { value: 1000, message: "Máx. 1000 caracteres" },
            })} />
        </Field>

        <button type="submit" style={styles.submitBtn} disabled={guardando}>
          {guardando ? "Guardando..." : "✓ Registrar parte"}
        </button>
      </form>

      {/* Scanner modal */}
      {scanTarget && (
        <Scanner
          onResult={handleScanResult}
          onClose={() => setScanTarget(null)}
        />
      )}
    </div>
  );
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function Field({ label, error, children }) {
  return (
    <div style={styles.field}>
      <label style={styles.label}>{label}</label>
      {children}
      {error && <span style={styles.errorText}>{error.message}</span>}
    </div>
  );
}

function turnoActual() {
  const h = new Date().getHours();
  if (h >= 6 && h < 14) return 1;
  if (h >= 14 && h < 22) return 2;
  return 3;
}

function horaActual() {
  return new Date().toTimeString().slice(0, 5);
}

function today() {
  return new Date().toISOString().split("T")[0];
}

function groupBy(arr, key) {
  return arr.reduce((acc, item) => {
    const g = item[key] || "";
    (acc[g] = acc[g] || []).push(item);
    return acc;
  }, {});
}

// ─── ESTILOS ──────────────────────────────────────────────────────────────────
const styles = {
  wrapper: { maxWidth: 600, margin: "0 auto", padding: "0 0 40px" },
  title:   { fontSize: 20, fontWeight: 700, color: "#1565C0", marginBottom: 20 },
  field:   { marginBottom: 18 },
  label:   { display: "block", fontSize: 13, fontWeight: 600, color: "#444", marginBottom: 5 },
  input: {
    width: "100%", boxSizing: "border-box",
    padding: "12px 14px", fontSize: 16,
    border: "2px solid #e0e0e0", borderRadius: 8,
    background: "#fafafa", outline: "none",
    appearance: "none",
  },
  inputRow:    { display: "flex", gap: 8 },
  scanBtn: {
    flexShrink: 0, width: 48, height: 48,
    background: "#1565C0", color: "#fff",
    border: "none", borderRadius: 8,
    fontSize: 20, cursor: "pointer",
  },
  row2:    { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  turnos:  { display: "flex", flexDirection: "column", gap: 8 },
  turnoLabel: {
    display: "flex", alignItems: "center", gap: 10,
    padding: "10px 14px", border: "2px solid #e0e0e0",
    borderRadius: 8, cursor: "pointer", fontSize: 15,
  },
  errorText:  { color: "#c62828", fontSize: 12, marginTop: 4, display: "block" },
  submitBtn: {
    width: "100%", padding: "16px",
    background: "#1565C0", color: "#fff",
    border: "none", borderRadius: 10,
    fontSize: 17, fontWeight: 700,
    cursor: "pointer", marginTop: 8,
  },
  alertOk: {
    background: "#e8f5e9", color: "#2e7d32",
    padding: "12px 16px", borderRadius: 8,
    border: "1px solid #a5d6a7", marginBottom: 16, fontSize: 14,
  },
  alertError: {
    background: "#ffebee", color: "#c62828",
    padding: "12px 16px", borderRadius: 8,
    border: "1px solid #ef9a9a", marginBottom: 16, fontSize: 14,
  },
};
