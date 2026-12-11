import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n";

interface AskRequest {
  title: string;
  description?: string;
  confirmLabel: string;
  destructive?: boolean;
  prompt?: { label: string; placeholder?: string; initial?: string; password?: boolean };
  resolve: (value: string | null) => void;
}

interface AskApi {
  confirm: (options: {
    title: string;
    description?: string;
    confirmLabel?: string;
    destructive?: boolean;
  }) => Promise<boolean>;
  prompt: (options: {
    title: string;
    description?: string;
    label: string;
    placeholder?: string;
    initial?: string;
    password?: boolean;
    confirmLabel?: string;
  }) => Promise<string | null>;
}

const AskContext = createContext<AskApi | null>(null);

export function useAsk(): AskApi {
  const api = useContext(AskContext);
  if (!api) throw new Error("useAsk outside AskProvider");
  return api;
}

/** Human-friendly replacement for window.confirm / window.prompt. */
export function AskProvider({ children }: { children: ReactNode }) {
  const { t } = useT();
  const [request, setRequest] = useState<AskRequest | null>(null);
  const [value, setValue] = useState("");
  const requestRef = useRef<AskRequest | null>(null);

  const open = useCallback((req: Omit<AskRequest, "resolve">) => {
    return new Promise<string | null>((resolve) => {
      const full = { ...req, resolve };
      requestRef.current = full;
      setValue(req.prompt?.initial ?? "");
      setRequest(full);
    });
  }, []);

  const api: AskApi = {
    confirm: async (options) =>
      (await open({
        title: options.title,
        description: options.description,
        confirmLabel: options.confirmLabel ?? "确定",
        destructive: options.destructive,
      })) !== null,
    prompt: (options) =>
      open({
        title: options.title,
        description: options.description,
        confirmLabel: options.confirmLabel ?? "确定",
        prompt: {
          label: options.label,
          placeholder: options.placeholder,
          initial: options.initial,
          password: options.password,
        },
      }),
  };

  function close(result: string | null) {
    requestRef.current?.resolve(result);
    requestRef.current = null;
    setRequest(null);
  }

  return (
    <AskContext.Provider value={api}>
      {children}
      <Dialog open={request !== null} onOpenChange={(v) => !v && close(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{request?.title}</DialogTitle>
            {request?.description && (
              <DialogDescription>{request.description}</DialogDescription>
            )}
          </DialogHeader>
          {request?.prompt && (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                close(value);
              }}
            >
              <Label htmlFor="ask-input">{request.prompt.label}</Label>
              <Input
                id="ask-input"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={request.prompt.placeholder}
                type={request.prompt.password ? "password" : "text"}
                autoFocus
              />
            </form>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => close(null)}>
              {t.cancel}
            </Button>
            <Button
              variant={request?.destructive ? "destructive" : "default"}
              onClick={() => close(request?.prompt ? value : "")}
            >
              {request?.confirmLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AskContext.Provider>
  );
}
