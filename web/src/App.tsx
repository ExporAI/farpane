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
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.login(username, password);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,var(--accent),transparent_60%)] p-4">
      <Card className="w-full max-w-sm shadow-xl">
        <CardContent className="space-y-6 pt-8">
          <div className="space-y-1 text-center">
            <div className="text-3xl font-bold tracking-tight">
              far<span className="text-primary">pane</span>
            </div>
            <p className="text-sm text-muted-foreground">
              远程指纹浏览器 · AI 操作 · 人工观看/接管
            </p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">用户名</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                autoFocus
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              登录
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
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [filter, setFilter] = useState("");
  const [creating, setCreating] = useState(false);
  const [managingUsers, setManagingUsers] = useState(false);
  const restoreRef = useRef<HTMLInputElement>(null);
  const canOperate = user.role !== "viewer";
  const isAdmin = user.role === "admin";

  const refresh = useCallback(async () => {
    try {
      const data = await api.profiles();
      setProfiles(data.profiles);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "加载失败");
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), 15000);
    return () => clearInterval(timer);
  }, [refresh]);

  const visible = (profiles ?? []).filter((p) => {
    const needle = filter.toLowerCase();
    return (
      p.name.toLowerCase().includes(needle) ||
      (p.tags ?? []).some((t) => t.toLowerCase().includes(needle))
    );
  });
  const running = (profiles ?? []).filter((p) => p.running).length;

  async function backup() {
    const password = window.prompt(
      "备份加密密码（留空 = 不加密的 tar.gz）",
      "",
    );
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
      toast.success("备份已下载");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "备份失败");
    }
  }

  async function restore(file: File) {
    const password = window.prompt("备份密码（未加密留空）", "") ?? "";
    try {
      const data = await api.restore(file, password);
      toast.success(
        `恢复完成：${(data.restored ?? []).join(", ") || "无"}；跳过已有：${(data.skipped ?? []).join(", ") || "无"}`,
      );
      void refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "恢复失败");
    }
  }

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-6 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center gap-3">
        <div className="mr-2">
          <div className="text-2xl font-bold tracking-tight">
            far<span className="text-primary">pane</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {profiles
              ? `${profiles.length} 个 Profile · ${running} 运行中`
              : "加载中…"}
          </p>
        </div>
        <Input
          placeholder="按名称或标签过滤…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-56"
        />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {canOperate && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  api.batch("start").then(refresh).catch((e) => toast.error(e.message))
                }
              >
                <Play /> 全部启动
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  api.batch("stop").then(refresh).catch((e) => toast.error(e.message))
                }
              >
                <CircleStop /> 全部停止
              </Button>
            </>
          )}
          {isAdmin && (
            <>
              <Button variant="outline" size="sm" onClick={backup}>
                备份
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => restoreRef.current?.click()}
              >
                恢复
              </Button>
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => setManagingUsers(true)}
              >
                <Users /> 用户
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" onClick={() => void refresh()}>
            <RefreshCw />
          </Button>
          <Button variant="ghost" size="icon" onClick={onToggleTheme}>
            {dark ? <Sun /> : <Moon />}
          </Button>
          <Badge variant="secondary">
            {user.username} · {user.role}
          </Badge>
          <Button variant="ghost" size="icon" onClick={onLogout}>
            <LogOut />
          </Button>
          {canOperate && (
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus /> 新建 Profile
            </Button>
          )}
        </div>
      </header>

      {profiles === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            还没有 Profile。新建一个，时区和语言会按出口 IP 自动校准。
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              canOperate={canOperate}
              onChanged={refresh}
            />
          ))}
        </div>
      )}

      <CreateDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={refresh}
      />
      <UsersDialog
        open={managingUsers}
        onClose={() => setManagingUsers(false)}
      />
    </div>
  );
}

function ControllerBadge({ profile }: { profile: Profile }) {
  if (!profile.running) return <Badge variant="outline">已停止</Badge>;
  if (profile.controller === "human") {
    return (
      <Badge className="bg-amber-500 text-white hover:bg-amber-500">
        人工接管中{profile.leaseHolder ? ` · ${profile.leaseHolder}` : ""}
      </Badge>
    );
  }
  if (profile.controller === "automation") {
    return (
      <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
        <Bot className="mr-1 size-3" /> AI 操作中
      </Badge>
    );
  }
  return <Badge variant="secondary">空闲</Badge>;
}

