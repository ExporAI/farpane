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

import { statusChip, useTakeover, type Toast } from "@/components/shared";

export function UsersPage({ profiles, toast }: { profiles: Profile[]; toast: Toast }) {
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
