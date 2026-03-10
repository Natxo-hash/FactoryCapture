import { useState } from "react";
import { MsalProvider, AuthenticatedTemplate, UnauthenticatedTemplate, useMsal } from "@azure/msal-react";
import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import { msalInstance, loginRequest } from "./config/authConfig";
import SyncStatusBar from "./components/SyncStatusBar";
import ParteForm from "./components/ParteForm";
import PartesList from "./components/PartesList";
import OrdenesTablero from "./components/OrdenesTablero";
import "./App.css";
import PedidosWhatsApp from "./components/PedidosWhatsApp";


import CargarFacturas from "./components/CargarFacturas";
// ...

export default function App() {
  return (
    <MsalProvider instance={msalInstance}>
      <AuthenticatedTemplate><AppShell /></AuthenticatedTemplate>
      <UnauthenticatedTemplate><LoginScreen /></UnauthenticatedTemplate>
    </MsalProvider>
  );
}

function NavGroup({ icon, label, collapsed, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="nav-section">
      <div className="nav-group-toggle" onClick={() => setOpen(!open)}>
        <span className="nav-item-icon">{icon}</span>
        {!collapsed && <span style={{ flex: 1 }}>{label}</span>}
        {!collapsed && <span className={`nav-group-arrow ${open ? "open" : ""}`}>▾</span>}
      </div>
      {(open || collapsed) && children}
    </div>
  );
}

function NavSubGroup({ icon, label, collapsed, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <div
        className="nav-item nav-sub-item"
        style={{ cursor: "pointer", fontWeight: 500 }}
        onClick={() => setOpen(!open)}
      >
        <span className="nav-item-icon">{icon}</span>
        {!collapsed && <span style={{ flex: 1 }}>{label}</span>}
        {!collapsed && <span style={{ fontSize: 10, opacity: 0.5 }}>{open ? "▾" : "▸"}</span>}
      </div>
      {open && children}
    </div>
  );
}

