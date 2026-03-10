import crypto from "crypto";

export function newVerificationCode() {
  // 20 chars URL-safe-ish (base64url without padding)
  return crypto.randomBytes(15).toString("base64url");
}

export function renderCertificateHtml(templateHtml: string, vars: Record<string, string>) {
  let out = templateHtml;
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{{${k}}}`, escapeHtml(v));
  }
  return out;
}

function escapeHtml(input: string) {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

