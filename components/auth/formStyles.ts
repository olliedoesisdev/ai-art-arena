import type { CSSProperties } from "react";

export const inputStyle: CSSProperties = {
  width: "100%",
  padding: "10px 14px",
  background: "var(--color-bg-surface2)",
  border: "1px solid var(--color-border-mid)",
  borderRadius: "8px",
  color: "var(--color-text)",
  fontSize: "0.875rem",
  outline: "none",
  boxSizing: "border-box",
};

export const labelStyle: CSSProperties = {
  display: "block",
  fontSize: "0.8125rem",
  fontWeight: 500,
  color: "var(--color-text-muted)",
  marginBottom: "6px",
};

export const primaryButtonStyle = (disabled: boolean): CSSProperties => ({
  width: "100%",
  padding: "11px",
  background: disabled ? "var(--color-text-dim)" : "var(--color-purple)",
  border: "none",
  borderRadius: "8px",
  color: "var(--color-bg-base)",
  fontFamily: "var(--font-syne)",
  fontWeight: 700,
  fontSize: "0.9375rem",
  cursor: disabled ? "not-allowed" : "pointer",
  marginTop: "8px",
});

export const linkButtonStyle: CSSProperties = {
  background: "none",
  border: "none",
  padding: 0,
  color: "var(--color-purple-light)",
  cursor: "pointer",
  fontSize: "0.8125rem",
  fontWeight: 600,
};

const noticeBase: CSSProperties = {
  borderRadius: "8px",
  padding: "10px 14px",
  fontSize: "0.875rem",
};

export const errorNoticeStyle: CSSProperties = {
  ...noticeBase,
  background: "var(--color-status-error-dim)",
  border: "1px solid var(--color-status-error-border)",
  color: "var(--color-status-error)",
};

export const successNoticeStyle: CSSProperties = {
  ...noticeBase,
  background: "var(--color-status-success-dim)",
  border: "1px solid var(--color-status-success-border)",
  color: "var(--color-status-success)",
};
