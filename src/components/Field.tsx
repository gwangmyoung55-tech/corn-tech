export function Field({ label, name, defaultValue, type = "text", required, placeholder, className, hint, inputMode, readOnly }: {
  label: string; name: string; defaultValue?: string | number | null; type?: string; required?: boolean;
  placeholder?: string; className?: string; hint?: string; readOnly?: boolean;
  inputMode?: "numeric" | "decimal" | "tel" | "email" | "text";
}) {
  return (
    <div className={className}>
      <label className="label" htmlFor={name}>{label}{required && <span className="text-red-500"> *</span>}</label>
      <input id={name} name={name} type={type} defaultValue={defaultValue ?? ""} required={required}
        placeholder={placeholder} inputMode={inputMode} readOnly={readOnly}
        className={`input ${inputMode === "decimal" || inputMode === "numeric" ? "text-right tabular-nums" : ""} ${readOnly ? "bg-slate-50" : ""}`} />
      {hint && <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

export function PageHeader({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end gap-2">
      <div>
        <h1 className="text-xl font-bold">{title}</h1>
        {desc && <p className="text-xs text-slate-500">{desc}</p>}
      </div>
      <div className="ml-auto flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
