import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from 'virtual:pwa-register';
import App from "./App.tsx";
import "./index.css";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { PatientAuthProvider } from "./contexts/PatientAuthContext";
import { BrowserRouter } from "react-router-dom";

registerSW({
  immediate: true,
  onNeedRefresh() {
    // Show non-intrusive toast
    const update = confirm("Update available. Refresh?");
    if (update) window.location.reload();
  },
  onOfflineReady() {
    console.log("✅ PWA ready for offline use");
  },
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
