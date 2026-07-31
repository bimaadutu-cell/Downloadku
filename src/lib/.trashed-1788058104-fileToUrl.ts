/* ============================================================
   DownloadKu — File to Public URL
   Upload foto/video/audio (maks 2GB) ke temporary public URL.
   Developed by BimzOfficial
   ============================================================ */

export interface UploadProgress {
  loaded: number;
  total: number;
  pct: number;
}

export interface UploadResult {
  url: string;
  directUrl: string;
  filename: string;
  size: number;
  type: string;
}

const MAX = 2 * 1024 * 1024 * 1024;

export function validateShareFile(file: File): { ok: boolean; error?: string } {
  if (file.size > MAX) return { ok: false, error: "File melebihi batas 2GB." };
  if (!/^(image|video|audio)\//.test(file.type)) {
    return { ok: false, error: "Hanya foto, video, atau audio yang didukung." };
  }
  return { ok: true };
}

function downloadUrlFromTmpfiles(url: string) {
  try {
    const u = new URL(url);
    if (u.hostname === "tmpfiles.org" && !u.pathname.startsWith("/dl/")) {
      return `${u.origin}/dl${u.pathname}`;
    }
  } catch {
    /* ignore */
  }
  return url;
}

export function uploadFileToUrl(file: File, onProgress?: (p: UploadProgress) => void): Promise<UploadResult> {
  const check = validateShareFile(file);
  if (!check.ok) return Promise.reject(new Error(check.error));

  const safeName = `Downloadku_${file.name}`.replace(/[\\/:*?"<>|]+/g, "_");
  const renamed = new File([file], safeName, { type: file.type || "application/octet-stream" });
  const form = new FormData();
  form.append("file", renamed);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "https://tmpfiles.org/api/v1/upload");
    xhr.timeout = 30 * 60 * 1000;

    xhr.upload.onprogress = (event) => {
      const total = event.total || file.size;
      const loaded = event.loaded;
      onProgress?.({ loaded, total, pct: total > 0 ? Math.round((loaded / total) * 100) : -1 });
    };

    xhr.onerror = () => reject(new Error("Upload gagal. Server URL tidak merespons atau CORS diblokir."));
    xhr.ontimeout = () => reject(new Error("Upload timeout. Coba file lebih kecil atau koneksi lebih stabil."));
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        if (xhr.status < 200 || xhr.status >= 300 || data.status !== "success") {
          reject(new Error(data?.message || "Upload ditolak server."));
          return;
        }
        const url = String(data?.data?.url || "");
        if (!url) {
          reject(new Error("Server tidak mengembalikan URL."));
          return;
        }
        resolve({
          url,
          directUrl: downloadUrlFromTmpfiles(url),
          filename: safeName,
          size: file.size,
          type: file.type,
        });
      } catch {
        reject(new Error("Response upload tidak valid."));
      }
    };

    xhr.send(form);
  });
}

export async function copyText(text: string) {
  await navigator.clipboard.writeText(text);
}