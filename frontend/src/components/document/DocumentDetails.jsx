import CopyButton from "../ui/CopyButton";

export default function DocumentDetails({ record, result }) {
  const data = record ?? result;
  if (!data) return null;

  const isValid =
    typeof data.isValid === "boolean"
      ? data.isValid
      : data.status === "valid" || data.status === "verified";

  const rows = [
    [
      "Status",
      data.status ?? (isValid ? "Verified Authentic" : "Not Found / Revoked"),
    ],
    ["Issuer", data.issuer ?? data.issuedBy],
    ["Timestamp", data.timestamp ?? data.issuedAt],
    ["Document Hash", data.hash ?? data.docHash],
    ["IPFS CID", data.cid ?? data.ipfsCid],
  ];

  return (
    <section className="w-full rounded-2xl border border-stone-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
        <h3 className="text-sm font-semibold text-stone-900">Registry Record</h3>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
            isValid
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-stone-200 bg-[#f7f4ee] text-stone-700"
          }`}
        >
          {isValid ? "Valid" : "Unverified"}
        </span>
      </div>

      <dl className="divide-y divide-stone-100 text-sm">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <dt className="text-xs font-medium text-stone-500">{label}</dt>
            <dd className="flex items-center gap-2 break-all font-mono text-xs text-stone-900">
              <span>{value || "—"}</span>
              {value &&
                (label === "Issuer" ||
                  label === "Document Hash" ||
                  label === "IPFS CID") && <CopyButton value={value} />}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}