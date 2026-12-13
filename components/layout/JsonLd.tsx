/**
 * Structured data block. JSON.stringify does not escape "<", so a value such as
 * an entry title containing "</script>" could close the tag early and inject
 * markup. Escaping "<" as < keeps the JSON valid and the tag closed.
 */
export function JsonLd({ data }: { data: object }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
