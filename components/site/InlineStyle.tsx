/**
 * Inline <style> block that survives hydration.
 *
 * Written as a text child (<style>{css}</style>), React escapes the quotes in the
 * CSS on the server (' becomes &#x27;), so the browser's text no longer matches,
 * the page fails hydration (React errors #425, #418, #423) and React re-renders
 * the whole page from scratch. Setting the CSS as raw HTML keeps it byte-for-byte.
 *
 * Only pass CSS written in this codebase, never user input.
 */
export default function InlineStyle({ css }: { css: string }) {
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
