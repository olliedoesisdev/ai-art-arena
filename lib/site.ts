const raw = process.env.NEXT_PUBLIC_SITE_URL ?? "https://votegogh.com";
// Guarantee protocol is present so canonical URLs are never bare hostnames.
export const SITE_URL = raw.startsWith("http") ? raw : `https://${raw}`;

export const SITE_NAME = "Vote Gogh";
export const SITE_TAGLINE = "Vote on the art. Gogh for the win.";

// Footer credit. Points at the source until the Directed Output portfolio site exists.
export const BUILT_BY = {
  label: "Built by Directed Output",
  href: "https://github.com/olliedoesisdev/ai-art-arena",
};
