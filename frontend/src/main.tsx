import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from 'virtual:pwa-register';
import App from "./App.tsx";
import "./index.css";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { PatientAuthProvider } from "./contexts/PatientAuthContext";
import { BrowserRouter } from "react-router-dom";

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    updateSW(true); // Activate new SW only
  },
  onOfflineReady() {
    console.log("✅ PWA ready for offline use");
  },
});

// Reload only when controller actually changes
navigator.serviceWorker?.addEventListener("controllerchange", () => {
  window.location.reload();
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PatientAuthProvider>
          <ThemeProvider>
            <App />
          </ThemeProvider>
        </PatientAuthProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
