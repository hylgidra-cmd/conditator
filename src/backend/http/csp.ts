// Content-Security-Policy: sahifalar uchun middleware har so'rovga yangi nonce bilan quradi,
// API va statik fayllar uchun next.config.ts nonce siz variantni beradi.
// Edge runtime da ishlaydi: Node modullari import qilinmaydi.

export const NONCE_HEADER = "x-nonce";

export function buildCsp(options: {
  nonce?: string;
  isDev?: boolean;
  httpsOnly?: boolean;
}): string {
  const script = options.nonce
    ? // strict-dynamic: nonce li Next.js skriptlari yuklagan chunklar ishlaydi, boshqa inline skript yo'q.
      `script-src 'self' 'nonce-${options.nonce}' 'strict-dynamic'`
    : "script-src 'self'";
  return [
    "default-src 'self'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    // React style={...} atributlari uchun; CSS orqali skript bajarilmaydi.
    "style-src 'self' 'unsafe-inline'",
    options.isDev ? `${script} 'unsafe-eval'` : script,
    "connect-src 'self' https://nominatim.openstreetmap.org",
    "frame-src 'none'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(options.httpsOnly ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
