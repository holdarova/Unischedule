import React from "react";

export function Avatar({ className = "", children }) {
  return (
    <div
      className={`rounded-full overflow-hidden bg-gray-200 flex items-center justify-center ${className}`}
      style={{ width: "40px", height: "40px" }}
    >
      {children}
    </div>
  );
}

export function AvatarFallback({ children, className = "" }) {
  return (
    <div
      className={`flex items-center justify-center text-gray-700 ${className}`}
      style={{ width: "100%", height: "100%" }}
    >
      {children}
    </div>
  );
}
