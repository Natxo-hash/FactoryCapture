import { PublicClientApplication, LogLevel } from "@azure/msal-browser";

// ─── CONFIGURACIÓN AZURE AD ──────────────────────────────────────────────────
// Reemplaza estos valores con los de tu App Registration en Azure Portal
export const msalConfig = {
  auth: {
    clientId: process.env.REACT_APP_AAD_CLIENT_ID,       // Client ID del App Registration del FRONTEND
    authority: `https://login.microsoftonline.com/${process.env.REACT_APP_AAD_TENANT_ID}`,
    redirectUri: window.location.origin,
    postLogoutRedirectUri: window.location.origin,
  },
  cache: {
    cacheLocation: "localStorage",    // Persiste entre recargas de tablet
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) return;
        if (process.env.NODE_ENV === "development") {
          switch (level) {
            case LogLevel.Error:   console.error(message); break;
            case LogLevel.Warning: console.warn(message);  break;
            case LogLevel.Info:    console.info(message);  break;
          }
        }
      },
    },
  },
};

// Scopes para llamar a la API backend
export const apiScopes = {
  scopes: [`api://${process.env.REACT_APP_AAD_BACKEND_CLIENT_ID}/Factory.ReadWrite`],
};

// Scopes básicos de login
export const loginRequest = {
  scopes: ["openid", "profile", "email", ...apiScopes.scopes],
};

export const msalInstance = new PublicClientApplication(msalConfig);
