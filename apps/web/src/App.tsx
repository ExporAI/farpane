import {
  Add,
  Backup,
  CameraAlt,
  ContentCopy,
  DarkMode,
  Delete,
  GridView,
  HelpOutlined,
  Language,
  LightMode,
  Logout,
  Menu as MenuIcon,
  Monitor,
  MoreVert,
  People,
  PlayArrow,
  Refresh,
  Restore,
  StopCircle,
  ViewList,
  Visibility,
  VisibilityOff,
  PanTool,
  Close,
  Search,
} from "@mui/icons-material";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Checkbox,
  Chip,
  CssBaseline,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Drawer,
  Fab,
  FormControlLabel,
  IconButton,
  InputAdornment,
  LinearProgress,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Skeleton,
  Snackbar,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  ThemeProvider,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Tooltip,
  Typography,
  createTheme,
  useMediaQuery,
} from "@mui/material";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAsk } from "@/components/ask";
import { api, type Profile, type User } from "@/lib/api";
import { useT } from "@/lib/i18n";

const drawerWidth = 248;

function useToast() {
  const [toast, setToast] = useState<{ message: string; severity: "success" | "error" | "info" } | null>(null);
  return {
    toast,
    show: (message: string, severity: "success" | "error" | "info" = "success") =>
      setToast({ message, severity }),
    close: () => setToast(null),
  };
}
type Toast = ReturnType<typeof useToast>;

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [dark, setDark] = useState(
    () => localStorage.getItem("farpane-theme") !== "light",
  );
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: dark ? "dark" : "light",
          primary: { main: dark ? "#7dd3fc" : "#0284c7" },
          secondary: { main: "#34d399" },
          background: dark
            ? { default: "#0b1220", paper: "#111a2e" }
            : { default: "#f4f6fb", paper: "#ffffff" },
        },
        shape: { borderRadius: 14 },
        typography: {
          fontFamily:
            'Roboto, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
        },
        components: {
          MuiButton: { styleOverrides: { root: { textTransform: "none" } } },
          MuiCard: {
            styleOverrides: {
              root: {
                border: "1px solid",
                borderColor: dark ? "rgba(148,163,184,.16)" : "rgba(15,23,42,.08)",
                boxShadow: "none",
              },
            },
          },
        },
      }),
    [dark],
  );

  useEffect(() => {
    api
      .me()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, []);

  const toggleTheme = () => {
    setDark((value) => {
      localStorage.setItem("farpane-theme", value ? "light" : "dark");
      return !value;
    });
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {user === undefined ? (
        <LinearProgress />
      ) : user === null ? (
        <Login dark={dark} onToggleTheme={toggleTheme} onLogin={setUser} />
      ) : (
        <Console
          user={user}
          dark={dark}
          onToggleTheme={toggleTheme}
          onLogout={async () => {
            await api.logout();
            setUser(null);
          }}
        />
      )}
    </ThemeProvider>
  );
}

function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <Typography sx={{ fontSize: size, fontWeight: 700, letterSpacing: -0.5 }}>
      Far<Box component="span" sx={{ color: "primary.main" }}>pane</Box>
    </Typography>
  );
}

function LocaleButton() {
  const { locale, setLocale } = useT();
  return (
    <Button
      size="small"
      color="inherit"
      startIcon={<Language />}
      onClick={() => setLocale(locale === "zh-CN" ? "en" : "zh-CN")}
    >
      {locale === "zh-CN" ? "EN" : "中文"}
    </Button>
  );
}

function Login({
  dark,
  onToggleTheme,
  onLogin,
}: {
  dark: boolean;
  onToggleTheme: () => void;
  onLogin: (user: User) => void;
}) {
  const { t } = useT();
  const toast = useToast();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await api.login(username, password);
      onLogin(data.user);
    } catch (err) {
      toast.show(err instanceof Error ? err.message : t.loginFailed, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        p: 2,
        background: (theme) =>
          `radial-gradient(720px 420px at 50% -10%, ${
            theme.palette.mode === "dark"
              ? "rgba(56,189,248,.16)"
              : "rgba(56,189,248,.18)"
          }, transparent 65%)`,
      }}
    >
      <Box sx={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 0.5 }}>
        <LocaleButton />
        <IconButton onClick={onToggleTheme}>
          {dark ? <LightMode /> : <DarkMode />}
        </IconButton>
      </Box>
      <Card sx={{ width: "100%", maxWidth: 400, p: 1 }}>
        <CardContent>
          <Wordmark size={30} />
          <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
            {t.tagline}
          </Typography>
          <Box component="form" onSubmit={submit} sx={{ display: "grid", gap: 2 }}>
            <TextField
              label={t.username}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              fullWidth
            />
            <TextField
              label={t.password}
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              autoComplete="current-password"
              fullWidth
              autoFocus
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        edge="end"
                        aria-label={show ? t.hidePassword : t.showPassword}
                        onClick={() => setShow(!show)}
                      >
                        {show ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Button type="submit" variant="contained" size="large" disabled={busy || !password}>
              {t.login}
            </Button>
          </Box>
        </CardContent>
      </Card>
      <ToastBar toast={toast} />
    </Box>
  );
}

