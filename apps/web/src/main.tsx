import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { Toaster } from "@/components/ui/sonner";
import { AskProvider } from "@/components/ask";
import { LocaleProvider } from "@/lib/i18n";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LocaleProvider>
    <AskProvider>
      <App />
    </AskProvider>
    </LocaleProvider>
    <Toaster richColors position="bottom-right" />
  </StrictMode>,
);
