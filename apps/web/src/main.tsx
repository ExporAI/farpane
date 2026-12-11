import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { Toaster } from "@/components/ui/sonner";
import { AskProvider } from "@/components/ask";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AskProvider>
      <App />
    </AskProvider>
    <Toaster richColors position="bottom-right" />
  </StrictMode>,
);
