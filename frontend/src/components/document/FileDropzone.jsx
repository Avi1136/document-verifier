export default function FileDropzone({
  onFileSelect,
  onFile,
  onChange,
  onReject,
  title = "Drop a document here, or click to browse",
  hint,
  accept = ".pdf,.png,.jpg,.jpeg",
  disabled = false,
}) {
  const emitFile = (file) => {
    if (!file || disabled) return;
    const callback = onFileSelect ?? onFile ?? onChange;
    if (typeof callback === "function") {
      callback(file);
    }
  };

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    emitFile(file);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) {
      onReject?.("No valid file was dropped.");
      return;
    }
    emitFile(file);
  };

  return (
    <label
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className={`flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-[#f7f4ee]/70 px-6 py-10 text-center transition ${
        disabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer hover:border-stone-500 hover:bg-white"
      }`}
    >
      <span className="text-sm font-medium text-stone-900">{title}</span>
      <span className="mt-1 text-xs text-stone-500">
        {hint ||
          `Local SHA-256 hashing before IPFS/contract interaction (${accept})`}
      </span>
      <input
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={handleChange}
        className="hidden"
      />
    </label>
  );
}