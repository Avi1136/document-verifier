/**
 * Computes the SHA-256 digest of a File/Blob and returns it as a 0x-prefixed,
 * 64-character lowercase hex string (a valid Solidity bytes32 value).
 * The file never leaves the browser.
 */
export async function calculateSHA256(file) {
  const buffer = await file.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest("SHA-256", buffer);
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return `0x${hex}`;
}

export const isValidBytes32 = (value) => typeof value === "string" && /^0x[0-9a-fA-F]{64}$/.test(value);

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  return `${value.toFixed(value < 10 ? 2 : 1)} ${units[i]}`;
}

export const shortAddress = (address) =>
  address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "";
