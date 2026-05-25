"use client";

import dynamic from "next/dynamic";

const Toaster = dynamic(() => import("sonner").then((m) => ({ default: m.Toaster })), { ssr: false });

export function ToasterClient() {
  return (
    <Toaster
      position="top-right"
      richColors
      toastOptions={{
        style: {
          background: "var(--color-bg-surface)",
          border: "1px solid var(--color-border-mid)",
          color: "var(--color-text)",
        },
      }}
    />
  );
}
