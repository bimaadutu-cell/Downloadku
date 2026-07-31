/* ============================================================
   DownloadKu — Admin Config Store
   Konfigurasi lokal browser untuk URL sumber Pinterest.
   Developed by BimzOfficial
   ============================================================ */

export interface PinterestSource {
  pin: string;
  image: string;
  title: string;
}

export interface AdminConfig {
  am: PinterestSource;
  am2: PinterestSource;
}

export const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  am: {
    pin: "https://id.pinterest.com/search/pins/?rs=typed&q=Foto%20mobil%20aesthetic",
    image: "https://i.pinimg.com/736x/f3/2f/01/f32f018f9f5fd0522dd2d2a78ee88a08.jpg",
    title: "Pinterest Search Foto mobil aesthetic",
  },
  am2: {
    pin: "https://id.pinterest.com/Riss_Kreator/_created",
    image: "https://i.pinimg.com/736x/d8/67/ab/d867abdf5127d7ab1125657ad5b45b85.jpg",
    title: "Pinterest Riss_Kreator Created",
  },
};

const KEY = "dk_admin_config_v1";

function sourceFromUrl(url: string, fallback: PinterestSource, title: string): PinterestSource {
  const clean = url.trim() || fallback.pin;
  return {
    pin: clean,
    image: clean.includes("i.pinimg.com") ? clean : fallback.image,
    title,
  };
}

export function getAdminConfig(): AdminConfig {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_ADMIN_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AdminConfig>;
    return {
      am: { ...DEFAULT_ADMIN_CONFIG.am, ...(parsed.am ?? {}) },
      am2: { ...DEFAULT_ADMIN_CONFIG.am2, ...(parsed.am2 ?? {}) },
    };
  } catch {
    return DEFAULT_ADMIN_CONFIG;
  }
}

export function saveAdminConfig(input: { amUrl: string; am2Url: string }) {
  const next: AdminConfig = {
    am: sourceFromUrl(input.amUrl, DEFAULT_ADMIN_CONFIG.am, "Admin AM Fhoto Source"),
    am2: sourceFromUrl(input.am2Url, DEFAULT_ADMIN_CONFIG.am2, "Admin AM Fhoto2 Source"),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* localStorage tidak tersedia */
  }
  window.dispatchEvent(new CustomEvent("dk:admin-config"));
  return next;
}

export function resetAdminConfig() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent("dk:admin-config"));
}

export function isPinterestUrl(url: string) {
  try {
    const host = new URL(url).hostname;
    return host.includes("pinterest.") || host.includes("pinimg.com");
  } catch {
    return false;
  }
}