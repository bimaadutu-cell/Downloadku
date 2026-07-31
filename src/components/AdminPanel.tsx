/* ============================================================
   DownloadKu — Hidden Admin Panel
   Buka dengan klik text DownloadKu 7x. Developed by BimzOfficial
   ============================================================ */
import { cloneElement, useEffect, useState, type ReactElement } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LockKeyhole, Save, RotateCcw, ShieldCheck, X, LogOut } from "lucide-react";
import { getAdminConfig, isPinterestUrl, resetAdminConfig, saveAdminConfig } from "../lib/adminConfig";
import { useToast } from "../lib/toast";

interface Props {
  open: boolean;
  onClose: () => void;
}

const ADMIN_USER = "admin098";
const ADMIN_PASS = "admin?0987";
const AUTH_KEY = "dk_admin_auth_v1";

export default function AdminPanel({ open, onClose }: Props) {
  const toast = useToast();
  const [authed, setAuthed] = useState(() => {
    try {
      return sessionStorage.getItem(AUTH_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [cfg, setCfg] = useState(() => getAdminConfig());
  const [amUrl, setAmUrl] = useState(cfg.am.pin);
  const [am2Url, setAm2Url] = useState(cfg.am2.pin);

  useEffect(() => {
    if (!open) return;
    const latest = getAdminConfig();
    setCfg(latest);
    setAmUrl(latest.am.pin);
    setAm2Url(latest.am2.pin);
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const login = () => {
    if (username === ADMIN_USER && password === ADMIN_PASS) {
      setAuthed(true);
      try {
        sessionStorage.setItem(AUTH_KEY, "1");
      } catch {
        /* ignore */
      }
      toast.push("success", "Admin Login Berhasil", "Panel konfigurasi dibuka.");
      return;
    }
    toast.push("error", "Login Gagal", "Username atau password admin salah.");
  };

  const save = () => {
    if (!isPinterestUrl(amUrl) || !isPinterestUrl(am2Url)) {
      toast.push("warning", "URL Tidak Valid", "Masukkan URL Pinterest atau CDN i.pinimg.com yang valid.");
      return;
    }
    const next = saveAdminConfig({ amUrl, am2Url });
    setCfg(next);
    toast.push("success", "Konfigurasi Disimpan", "AM Fhoto dan AM Fhoto2 diperbarui.");
  };

  const reset = () => {
    resetAdminConfig();
    const next = getAdminConfig();
    setCfg(next);
    setAmUrl(next.am.pin);
    setAm2Url(next.am2.pin);
    toast.push("warning", "Konfigurasi Direset", "URL Pinterest kembali ke default.");
  };

  const logout = () => {
    setAuthed(false);
    setUsername("");
    setPassword("");
    try {
      sessionStorage.removeItem(AUTH_KEY);
    } catch {
      /* ignore */
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[240] bg-black/75 backdrop-blur-md grid place-items-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-deep rounded-[28px] w-full max-w-xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-2xl grid place-items-center border border-white/15 bg-white/[0.05]">
                  <LockKeyhole size={17} className="text-white" />
                </div>
                <div>
                  <p className="font-display font-bold text-white">Hidden Admin Panel</p>
                  <p className="text-[10px] text-zinc-500 tracking-[0.22em] uppercase">DownloadKu config</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="size-9 grid place-items-center rounded-xl border border-white/12 text-zinc-400 hover:text-white hover:border-white/40 transition-all"
                aria-label="Tutup admin panel"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 md:p-6">
              {!authed ? (
                <div className="space-y-4">
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Login admin diperlukan untuk mengubah URL sumber Pinterest. Panel ini hanya
                    tersimpan di browser lokal dan aman untuk deploy statis di Vercel.
                  </p>
                  <AdminField label="Username">
                    <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
                  </AdminField>
                  <AdminField label="Password">
                    <input
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      type="password"
                      autoComplete="current-password"
                      onKeyDown={(e) => e.key === "Enter" && login()}
                    />
                  </AdminField>
                  <button onClick={login} className="btn-primary rounded-xl w-full py-3 text-sm font-display font-bold">
                    <span className="shine" />
                    Login Admin
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-xs text-zinc-400 flex gap-2 leading-relaxed">
                    <ShieldCheck size={14} className="shrink-0 mt-0.5 text-zinc-300" />
                    URL yang disimpan akan dipakai langsung oleh AM Fhoto dan AM Fhoto2 setelah
                    panel ditutup atau halaman Tools dibuka ulang.
                  </div>

                  <AdminField label="URL Pinterest AM Fhoto">
                    <input value={amUrl} onChange={(e) => setAmUrl(e.target.value)} />
                  </AdminField>
                  <AdminField label="URL Pinterest AM Fhoto2">
                    <input value={am2Url} onChange={(e) => setAm2Url(e.target.value)} />
                  </AdminField>

                  <div className="grid sm:grid-cols-2 gap-2 text-[10px] text-zinc-600">
                    <div className="rounded-xl border border-white/10 p-3 truncate">AM aktif: {cfg.am.pin}</div>
                    <div className="rounded-xl border border-white/10 p-3 truncate">AM2 aktif: {cfg.am2.pin}</div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2">
                    <button onClick={save} className="btn-primary rounded-xl py-3 text-xs font-display font-bold flex items-center justify-center gap-2">
                      <span className="shine" />
                      <Save size={14} /> Simpan
                    </button>
                    <button onClick={reset} className="btn-ghost rounded-xl py-3 text-xs font-semibold text-white flex items-center justify-center gap-2">
                      <RotateCcw size={14} /> Reset
                    </button>
                    <button onClick={logout} className="btn-ghost rounded-xl py-3 text-xs font-semibold text-white flex items-center justify-center gap-2">
                      <LogOut size={14} /> Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AdminField({ label, children }: { label: string; children: ReactElement<{ className?: string }> }) {
  const child = cloneElement(children, {
    className: `w-full bg-transparent outline-none text-sm text-white placeholder:text-zinc-600 px-4 py-3.5 ${children.props.className ?? ""}`,
  });
  return (
    <label className="block">
      <span className="block text-[10px] tracking-[0.24em] uppercase text-zinc-500 mb-2">{label}</span>
      <span className="input-neon block rounded-2xl bg-black/50 border border-white/12 transition-all">
        {child}
      </span>
    </label>
  );
}