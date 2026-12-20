import CopyButton from "../ui/CopyButton";

export default function FileSummary({ file, hash, cid }) {
  if (!file && !hash) return null;

  const kb = file ? (file.size / 1024).toFixed(1) : null;

  return (
    <div className="grid w-full grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">File</p>
        <p className="mt-1 truncate text-sm font-medium text-slate-900">
          {file ? `${file.name} (${kb} KB)` : "—"}
        </p>
      </div>

      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">SHA-256</p>
          {hash && <CopyButton value={hash} />}
        </div>
        <p className="mt-1 truncate font-mono text-xs text-slate-700">{hash || "Computing..."}</p>
      </div>

      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">IPFS CID</p>
          {cid && <CopyButton value={cid} />}
        </div>
        <p className="mt-1 truncate font-mono text-xs text-slate-700">{cid || "Pending"}</p>
      </div>
    </div>
  );
}