function AppShell() {
  const { accounts } = useMsal();
  const user = accounts[0];
  const [collapsed, setCollapsed] = useState(false);

  const initials = user?.name
    ? user.name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase()
    : "U";

  return (
    <BrowserRouter>
      <div className="app-shell">
        {/* ---- SIDEBAR ---- */}
        <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
          {/* Brand */}
          <div className="sidebar-brand">
            <div className="brand-icon">FC</div>
            {!collapsed && <span className="brand-name">Factory Capture</span>}
            <button className="sidebar-toggle" onClick={() => setCollapsed(!collapsed)}>
              {collapsed ? "→" : "←"}
            </button>
          </div>

          {/* Nav */}
          <nav className="sidebar-nav">

            {/* ACCESO CLIENTES */}
            <NavGroup icon="👥" label="Acceso clientes" collapsed={collapsed}>
              <div className="nav-item nav-sub-item" style={{ opacity: 0.45, cursor: "default", paddingLeft: collapsed ? 16 : 44 }}>
                <span className="nav-item-icon">🧾</span>
                {!collapsed && <span className="nav-item-text">Facturas clientes</span>}
                {!collapsed && <span className="nav-badge">Pronto</span>}
              </div>
            </NavGroup>

            {/* ACCESO PROVEEDORES */}
            <NavGroup icon="🏭" label="Acceso proveedores" collapsed={collapsed}>
              <div className="nav-item nav-sub-item" style={{ opacity: 0.45, cursor: "default", paddingLeft: collapsed ? 16 : 44 }}>
                <span className="nav-item-icon">📄</span>
                {!collapsed && <span className="nav-item-text">Facturas proveedores</span>}
                {!collapsed && <span className="nav-badge">Pronto</span>}
              </div>
            </NavGroup>

            {/* FÁBRICA */}
            <NavGroup icon="⚙️" label="Fábrica" collapsed={collapsed} defaultOpen={true}>
              <NavSubGroup icon="📦" label="Órdenes de producción" collapsed={collapsed} defaultOpen={true}>
                <NavLink
                  to="/ordenes"
                  className={({ isActive }) => `nav-item nav-sub-item ${isActive ? "active" : ""}`}
                  style={{ paddingLeft: collapsed ? 16 : 56 }}
                >
                  <span className="nav-item-icon">🔵</span>
                  {!collapsed && <span className="nav-item-text">Órdenes pendientes</span>}
                </NavLink>
                <div className="nav-item nav-sub-item" style={{ opacity: 0.45, cursor: "default", paddingLeft: collapsed ? 16 : 56 }}>
                  <span className="nav-item-icon">📅</span>
                  {!collapsed && <span className="nav-item-text">Órdenes planificadas</span>}
                  {!collapsed && <span className="nav-badge">Pronto</span>}
                </div>
                <div className="nav-item nav-sub-item" style={{ opacity: 0.45, cursor: "default", paddingLeft: collapsed ? 16 : 56 }}>
                  <span className="nav-item-icon">🚀</span>
                  {!collapsed && <span className="nav-item-text">Órdenes lanzadas</span>}
                  {!collapsed && <span className="nav-badge">Pronto</span>}
                </div>
              </NavSubGroup>
            </NavGroup>

            {/* PARTES DE TRABAJO */}
            <NavGroup icon="📋" label="Partes de trabajo" collapsed={collapsed} defaultOpen={true}>
              <NavLink
                to="/partes"
                className={({ isActive }) => `nav-item nav-sub-item ${isActive ? "active" : ""}`}
                style={{ paddingLeft: collapsed ? 16 : 44 }}
              >
                <span className="nav-item-icon">🔍</span>
                {!collapsed && <span className="nav-item-text">Consultar parte</span>}
              </NavLink>
              <NavLink
                to="/nuevo"
                className={({ isActive }) => `nav-item nav-sub-item ${isActive ? "active" : ""}`}
                style={{ paddingLeft: collapsed ? 16 : 44 }}
              >
                <span className="nav-item-icon">＋</span>
                {!collapsed && <span className="nav-item-text">Nuevo parte</span>}
              </NavLink>
            </NavGroup>

            {/* SOSTENIBILIDAD */}
            <NavGroup icon="🌱" label="Sostenibilidad" collapsed={collapsed}>
              <NavLink
                to="/sostenibilidad"
                className={({ isActive }) => `nav-item nav-sub-item ${isActive ? "active" : ""}`}
                style={{ paddingLeft: collapsed ? 16 : 44 }}
              >
                <span className="nav-item-icon">📁</span>
                {!collapsed && <span className="nav-item-text">Cargar facturas</span>}
              </NavLink>
            </NavGroup>
            {/* PEDIDOS WHATSAPP */}
            <NavGroup icon="💬" label="Pedidos WhatsApp" collapsed={collapsed}>
              <NavLink
                to="/whatsapp"
                className={({ isActive }) => `nav-item nav-sub-item ${isActive ? "active" : ""}`}
                style={{ paddingLeft: collapsed ? 16 : 44 }}
              >
                <span className="nav-item-icon">📥</span>
                {!collapsed && <span className="nav-item-text">Gestión de pedidos</span>}
              </NavLink>
            </NavGroup>

          </nav>

          {/* Footer user */}
          <div className="sidebar-footer">
            <div className="sidebar-user">
              <div className="user-avatar">{initials}</div>
              {!collapsed && (
                <div className="user-info">
                  <div className="user-name">{user?.name?.split(" ")[0] ?? "Usuario"}</div>
                  <div className="user-role" style={{ cursor: "pointer" }} onClick={() => msalInstance.logoutRedirect({ account: user })}>
                    Cerrar sesion
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* ---- MAIN ---- */}
        <div className="main-content">
          <header className="top-header">
            <SyncStatusBar />
            <div className="header-spacer" />
            <div className="header-actions">
              <button className="header-btn" title="Notificaciones">🔔</button>
              <button className="header-btn" title="Configuracion">⚙️</button>
            </div>
          </header>

          <main className="page-content">
            <Routes>
              <Route path="/" element={<Navigate to="/ordenes" replace />} />
              <Route path="/ordenes" element={<OrdenesTablero />} />
              <Route path="/nuevo" element={<ParteForm />} />
              <Route path="/partes" element={<PartesList />} />
              <Route path="/sostenibilidad" element={<CargarFacturas />} />
              <Route path="/whatsapp" element={<PedidosWhatsApp />} />


            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}

function LoginScreen() {
  const { instance } = useMsal();
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "linear-gradient(135deg, #1e3a5f 0%, #2d5a8e 100%)"
    }}>
      <div style={{
        background: "white",
        borderRadius: 16,
        padding: "48px 40px",
        width: 360,
        textAlign: "center",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)"
      }}>
        <div style={{
          width: 56, height: 56, background: "#2563eb", borderRadius: 12,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 22, fontWeight: 700, color: "white", margin: "0 auto 20px",
          fontFamily: "'Plus Jakarta Sans', sans-serif"
        }}>FC</div>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginBottom: 8, fontFamily: "'Plus Jakarta Sans', sans-serif", letterSpacing: -0.5 }}>
          Factory Capture
        </h1>
        <p style={{ fontSize: 14, color: "#64748b", marginBottom: 32, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          Captura de datos de produccion
        </p>
        <button
          onClick={() => instance.loginRedirect(loginRequest)}
          style={{
            width: "100%", padding: "11px 20px", background: "#2563eb", color: "white",
            border: "none", borderRadius: 8, fontSize: 14, fontWeight: 600,
            fontFamily: "'Plus Jakarta Sans', sans-serif", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 10, transition: "background 150ms"
          }}
          onMouseOver={e => e.currentTarget.style.background = "#1d4ed8"}
          onMouseOut={e => e.currentTarget.style.background = "#2563eb"}
        >
          <MicrosoftIcon />
          Iniciar sesion con Microsoft 365
        </button>
        <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 20, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          Usa tu cuenta corporativa para acceder
        </p>
      </div>
    </div>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 21 21">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}