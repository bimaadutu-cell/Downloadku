/* ============================================================
   DownloadKu — Universal Media Downloader
   Black Neon × White Neon — Realtime Engine
   Developed by BimzOfficial
   ============================================================ */
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import BackgroundFX from "./components/BackgroundFX";
import IntroCredits from "./components/IntroCredits";
import Header from "./components/Header";
import Footer from "./components/Footer";
import DownloaderSection from "./components/DownloaderSection";
import ConvertView from "./components/ConvertView";
import CreativeToolsView from "./components/CreativeToolsView";
import AdminPanel from "./components/AdminPanel";
import { FavoritesView, HistoryView } from "./components/LibraryViews";
import StatsView from "./components/StatsView";
import InfoModal from "./components/InfoModal";
import { ToastProvider, useToast } from "./lib/toast";
import {
  EngineError,
  friendlyError,
  getTelemetry,
  initEngine,
  processMediaUrl,
  type ProcessedResult,
} from "./lib/engine";

export type View = "home" | "convert" | "tools" | "history" | "favorites" | "stats";
export type InfoKind = "about" | "privacy" | "contact";

export interface Job {
  phase: "idle" | "loading" | "ready" | "error";
  result?: ProcessedResult;
  errorTitle?: string;
  errorDesc?: string;
  errorCode?: string;
}

const pageMotion = {
  initial: { opacity: 0, y: 26, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -18, filter: "blur(5px)" },
  transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
};

function Shell() {
  const toast = useToast();
  const [adminOpen, setAdminOpen] = useState(false);
  const secretClicks = useRef(0);
  const [view, setView] = useState<View>(() => {
    const h = window.location.hash.replace("#", "");
    return (["convert", "tools", "history", "favorites", "stats"] as View[]).includes(h as View)
      ? (h as View)
      : "home";
  });
  const [intro, setIntro] = useState(() => {
    try {
      return !localStorage.getItem("dk_intro_hide");
    } catch {
      return true;
    }
  });
  const [job, setJob] = useState<Job>({ phase: "idle" });
  const [info, setInfo] = useState<InfoKind | null>(null);
  const [engineOk, setEngineOk] = useState(false);
  const [installEvt, setInstallEvt] = useState<any>(null);

  /* engine boot + telemetry listener */
  useEffect(() => {
    initEngine();
    const onEngine = () => setEngineOk(getTelemetry().ok);
    window.addEventListener("dk:engine", onEngine);
    return () => window.removeEventListener("dk:engine", onEngine);
  }, []);

  /* pwa install */
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvt(() => e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const navigate = useCallback((v: View) => {
    setView(v);
    window.location.hash = v === "home" ? "downloader" : v;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  /* sinkronisasi tombol back/forward browser */
  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace("#", "") as View | "downloader";
      if (["convert", "tools", "history", "favorites", "stats", "home", "downloader"].includes(h)) {
        setView(h === "downloader" ? "home" : (h as View));
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  /* -------------------------------------------- real processing */
  const process = useCallback(
    async (raw: string) => {
      setJob({ phase: "loading" });
      const tId = toast.loading(
        "Memproses URL",
        "Validasi → deteksi platform → metadata asli dari engine…"
      );
      try {
        const res = await processMediaUrl(raw);
        toast.resolve(
          tId,
          "success",
          "Metadata Asli Diterima",
          `${res.platform.name} • ${res.engine.ms} ms • ${new URL(res.engine.instance).hostname}`
        );
        setJob({ phase: "ready", result: res });
        setTimeout(
          () => document.getElementById("dk-result")?.scrollIntoView({ behavior: "smooth", block: "start" }),
          380
        );
      } catch (e) {
        const err = e instanceof EngineError ? e : new EngineError("unexpected");
        const title =
          err.code === "validation"
            ? "Tautan Tidak Valid"
            : err.code === "platform.unknown"
            ? "Platform Tidak Dikenali"
            : err.code === "platform.unsupported"
            ? "Platform Terdeteksi — Engine Terbatas"
            : "Pemrosesan Gagal";
        const desc = friendlyError(err.code, err.message);
        toast.resolve(tId, "error", title, desc);
        setJob({
          phase: "error",
          errorTitle: title,
          errorDesc: desc,
          errorCode: err.code.startsWith("error.") ? err.code : undefined,
        });
      }
    },
    [toast]
  );

  const reprocess = useCallback(
    (url: string) => {
      navigate("home");
      setTimeout(() => process(url), 220);
    },
    [navigate, process]
  );

  const closeIntro = useCallback((hide: boolean) => {
    if (hide) {
      try {
        localStorage.setItem("dk_intro_hide", "1");
      } catch {
        /* ignore */
      }
    }
    setIntro(false);
  }, []);

  const brandSecret = useCallback(() => {
    secretClicks.current += 1;
    window.setTimeout(() => {
      if (secretClicks.current < 7) secretClicks.current = 0;
    }, 2200);
    if (secretClicks.current >= 7) {
      secretClicks.current = 0;
      setAdminOpen(true);
      toast.push("success", "Admin Panel Terbuka", "Masukkan kredensial admin untuk konfigurasi.");
    }
  }, [toast]);

  return (
    <div className="relative min-h-svh">
      <BackgroundFX />

      <AnimatePresence>{intro && <IntroCredits onDone={closeIntro} />}</AnimatePresence>

      <Header
        view={view}
        onNavigate={navigate}
        engineOk={engineOk}
        onBrandSecret={brandSecret}
        onInstall={
          installEvt
            ? async () => {
                await installEvt.prompt();
                setInstallEvt(null);
              }
            : null
        }
      />

      <main className="relative pb-8">
        <AnimatePresence mode="wait">
          {view === "home" && (
            <motion.div key="home" {...pageMotion}>
              <DownloaderSection
                job={job}
                engineOk={engineOk}
                onProcess={process}
                onReset={() => setJob({ phase: "idle" })}
              />
            </motion.div>
          )}
          {view === "convert" && (
            <motion.section key="convert" {...pageMotion} className="pt-32 md:pt-36 px-4 md:px-6">
              <ConvertView />
            </motion.section>
          )}
          {view === "tools" && (
            <motion.section key="tools" {...pageMotion} className="pt-32 md:pt-36 px-4 md:px-6">
              <CreativeToolsView />
            </motion.section>
          )}
          {view === "history" && (
            <motion.section key="history" {...pageMotion} className="pt-32 md:pt-36 px-4 md:px-6">
              <HistoryView onReprocess={reprocess} />
            </motion.section>
          )}
          {view === "favorites" && (
            <motion.section key="favorites" {...pageMotion} className="pt-32 md:pt-36 px-4 md:px-6">
              <FavoritesView onReprocess={reprocess} />
            </motion.section>
          )}
          {view === "stats" && (
            <motion.section key="stats" {...pageMotion} className="pt-32 md:pt-36 px-4 md:px-6">
              <StatsView />
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} onInfo={setInfo} />
      <InfoModal kind={info} onClose={() => setInfo(null)} />
      <AdminPanel open={adminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}
