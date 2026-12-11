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
  const [showPassword, setShowPassword] = useState(false);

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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_45%,rgba(56,189,248,0.14),transparent_70%)]" />
      <Card className="relative w-full max-w-sm rounded-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]">
        <CardContent className="space-y-6 pt-8">
          <div className="space-y-1 text-center">
            <div className="text-3xl font-bold tracking-tight">
              far<span className="text-primary">pane</span>
            </div>
            <p className="text-sm text-muted-foreground">
              你的浏览器都在云端，AI 干活，你随时看、随时接手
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
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="请输入密码"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "隐藏密码" : "显示密码"}
                >
                  <Eye className="size-4" />
                </button>
              </div>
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
  const [statusFilter, setStatusFilter] = useState("all");
  const [creating, setCreating] = useState(false);
  const [managingUsers, setManagingUsers] = useState(false);
  const [helping, setHelping] = useState(false);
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
      title: "备份全部浏览器",
      description: "包含所有登录态。设个密码更安全，恢复时要用；留空则不加密。",
      label: "加密密码（可留空）",
      password: true,
      confirmLabel: "下载备份",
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
      toast.success("备份已下载");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "备份失败");
    }
  }

  async function restore(file: File) {
    const password =
      (await ask.prompt({
        title: "从备份恢复",
        description: "已有的同名浏览器会被跳过，不会覆盖。",
        label: "备份密码（未加密留空）",
        password: true,
        confirmLabel: "开始恢复",
      })) ?? "";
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
          <p className="text-xs text-muted-foreground">云端浏览器控制台</p>
        </div>
        <Input
          placeholder="搜索浏览器、标签或地区…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-72 rounded-full bg-card pl-4"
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
          <Button
            variant="ghost"
            size="icon"
            title="这是怎么工作的？"
            onClick={() => setHelping(true)}
          >
            <CircleHelp />
          </Button>
          <Button variant="ghost" size="icon" title="刷新" onClick={() => void refresh()}>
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
              <Plus /> 新建浏览器
            </Button>
          )}
        </div>
      </header>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            你的浏览器都在这儿
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {profiles
              ? `${profiles.length} 个浏览器身份，${running} 个正在运行`
              : "正在连接你的浏览器…"}
          </p>
        </div>
        <div className="flex gap-2">
          {[
            ["all", "全部"],
            ["automation", "AI 操作中"],
            ["idle", "待命中"],
            ["stopped", "休息中"],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setStatusFilter(value)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm transition-colors",
                statusFilter === value
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {profiles === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Card>
          <CardContent className="mx-auto max-w-lg space-y-4 py-14 text-center">
            <MonitorPlay className="mx-auto size-12 text-primary/60" />
            <div className="space-y-1">
              <p className="text-lg font-semibold">还没有浏览器身份</p>
              <p className="text-sm text-muted-foreground">
                每新建一个，就是一台独立的云端浏览器：自己的指纹、登录态和出口。
                时区和语言会按出口 IP 自动对齐，不用你操心。
              </p>
            </div>
            {canOperate && (
              <Button onClick={() => setCreating(true)}>
                <Plus /> 创建第一个
              </Button>
            )}
            <p className="text-xs text-muted-foreground">
              创建后：AI 可以通过 MCP 操作它，你点「观看」能实时看到画面，
              点「接管」就能亲自上手，AI 会自动暂停。
            </p>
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
      <Dialog open={helping} onOpenChange={setHelping}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>这是怎么工作的？</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm leading-relaxed">
            <p>
              <b>每个浏览器身份</b>都是一台独立的云端浏览器：自己的指纹、
              登录态和出口 IP，关掉再打开，登录还在。
            </p>
            <p>
              <b>AI 干活时</b>，卡片会显示「AI 正在操作」。点
              <b>「看它干活」</b>能实时看到画面，纯观看，不会打扰它。
            </p>
            <p>
              需要亲自上手时点<b>「我来接管」</b>：AI 会立刻暂停，
              你操作完在菜单里点「把控制权还给 AI」即可。
              忘了释放也没关系，10 分钟后会自动交还。
            </p>
            <p>
              <b>快照</b>是登录态的时间点备份，改密码、换设备前留一个，
              出问题一键回到当时。<b>备份</b>则是把全部浏览器打包带走。
            </p>
            <p className="text-muted-foreground">
              小提示：浏览器闲置 30 分钟会自动休息省资源，点「启动」几秒就醒，
              登录态不受影响。
            </p>
          </div>
        </DialogContent>
      </Dialog>
      <UsersDialog
        open={managingUsers}
        onClose={() => setManagingUsers(false)}
      />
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
  if (!profile.running) {
    return (
      <StatusPill dotClass="bg-zinc-400" className="bg-black/55 text-zinc-200">
        休息中
      </StatusPill>
    );
  }
  if (profile.controller === "human") {
    return (
      <StatusPill
        dotClass="bg-amber-400"
        className="bg-amber-500/20 text-amber-300"
      >
        你正在控制{profile.leaseHolder ? ` · ${profile.leaseHolder}` : ""}
      </StatusPill>
    );
  }
  if (profile.controller === "automation") {
    return (
      <StatusPill
        dotClass="animate-pulse bg-emerald-400"
        className="bg-emerald-500/20 text-emerald-300"
      >
        AI 正在操作
      </StatusPill>
    );
  }
  return (
    <StatusPill dotClass="bg-sky-400" className="bg-black/55 text-zinc-200">
      待命中
    </StatusPill>
  );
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
  const ask = useAsk();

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
        toast.info("已取得控制租约，AI 操作暂停。释放请用菜单「把控制权还给 AI」。");
        await onChanged();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "打开失败");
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
              <Eye className="size-3.5" /> {profile.viewers} 人在看
            </span>
          )}
        </div>
      </div>
      <CardContent className="space-y-3 px-1 pt-4 pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-semibold">{profile.name}</div>
            <div className="truncate text-xs text-muted-foreground">
              {profile.timezone} · {profile.lang}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {profile.proxy ? `走代理 ${profile.proxy}` : "直连出口"}
              {profile.running && !profile.cdpReady ? " · 正在启动…" : ""}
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
                    .then(() => toast.success("已复制，粘贴给你的自动化工具即可"))
                }
              >
                <Copy /> 复制自动化连接地址
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canOperate}
                onClick={() =>
                  run("calibrate", async () => {
                    const data = (await api.action(
                      profile.id,
                      "calibrate",
                    )) as unknown as { changed: boolean };
                    toast.success(data.changed ? "校准好了，浏览器已重启生效" : "已经和出口对齐，不用改");
                  })
                }
              >
                <Globe /> 按出口重新校准
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!canOperate}
                onClick={() =>
                  run("clone", async () => {
                    const name = await ask.prompt({
                      title: "复制这个浏览器",
                      description:
                        "登录态会完整复制，但指纹是全新的，两个身份互不影响。",
                      label: "新名字",
                      initial: `${profile.name}-copy`,
                      confirmLabel: "复制",
                    });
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
                <History /> 历史快照
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!profile.running}
                onClick={async () => {
                  const data = await api.selfcheck(profile.id);
                  setChecks(data.checks);
                }}
              >
                <ShieldCheck /> 检查指纹是否一致
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  const data = await api.disk(profile.id);
                  if (
                    await ask.confirm({
                      title: "清理缓存？",
                      description: `这个浏览器占了 ${data.totalMb}MB，其中缓存 ${data.cacheMb}MB。清理不会影响登录态。`,
                      confirmLabel: "清理",
                    })
                  ) {
                    await api.action(profile.id, "clean-cache");
                    toast.success("缓存已清理");
                  }
                }}
              >
                <HardDrive /> 占用空间 / 清缓存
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
                  把控制权还给 AI
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={!canOperate}
                onClick={async () => {
                  if (
                    await ask.confirm({
                      title: `删除「${profile.name}」？`,
                      description:
                        "它的登录态、Cookie 和历史都会一起删掉，无法恢复。想留个后路的话，先在菜单里做个快照或备份。",
                      confirmLabel: "确认删除",
                      destructive: true,
                    })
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
              <Button className="flex-1" onClick={() => openTakeover("watch")}>
                <Eye /> 看它干活
              </Button>
              <Button
                className="flex-1"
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
              启动
            </Button>
          )}
          {profile.running && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setThumbKey((v) => v + 1)}
            >
              <Camera /> 换一张截图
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
                    if (
                      await ask.confirm({
                        title: "回到这个时间点？",
                        description:
                          "浏览器会恢复到快照时的登录状态，之后的变化会被覆盖。",
                        confirmLabel: "回滚",
                      })
                    ) {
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
                const label = await ask.prompt({
                  title: "给这个时刻留个记号",
                  description: "比如「登录成功后」「改密码前」，以后好认。",
                  label: "标签",
                  initial: "manual",
                  confirmLabel: "保存快照",
                });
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
      toast.success(`Profile「${name}」已创建并打开`);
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
          <DialogTitle>新建一个浏览器身份</DialogTitle>
          <DialogDescription>
            给它起个名字就行。时区和语言会按出口 IP 自动对齐，填了代理就按代理的出口来。
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">名称</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：美国店铺号、客服号 2"
              required
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="proxy">代理（可选）</Label>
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
            <Label htmlFor="autogeo">自动对齐时区和语言</Label>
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
              <Label htmlFor="tags">标签（可选，逗号分隔）</Label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="店铺, 美国"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="startUrl">打开时先去哪个页面（可选）</Label>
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
              创建并打开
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

  const ask = useAsk();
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
              const username = await ask.prompt({
                title: "新建用户",
                label: "用户名",
                confirmLabel: "下一步",
              });
              if (!username) return;
              const password = await ask.prompt({
                title: "设置密码",
                description: "至少 10 位。",
                label: "密码",
                password: true,
                confirmLabel: "下一步",
              });
              if (!password) return;
              const role =
                (await ask.prompt({
                  title: "给什么权限？",
                  description:
                    "viewer 只能观看；operator 可以操作浏览器；admin 全部权限。",
                  label: "角色",
                  initial: "operator",
                  confirmLabel: "创建用户",
                })) ?? "viewer";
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
