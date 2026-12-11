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

export function CreateDialog({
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

