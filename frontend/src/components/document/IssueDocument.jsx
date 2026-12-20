import { useCallback, useEffect, useRef, useState } from "react";
import {
  Ban,
  CheckCircle,
  ExternalLink,
  Key,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { CHAIN_NAME, CONFIG_ERROR, IPFS_API_URL } from "../../config";
import { useFileHash } from "../../hooks/useFileHash";
import { friendlyError } from "../../utils/errors";
import { getReadContract, getWriteContract } from "../../utils/ethereum";
import { uploadToIPFS } from "../../utils/ipfs";
import Notice from "../ui/Notice";
import DocumentDetails from "./DocumentDetails";
import FileDropzone from "./FileDropzone";
import FileSummary from "./FileSummary";

function normalizeLookup(raw, hash) {
  if (!raw) return null;
  const issuer = raw.issuer ?? raw[0] ?? "";
  const cid = raw.cid ?? raw.ipfsCid ?? raw[1] ?? "";
  const rawTimestamp = raw.timestamp ?? raw.issuedAt ?? raw[2] ?? 0;
  const revoked = Boolean(raw.revoked ?? raw[3] ?? false);

  const hasIssuer =
    Boolean(issuer) &&
    issuer !== "0x0000000000000000000000000000000000000000";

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
    isValid: hasIssuer && !revoked,
    status: !hasIssuer ? "not_found" : revoked ? "revoked" : "valid",
  };
}

export default function IssueDocument({ wallet }) {
  const { file, hash, hashing, error: hashError, select, reset } = useFileHash();
  const [rejection, setRejection] = useState("");
  const [uploadCopy, setUploadCopy] = useState(false);
  const [cid, setCid] = useState("");
  const [txHash, setTxHash] = useState("");
  const [lookup, setLookup] = useState(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const requestIdRef = useRef(0);

  const account = wallet?.account;

  const refreshLookup = useCallback(async (targetHash) => {
    if (!targetHash || CONFIG_ERROR) return;
    const reqId = ++requestIdRef.current;
    try {
      const contract = await getReadContract();
      const raw = await contract.verifyDocument(targetHash);
      if (reqId !== requestIdRef.current) return;
      const normalized = normalizeLookup(raw, targetHash);
      setLookup(normalized);
      if (normalized?.cid) {
        setCid(normalized.cid);
      }
    } catch {
      if (reqId !== requestIdRef.current) return;
      setLookup(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function checkOwner() {
      if (!account || CONFIG_ERROR) {
        if (active) setIsOwner(false);
        return;
      }
      try {
        const contract = await getReadContract();
        const owner = await contract.owner();
        if (active) {
          setIsOwner(
            String(owner).toLowerCase() === String(account).toLowerCase()
          );
        }
      } catch {
        if (active) setIsOwner(false);
      }
    }
    checkOwner();
    return () => {
      active = false;
    };
  }, [account]);

  useEffect(() => {
    if (hash) {
      refreshLookup(hash);
    }
  }, [hash, refreshLookup]);

  const handleFile = async (selectedFile) => {
    setRejection("");
    setMessage(null);
    setTxHash("");
    setCid("");
    setLookup(null);
    await select(selectedFile);
  };

  const sendTransaction = async (action, pendingLabel) => {
    if (!file || !hash) {
      setMessage({ tone: "error", text: "Choose a document first." });
      return;
    }
    if (!account) {
      setMessage({
        tone: "error",
        text: `Connect your wallet on ${CHAIN_NAME} first.`,
      });
      return;
    }

    setWorking(true);
    setMessage({ tone: "info", text: pendingLabel });
    setTxHash("");

    try {
      let resolvedCid = cid;
      if (uploadCopy && IPFS_API_URL && !resolvedCid) {
        setMessage({ tone: "info", text: "Uploading a copy to IPFS..." });
        const uploaded = await uploadToIPFS(file, IPFS_API_URL);
        resolvedCid =
          typeof uploaded === "string"
            ? uploaded
            : uploaded?.cid ?? uploaded?.IpfsHash ?? uploaded?.hash ?? "";
        setCid(resolvedCid);
      }

      const contract = await getWriteContract();
      const tx = await action(contract, resolvedCid);
      setTxHash(tx.hash);
      setMessage({
        tone: "info",
        text: "Transaction submitted. Waiting for confirmation...",
      });
      await tx.wait();
      setMessage({ tone: "success", text: "Transaction confirmed on-chain." });
      await refreshLookup(hash);
    } catch (err) {
      setMessage({ tone: "error", text: friendlyError(err) });
    } finally {
      setWorking(false);
    }
  };

  const handleIssue = () =>
    sendTransaction(
      (contract, resolvedCid) => contract.addDocument(hash, resolvedCid || ""),
      "Preparing issuance transaction..."
    );

  const handleRevoke = () =>
    sendTransaction(
      (contract) => contract.revokeDocument(hash),
      "Preparing revocation transaction..."
    );

  const handleClear = () => {
    setRejection("");
    setMessage(null);
    setTxHash("");
    setCid("");
    setLookup(null);
    reset();
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Issue or Revoke Document
            </h2>
            <p className="mt-1 text-xs text-stone-500">
              Admin workflow for recording SHA-256 attestations and optional
              IPFS CIDs on {CHAIN_NAME}.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              isOwner
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-stone-200 bg-[#f7f4ee] text-stone-600"
            }`}
          >
            <Key className="h-3.5 w-3.5" />
            {account
              ? isOwner
                ? "Contract Owner"
                : "Non-Owner Account"
              : "Wallet Disconnected"}
          </span>
        </div>

        <FileDropzone
          onFile={handleFile}
          onReject={setRejection}
          disabled={working}
          title="Click to choose an official document, or drag & drop it here"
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

        {(file || hash || hashing) && (
          <div className="mt-5 space-y-4">
            <FileSummary file={file} hash={hash} hashing={hashing} cid={cid} />

            {IPFS_API_URL && (
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 bg-[#f7f4ee]/60 p-3.5 text-sm">
                <input
                  type="checkbox"
                  checked={uploadCopy}
                  disabled={working}
                  onChange={(e) => setUploadCopy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-stone-300 text-stone-900 focus:ring-stone-700"
                />
                <span>
                  <span className="block font-medium text-stone-900">
                    Also upload a copy to IPFS and store its CID on-chain.
                  </span>
                  <span className="block text-xs text-stone-500">
                    IPFS content is publicly retrievable by anyone who has the
                    CID. Don&apos;t enable this for confidential documents.
                  </span>
                </span>
              </label>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleIssue}
                disabled={working || hashing || !hash || !account}
                className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-stone-800 disabled:opacity-50"
              >
                {working ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                Issue Document
              </button>

              <button
                type="button"
                onClick={handleRevoke}
                disabled={working || hashing || !hash || !account}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-900 transition hover:bg-rose-100 disabled:opacity-50"
              >
                <Ban className="h-4 w-4" />
                Revoke Document
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={working}
                className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-700 transition hover:bg-[#f7f4ee] disabled:opacity-50"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {message && (
        <Notice tone={message.tone}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              {message.tone === "success" && (
                <CheckCircle className="h-4 w-4 shrink-0" />
              )}
              {message.text}
            </span>
            {txHash && (
              <span className="inline-flex items-center gap-1 font-mono text-xs">
                <ExternalLink className="h-3.5 w-3.5" />
                {txHash.slice(0, 10)}...{txHash.slice(-6)}
              </span>
            )}
          </div>
        </Notice>
      )}

      {lookup && lookup.status !== "unknown" && (
        <DocumentDetails record={lookup} />
      )}
    </section>
  );
}