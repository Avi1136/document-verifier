import { useState } from "react";

export default function CopyButton({ value, label = "Copy" }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="rounded-lg border border-stone-200 bg-[#f7f4ee] px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-200/70"
    >
      {copied ? "Copied" : label}
    </button>
  );
}