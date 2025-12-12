import React from "react";

export function Card({ children, className = "" }) {
  return (
    <div className={`border rounded-xl bg-white shadow ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ children }) {
  return <div className="p-4 border-b">{children}</div>;
}

export function CardTitle({ children }) {
  return <h3 className="text-lg font-bold">{children}</h3>;
}

export function CardContent({ children, className = "" }) {
  return <div className={`p-4 ${className}`}>{children}</div>;
}
