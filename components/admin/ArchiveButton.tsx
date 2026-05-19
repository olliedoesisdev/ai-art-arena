"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function ArchiveButton({ contestId }: { contestId: string }) {
  const router = useRouter();
  const [isArchiving, setIsArchiving] = useState(false);

  async function handleArchive() {
    if (
      !confirm(
        "Are you sure you want to archive this contest? This will end voting."
      )
    ) {
      return;
    }

    setIsArchiving(true);

    try {
      const response = await fetch(`/api/v1/admin/contests/${contestId}/archive`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to archive contest");
      }

      toast.success("Contest archived successfully!");
      router.refresh();
    } catch {
      toast.error("Failed to archive contest");
    } finally {
      setIsArchiving(false);
    }
  }

  return (
    <button
      onClick={handleArchive}
      disabled={isArchiving}
      style={{
        fontSize: "0.8125rem", fontWeight: 500,
        color: isArchiving ? "var(--color-text-dim)" : "var(--color-status-warning)",
        background: "none", border: "none", cursor: isArchiving ? "not-allowed" : "pointer",
        padding: 0,
      }}
    >
      {isArchiving ? "Archiving..." : "Archive"}
    </button>
  );
}
