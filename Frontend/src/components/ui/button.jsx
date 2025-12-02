import React from "react";
import clsx from "clsx";

export function Button({ children, className = "", variant, ...props }) {
  return (
    <button
      {...props}
      className={clsx(
        "px-4 py-2 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed",
        variant === "outline"
          ? "border border-gray-300 bg-white hover:bg-gray-100"
          : "bg-emerald-600 text-white hover:bg-emerald-700",
        className
      )}
    >
      {children}
    </button>
  );
}