function ToastBar({ toast }: { toast: Toast }) {
  return (
    <Snackbar
      open={toast.toast !== null}
      autoHideDuration={4000}
      onClose={toast.close}
      message={toast.toast?.message}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
    />
  );
}

function statusChip(profile: Profile, t: ReturnType<typeof useT>["t"]) {
  if (!profile.running) return { label: t.stopped, color: "default" as const };
  if (profile.controller === "automation")
    return { label: t.aiWorking, color: "success" as const };
  if (profile.controller === "human")
    return { label: t.humanControl, color: "warning" as const };
  return { label: t.idle, color: "info" as const };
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
  const { t } = useT();
  const ask = useAsk();
  const toast = useToast();
  const isMobile = useMediaQuery("(max-width:900px)");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [page, setPage] = useState<"browsers" | "users">("browsers");
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setViewState] = useState<"list" | "grid">(() =>
    localStorage.getItem("farpane-view") === "list" ? "list" : "grid",
  );
  const [selected, setSelected] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);
  const [helping, setHelping] = useState(false);
  const restoreRef = useRef<HTMLInputElement>(null);
  const isAdmin = user.role === "admin";
  const canOperate = user.role !== "viewer";

  const setView = (next: "list" | "grid") => {
    localStorage.setItem("farpane-view", next);
    setViewState(next);
  };

  const refresh = useCallback(async () => {
    try {
      const data = await api.profiles();
      setProfiles(data.profiles);
    } catch (err) {
      toast.show(err instanceof Error ? err.message : t.loadFailed, "error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, 8000);
    return () => clearInterval(timer);
  }, [refresh]);

  const running = profiles?.filter((p) => p.running).length ?? 0;
  const visible = (profiles ?? []).filter((profile) => {
    const query = filter.trim().toLowerCase();
    const matchesQuery =
      !query ||
      profile.name.toLowerCase().includes(query) ||
      (profile.tags ?? []).some((tag) => tag.toLowerCase().includes(query)) ||
      profile.timezone.toLowerCase().includes(query);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "stopped" && !profile.running) ||
      (statusFilter === "automation" && profile.controller === "automation") ||
      (statusFilter === "idle" &&
        profile.running &&
        profile.controller !== "automation");
    return matchesQuery && matchesStatus;
  });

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
      const blob = password
        ? await api.backupEncrypted(password)
        : await api.backupPlain();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = password ? "farpane-backup.tar.gz.enc" : "farpane-backup.tar.gz";
      link.click();
      URL.revokeObjectURL(url);
      toast.show(t.backupDone);
    } catch {
      toast.show(t.backupFailed, "error");
    }
  }

  async function restore(file: File) {
    const password = await ask.prompt({
      title: t.restoreTitle,
      description: t.restoreBody,
      label: t.restorePassword,
      password: true,
      confirmLabel: t.startRestore,
    });
    if (password === null) return;
    try {
      const result = await api.restore(file, password);
      toast.show(
        t.restoreDone(result.restored.join(", "), result.skipped.join(", ")),
      );
      await refresh();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : t.restoreFailed, "error");
    }
  }

  const nav = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Box sx={{ px: 3, py: 2.5 }}>
        <Wordmark />
      </Box>
      <List sx={{ px: 1.5, flex: 1 }}>
        <ListItem disablePadding>
          <ListItemButton
            selected={page === "browsers"}
            onClick={() => {
              setPage("browsers");
              setMobileOpen(false);
            }}
            sx={{ borderRadius: 3 }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>
              <Monitor />
            </ListItemIcon>
            <ListItemText primary={t.browsers} />
            <Chip size="small" label={profiles?.length ?? "…"} />
          </ListItemButton>
        </ListItem>
        {isAdmin && (
          <ListItem disablePadding>
            <ListItemButton
              selected={page === "users"}
              onClick={() => {
                setPage("users");
                setMobileOpen(false);
              }}
              sx={{ borderRadius: 3 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                <People />
              </ListItemIcon>
              <ListItemText primary={t.users} />
            </ListItemButton>
          </ListItem>
        )}
        {isAdmin && (
          <>
            <ListItem disablePadding>
              <ListItemButton onClick={backup} sx={{ borderRadius: 3 }}>
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <Backup />
                </ListItemIcon>
                <ListItemText primary={t.backup} />
              </ListItemButton>
            </ListItem>
            <ListItem disablePadding>
              <ListItemButton
                onClick={() => restoreRef.current?.click()}
                sx={{ borderRadius: 3 }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <Restore />
                </ListItemIcon>
                <ListItemText primary={t.restore} />
              </ListItemButton>
            </ListItem>
            <input
              ref={restoreRef}
              type="file"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void restore(file);
                e.target.value = "";
              }}
            />
          </>
        )}
        <ListItem disablePadding>
          <ListItemButton onClick={() => setHelping(true)} sx={{ borderRadius: 3 }}>
            <ListItemIcon sx={{ minWidth: 40 }}>
              <HelpOutlined />
            </ListItemIcon>
            <ListItemText primary={t.help} />
          </ListItemButton>
        </ListItem>
      </List>
      <Divider />
      <Box sx={{ p: 2, display: "grid", gap: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <LocaleButton />
          <IconButton onClick={onToggleTheme} size="small">
            {dark ? <LightMode /> : <DarkMode />}
          </IconButton>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Avatar sx={{ width: 34, height: 34, bgcolor: "primary.main", color: "primary.contrastText", fontSize: 14 }}>
            {user.username.slice(0, 1).toUpperCase()}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
              {user.username}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user.role}
            </Typography>
          </Box>
          <Tooltip title={t.logout}>
            <IconButton onClick={onLogout} size="small">
              <Logout />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: "background.default",
        }}
      >
        <Toolbar sx={{ gap: 1.5, flexWrap: "wrap", py: 1 }}>
          {isMobile && (
            <IconButton edge="start" onClick={() => setMobileOpen(true)}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {page === "users" ? t.users : t.browsers}
          </Typography>
          {page === "browsers" && (
            <Typography variant="body2" color="text.secondary">
              {profiles ? t.summary(profiles.length, running) : "…"}
            </Typography>
          )}
          <Box sx={{ flex: 1 }} />
          {page === "browsers" && (
            <>
              <TextField
                size="small"
                placeholder={t.searchPlaceholder}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                sx={{ width: { xs: 160, sm: 240 } }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <ToggleButtonGroup
                size="small"
                exclusive
                value={statusFilter}
                onChange={(_, value) => value && setStatusFilter(value)}
                sx={{ display: { xs: "none", lg: "flex" } }}
              >
                <ToggleButton value="all">{t.all}</ToggleButton>
                <ToggleButton value="automation">{t.aiWorking}</ToggleButton>
                <ToggleButton value="idle">{t.idle}</ToggleButton>
                <ToggleButton value="stopped">{t.stopped}</ToggleButton>
              </ToggleButtonGroup>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={view}
                onChange={(_, value) => value && setView(value)}
              >
                <ToggleButton value="grid" aria-label={t.gridView}>
                  <GridView fontSize="small" />
                </ToggleButton>
                <ToggleButton value="list" aria-label={t.listView}>
                  <ViewList fontSize="small" />
                </ToggleButton>
              </ToggleButtonGroup>
              <Tooltip title={t.refresh}>
                <IconButton onClick={() => void refresh()}>
                  <Refresh />
                </IconButton>
              </Tooltip>
              {canOperate && (
                <>
                  <Button
                    variant="outlined"
                    startIcon={<PlayArrow />}
                    sx={{ display: { xs: "none", md: "inline-flex" } }}
                    onClick={() => api.batch("start").then(refresh)}
                  >
                    {t.startAll}
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<StopCircle />}
                    sx={{ display: { xs: "none", md: "inline-flex" } }}
                    onClick={() => api.batch("stop").then(refresh)}
                  >
                    {t.stopAll}
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setCreating(true)}
                  >
                    {t.newBrowser}
                  </Button>
                </>
              )}
            </>
          )}
        </Toolbar>
      </AppBar>

      <Drawer
        variant={isMobile ? "temporary" : "permanent"}
        open={isMobile ? mobileOpen : true}
        onClose={() => setMobileOpen(false)}
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            bgcolor: "background.paper",
          },
        }}
      >
        {nav}
      </Drawer>

      <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, sm: 3 } }}>
        <Toolbar sx={{ mb: 1 }} />
        {page === "users" && isAdmin ? (
          <UsersPage profiles={profiles ?? []} toast={toast} />
        ) : profiles === null ? (
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))" }}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} variant="rounded" height={320} />
            ))}
          </Box>
        ) : visible.length === 0 ? (
          <Paper sx={{ p: 6, textAlign: "center" }}>
            <Monitor sx={{ fontSize: 56, color: "primary.main", opacity: 0.6 }} />
            <Typography variant="h6" sx={{ mt: 2 }}>
              {t.emptyTitle}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
              {t.emptyBody}
            </Typography>
            {canOperate && (
              <Button variant="contained" startIcon={<Add />} onClick={() => setCreating(true)}>
                {t.createFirst}
              </Button>
            )}
            <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: "block" }}>
              {t.emptyHint}
            </Typography>
          </Paper>
        ) : view === "grid" ? (
          <Box
            sx={{
              display: "grid",
              gap: 2.5,
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(auto-fill,minmax(340px,1fr))",
              },
            }}
          >
            {visible.map((profile) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                canOperate={canOperate}
                toast={toast}
                onChanged={refresh}
                onSelect={() => setSelected(profile)}
              />
            ))}
          </Box>
        ) : (
          <Paper sx={{ overflow: "hidden" }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t.browsers}</TableCell>
                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                    {t.detailTimezone}
                  </TableCell>
                  <TableCell>{t.actions}</TableCell>
                  <TableCell align="right" />
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((profile) => (
                  <ProfileRow
                    key={profile.id}
                    profile={profile}
                    canOperate={canOperate}
                    toast={toast}
                    onChanged={refresh}
                    onSelect={() => setSelected(profile)}
                  />
                ))}
              </TableBody>
            </Table>
          </Paper>
        )}
      </Box>

      {canOperate && page === "browsers" && isMobile && (
        <Fab
          color="primary"
          aria-label={t.newBrowser}
          onClick={() => setCreating(true)}
          sx={{ position: "fixed", right: 20, bottom: 20 }}
        >
          <Add />
        </Fab>
      )}

      {selected && (
        <DetailDrawer
          profile={profiles?.find((p) => p.id === selected.id) ?? selected}
          canOperate={canOperate}
          toast={toast}
          onChanged={refresh}
          onClose={() => setSelected(null)}
        />
      )}

      <CreateDialog
        open={creating}
        toast={toast}
        onClose={() => setCreating(false)}
        onCreated={async () => {
          setCreating(false);
          await refresh();
        }}
      />

      <Dialog open={helping} onClose={() => setHelping(false)} fullWidth maxWidth="sm">
        <DialogTitle>{t.helpTitle}</DialogTitle>
        <DialogContent>
          <List dense>
            {t.helpBody.map((line, index) => (
              <ListItem key={index} alignItems="flex-start">
                <ListItemText primary={`${index + 1}. ${line}`} />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHelping(false)}>{t.close}</Button>
        </DialogActions>
      </Dialog>

      <ToastBar toast={toast} />
    </Box>
  );
}

