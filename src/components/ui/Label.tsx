/** Mono section label in the "( NAME )  01 / 07" form from the playbook. */
export function Label({ children, index, total, className = '' }: { children: string; index?: number; total?: number; className?: string }) {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <span className="label">( {children} )</span>
      {index !== undefined && (
        <span className="index">
          {String(index).padStart(2, '0')}{total ? ` / ${String(total).padStart(2, '0')}` : ''}
        </span>
      )}
    </div>
  );
}
