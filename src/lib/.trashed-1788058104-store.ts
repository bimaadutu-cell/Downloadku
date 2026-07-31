/* ============================================================
   DownloadKu — Local Data Store
   Riwayat, Favorit, Statistik & Pencarian — 100% lokal
   di browser pengguna. Developed by BimzOfficial
   ============================================================ */

export interface HistoryEntry {
  id: string;
  title: string;
  platform: string;
  quality: string;
  size: number;
  date: number;
  thumb?: string;
  url: string;
  kind: "video" | "audio" | "image" | "convert";
  status: "success";
}

export interface FavEntry {
  id: string;
  title: string;
  platform: string;
  url: string;
  thumb?: string;
  date: number;
}

export interface Stats {
  total: number;
  converts: number;
  todayDate: string;
  todayCount: number;
  platforms: Record<string, number>;
}

const K = {
  history: "dk_history_v1",
  favs: "dk_favs_v1",
  stats: "dk_stats_v1",
  recents: "dk_recents_v1",
};

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* penyimpanan penuh — abaikan */
  }
  window.dispatchEvent(new CustomEvent("dk:store"));
};

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/* ---------------------------------------------------------- history */

export const getHistory = (): HistoryEntry[] => read<HistoryEntry[]>(K.history, []);

export function addHistory(e: Omit<HistoryEntry, "id" | "date" | "status">) {
  const list = getHistory();
  list.unshift({ ...e, id: uid(), date: Date.now(), status: "success" });
  write(K.history, list.slice(0, 200));
}

export const removeHistory = (id: string) =>
  write(K.history, getHistory().filter((h) => h.id !== id));

export const clearHistory = () => write(K.history, []);

/* ---------------------------------------------------------- favorites */

export const getFavorites = (): FavEntry[] => read<FavEntry[]>(K.favs, []);

export const isFavorite = (url: string) => getFavorites().some((f) => f.url === url);

export function toggleFavorite(e: Omit<FavEntry, "id" | "date">): boolean {
  const list = getFavorites();
  const idx = list.findIndex((f) => f.url === e.url);
  if (idx >= 0) {
    list.splice(idx, 1);
    write(K.favs, list);
    return false;
  }
  list.unshift({ ...e, id: uid(), date: Date.now() });
  write(K.favs, list.slice(0, 100));
  return true;
}

export const removeFavorite = (id: string) =>
  write(K.favs, getFavorites().filter((f) => f.id !== id));

/* ---------------------------------------------------------- stats */

const today = () => new Date().toISOString().slice(0, 10);

export const getStats = (): Stats => {
  const s = read<Stats>(K.stats, {
    total: 0,
    converts: 0,
    todayDate: today(),
    todayCount: 0,
    platforms: {},
  });
  if (s.todayDate !== today()) {
    s.todayDate = today();
    s.todayCount = 0;
  }
  return s;
};

export function recordDownload(platform: string, kind: "video" | "audio" | "image" | "convert") {
  const s = getStats();
  s.total += 1;
  if (kind === "audio" || kind === "convert") s.converts += 1;
  s.todayCount += 1;
  s.platforms[platform] = (s.platforms[platform] || 0) + 1;
  write(K.stats, s);
}

/* ---------------------------------------------------------- recent search */

export const getRecents = (): string[] => read<string[]>(K.recents, []);

export function addRecent(q: string) {
  const clean = q.trim();
  if (!clean) return;
  const list = getRecents().filter((r) => r !== clean);
  list.unshift(clean);
  write(K.recents, list.slice(0, 8));
}

export const clearRecents = () => write(K.recents, []);

/* ---------------------------------------------------------- helpers */

export const timeAgo = (ts: number): string => {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return "baru saja";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} hari lalu`;
  return new Date(ts).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
};

export const formatDate = (ts: number): string =>
  new Date(ts).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
