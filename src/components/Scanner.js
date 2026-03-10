import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";

/**
 * Componente de escáner de cámara para QR y códigos de barras.
 * Abre la cámara trasera del iPad y devuelve el resultado via onResult.
 */
export default function Scanner({ onResult, onClose }) {
  const videoRef    = useRef(null);
  const readerRef   = useRef(null);
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;
    let controls;

    async function startScan() {
      setScanning(true);
      try {
        // Obtener cámara trasera (ideal para tablets en fábrica)
        const devices = await BrowserMultiFormatReader.listVideoInputDevices();
        const backCamera = devices.find(d =>
          d.label.toLowerCase().includes("back") ||
          d.label.toLowerCase().includes("trasera") ||
          d.label.toLowerCase().includes("environment")
        ) || devices[devices.length - 1];

        if (!backCamera) {
          setError("No se encontró cámara en el dispositivo");
          return;
        }

        controls = await reader.decodeFromVideoDevice(
          backCamera.deviceId,
          videoRef.current,
          (result, err) => {
            if (result) {
              // Vibración háptica si disponible (tablets iPad Pro, Android)
              if (navigator.vibrate) navigator.vibrate(100);
              onResult(result.getText());
              controls?.stop();
            }
            if (err && err.name !== "NotFoundException") {
              console.warn("Scanner error:", err);
            }
          }
        );
      } catch (e) {
        setError(`Error al acceder a la cámara: ${e.message}`);
        setScanning(false);
      }
    }

    startScan();

    return () => {
      controls?.stop();
      readerRef.current = null;
    };
  }, [onResult]);

  return (
    <div style={styles.overlay}>
      <div style={styles.container}>
        <div style={styles.header}>
          <h3 style={styles.title}>Escanear código</h3>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {error ? (
          <div style={styles.errorBox}>
            <p>{error}</p>
            <button style={styles.retryBtn} onClick={() => setError(null)}>
              Reintentar
            </button>
          </div>
        ) : (
          <div style={styles.videoWrapper}>
            <video ref={videoRef} style={styles.video} autoPlay muted playsInline />
            <div style={styles.scanFrame}>
              <div style={styles.corner("topLeft")} />
              <div style={styles.corner("topRight")} />
              <div style={styles.corner("bottomLeft")} />
              <div style={styles.corner("bottomRight")} />
            </div>
            {!scanning && (
              <p style={styles.hint}>Iniciando cámara...</p>
            )}
          </div>
        )}

        <p style={styles.instruction}>
          Apunta la cámara al código QR o de barras
        </p>
      </div>
    </div>
  );
}

const CORNER = 20;
const styles = {
  overlay: {
    position: "fixed", inset: 0,
    background: "rgba(0,0,0,0.85)",
    zIndex: 9999, display: "flex",
    alignItems: "center", justifyContent: "center",
  },
  container: {
    background: "#1a1a2e", borderRadius: 16,
    padding: 20, width: "90%", maxWidth: 480,
    boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
  },
  header: {
    display: "flex", justifyContent: "space-between",
    alignItems: "center", marginBottom: 16,
  },
  title: { color: "#fff", margin: 0, fontSize: 18 },
  closeBtn: {
    background: "transparent", border: "none",
    color: "#aaa", fontSize: 22, cursor: "pointer",
    padding: "4px 8px",
  },
  videoWrapper: {
    position: "relative", borderRadius: 12,
    overflow: "hidden", background: "#000",
  },
  video: { width: "100%", display: "block", maxHeight: 320 },
  scanFrame: {
    position: "absolute", inset: 0,
    display: "grid",
    gridTemplate: "1fr 1fr / 1fr 1fr",
  },
  corner: (pos) => {
    const base = {
      width: CORNER, height: CORNER,
      borderColor: "#00E5FF", borderStyle: "solid",
      borderWidth: 0,
    };
    const corners = {
      topLeft:     { ...base, alignSelf: "start", justifySelf: "start", borderTopWidth: 3, borderLeftWidth: 3 },
      topRight:    { ...base, alignSelf: "start", justifySelf: "end",   borderTopWidth: 3, borderRightWidth: 3 },
      bottomLeft:  { ...base, alignSelf: "end",   justifySelf: "start", borderBottomWidth: 3, borderLeftWidth: 3 },
      bottomRight: { ...base, alignSelf: "end",   justifySelf: "end",   borderBottomWidth: 3, borderRightWidth: 3 },
    };
    return corners[pos];
  },
  hint: { position: "absolute", top: "50%", left: "50%",
    transform: "translate(-50%,-50%)", color: "#aaa", fontSize: 14 },
  errorBox: {
    background: "#2d1515", borderRadius: 8, padding: 20,
    textAlign: "center", color: "#ff6b6b",
  },
  retryBtn: {
    background: "#1565C0", color: "#fff", border: "none",
    borderRadius: 8, padding: "10px 24px", cursor: "pointer", marginTop: 10,
  },
  instruction: {
    color: "#888", textAlign: "center", fontSize: 13, marginTop: 12,
  },
};
