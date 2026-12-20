import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldX,
} from "lucide-react";
import { CONTRACT_ADDRESS, CONFIG_ERROR } from "../../config";
import { useFileHash } from "../../hooks/useFileHash";
import { friendlyError } from "../../utils/errors";
import { getReadContract } from "../../utils/ethereum";
import CopyButton from "../ui/CopyButton";
import Notice from "../ui/Notice";
import DocumentDetails from "./DocumentDetails";
import FileDropzone from "./FileDropzone";
import FileSummary from "./FileSummary";

function normalizeRecord(raw, hash) {
  if (!raw) return null;

  const issuer = raw.issuer ?? raw[0] ?? "";
  const cid = raw.cid ?? raw.ipfsCid ?? raw[1] ?? "";
  const rawTimestamp = raw.timestamp ?? raw.issuedAt ?? raw[2] ?? 0;
  const revoked = Boolean(raw.revoked ?? raw[3] ?? false);

  const hasIssuer =
    Boolean(issuer) &&
    issuer !== "0x0000000000000000000000000000000000000000";

  let status = "unknown";
  let isValid = false;
  if (!hasIssuer) {
    status = "not_found";
  } else if (revoked) {
    status = "revoked";
  } else {
    status = "valid";
    isValid = true;
  }

  const numericTs = Number(rawTimestamp);
  const timestamp =
    numericTs > 0
      ? new Date(numericTs * 1000).toLocaleString()
      : rawTimestamp
        ? String(rawTimestamp)
        : "—";

  return {
    hash,
    issuer,
    cid,
    timestamp,
    revoked,
    isValid,
    status,
  };
}

export default function VerifyDocument() {
  const { file, hash, hashing, error: hashError, select, reset } = useFileHash();
  const [rejection, setRejection] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const verifyHash = useCallback(async (targetHash) => {
    if (!targetHash) return;
    if (CONFIG_ERROR || !CONTRACT_ADDRESS) {
      setError(CONFIG_ERROR || "Contract address is not configured.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const contract = await getReadContract();
      const raw = await contract.verifyDocument(targetHash);
      setResult(normalizeRecord(raw, targetHash));
    } catch (err) {
      setError(friendlyError(err));
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hash) {
      verifyHash(hash);
    }
  }, [hash, verifyHash]);

  const handleFile = async (selectedFile) => {
    setRejection("");
    setError("");
    setResult(null);
    await select(selectedFile);
  };

  const handleReset = () => {
    setRejection("");
    setError("");
    setResult(null);
    reset();
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Verify Document Integrity
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Select a document to compute its SHA-256 digest locally and query
              the registry contract.
            </p>
          </div>
          {(file || hash || result) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-[#f7f4ee]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>

        <FileDropzone
          onFile={handleFile}
          onReject={setRejection}
          title="Click to choose a file, or drag & drop it here"
          hint="Any file type · Hashed locally before verification"
        />

        {rejection && (
          <div className="mt-4">
            <Notice tone="warning">{rejection}</Notice>
          </div>
        )}

        {hashError && (
          <div className="mt-4">
            <Notice tone="error">{friendlyError(hashError)}</Notice>
          </div>
        )}
      </div>

      {(file || hash || hashing) && (
        <FileSummary
          file={file}
          hash={hash}
          hashing={hashing}
          cid={result?.cid || ""}
        />
      )}

      {loading && (
        <Notice tone="info">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking on-chain registry...
          </span>
        </Notice>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      {result && !loading && (
        <div className="space-y-4">
          {result.status === "valid" && (
            <Notice tone="success" title="Authentic Document">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle className="h-4 w-4" />
                This document hash is registered and currently active.
              </span>
            </Notice>
          )}

          {result.status === "revoked" && (
            <Notice tone="warning" title="Document Revoked">
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" />
                This document hash was issued previously, then revoked.
              </span>
            </Notice>
          )}

          {result.status === "not_found" && (
            <Notice tone="error" title="Not Found in Registry">
              <span className="inline-flex items-center gap-1.5">
                <ShieldX className="h-4 w-4" />
                No attestation matches this SHA-256 digest.
              </span>
            </Notice>
          )}

          {result.hash && (
            <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs">
              <span className="break-all font-mono text-stone-600">
                {result.hash}
              </span>
              <CopyButton value={result.hash} label="Copy Hash" />
            </div>
          )}

          {result.status !== "unknown" && <DocumentDetails record={result} />}
        </div>
      )}
    </section>
  );
}