import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/navigation.css";
import "./styles/auth.css";
import "./styles/home.css";
import "./styles/assistente.css";
import "./styles/ficha.css";
import "./styles/permissoes.css";
import "./styles/sistema.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