function useTakeover(profile: Profile, toast: Toast, onChanged: () => Promise<void>) {
  const { t } = useT();
  return async (mode: "watch" | "control") => {
    try {
      const data = await api.takeoverUrl(profile.id, mode);
      window.open(data.url, "_blank");
      if (mode === "control") {
        toast.show(t.takeoverToast, "info");
        await onChanged();
      }
    } catch (err) {
      toast.show(err instanceof Error ? err.message : t.actionFailed, "error");
    }
  };
}

function ProfileMenu({
  profile,
  canOperate,
  toast,
  onChanged,
}: {
  profile: Profile;
  canOperate: boolean;
  toast: Toast;
  onChanged: () => Promise<void>;
}) {
  const { t } = useT();
  const ask = useAsk();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);

  async function run(action: () => Promise<void>) {
    close();
    try {
      await action();
      await onChanged();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : t.actionFailed, "error");
    }
  }

  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchor(e.currentTarget)}>
        <MoreVert />
      </IconButton>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={close}>
        <MenuItem
          onClick={() =>
            run(async () => {
              await navigator.clipboard.writeText(
                `${location.origin}/cdp/${profile.id}/json/version`,
              );
              toast.show(t.copiedCdp);
            })
          }
        >
          {t.copyCdp}
        </MenuItem>
        {canOperate && (
          <MenuItem
            onClick={() =>
              run(async () => {
                const result = await api.calibrate(profile.id);
                toast.show(result.changed ? t.calibrated : t.alreadyCalibrated);
              })
            }
          >
            {t.calibrate}
          </MenuItem>
        )}
        {canOperate && (
          <MenuItem
            onClick={async () => {
              close();
              const name = await ask.prompt({
                title: t.cloneTitle,
                description: t.cloneBody,
                label: t.cloneName,
                initial: `${profile.name}-copy`,
                confirmLabel: t.clone,
              });
              if (name) {
                await api.clone(profile.id, name);
                toast.show(t.cloneDone);
                await onChanged();
              }
            }}
          >
            {t.clone}
          </MenuItem>
        )}
        {canOperate && (
          <MenuItem
            onClick={async () => {
              close();
              const disk = await api.disk(profile.id);
              const confirmed = await ask.confirm({
                title: t.diskTitle,
                description: t.diskBody(
                  disk.totalMb,
                  disk.cacheMb,
                ),
                confirmLabel: t.clean,
              });
              if (confirmed) {
                await api.cleanCache(profile.id);
                toast.show(t.cacheCleaned);
              }
            }}
          >
            {t.disk}
          </MenuItem>
        )}
        {profile.controller === "human" && canOperate && (
          <MenuItem
            onClick={() =>
              run(async () => {
                await api.lease(profile.id, "release");
              })
            }
          >
            {t.releaseControl}
          </MenuItem>
        )}
        {canOperate && (
          <MenuItem
            sx={{ color: "error.main" }}
            onClick={async () => {
              close();
              const confirmed = await ask.confirm({
                title: t.deleteTitle(profile.name),
                description: t.deleteBody,
                confirmLabel: t.confirmDelete,
                destructive: true,
              });
              if (confirmed) {
                await api.deleteProfile(profile.id);
                await onChanged();
              }
            }}
          >
            {t.delete}
          </MenuItem>
        )}
      </Menu>
    </>
  );
}

