import React from "react";
import clsx from "clsx";

export function Input({ className = "", ...props }) {
  return (
    <input
      {...props}
      className={clsx(
        "w-full px-3 py-2 border rounded-lg border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none",
        className
      )}
    />
  );
}
