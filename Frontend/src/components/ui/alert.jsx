import React from "react";

export function Alert({ children, className = "" }) {
  return (
    <div className={`p-4 rounded-lg border bg-amber-50 border-amber-300 ${className}`}>
      {children}
    </div>
  );
}

export function AlertDescription({ children }) {
  return <p className="text-sm text-amber-800">{children}</p>;
}

