/**
 * Ferramentas que rodam no NAVEGADOR da storymaker durante o envio:
 * miniatura e duração dos vídeos, redução de fotos e envio com progresso.
 */

function waitFor(el: HTMLMediaElement, event: string, ms: number) {
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      el.removeEventListener(event, ok);
      el.removeEventListener("error", fail);
    };
    const ok = () => {
      cleanup();
      resolve();
    };
    const fail = () => {
      cleanup();
      reject(new Error("erro ao ler o vídeo"));
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`timeout ${event}`));
    }, ms);
    el.addEventListener(event, ok, { once: true });
    el.addEventListener("error", fail, { once: true });
  });
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.82) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/**
 * Lê a duração e tira uma miniatura (um quadro perto do começo do vídeo).
 * Se o navegador não conseguir abrir o formato (ex.: alguns .MOV do iPhone no Chrome),
 * devolve poster = null; o vídeo é enviado assim mesmo.
 */
export type MediaInfo = {
  poster: Blob | null;
  duration: number | null;
  width: number | null;
  height: number | null;
};

export async function readVideoInfo(file: File): Promise<MediaInfo> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  try {
    await waitFor(video, "loadeddata", 20000);
    const duration = Number.isFinite(video.duration) ? video.duration : null;
    video.currentTime = Math.min(0.5, (duration ?? 1) / 2);
    await waitFor(video, "seeked", 10000);
    const width = 540;
    const height = video.videoWidth ? Math.round((width * video.videoHeight) / video.videoWidth) : 960;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.drawImage(video, 0, 0, width, height);
    return {
      poster: await canvasToJpeg(canvas),
      duration,
      width: video.videoWidth || null,
      height: video.videoHeight || null,
    };
  } catch {
    return { poster: null, duration: null, width: null, height: null };
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

/**
 * Lê o tamanho de uma foto e cria uma miniatura leve para a grade (até 1000 px no lado maior).
 * O cliente continua baixando a foto original, em qualidade máxima.
 */
export async function readPhotoInfo(file: File): Promise<MediaInfo> {
  try {
    const bitmap = await createImageBitmap(file); // já respeita a rotação da câmera (EXIF)
    const { width, height } = bitmap;
    const scale = Math.min(1, 1000 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return { poster: await canvasToJpeg(canvas, 0.82), duration: null, width, height };
  } catch {
    return { poster: null, duration: null, width: null, height: null };
  }
}

export function isPhotoFile(file: File) {
  return file.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);
}

/** Reduz uma foto para no máximo `max` pixels no lado maior e converte para JPEG. */
export async function resizeImage(file: File, max = 1800): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await canvasToJpeg(canvas, 0.85);
  if (!blob) throw new Error("Não foi possível processar a imagem.");
  return blob;
}

/** Envia dados com acompanhamento de progresso (o fetch não informa progresso de envio). */
export function sendWithProgress<T = unknown>(
  method: "PUT" | "POST",
  url: string,
  body: Blob,
  onProgress?: (loaded: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.upload.onprogress = (e) => onProgress?.(e.loaded);
    xhr.onload = () => {
      let data: unknown = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) resolve(data as T);
      else reject(new Error((data as { error?: string })?.error || `Erro ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("Falha de conexão"));
    xhr.send(body);
  });
}

export async function postJson<T = unknown>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Erro ${res.status}`);
  return data as T;
}

/** Tipo do arquivo (alguns celulares mandam o arquivo sem tipo; aí deduzimos pela extensão). */
export function guessMediaType(file: File) {
  if (file.type) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "mov") return "video/quicktime";
  if (ext === "webm") return "video/webm";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "heic" || ext === "heif") return "image/heic";
  return "video/mp4";
}