function ProfileCard({
  profile,
  canOperate,
  toast,
  onChanged,
  onSelect,
}: {
  profile: Profile;
  canOperate: boolean;
  toast: Toast;
  onChanged: () => Promise<void>;
  onSelect: () => void;
}) {
  const { t } = useT();
  const openTakeover = useTakeover(profile, toast, onChanged);
  const [thumbKey, setThumbKey] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setThumbKey((v) => v + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  const chip = statusChip(profile, t);

  return (
    <Card
      sx={{
        overflow: "hidden",
        transition: "transform .18s ease, box-shadow .18s ease",
        "&:hover": { transform: "translateY(-2px)", boxShadow: 4 },
      }}
    >
      <Box sx={{ position: "relative", cursor: "pointer" }} onClick={onSelect}>
        {profile.running ? (
          <CardMedia
            component="img"
            image={`/api/profiles/${profile.id}/screenshot?t=${thumbKey}`}
            alt={profile.name}
            sx={{ aspectRatio: "16/9", objectFit: "cover", objectPosition: "top" }}
          />
        ) : (
          <Box
            sx={{
              aspectRatio: "16/9",
              display: "grid",
              placeItems: "center",
              bgcolor: "action.hover",
            }}
          >
            <PlayArrow sx={{ fontSize: 48, color: "text.disabled" }} />
          </Box>
        )}
        <Chip
          size="small"
          color={chip.color}
          label={chip.label}
          sx={{ position: "absolute", top: 10, left: 10, backdropFilter: "blur(6px)" }}
        />
        {profile.viewers > 0 && (
          <Chip
            size="small"
            icon={<Visibility />}
            label={t.watching(profile.viewers)}
            sx={{ position: "absolute", top: 10, right: 10, backdropFilter: "blur(6px)" }}
          />
        )}
      </Box>
      <CardContent sx={{ pb: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography
            variant="subtitle1"
            noWrap
            sx={{ flex: 1, cursor: "pointer", fontWeight: 600 }}
            onClick={onSelect}
          >
            {profile.name}
          </Typography>
          <ProfileMenu profile={profile} canOperate={canOperate} toast={toast} onChanged={onChanged} />
        </Box>
        <Typography variant="body2" color="text.secondary" noWrap>
          {profile.timezone} · {profile.lang}
          {profile.running && !profile.cdpReady ? ` · ${t.starting}` : ""}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {profile.proxy ? `${t.viaProxy} ${profile.proxy}` : t.direct}
        </Typography>
        {(profile.tags ?? []).length > 0 && (
          <Box sx={{ display: "flex", gap: 0.5, mt: 1, flexWrap: "wrap" }}>
            {profile.tags!.map((tag) => (
              <Chip key={tag} size="small" variant="outlined" label={tag} />
            ))}
          </Box>
        )}
      </CardContent>
      <CardActions sx={{ px: 2, pb: 2, gap: 1 }}>
        {profile.running ? (
          <>
            <Button variant="contained" startIcon={<Visibility />} onClick={() => openTakeover("watch")} sx={{ flex: 1 }}>
              {t.watch}
            </Button>
            <Button
              variant="outlined"
              startIcon={<PanTool />}
              disabled={!canOperate}
              onClick={() => openTakeover("control")}
              sx={{ flex: 1 }}
            >
              {t.takeover}
            </Button>
            <Tooltip title={t.stop}>
              <span>
                <IconButton
                  disabled={!canOperate}
                  onClick={async () => {
                    await api.action(profile.id, "stop");
                    await onChanged();
                  }}
                >
                  <StopCircle />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title={t.screenshot}>
              <IconButton onClick={() => setThumbKey((v) => v + 1)}>
                <CameraAlt />
              </IconButton>
            </Tooltip>
          </>
        ) : (
          <Button
            variant="contained"
            startIcon={<PlayArrow />}
            disabled={!canOperate}
            sx={{ flex: 1 }}
            onClick={async () => {
              await api.action(profile.id, "start");
              await onChanged();
            }}
          >
            {t.start}
          </Button>
        )}
      </CardActions>
    </Card>
  );
}

function ProfileRow({
  profile,
  canOperate,
  toast,
  onChanged,
  onSelect,
}: {
  profile: Profile;
  canOperate: boolean;
  toast: Toast;
  onChanged: () => Promise<void>;
  onSelect: () => void;
}) {
  const { t } = useT();
  const openTakeover = useTakeover(profile, toast, onChanged);
  const chip = statusChip(profile, t);
  return (
    <TableRow hover>
      <TableCell>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Box
            component="img"
            src={profile.running ? `/api/profiles/${profile.id}/screenshot` : undefined}
            alt=""
            sx={{
              width: 112,
              aspectRatio: "16/9",
              objectFit: "cover",
              objectPosition: "top",
              borderRadius: 1.5,
              bgcolor: "action.hover",
              cursor: "pointer",
              display: { xs: "none", sm: "block" },
            }}
            onClick={onSelect}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ cursor: "pointer", fontWeight: 600 }} onClick={onSelect}>
              {profile.name}
            </Typography>
            <Box sx={{ display: "flex", gap: 0.5, mt: 0.5, flexWrap: "wrap" }}>
              <Chip size="small" color={chip.color} label={chip.label} />
              {(profile.tags ?? []).map((tag) => (
                <Chip key={tag} size="small" variant="outlined" label={tag} />
              ))}
            </Box>
          </Box>
        </Box>
      </TableCell>
      <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
        <Typography variant="body2">{profile.timezone}</Typography>
        <Typography variant="caption" color="text.secondary">
          {profile.lang} · {profile.proxy ? `${t.viaProxy} ${profile.proxy}` : t.direct}
        </Typography>
      </TableCell>
      <TableCell>
        {profile.running ? (
          <Box sx={{ display: "flex", gap: 1 }}>
            <Button size="small" variant="contained" onClick={() => openTakeover("watch")}>
              {t.watch}
            </Button>
            <Button size="small" variant="outlined" disabled={!canOperate} onClick={() => openTakeover("control")}>
              {t.takeover}
            </Button>
          </Box>
        ) : (
          <Button
            size="small"
            variant="contained"
            startIcon={<PlayArrow />}
            disabled={!canOperate}
            onClick={async () => {
              await api.action(profile.id, "start");
              await onChanged();
            }}
          >
            {t.start}
          </Button>
        )}
      </TableCell>
      <TableCell align="right">
        <ProfileMenu profile={profile} canOperate={canOperate} toast={toast} onChanged={onChanged} />
      </TableCell>
    </TableRow>
  );
}

function DetailDrawer({
  profile,
  canOperate,
  toast,
  onChanged,
  onClose,
}: {
  profile: Profile;
  canOperate: boolean;
  toast: Toast;
  onChanged: () => Promise<void>;
  onClose: () => void;
}) {
  const { t } = useT();
  const ask = useAsk();
  const openTakeover = useTakeover(profile, toast, onChanged);
  const [tab, setTab] = useState(0);
  const [snapshots, setSnapshots] = useState<{ name: string; size: number; createdAt: string }[]>([]);
  const [logs, setLogs] = useState("");
  const [checks, setChecks] = useState<{ name: string; status: string; detail: string }[]>([]);
  const [thumbKey, setThumbKey] = useState(0);
  const chip = statusChip(profile, t);

  const loadSnapshots = useCallback(() => {
    api.snapshots(profile.id).then((d) => setSnapshots(d.snapshots)).catch(() => undefined);
  }, [profile.id]);
  useEffect(loadSnapshots, [loadSnapshots]);
  useEffect(() => {
    if (tab === 1) api.logs(profile.id).then((d) => setLogs(d.logs)).catch(() => undefined);
    if (tab === 2 && profile.running)
      api.selfcheck(profile.id).then((d) => setChecks(d.checks)).catch(() => undefined);
  }, [tab, profile.id, profile.running]);

  const info: [string, string][] = [
    [t.detailTimezone, profile.timezone],
    [t.detailLanguage, profile.lang],
    [t.detailProxy, profile.proxy ?? t.direct],
    [t.detailFingerprint, profile.browserVersion ?? `seed ${profile.seed}`],
    [t.detailViewers, String(profile.viewers)],
    [t.detailCreated, new Date(profile.createdAt).toLocaleString()],
  ];

  return (
    <Drawer anchor="right" open onClose={onClose}>
      <Box sx={{ width: { xs: "100vw", sm: 460 }, maxWidth: "100vw" }}>
        <Toolbar sx={{ gap: 1.5 }}>
          <Typography variant="h6" noWrap sx={{ flex: 1, fontWeight: 700 }}>
            {profile.name}
          </Typography>
          <Chip size="small" color={chip.color} label={chip.label} />
          <IconButton onClick={onClose}>
            <Close />
          </IconButton>
        </Toolbar>
        <Divider />
        <Box sx={{ p: 2.5, display: "grid", gap: 2.5 }}>
          <Box sx={{ position: "relative", borderRadius: 3, overflow: "hidden", bgcolor: "action.hover" }}>
            {profile.running ? (
              <Box
                component="img"
                src={`/api/profiles/${profile.id}/screenshot?t=${thumbKey}`}
                alt={profile.name}
                sx={{ width: "100%", aspectRatio: "16/9", objectFit: "cover", objectPosition: "top", display: "block" }}
              />
            ) : (
              <Box sx={{ aspectRatio: "16/9", display: "grid", placeItems: "center" }}>
                <PlayArrow sx={{ fontSize: 48, color: "text.disabled" }} />
              </Box>
            )}
          </Box>
          <Box sx={{ display: "flex", gap: 1 }}>
            {profile.running ? (
              <>
                <Button variant="contained" startIcon={<Visibility />} sx={{ flex: 1 }} onClick={() => openTakeover("watch")}>
                  {t.watch}
                </Button>
                <Button variant="outlined" startIcon={<PanTool />} sx={{ flex: 1 }} disabled={!canOperate} onClick={() => openTakeover("control")}>
                  {t.takeover}
                </Button>
                <Button
                  color="inherit"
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
                variant="contained"
                startIcon={<PlayArrow />}
                sx={{ flex: 1 }}
                disabled={!canOperate}
                onClick={async () => {
                  await api.action(profile.id, "start");
                  await onChanged();
                }}
              >
                {t.start}
              </Button>
            )}
            <Tooltip title={t.screenshot}>
              <IconButton onClick={() => setThumbKey((v) => v + 1)}>
                <CameraAlt />
              </IconButton>
            </Tooltip>
          </Box>

          <Paper variant="outlined">
            <List dense disablePadding>
              {info.map(([label, value], index) => (
                <ListItem key={label} divider={index < info.length - 1}>
                  <ListItemText primary={label} slotProps={{ primary: { color: "text.secondary", variant: "body2" } }} />
                  <Typography variant="body2" noWrap sx={{ maxWidth: "60%", fontWeight: 500 }}>
                    {value}
                  </Typography>
                </ListItem>
              ))}
            </List>
          </Paper>

          <Box>
            <Tabs value={tab} onChange={(_, value) => setTab(value)}>
              <Tab label={t.snapshots} />
              <Tab label={t.logs} />
              <Tab label={t.selfcheck} />
            </Tabs>
            <Box sx={{ py: 2 }}>
              {tab === 0 && (
                <Box sx={{ display: "grid", gap: 1 }}>
                  {snapshots.length === 0 && (
                    <Typography color="text.secondary" variant="body2">
                      {t.noSnapshots}
                    </Typography>
                  )}
                  {snapshots.map((snapshot) => (
                    <Paper key={snapshot.name} variant="outlined" sx={{ px: 2, py: 1.25, display: "flex", alignItems: "center", gap: 2 }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                          {snapshot.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {(snapshot.size / 1024 / 1024).toFixed(1)}MB
                        </Typography>
                      </Box>
                      <Button
                        size="small"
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
                            toast.show(t.rolledBack);
                            await onChanged();
                          }
                        }}
                      >
                        {t.rollback}
                      </Button>
                      <IconButton
                        size="small"
                        disabled={!canOperate}
                        onClick={async () => {
                          await api.deleteSnapshot(profile.id, snapshot.name);
                          loadSnapshots();
                        }}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Paper>
                  ))}
                  <Button
                    variant="outlined"
                    startIcon={<CameraAlt />}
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
                      loadSnapshots();
                      toast.show(t.snapshotDone);
                    }}
                  >
                    {t.newSnapshot}
                  </Button>
                </Box>
              )}
              {tab === 1 && (
                <Paper variant="outlined" sx={{ p: 2, maxHeight: 420, overflow: "auto" }}>
                  <Typography component="pre" variant="caption" sx={{ whiteSpace: "pre-wrap", m: 0 }}>
                    {logs || "—"}
                  </Typography>
                </Paper>
              )}
              {tab === 2 && (
                <List dense disablePadding>
                  {checks.map((check) => (
                    <ListItem key={check.name} disableGutters>
                      <ListItemText
                        primary={check.name}
                        secondary={check.detail}
                        slotProps={{ secondary: { noWrap: true } }}
                      />
                      <Chip
                        size="small"
                        label={check.status}
                        color={check.status === "pass" ? "success" : check.status === "fail" ? "error" : "warning"}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    </Drawer>
  );
}

function CreateDialog({
  open,
  toast,
  onClose,
  onCreated,
}: {
  open: boolean;
  toast: Toast;
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const { t } = useT();
  const [name, setName] = useState("");
  const [proxy, setProxy] = useState("");
  const [autoGeo, setAutoGeo] = useState(true);
  const [timezone, setTimezone] = useState("America/New_York");
  const [lang, setLang] = useState("en-US");
  const [tags, setTags] = useState("");
  const [startUrl, setStartUrl] = useState("");
  const [exitInfo, setExitInfo] = useState("");
  const [busy, setBusy] = useState(false);

  async function checkExit() {
    try {
      const { geo } = await api.geo(proxy || undefined);
      setExitInfo(t.exitInfo(geo.ip, geo.city, geo.country, geo.timezone, geo.lang));
    } catch {
      setExitInfo(t.detectFailed);
    }
  }

  async function submit() {
    setBusy(true);
    try {
      await api.createProfile({
        name,
        proxy: proxy || undefined,
        timezone: autoGeo ? undefined : timezone,
        lang: autoGeo ? undefined : lang,
        tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        startUrl: startUrl || undefined,
      });
      toast.show(t.created(name));
      setName("");
      setProxy("");
      setTags("");
      setStartUrl("");
      setExitInfo("");
      await onCreated();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : t.createFailed, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t.createTitle}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>{t.createBody}</DialogContentText>
        <Box sx={{ display: "grid", gap: 2 }}>
          <TextField label={t.name} placeholder={t.namePlaceholder} value={name} onChange={(e) => setName(e.target.value)} fullWidth autoFocus />
          <Box sx={{ display: "flex", gap: 1 }}>
            <TextField
              label={t.proxy}
              placeholder="socks5://user:pass@host:port"
              value={proxy}
              onChange={(e) => setProxy(e.target.value)}
              fullWidth
            />
            <Button variant="outlined" onClick={checkExit} sx={{ flexShrink: 0 }}>
              {t.checkExit}
            </Button>
          </Box>
          {exitInfo && (
            <Typography variant="body2" color="text.secondary">
              {exitInfo}
            </Typography>
          )}
          <FormControlLabel
            control={<Switch checked={autoGeo} onChange={(e) => setAutoGeo(e.target.checked)} />}
            label={t.autoGeo}
          />
          {!autoGeo && (
            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
              <TextField label={t.timezone} value={timezone} onChange={(e) => setTimezone(e.target.value)} />
              <TextField label={t.language} value={lang} onChange={(e) => setLang(e.target.value)} />
            </Box>
          )}
          <TextField label={t.tags} placeholder={t.tagsPlaceholder} value={tags} onChange={(e) => setTags(e.target.value)} fullWidth />
          <TextField label={t.startUrl} placeholder="https://example.com" value={startUrl} onChange={(e) => setStartUrl(e.target.value)} fullWidth />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t.cancel}</Button>
        <Button variant="contained" disabled={busy || !name} onClick={submit}>
          {t.createAndStart}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function UsersPage({ profiles, toast }: { profiles: Profile[]; toast: Toast }) {
  const { t } = useT();
  const ask = useAsk();
  const [users, setUsers] = useState<{ username: string; role: string; profiles: string[] }[]>([]);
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
    role === "admin" ? t.roleAdmin : role === "operator" ? t.roleOperator : t.roleViewer;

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
        toast.show(t.userCreated);
      } else {
        await api.updateUser(body);
        toast.show(t.saved);
      }
      setEditing(null);
      await load();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : t.actionFailed, "error");
    }
  }

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2.5, flexWrap: "wrap" }}>
        <Typography color="text.secondary">{t.usersBody}</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          sx={{ ml: "auto" }}
          onClick={() =>
            setEditing({ username: "", password: "", role: "operator", allBrowsers: true, selected: [], isNew: true })
          }
        >
          {t.newUser}
        </Button>
      </Box>
      <Paper sx={{ overflowX: "auto" }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>{t.username}</TableCell>
              <TableCell>{t.userRole}</TableCell>
              <TableCell>{t.accessibleBrowsers}</TableCell>
              <TableCell align="right">{t.actions}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Avatar sx={{ width: 32, height: 32, bgcolor: "primary.main", fontSize: 13 }}>A</Avatar>
                  <Typography sx={{ fontWeight: 600 }}>admin</Typography>
                </Box>
              </TableCell>
              <TableCell>
                <Chip size="small" color="primary" label={t.roleAdmin} />
              </TableCell>
              <TableCell>{t.allBrowsers}</TableCell>
              <TableCell />
            </TableRow>
            {users.map((u) => (
              <TableRow key={u.username} hover>
                <TableCell>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <Avatar sx={{ width: 32, height: 32, fontSize: 13 }}>
                      {u.username.slice(0, 1).toUpperCase()}
                    </Avatar>
                    <Typography sx={{ fontWeight: 600 }}>{u.username}</Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Chip size="small" variant="outlined" label={roleLabel(u.role)} />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 360 }}>
                    {u.profiles.includes("*")
                      ? t.allBrowsers
                      : profiles.filter((p) => u.profiles.includes(p.id)).map((p) => p.name).join(", ") || "—"}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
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
                    size="small"
                    color="error"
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
                        toast.show(t.userDeleted);
                        await load();
                      }
                    }}
                  >
                    {t.delete}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} align="center">
                  <Typography color="text.secondary" sx={{ py: 3 }}>
                    {t.noUsers}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>{editing?.isNew ? t.newUser : t.editUser}</DialogTitle>
        {editing && (
          <>
            <DialogContent>
              <Box sx={{ display: "grid", gap: 2, pt: 1 }}>
                <TextField
                  label={t.username}
                  value={editing.username}
                  disabled={!editing.isNew}
                  onChange={(e) => setEditing({ ...editing, username: e.target.value })}
                  fullWidth
                  autoFocus={editing.isNew}
                />
                <TextField
                  label={editing.isNew ? t.password : t.resetPassword}
                  type="password"
                  value={editing.password}
                  placeholder={editing.isNew ? t.userPassword : t.resetPasswordHint}
                  onChange={(e) => setEditing({ ...editing, password: e.target.value })}
                  fullWidth
                />
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {t.userRole}
                  </Typography>
                  <ToggleButtonGroup
                    exclusive
                    fullWidth
                    value={editing.role}
                    onChange={(_, value) => value && setEditing({ ...editing, role: value })}
                  >
                    <ToggleButton value="viewer">{t.roleViewer}</ToggleButton>
                    <ToggleButton value="operator">{t.roleOperator}</ToggleButton>
                    <ToggleButton value="admin">{t.roleAdmin}</ToggleButton>
                  </ToggleButtonGroup>
                  <Typography variant="caption" color="text.secondary">
                    {editing.role === "admin"
                      ? t.roleAdminDesc
                      : editing.role === "operator"
                        ? t.roleOperatorDesc
                        : t.roleViewerDesc}
                  </Typography>
                </Box>
                <FormControlLabel
                  control={
                    <Switch
                      checked={editing.allBrowsers}
                      onChange={(e) => setEditing({ ...editing, allBrowsers: e.target.checked })}
                    />
                  }
                  label={`${t.accessibleBrowsers} · ${t.allBrowsers}`}
                />
                {!editing.allBrowsers && (
                  <Paper variant="outlined" sx={{ maxHeight: 220, overflow: "auto" }}>
                    <List dense>
                      {profiles.map((p) => {
                        const checked = editing.selected.includes(p.id);
                        return (
                          <ListItemButton
                            key={p.id}
                            onClick={() =>
                              setEditing({
                                ...editing,
                                selected: checked
                                  ? editing.selected.filter((id) => id !== p.id)
                                  : [...editing.selected, p.id],
                              })
                            }
                          >
                            <Checkbox edge="start" checked={checked} tabIndex={-1} disableRipple />
                            <ListItemText primary={p.name} secondary={p.timezone} />
                          </ListItemButton>
                        );
                      })}
                    </List>
                  </Paper>
                )}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setEditing(null)}>{t.cancel}</Button>
              <Button
                variant="contained"
                onClick={save}
                disabled={!editing.username || (editing.isNew && editing.password.length < 10)}
              >
                {editing.isNew ? t.createUser : t.save}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}
