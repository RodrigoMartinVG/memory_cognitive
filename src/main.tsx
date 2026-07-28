import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@mantine/core/styles.css";
import "katex/dist/katex.min.css";
import "./styles.css";
import { ThemeRoot } from "./ui/ThemeRoot.tsx";
import { App } from "./App.tsx";

const container = document.getElementById("root");
if (!container) throw new Error("No se encontró el elemento #root.");

createRoot(container).render(
  <StrictMode>
    <ThemeRoot>
      <App />
    </ThemeRoot>
  </StrictMode>,
);
