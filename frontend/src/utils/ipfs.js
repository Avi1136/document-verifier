/**
 * Minimal IPFS helpers. Uploading is OPTIONAL and talks to an IPFS (Kubo) HTTP API that
 * you run yourself; no API keys are ever embedded in the frontend.
 */

/** Uploads a file via the Kubo `/api/v0/add` endpoint and returns its CID. */
export async function uploadToIPFS(file, apiUrl, fetchImpl = globalThis.fetch) {
  if (!apiUrl) throw new Error("IPFS upload is not configured (VITE_IPFS_API_URL).");

  const body = new FormData();
  body.append("file", file);

  const url = `${apiUrl.replace(/\/+$/, "")}/api/v0/add?pin=true&cid-version=1`;
  let response;
  try {
    response = await fetchImpl(url, { method: "POST", body });
  } catch {
    throw new Error("Could not reach the IPFS node. Check VITE_IPFS_API_URL and the node's CORS settings.");
  }
  if (!response.ok) throw new Error(`IPFS upload failed (HTTP ${response.status}).`);

  // Kubo answers with newline-delimited JSON; the last line describes the root object.
  const lines = (await response.text()).trim().split("\n").filter(Boolean);
  let result;
  try {
    result = JSON.parse(lines[lines.length - 1]);
  } catch {
    throw new Error("IPFS node returned an unreadable response.");
  }
  if (!result?.Hash) throw new Error("IPFS node did not return a CID.");
  return result.Hash;
}

/** Cheap sanity check (not full CID validation) used before rendering a gateway link. */
export const isLikelyCid = (value) => typeof value === "string" && /^[A-Za-z0-9]{10,128}$/.test(value);

export function ipfsGatewayUrl(cid, gateway = "https://ipfs.io/ipfs/") {
  if (!isLikelyCid(cid)) return "";
  return `${gateway.replace(/\/*$/, "/")}${cid}`;
}
