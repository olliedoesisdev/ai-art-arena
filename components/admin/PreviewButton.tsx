"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function PreviewButton({ contestId }: { contestId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handlePreview() {
    if (!confirm("Set this contest to Preview? It will be publicly visible with artworks shown but voting disabled.")) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/v1/admin/contests/${contestId}/preview`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? "Failed to set preview");
      }
      toast.success("Contest is now in Preview mode");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to set preview");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handlePreview}
      disabled={loading}
      style={{
        fontSize: "0.8125rem",
        fontWeight: 600,
        color: loading ? "var(--color-text-dim)" : "var(--color-purple-light)",
        background: "transparent",
        border: `1px solid ${loading ? "var(--color-border-subtle)" : "rgba(139,92,246,0.4)"}`,
        borderRadius: "8px",
        padding: "8px 16px",
        cursor: loading ? "not-allowed" : "pointer",
      }}
    >
      {loading ? "Setting..." : "Set to Preview"}
    </button>
  );
}
