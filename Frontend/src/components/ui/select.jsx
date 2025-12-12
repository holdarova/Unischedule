import React from "react";

export function Select({ children }) {
  return <div className="relative">{children}</div>;
}

export function SelectTrigger({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`w-full border p-2 rounded-lg bg-white text-left ${className}`}
    >
      {children}
    </button>
  );
}

export function SelectContent({ children }) {
  return (
    <div className="border rounded-lg bg-white mt-1 shadow">
      {children}
    </div>
  );
}

export function SelectItem({ children, value, onClick }) {
  return (
    <div
      onClick={() => onClick?.(value)}
      className="p-2 hover:bg-gray-100 cursor-pointer"
    >
      {children}
    </div>
  );
}

export function SelectValue({ placeholder }) {
  return <span className="text-gray-600">{placeholder}</span>;
}
