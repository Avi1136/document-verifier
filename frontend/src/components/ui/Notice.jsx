const TONES = {
  info: "border-stone-200 bg-[#f7f4ee] text-stone-800",
  success: "border-emerald-200 bg-emerald-50/80 text-emerald-950",
  error: "border-rose-200 bg-rose-50/80 text-rose-950",
  warning: "border-amber-200 bg-amber-50/80 text-amber-950",
};

export default function Notice({ tone, variant = "info", title, children }) {
  const style = TONES[tone ?? variant] ?? TONES.info;

  return (
    <div className={`w-full rounded-xl border px-4 py-3 text-sm ${style}`}>
      {title && <p className="font-semibold">{title}</p>}
      {children && (
        <div className={title ? "mt-1 text-xs opacity-90" : "text-xs"}>
          {children}
        </div>
      )}
    </div>
  );
}