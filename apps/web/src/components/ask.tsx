import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from "@mui/material";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useT } from "@/lib/i18n";

interface AskOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  label?: string;
  initial?: string;
  placeholder?: string;
  password?: boolean;
}

interface AskContextValue {
  confirm: (options: AskOptions) => Promise<boolean>;
  prompt: (options: AskOptions) => Promise<string | null>;
}

const AskContext = createContext<AskContextValue>({
  confirm: async () => false,
  prompt: async () => null,
});

export function useAsk() {
  return useContext(AskContext);
}

export function AskProvider({ children }: { children: ReactNode }) {
  const { t } = useT();
  const [state, setState] = useState<{
    options: AskOptions;
    withInput: boolean;
    value: string;
  } | null>(null);
  const resolver = useRef<((value: never) => void) | null>(null);

  const open = useCallback(
    (options: AskOptions, withInput: boolean) =>
      new Promise<never>((resolve) => {
        resolver.current = resolve;
        setState({ options, withInput, value: options.initial ?? "" });
      }),
    [],
  );

  const close = (value: unknown) => {
    resolver.current?.(value as never);
    resolver.current = null;
    setState(null);
  };

  return (
    <AskContext.Provider
      value={{
        confirm: (options) => open(options, false) as Promise<boolean>,
        prompt: (options) => open(options, true) as Promise<string | null>,
      }}
    >
      {children}
      <Dialog open={state !== null} onClose={() => close(state?.withInput ? null : false)} fullWidth maxWidth="xs">
        {state && (
          <>
            <DialogTitle>{state.options.title}</DialogTitle>
            <DialogContent>
              {state.options.description && (
                <DialogContentText sx={{ mb: state.withInput ? 2 : 0 }}>
                  {state.options.description}
                </DialogContentText>
              )}
              {state.withInput && (
                <TextField
                  autoFocus
                  fullWidth
                  label={state.options.label}
                  placeholder={state.options.placeholder}
                  type={state.options.password ? "password" : "text"}
                  value={state.value}
                  onChange={(e) => setState({ ...state, value: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && close(state.value)}
                />
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => close(state.withInput ? null : false)}>
                {t.cancel}
              </Button>
              <Button
                variant="contained"
                color={state.options.destructive ? "error" : "primary"}
                onClick={() => close(state.withInput ? state.value : true)}
              >
                {state.options.confirmLabel ?? t.confirm}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </AskContext.Provider>
  );
}
