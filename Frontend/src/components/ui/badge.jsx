export function Badge({ children, className = "" }) {
  return (
    <span className={`px-2 py-1 text-xs rounded bg-emerald-600 text-white ${className}`}>
      {children}
    </span>
  );
}

