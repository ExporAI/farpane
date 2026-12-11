import {
  Bot,
  Camera,
  CircleStop,
  Copy,
  Eye,
  Globe,
  HardDrive,
  History,
  Loader2,
  LogOut,
  MonitorPlay,
  Moon,
  MoreHorizontal,
  Play,
  Plus,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  CircleHelp,
  LayoutGrid,
  Rows3,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { type Profile, type User, api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAsk } from "@/components/ask";
import { useT } from "@/lib/i18n";
import { Languages } from "lucide-react";

function useTheme() {
  const [dark, setDark] = useState(
    () => localStorage.getItem("farpane-theme") !== "light",
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("farpane-theme", dark ? "dark" : "light");
  }, [dark]);
  return { dark, toggle: () => setDark((v) => !v) };
}

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const theme = useTheme();

  useEffect(() => {
    api
      .me()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  if (user === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (user === null) {
    return <Login onDone={() => api.me().then((d) => setUser(d.user))} />;
  }
  return (
    <Console
      user={user}
      dark={theme.dark}
      onToggleTheme={theme.toggle}
      onLogout={async () => {
        await api.logout().catch(() => undefined);
        setUser(null);
      }}
    />
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const { t, locale, setLocale } = useT();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.login(username, password);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loginFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_45%,rgba(56,189,248,0.14),transparent_70%)]" />
      <button
        onClick={() => setLocale(locale === "zh-CN" ? "en" : "zh-CN")}
        className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <Languages className="size-4" /> {locale === "zh-CN" ? "EN" : "中文"}
      </button>
      <Card className="relative w-full max-w-sm rounded-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]">
        <CardContent className="space-y-6 pt-8">
          <div className="space-y-1 text-center">
            <div className="text-3xl font-bold tracking-tight">
              far<span className="text-primary">pane</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {t.tagline}
            </p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">{t.username}</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t.password}</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder={t.passwordPlaceholder}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? t.hidePassword : t.showPassword}
                >
                  <Eye className="size-4" />
                </button>
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              {t.login}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function Console({
  user,
  dark,
  onToggleTheme,
  onLogout,
}: {
  user: User;
  dark: boolean;
  onToggleTheme: () => void;
  onLogout: () => void;
}) {
  const { t, locale, setLocale } = useT();
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setViewState] = useState<"list" | "grid">(() =>
    localStorage.getItem("farpane-view") === "list" ? "list" : "grid",
  );
  const setView = (next: "list" | "grid") => {
    localStorage.setItem("farpane-view", next);
    setViewState(next);
  };
  const [selected, setSelected] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);
  const [page, setPage] = useState<"browsers" | "users">("browsers");
  const [helping, setHelping] = useState(false);
  const restoreRef = useRef<HTMLInputElement>(null);
  const canOperate = user.role !== "viewer";
  const isAdmin = user.role === "admin";

  const refresh = useCallback(async () => {
    try {
      const data = await api.profiles();
      setProfiles(data.profiles);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.loadFailed);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), 15000);
    return () => clearInterval(timer);
  }, [refresh]);

  const visible = (profiles ?? []).filter((p) => {
    const needle = filter.toLowerCase();
    const matchesText =
      p.name.toLowerCase().includes(needle) ||
      p.timezone.toLowerCase().includes(needle) ||
      (p.tags ?? []).some((t) => t.toLowerCase().includes(needle));
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "automation" && p.controller === "automation") ||
      (statusFilter === "idle" && p.running && p.controller === "idle") ||
      (statusFilter === "stopped" && !p.running);
    return matchesText && matchesStatus;
  });
  const running = (profiles ?? []).filter((p) => p.running).length;

  const ask = useAsk();
  async function backup() {
    const password = await ask.prompt({
      title: t.backupTitle,
      description: t.backupBody,
      label: t.backupPassword,
      password: true,
      confirmLabel: t.downloadBackup,
    });
    if (password === null) return;
    try {
      const res = await fetch("/api/backup", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `farpane-backup-${new Date().toISOString().slice(0, 10)}.tar.gz${password ? ".enc" : ""}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t.backupDone);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.backupFailed);
    }
  }

  async function restore(file: File) {
    const password =
      (await ask.prompt({
        title: t.restoreTitle,
        description: t.restoreBody,
        label: t.restorePassword,
        password: true,
        confirmLabel: t.startRestore,
      })) ?? "";
    try {
      const data = await api.restore(file, password);
      toast.success(
        t.restoreDone((data.restored ?? []).join(", "), (data.skipped ?? []).join(", ")),
      );
      void refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.restoreFailed);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-border bg-card/40 md:flex">
        <div className="px-5 py-5 text-xl font-bold tracking-tight">
          far<span className="text-primary">pane</span>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          <button
            onClick={() => setPage("browsers")}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
              page === "browsers"
                ? "bg-primary/12 font-medium text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <MonitorPlay className="size-4" /> {t.browsers}
            <span className="ml-auto text-xs text-muted-foreground">
              {profiles?.length ?? ""}
            </span>
          </button>
          {isAdmin && (
            <button
              onClick={() => setPage("users")}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                page === "users"
                  ? "bg-primary/12 font-medium text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <Users className="size-4" /> {t.users}
            </button>
          )}
          {isAdmin && (
            <>
              <button
                onClick={backup}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <HardDrive className="size-4" /> {t.backup}
              </button>
              <button
                onClick={() => restoreRef.current?.click()}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <History className="size-4" /> {t.restore}
              </button>
              <input
                ref={restoreRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void restore(file);
                  e.target.value = "";
                }}
              />
            </>
          )}
          <button
            onClick={() => setHelping(true)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <CircleHelp className="size-4" /> {t.help}
          </button>
        </nav>
        <div className="space-y-3 border-t border-border px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setLocale(locale === "zh-CN" ? "en" : "zh-CN")}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <Languages className="size-3.5" />
              {locale === "zh-CN" ? "EN" : "中文"}
            </button>
            <Button variant="ghost" size="icon" className="size-8" onClick={onToggleTheme}>
              {dark ? <Sun /> : <Moon />}
            </Button>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
              {user.username.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 truncate">
              {user.username}
              <span className="block text-xs text-muted-foreground">{user.role}</span>
            </span>
            <Button variant="ghost" size="icon" className="size-8" title={t.logout} onClick={onLogout}>
              <LogOut />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6">
        {page === "users" && isAdmin ? (
          <UsersPage profiles={profiles ?? []} />
        ) : (
          <>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="mr-1 md:hidden text-lg font-bold">
            far<span className="text-primary">pane</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight">{t.browsers}</h1>
          <span className="text-sm text-muted-foreground">
            {profiles ? t.summary(profiles.length, running) : "…"}
          </span>
          <Input
            placeholder={t.searchPlaceholder}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="ml-auto w-64 bg-card"
          />
          <div className="flex rounded-lg border border-border p-0.5">
            {[
              ["all", t.all],
              ["automation", t.aiWorking],
              ["idle", t.idle],
              ["stopped", t.stopped],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setStatusFilter(value)}
                className={cn(
                  "rounded-md px-3 py-1 text-sm transition-colors",
                  statusFilter === value
                    ? "bg-accent font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg border border-border p-0.5">
            <button
              title={t.listView}
              onClick={() => setView("list")}
              className={cn(
                "rounded-md p-1.5",
                view === "list" ? "bg-accent text-foreground" : "text-muted-foreground",
              )}
            >
              <Rows3 className="size-4" />
            </button>
            <button
              title={t.gridView}
              onClick={() => setView("grid")}
              className={cn(
                "rounded-md p-1.5",
                view === "grid" ? "bg-accent text-foreground" : "text-muted-foreground",
              )}
            >
              <LayoutGrid className="size-4" />
            </button>
          </div>
          <Button variant="ghost" size="icon" title={t.refresh} onClick={() => void refresh()}>
            <RefreshCw />
          </Button>
          {canOperate && (
            <>
              <Button variant="outline" size="sm" onClick={() => api.batch("start").then(refresh).catch((e) => toast.error(e.message))}>
                <Play /> {t.startAll}
              </Button>
              <Button variant="outline" size="sm" onClick={() => api.batch("stop").then(refresh).catch((e) => toast.error(e.message))}>
                <CircleStop /> {t.stopAll}
              </Button>
              <Button size="sm" onClick={() => setCreating(true)}>
                <Plus /> {t.newBrowser}
              </Button>
            </>
          )}
        </div>

        {profiles === null ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <Card>
            <CardContent className="mx-auto max-w-lg space-y-4 py-14 text-center">
              <MonitorPlay className="mx-auto size-12 text-primary/60" />
              <div className="space-y-1">
                <p className="text-lg font-semibold">{t.emptyTitle}</p>
                <p className="text-sm text-muted-foreground">{t.emptyBody}</p>
              </div>
              {canOperate && (
                <Button onClick={() => setCreating(true)}>
                  <Plus /> {t.createFirst}
                </Button>
              )}
              <p className="text-xs text-muted-foreground">{t.emptyHint}</p>
            </CardContent>
          </Card>
        ) : view === "grid" ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((profile) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                canOperate={canOperate}
                onChanged={refresh}
                onSelect={() => setSelected(profile)}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card/40">
            {visible.map((profile, index) => (
              <ProfileRow
                key={profile.id}
                profile={profile}
                canOperate={canOperate}
                onChanged={refresh}
                onSelect={() => setSelected(profile)}
                last={index === visible.length - 1}
              />
            ))}
          </div>
        )}
          </>
        )}
      </main>

      {selected && (
        <DetailDrawer
          profile={profiles?.find((p) => p.id === selected.id) ?? selected}
          canOperate={canOperate}
          onChanged={refresh}
          onClose={() => setSelected(null)}
        />
      )}

      <CreateDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={refresh}
      />
      <Dialog open={helping} onOpenChange={setHelping}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t.helpTitle}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm leading-relaxed">
            {t.helpBody.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatusPill({
  dotClass,
  className,
  children,
}: {
  dotClass: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium backdrop-blur-md",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", dotClass)} />
      {children}
    </span>
  );
}

function ControllerBadge({ profile }: { profile: Profile }) {
  const { t } = useT();
  if (!profile.running) {
    return (
      <StatusPill dotClass="bg-zinc-400" className="bg-black/55 text-zinc-200">
        {t.stopped}
      </StatusPill>
    );
  }
  if (profile.controller === "human") {
    return (
      <StatusPill
        dotClass="bg-amber-400"
        className="bg-amber-500/20 text-amber-300"
      >
        {t.humanControl}{profile.leaseHolder ? ` · ${profile.leaseHolder}` : ""}
      </StatusPill>
    );
  }
  if (profile.controller === "automation") {
    return (
      <StatusPill
        dotClass="animate-pulse bg-emerald-400"
        className="bg-emerald-500/20 text-emerald-300"
      >
        {t.aiWorking}
      </StatusPill>
    );
  }
  return (
    <StatusPill dotClass="bg-sky-400" className="bg-black/55 text-zinc-200">
      {t.idle}
    </StatusPill>
  );
}

function ProfileCard({
  profile,
  canOperate,
  onChanged,
  onSelect,
}: {
  profile: Profile;
  canOperate: boolean;
  onChanged: () => Promise<void>;
  onSelect?: () => void;
}) {
  const [busy, setBusy] = useState("");
  const [logs, setLogs] = useState<string | null>(null);
  const [checks, setChecks] = useState<
    { name: string; status: string; detail: string }[] | null
  >(null);
  const [snapshots, setSnapshots] = useState<
    { name: string; size: number; createdAt: string }[] | null
  >(null);
  const [thumbKey, setThumbKey] = useState(0);
  const ask = useAsk();
  const { t } = useT();

  useEffect(() => {
    const timer = setInterval(() => setThumbKey((v) => v + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  async function run(label: string, fn: () => Promise<unknown>) {
    setBusy(label);
    try {
      await fn();
      await onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.actionFailed);
    } finally {
      setBusy("");
    }
  }

  async function openTakeover(mode: "watch" | "control") {
    try {
      const data = await api.takeoverUrl(profile.id, mode);
      window.open(data.url, "_blank");
      if (mode === "control") {
        toast.info(t.takeoverToast);
        await onChanged();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.actionFailed);
    }
  }

  return (
    <Card className="overflow-hidden p-3 pb-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_16px_40px_-16px_rgba(0,0,0,0.7)]">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
        {profile.running ? (
          <img
            src={`/api/profiles/${profile.id}/screenshot?t=${thumbKey}`}
            alt={profile.name}
            className="size-full object-cover object-top"
            onError={(e) => {
              (e.target as HTMLImageElement).style.visibility = "hidden";
            }}
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-muted to-background text-muted-foreground">
            <span className="flex size-14 items-center justify-center rounded-full bg-black/40 backdrop-blur-md">
              <Play className="ml-0.5 size-6 text-zinc-100" />
            </span>
          </div>
        )}
        <div className="absolute inset-x-3 top-3 flex gap-1.5">
          <ControllerBadge profile={profile} />
          {profile.viewers > 0 && (
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-zinc-100 backdrop-blur-md">
              <Eye className="size-3.5" /> {t.watching(profile.viewers)}
            </span>
          )}
        </div>
      </div>
      <CardContent className="space-y-3 px-1 pt-4 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <button onClick={onSelect} className="truncate text-left font-semibold hover:text-primary">{profile.name}</button>
            <div className="truncate text-xs text-muted-foreground">
              {profile.timezone} · {profile.lang}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {profile.proxy ? `${t.viaProxy} ${profile.proxy}` : t.direct}
              {profile.running && !profile.cdpReady ? ` · ${t.starting}` : ""}
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8 shrink-0">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() =>
                  navigator.clipboard
                    .writeText(
                      `${location.origin}/cdp/${profile.id}`,
                    )
                    .then(() => toast.success(t.copiedCdp))
                }
              >
                <Copy /> {t.copyCdp}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canOperate}
                onClick={() =>
                  run("calibrate", async () => {
                    const data = (await api.action(
                      profile.id,
                      "calibrate",
                    )) as unknown as { changed: boolean };
                    toast.success(data.changed ? t.calibrated : t.alreadyCalibrated);
                  })
                }
              >
                <Globe /> {t.calibrate}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canOperate}
                onClick={() =>
                  run("clone", async () => {
                    const name = await ask.prompt({
                      title: t.cloneTitle,
                      description:
                        t.cloneBody,
                      label: t.cloneName,
                      initial: `${profile.name}-copy`,
                      confirmLabel: t.clone,
                    });
                    if (!name) return;
                    await api.action(profile.id, "clone", { name });
                    toast.success(t.cloneDone);
                  })
                }
              >
                <Copy /> {t.clone}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  const data = await api.snapshots(profile.id);
                  setSnapshots(data.snapshots);
                }}
              >
                <History /> {t.snapshots}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!profile.running}
                onClick={async () => {
                  const data = await api.selfcheck(profile.id);
                  setChecks(data.checks);
                }}
              >
                <ShieldCheck /> {t.selfcheck}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  const data = await api.disk(profile.id);
                  if (
                    await ask.confirm({
                      title: t.diskTitle,
                      description: t.diskBody(data.totalMb, data.cacheMb),
                      confirmLabel: t.clean,
                    })
                  ) {
                    await api.action(profile.id, "clean-cache");
                    toast.success(t.cacheCleaned);
                  }
                }}
              >
                <HardDrive /> {t.disk}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  const data = await api.logs(profile.id);
                  setLogs(data.logs);
                }}
              >
                <ScrollText /> {t.logs}
              </DropdownMenuItem>
              {profile.controller === "human" && (
                <DropdownMenuItem
                  onClick={() =>
                    run("lease", () =>
                      api.action(profile.id, "lease", { action: "release" }),
                    )
                  }
                >
                  {t.releaseControl}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={!canOperate}
                onClick={async () => {
                  if (
                    await ask.confirm({
                      title: t.deleteTitle(profile.name),
                      description:
                        t.deleteBody,
                      confirmLabel: t.confirmDelete,
                      destructive: true,
                    })
                  ) {
                    void run("delete", () => api.deleteProfile(profile.id));
                  }
                }}
              >
                <Trash2 /> {t.delete}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {(profile.tags ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1">
            {profile.tags!.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        <Separator />
        <div className="flex flex-wrap gap-2">
          {profile.running ? (
            <>
              <Button className="flex-1" onClick={() => openTakeover("watch")}>
                <Eye /> {t.watch}
              </Button>
              <Button
                className="flex-1"
                variant="outline"
                disabled={!canOperate}
                onClick={() => openTakeover("control")}
              >
                {t.takeover}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={!canOperate || busy !== ""}
                onClick={() => run("stop", () => api.action(profile.id, "stop"))}
              >
                {busy === "stop" && <Loader2 className="animate-spin" />}
                {t.stop}
              </Button>
            </>
          ) : (
            <Button
              className="flex-1"
              variant="secondary"
              disabled={!canOperate || busy !== ""}
              onClick={() => run("start", () => api.action(profile.id, "start"))}
            >
              {busy === "start" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Play />
              )}
              {t.start}
            </Button>
          )}
          {profile.running && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setThumbKey((v) => v + 1)}
            >
              <Camera /> {t.screenshot}
            </Button>
          )}
        </div>
      </CardContent>

      <Dialog open={logs !== null} onOpenChange={() => setLogs(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t.logsOf(profile.name)}</DialogTitle>
          </DialogHeader>
          <pre className="max-h-[60vh] overflow-auto rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">
            {logs}
          </pre>
        </DialogContent>
      </Dialog>

      <Dialog open={checks !== null} onOpenChange={() => setChecks(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.selfcheckOf(profile.name)}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {(checks ?? []).map((check) => (
              <div
                key={check.name}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="font-medium">{check.name}</span>
                <span className="truncate text-muted-foreground">
                  {check.detail}
                </span>
                <Badge
                  className={cn(
                    check.status === "pass" &&
                      "bg-emerald-600 text-white hover:bg-emerald-600",
                    check.status === "fail" &&
                      "bg-destructive text-white hover:bg-destructive",
                  )}
                  variant={check.status === "warn" ? "secondary" : "default"}
                >
                  {check.status}
                </Badge>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={snapshots !== null}
        onOpenChange={() => setSnapshots(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.snapshotOf(profile.name)}</DialogTitle>
            <DialogDescription>
              {t.snapshotBody}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {(snapshots ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">{t.noSnapshots}</p>
            )}
            {(snapshots ?? []).map((snapshot) => (
              <div
                key={snapshot.name}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span className="truncate">{snapshot.name}</span>
                <span className="shrink-0 text-muted-foreground">
                  {(snapshot.size / 1024 / 1024).toFixed(1)}MB
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canOperate}
                  onClick={async () => {
                    if (
                      await ask.confirm({
                        title: t.rollbackTitle,
                        description:
                          t.rollbackBody,
                        confirmLabel: t.rollback,
                      })
                    ) {
                      await api.restoreSnapshot(profile.id, snapshot.name);
                      toast.success(t.rolledBack);
                      setSnapshots(null);
                      await onChanged();
                    }
                  }}
                >
                  {t.rollback}
                </Button>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              disabled={!canOperate}
              onClick={async () => {
                const label = await ask.prompt({
                  title: t.snapshotTitle,
                  description: t.snapshotBody,
                  label: t.snapshotLabel,
                  initial: "manual",
                  confirmLabel: t.saveSnapshot,
                });
                if (label === null) return;
                await api.createSnapshot(profile.id, label);
                const data = await api.snapshots(profile.id);
                setSnapshots(data.snapshots);
                toast.success(t.snapshotDone);
              }}
            >
              <Camera /> {t.newSnapshot}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function ProfileRow({
  profile,
  canOperate,
  onChanged,
  onSelect,
  last,
}: {
  profile: Profile;
  canOperate: boolean;
  onChanged: () => Promise<void>;
  onSelect: () => void;
  last: boolean;
}) {
  const { t } = useT();
  const [thumbKey, setThumbKey] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setThumbKey((v) => v + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  async function openTakeover(mode: "watch" | "control") {
    try {
      const data = await api.takeoverUrl(profile.id, mode);
      window.open(data.url, "_blank");
      if (mode === "control") {
        toast.info(t.takeoverToast);
        await onChanged();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.actionFailed);
    }
  }

  return (
    <div
      className={cn(
        "flex items-center gap-4 px-4 py-3 transition-colors hover:bg-accent/40",
        !last && "border-b border-border",
      )}
    >
      <button onClick={onSelect} className="relative shrink-0">
        <span className="block aspect-video w-32 overflow-hidden rounded-lg bg-muted">
          {profile.running ? (
            <img
              src={`/api/profiles/${profile.id}/screenshot?t=${thumbKey}`}
              alt={profile.name}
              className="size-full object-cover object-top"
              onError={(e) => {
                (e.target as HTMLImageElement).style.visibility = "hidden";
              }}
            />
          ) : (
            <span className="flex size-full items-center justify-center">
              <Play className="size-5 text-muted-foreground" />
            </span>
          )}
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onSelect}
            className="truncate font-medium hover:text-primary"
          >
            {profile.name}
          </button>
          {(profile.tags ?? []).map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {profile.timezone} · {profile.lang} ·{" "}
          {profile.proxy ? `${t.viaProxy} ${profile.proxy}` : t.direct}
          {profile.running && !profile.cdpReady ? ` · ${t.starting}` : ""}
        </p>
      </div>
      <div className="hidden w-36 shrink-0 sm:block">
        <ControllerBadge profile={profile} />
      </div>
      <div className="hidden w-24 shrink-0 text-sm text-muted-foreground lg:block">
        {profile.viewers > 0 ? t.watching(profile.viewers) : "—"}
      </div>
      <div className="flex shrink-0 gap-2">
        {profile.running ? (
          <>
            <Button size="sm" onClick={() => openTakeover("watch")}>
              {t.watch}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!canOperate}
              onClick={() => openTakeover("control")}
            >
              {t.takeover}
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            disabled={!canOperate}
            onClick={async () => {
              await api.action(profile.id, "start");
              await onChanged();
            }}
          >
            <Play /> {t.start}
          </Button>
        )}
      </div>
    </div>
  );
}

function DetailDrawer({
  profile,
  canOperate,
  onChanged,
  onClose,
}: {
  profile: Profile;
  canOperate: boolean;
  onChanged: () => Promise<void>;
  onClose: () => void;
}) {
  const { t } = useT();
  const ask = useAsk();
  const [tab, setTab] = useState<"snapshots" | "logs" | "selfcheck">(
    "snapshots",
  );
  const [snapshots, setSnapshots] = useState<
    { name: string; size: number; createdAt: string }[]
  >([]);
  const [logs, setLogs] = useState("");
  const [checks, setChecks] = useState<
    { name: string; status: string; detail: string }[]
  >([]);
  const [thumbKey, setThumbKey] = useState(0);

  useEffect(() => {
    api.snapshots(profile.id).then((d) => setSnapshots(d.snapshots)).catch(() => undefined);
  }, [profile.id]);
  useEffect(() => {
    if (tab === "logs") {
      api.logs(profile.id).then((d) => setLogs(d.logs)).catch(() => undefined);
    }
    if (tab === "selfcheck" && profile.running) {
      api.selfcheck(profile.id).then((d) => setChecks(d.checks)).catch(() => undefined);
    }
  }, [tab, profile.id, profile.running]);

  async function openTakeover(mode: "watch" | "control") {
    const data = await api.takeoverUrl(profile.id, mode);
    window.open(data.url, "_blank");
    if (mode === "control") {
      toast.info(t.takeoverToast);
      await onChanged();
    }
  }

  const info: [string, string][] = [
    [t.detailTimezone, profile.timezone],
    [t.detailLanguage, profile.lang],
    [t.detailProxy, profile.proxy ?? t.direct],
    [t.detailFingerprint, profile.browserVersion ?? `seed ${profile.seed}`],
    [t.detailViewers, String(profile.viewers)],
    [t.detailCreated, new Date(profile.createdAt).toLocaleString()],
  ];

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        aria-label={t.close}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside className="relative flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-border bg-background shadow-2xl">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <h2 className="truncate text-lg font-semibold">{profile.name}</h2>
          <ControllerBadge profile={profile} />
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto size-8"
            onClick={onClose}
          >
            <X />
          </Button>
        </div>
        <div className="space-y-5 px-5 py-5">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
            {profile.running ? (
              <img
                src={`/api/profiles/${profile.id}/screenshot?t=${thumbKey}`}
                alt={profile.name}
                className="size-full object-cover object-top"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <Play className="size-8 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="flex gap-2">
            {profile.running ? (
              <>
                <Button className="flex-1" onClick={() => openTakeover("watch")}>
                  {t.watch}
                </Button>
                <Button
                  className="flex-1"
                  variant="outline"
                  disabled={!canOperate}
                  onClick={() => openTakeover("control")}
                >
                  {t.takeover}
                </Button>
                <Button
                  variant="ghost"
                  disabled={!canOperate}
                  onClick={async () => {
                    await api.action(profile.id, "stop");
                    await onChanged();
                  }}
                >
                  {t.stop}
                </Button>
              </>
            ) : (
              <Button
                className="flex-1"
                disabled={!canOperate}
                onClick={async () => {
                  await api.action(profile.id, "start");
                  await onChanged();
                }}
              >
                <Play /> {t.start}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              title={t.screenshot}
              onClick={() => setThumbKey((v) => v + 1)}
            >
              <Camera />
            </Button>
          </div>

          <dl className="divide-y divide-border rounded-xl border border-border">
            {info.map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="truncate font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          <div>
            <div className="flex gap-4 border-b border-border text-sm">
              {(
                [
                  ["snapshots", t.snapshots],
                  ["logs", t.logs],
                  ["selfcheck", t.selfcheck],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setTab(value)}
                  className={cn(
                    "-mb-px border-b-2 pb-2 transition-colors",
                    tab === value
                      ? "border-primary font-medium text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="py-4">
              {tab === "snapshots" && (
                <div className="space-y-2">
                  {snapshots.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      {t.noSnapshots}
                    </p>
                  )}
                  {snapshots.map((snapshot) => (
                    <div
                      key={snapshot.name}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                    >
                      <span className="min-w-0">
                        <span className="block truncate">{snapshot.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {(snapshot.size / 1024 / 1024).toFixed(1)}MB
                        </span>
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-primary"
                        disabled={!canOperate}
                        onClick={async () => {
                          if (
                            await ask.confirm({
                              title: t.rollbackTitle,
                              description: t.rollbackBody,
                              confirmLabel: t.rollback,
                            })
                          ) {
                            await api.restoreSnapshot(profile.id, snapshot.name);
                            toast.success(t.rolledBack);
                            await onChanged();
                          }
                        }}
                      >
                        {t.rollback}
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!canOperate}
                    onClick={async () => {
                      const label = await ask.prompt({
                        title: t.snapshotTitle,
                        description: t.snapshotBody,
                        label: t.snapshotLabel,
                        initial: "manual",
                        confirmLabel: t.saveSnapshot,
                      });
                      if (label === null) return;
                      await api.createSnapshot(profile.id, label);
                      const data = await api.snapshots(profile.id);
                      setSnapshots(data.snapshots);
                      toast.success(t.snapshotDone);
                    }}
                  >
                    <Camera /> {t.newSnapshot}
                  </Button>
                </div>
              )}
              {tab === "logs" && (
                <pre className="max-h-96 overflow-auto rounded-lg bg-muted p-3 text-xs whitespace-pre-wrap">
                  {logs || "—"}
                </pre>
              )}
              {tab === "selfcheck" && (
                <div className="space-y-2">
                  {checks.map((check) => (
                    <div
                      key={check.name}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="font-medium">{check.name}</span>
                      <span className="truncate text-muted-foreground">
                        {check.detail}
                      </span>
                      <Badge
                        className={cn(
                          check.status === "pass" &&
                            "bg-emerald-600 text-white hover:bg-emerald-600",
                          check.status === "fail" &&
                            "bg-destructive text-white hover:bg-destructive",
                        )}
                        variant={check.status === "warn" ? "secondary" : "default"}
                      >
                        {check.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function CreateDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [proxy, setProxy] = useState("");
  const [tags, setTags] = useState("");
  const [startUrl, setStartUrl] = useState("");
  const [autoGeo, setAutoGeo] = useState(true);
  const [timezone, setTimezone] = useState("");
  const [lang, setLang] = useState("");
  const [geoHint, setGeoHint] = useState("");
  const [busy, setBusy] = useState(false);
  const { t } = useT();

  useEffect(() => {
    if (!open) return;
    api
      .geo()
      .then(({ geo }) =>
        setGeoHint(
          `${t.currentExit}: ${t.exitInfo(geo.ip, geo.city, geo.country, geo.timezone, geo.lang)}`,
        ),
      )
      .catch(() => setGeoHint(""));
  }, [open]);

  async function checkProxy() {
    try {
      const { geo } = await api.geo(proxy || undefined);
      setGeoHint(
        t.exitInfo(geo.ip, geo.city, geo.country, geo.timezone, geo.lang),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.detectFailed);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.createProfile({
        name,
        timezone: autoGeo ? "auto" : timezone || "auto",
        lang: autoGeo ? "auto" : lang || "auto",
        proxy: proxy || undefined,
        tags: tags || undefined,
        startUrl: startUrl || undefined,
        start: true,
      });
      toast.success(t.created(name));
      setName("");
      setProxy("");
      setTags("");
      setStartUrl("");
      onClose();
      await onCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.createFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.createTitle}</DialogTitle>
          <DialogDescription>
            {t.createBody}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">{t.name}</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.namePlaceholder}
              required
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="proxy">{t.proxy}</Label>
            <div className="flex gap-2">
              <Input
                id="proxy"
                value={proxy}
                onChange={(e) => setProxy(e.target.value)}
                placeholder="socks5://user:pass@host:port"
              />
              <Button type="button" variant="outline" onClick={checkProxy}>
                {t.checkExit}
              </Button>
            </div>
            {geoHint && (
              <p className="text-xs text-muted-foreground">{geoHint}</p>
            )}
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="autogeo">{t.autoGeo}</Label>
            <Switch
              id="autogeo"
              checked={autoGeo}
              onCheckedChange={setAutoGeo}
            />
          </div>
          {!autoGeo && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="tz">{t.timezone}</Label>
                <Input
                  id="tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  placeholder="America/New_York"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lang">{t.language}</Label>
                <Input
                  id="lang"
                  value={lang}
                  onChange={(e) => setLang(e.target.value)}
                  placeholder="en-US"
                />
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="tags">{t.tags}</Label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder={t.tagsPlaceholder}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="startUrl">{t.startUrl}</Label>
              <Input
                id="startUrl"
                value={startUrl}
                onChange={(e) => setStartUrl(e.target.value)}
                placeholder="https://…"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t.cancel}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              {t.createAndStart}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function UsersPage({ profiles }: { profiles: Profile[] }) {
  const { t } = useT();
  const ask = useAsk();
  const [users, setUsers] = useState<
    { username: string; role: string; profiles: string[] }[]
  >([]);
  const [editing, setEditing] = useState<{
    username: string;
    password: string;
    role: string;
    allBrowsers: boolean;
    selected: string[];
    isNew: boolean;
  } | null>(null);

  const load = useCallback(async () => {
    const data = await api.users();
    setUsers(data.users);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const roleLabel = (role: string) =>
    role === "admin"
      ? t.roleAdmin
      : role === "operator"
        ? t.roleOperator
        : t.roleViewer;

  async function save() {
    if (!editing) return;
    const body = {
      username: editing.username,
      password: editing.password || undefined,
      role: editing.role,
      profiles: editing.allBrowsers ? ["*"] : editing.selected,
    };
    try {
      if (editing.isNew) {
        await api.createUser(body);
        toast.success(t.userCreated);
      } else {
        await api.updateUser(body);
        toast.success(t.saved);
      }
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.actionFailed);
    }
  }

  return (
    <div>
      <div className="mb-5 flex items-center gap-3">
        <h1 className="text-xl font-semibold tracking-tight">{t.users}</h1>
        <span className="text-sm text-muted-foreground">{t.usersBody}</span>
        <Button
          size="sm"
          className="ml-auto"
          onClick={() =>
            setEditing({
              username: "",
              password: "",
              role: "operator",
              allBrowsers: true,
              selected: [],
              isNew: true,
            })
          }
        >
          <Plus /> {t.newUser}
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card/40">
        <div className="grid grid-cols-[1fr_140px_1fr_120px] items-center gap-4 border-b border-border px-4 py-2.5 text-xs font-medium text-muted-foreground">
          <span>{t.username}</span>
          <span>{t.userRole}</span>
          <span>{t.accessibleBrowsers}</span>
          <span className="text-right">{t.actions}</span>
        </div>
        <div className="grid grid-cols-[1fr_140px_1fr_120px] items-center gap-4 border-b border-border px-4 py-3">
          <span className="flex items-center gap-2.5 font-medium">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
              A
            </span>
            admin
          </span>
          <span>
            <Badge>{t.roleAdmin}</Badge>
          </span>
          <span className="text-sm text-muted-foreground">{t.allBrowsers}</span>
          <span />
        </div>
        {users.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            {t.noUsers}
          </p>
        )}
        {users.map((u, index) => (
          <div
            key={u.username}
            className={cn(
              "grid grid-cols-[1fr_140px_1fr_120px] items-center gap-4 px-4 py-3 transition-colors hover:bg-accent/40",
              index < users.length - 1 && "border-b border-border",
            )}
          >
            <span className="flex items-center gap-2.5 font-medium">
              <span className="flex size-7 items-center justify-center rounded-full bg-accent text-xs font-semibold">
                {u.username.slice(0, 1).toUpperCase()}
              </span>
              {u.username}
            </span>
            <span>
              <Badge variant="secondary">{roleLabel(u.role)}</Badge>
            </span>
            <span className="truncate text-sm text-muted-foreground">
              {u.profiles.includes("*")
                ? t.allBrowsers
                : profiles
                    .filter((p) => u.profiles.includes(p.id))
                    .map((p) => p.name)
                    .join(", ") || "—"}
            </span>
            <span className="flex justify-end gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  setEditing({
                    username: u.username,
                    password: "",
                    role: u.role,
                    allBrowsers: u.profiles.includes("*"),
                    selected: u.profiles.filter((p) => p !== "*"),
                    isNew: false,
                  })
                }
              >
                {t.edit}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={async () => {
                  if (
                    await ask.confirm({
                      title: t.deleteUserTitle(u.username),
                      description: t.deleteUserBody,
                      confirmLabel: t.delete,
                      destructive: true,
                    })
                  ) {
                    await api.deleteUser(u.username);
                    toast.success(t.userDeleted);
                    await load();
                  }
                }}
              >
                {t.delete}
              </Button>
            </span>
          </div>
        ))}
      </div>

      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing?.isNew ? t.newUser : t.editUser}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="u-name">{t.username}</Label>
                <Input
                  id="u-name"
                  value={editing.username}
                  disabled={!editing.isNew}
                  onChange={(e) =>
                    setEditing({ ...editing, username: e.target.value })
                  }
                  autoFocus={editing.isNew}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="u-pass">
                  {editing.isNew ? t.password : t.resetPassword}
                </Label>
                <Input
                  id="u-pass"
                  type="password"
                  value={editing.password}
                  placeholder={editing.isNew ? t.userPassword : t.resetPasswordHint}
                  onChange={(e) =>
                    setEditing({ ...editing, password: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>{t.userRole}</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["viewer", t.roleViewer, t.roleViewerDesc],
                      ["operator", t.roleOperator, t.roleOperatorDesc],
                      ["admin", t.roleAdmin, t.roleAdminDesc],
                    ] as const
                  ).map(([value, label, desc]) => (
                    <button
                      key={value}
                      onClick={() => setEditing({ ...editing, role: value })}
                      className={cn(
                        "rounded-lg border p-3 text-left transition-colors",
                        editing.role === value
                          ? "border-primary bg-primary/10"
                          : "border-border hover:bg-accent/50",
                      )}
                    >
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>{t.accessibleBrowsers}</Label>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    {t.allBrowsers}
                    <Switch
                      checked={editing.allBrowsers}
                      onCheckedChange={(v) =>
                        setEditing({ ...editing, allBrowsers: v })
                      }
                    />
                  </label>
                </div>
                {!editing.allBrowsers && (
                  <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
                    {profiles.map((p) => {
                      const checked = editing.selected.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-accent/50"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setEditing({
                                ...editing,
                                selected: checked
                                  ? editing.selected.filter((id) => id !== p.id)
                                  : [...editing.selected, p.id],
                              })
                            }
                            className="size-4 accent-sky-500"
                          />
                          {p.name}
                          <span className="text-xs text-muted-foreground">
                            {p.timezone}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setEditing(null)}>
                  {t.cancel}
                </Button>
                <Button
                  onClick={save}
                  disabled={
                    !editing.username ||
                    (editing.isNew && editing.password.length < 10)
                  }
                >
                  {editing.isNew ? t.createUser : t.save}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

