import React from "react";
import clsx from "clsx";

export function Sidebar({ className, children }) {
  return (
    <aside
      className={clsx(
        "w-64 h-full flex flex-col bg-white border-r border-gray-200",
        className
      )}
    >
      {children}
    </aside>
  );
}

export function SidebarHeader({ className, children }) {
  return (
    <div className={clsx("p-4 border-b border-gray-200", className)}>
      {children}
    </div>
  );
}

export function SidebarContent({ className, children }) {
  return (
    <div className={clsx("flex-1 overflow-y-auto p-3", className)}>
      {children}
    </div>
  );
}

export function SidebarFooter({ className, children }) {
  return (
    <div className={clsx("border-t border-gray-200 p-4", className)}>
      {children}
    </div>
  );
}

export function SidebarGroup({ className, children }) {
  return <div className={clsx("mb-4", className)}>{children}</div>;
}

export function SidebarGroupContent({ className, children }) {
  return <div className={clsx("space-y-2", className)}>{children}</div>;
}

export function SidebarMenu({ className, children }) {
  return <ul className={clsx("space-y-1", className)}>{children}</ul>;
}

export function SidebarMenuItem({ className, children }) {
  return <li className={clsx("", className)}>{children}</li>;
}

export function SidebarMenuButton({ className, children, asChild, ...props }) {
  const Component = asChild ? "div" : "button";
  return (
    <Component
      {...props}
      className={clsx(
        "w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition",
        className
      )}
    >
      {children}
    </Component>
  );
}

export function SidebarProvider({ children }) {
  return <>{children}</>;
}

export function SidebarTrigger({ className, ...props }) {
  return (
    <button
      {...props}
      className={clsx("p-2 rounded-md border bg-white", className)}
    >
      ☰
    </button>
  );
}
