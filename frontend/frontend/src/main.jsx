import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Handle Google OAuth callback for HashRouter
if (window.location.pathname === '/auth/google/callback') {
  const params = window.location.search
  window.location.replace(`/#/auth/google/callback${params}`)
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
