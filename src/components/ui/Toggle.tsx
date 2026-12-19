/** Switch with a visible label and description. role="switch" for screen readers. */
export function Toggle({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; disabled?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-start justify-between gap-6 py-4 ${disabled ? 'opacity-50' : ''}`}>
      <span>
        <span className="block font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-sm text-muted">{description}</span>}
      </span>
      <button
        type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full border-[1.5px] border-ink transition-colors duration-quick ease-fn ${checked ? 'bg-ink' : 'bg-transparent'}`}
      >
        <span className={`absolute top-1/2 h-[18px] w-[18px] -translate-y-1/2 rounded-full transition-[left,background] duration-quick ease-fn ${checked ? 'left-[24px] bg-ember' : 'left-[4px] bg-ink'}`} />
      </button>
    </label>
  );
}