function ProfileCard({
  profile,
  canOperate,
  onChanged,
}: {
  profile: Profile;
  canOperate: boolean;
  onChanged: () => Promise<void>;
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
      toast.error(err instanceof Error ? err.message : "操作失败");
    } finally {
      setBusy("");
    }
  }

  async function openTakeover(mode: "watch" | "control") {
    try {
      const data = await api.takeoverUrl(profile.id, mode);
      window.open(data.url, "_blank");
      if (mode === "control") {
        toast.info("已取得控制租约，AI 操作暂停。释放请用菜单「释放接管」。");
        await onChanged();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "打开失败");
    }
  }

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-lg">
      <div className="relative aspect-video bg-muted">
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
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <MonitorPlay className="size-10 opacity-40" />
          </div>
        )}
        <div className="absolute top-2 left-2 flex gap-1.5">
          <ControllerBadge profile={profile} />
          {profile.viewers > 0 && (
            <Badge variant="secondary">
              <Eye className="mr-1 size-3" /> {profile.viewers}
            </Badge>
          )}
        </div>
      </div>
      <CardContent className="space-y-3 pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-semibold">{profile.name}</div>
            <div className="truncate text-xs text-muted-foreground">
              {profile.timezone} · {profile.lang} · seed {profile.seed}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {profile.proxy ? `代理 ${profile.proxy}` : "直连"}
              {profile.browserVersion ? ` · ${profile.browserVersion}` : ""}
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
                    .then(() => toast.success("CDP 地址已复制"))
                }
              >
                <Copy /> 复制 CDP 地址
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canOperate}
                onClick={() =>
                  run("calibrate", async () => {
                    const data = (await api.action(
                      profile.id,
                      "calibrate",
                    )) as unknown as { changed: boolean };
                    toast.success(data.changed ? "已校准并重启" : "已与出口一致");
                  })
                }
              >
                <Globe /> 校准时区/语言
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canOperate}
                onClick={() =>
                  run("clone", async () => {
                    const name = window.prompt(
                      "克隆名称",
                      `${profile.name}-copy`,
                    );
                    if (!name) return;
                    await api.action(profile.id, "clone", { name });
                    toast.success("克隆完成（新指纹种子，登录态已复制）");
                  })
                }
              >
                <Copy /> 克隆
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  const data = await api.snapshots(profile.id);
                  setSnapshots(data.snapshots);
                }}
              >
                <History /> 快照
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!profile.running}
                onClick={async () => {
                  const data = await api.selfcheck(profile.id);
                  setChecks(data.checks);
                }}
              >
                <ShieldCheck /> 指纹自检
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  const data = await api.disk(profile.id);
                  if (
                    window.confirm(
                      `数据 ${data.totalMb}MB，缓存 ${data.cacheMb}MB。清理缓存？`,
                    )
                  ) {
                    await api.action(profile.id, "clean-cache");
                    toast.success("缓存已清理");
                  }
                }}
              >
                <HardDrive /> 磁盘 / 清缓存
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  const data = await api.logs(profile.id);
                  setLogs(data.logs);
                }}
              >
                <ScrollText /> 日志
              </DropdownMenuItem>
              {profile.controller === "human" && (
                <DropdownMenuItem
                  onClick={() =>
                    run("lease", () =>
                      api.action(profile.id, "lease", { action: "release" }),
                    )
                  }
                >
                  释放接管
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={!canOperate}
                onClick={() => {
                  if (
                    window.confirm(
                      `删除 Profile「${profile.name}」及全部登录数据？`,
                    )
                  ) {
                    void run("delete", () => api.deleteProfile(profile.id));
                  }
                }}
              >
                <Trash2 /> 删除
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
              <Button size="sm" onClick={() => openTakeover("watch")}>
                <Eye /> 观看
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!canOperate}
                onClick={() => openTakeover("control")}
              >
                接管
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={!canOperate || busy !== ""}
                onClick={() => run("stop", () => api.action(profile.id, "stop"))}
              >
                {busy === "stop" && <Loader2 className="animate-spin" />}
                停止
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              disabled={!canOperate || busy !== ""}
              onClick={() => run("start", () => api.action(profile.id, "start"))}
            >
              {busy === "start" ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Play />
              )}
              启动
            </Button>
          )}
          {profile.running && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setThumbKey((v) => v + 1)}
            >
              <Camera /> 刷新截图
            </Button>
          )}
        </div>
      </CardContent>

      <Dialog open={logs !== null} onOpenChange={() => setLogs(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{profile.name} 日志</DialogTitle>
          </DialogHeader>
          <pre className="max-h-[60vh] overflow-auto rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">
            {logs}
          </pre>
        </DialogContent>
      </Dialog>

      <Dialog open={checks !== null} onOpenChange={() => setChecks(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>指纹自检 · {profile.name}</DialogTitle>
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
            <DialogTitle>快照 · {profile.name}</DialogTitle>
            <DialogDescription>
              登录态的时间点备份，可回滚。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {(snapshots ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">暂无快照。</p>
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
                    if (window.confirm("回滚到此快照？当前登录态将被覆盖。")) {
                      await api.restoreSnapshot(profile.id, snapshot.name);
                      toast.success("已回滚");
                      setSnapshots(null);
                      await onChanged();
                    }
                  }}
                >
                  回滚
                </Button>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              disabled={!canOperate}
              onClick={async () => {
                const label = window.prompt("快照标签", "manual");
                if (label === null) return;
                await api.createSnapshot(profile.id, label);
                const data = await api.snapshots(profile.id);
                setSnapshots(data.snapshots);
                toast.success("快照已创建");
              }}
            >
              <Camera /> 新建快照
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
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

  useEffect(() => {
    if (!open) return;
    api
      .geo()
      .then(({ geo }) =>
        setGeoHint(
          `当前出口 ${geo.ip} · ${geo.city}, ${geo.country} → ${geo.timezone} / ${geo.lang}`,
        ),
      )
      .catch(() => setGeoHint(""));
  }, [open]);

  async function checkProxy() {
    try {
      const { geo } = await api.geo(proxy || undefined);
      setGeoHint(
        `出口 ${geo.ip} · ${geo.city}, ${geo.country} → ${geo.timezone} / ${geo.lang}`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "探测失败");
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
      toast.success(`Profile「${name}」已创建并启动`);
      setName("");
      setProxy("");
      setTags("");
      setStartUrl("");
      onClose();
      await onCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "创建失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新建 Profile</DialogTitle>
          <DialogDescription>
            时区和语言按出口 IP 自动校准（填了代理则按代理出口）。
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">名称</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如 shop-us-01"
              required
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="proxy">代理（可选，支持认证）</Label>
            <div className="flex gap-2">
              <Input
                id="proxy"
                value={proxy}
                onChange={(e) => setProxy(e.target.value)}
                placeholder="socks5://user:pass@host:port"
              />
              <Button type="button" variant="outline" onClick={checkProxy}>
                探测
              </Button>
            </div>
            {geoHint && (
              <p className="text-xs text-muted-foreground">{geoHint}</p>
            )}
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="autogeo">自动时区/语言</Label>
            <Switch
              id="autogeo"
              checked={autoGeo}
              onCheckedChange={setAutoGeo}
            />
          </div>
          {!autoGeo && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="tz">时区</Label>
                <Input
                  id="tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  placeholder="America/New_York"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lang">语言</Label>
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
              <Label htmlFor="tags">标签（逗号分隔）</Label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="shop, us"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="startUrl">起始页</Label>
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
              取消
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              创建并启动
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function UsersDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [users, setUsers] = useState<
    { username: string; role: string; profiles: string[] }[]
  >([]);

  const load = useCallback(async () => {
    const data = await api.users();
    setUsers(data.users);
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>用户管理</DialogTitle>
          <DialogDescription>
            viewer 只读观看；operator 可操作；admin 全部权限。
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {users.length === 0 && (
            <p className="text-sm text-muted-foreground">
              暂无子用户，当前只有 admin。
            </p>
          )}
          {users.map((u) => (
            <div
              key={u.username}
              className="flex items-center justify-between text-sm"
            >
              <span>
                {u.username} <Badge variant="secondary">{u.role}</Badge>
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await api.deleteUser(u.username);
                  await load();
                }}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button
            onClick={async () => {
              const username = window.prompt("用户名");
              if (!username) return;
              const password = window.prompt("密码（至少 10 位）");
              if (!password) return;
              const role =
                window.prompt("角色 admin/operator/viewer", "operator") ??
                "viewer";
              try {
                await api.createUser({ username, password, role });
                await load();
                toast.success("用户已创建");
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "创建失败");
              }
            }}
          >
            <Plus /> 新建用户
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
