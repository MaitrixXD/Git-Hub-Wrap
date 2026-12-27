import type { CSSProperties } from "react";

const badges: Record<string, { text: string; color: string; ink?: string }> = {
  javascript: { text: "JS", color: "#f7df1e", ink: "#181818" },
  typescript: { text: "TS", color: "#3178c6" },
  html: { text: "5", color: "#e44d26" },
  css: { text: "3", color: "#2965f1" },
  rust: { text: "Rs", color: "#a65d40" },
  go: { text: "Go", color: "#007d9c" },
  java: { text: "Ja", color: "#b54b35" },
  ruby: { text: "Rb", color: "#b72b32" },
  c: { text: "C", color: "#536ba4" },
  "c++": { text: "C++", color: "#386fa4" },
  "c#": { text: "C#", color: "#7650aa" },
  php: { text: "PHP", color: "#656ba1" },
  swift: { text: "Sw", color: "#e65332" },
  kotlin: { text: "Kt", color: "#7651bf" },
  shell: { text: ">_", color: "#307c53" },
  dart: { text: "Da", color: "#087da8" },
  vue: { text: "V", color: "#287957" },
  "jupyter notebook": { text: "Jn", color: "#b85f16" },
};

export function LanguageIcon({ name }: { name: string }) {
  const key = name.trim().toLowerCase();
  if (key === "python") return (
    <span className="language-icon language-icon--python" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="26" height="26">
        <path fill="#5299cc" d="M16 3c-7 0-7 3-7 7v3h8v1H7c-5 0-6 4-6 8s3 7 7 7h3v-5c0-4 3-7 7-7h6c3 0 5-2 5-6V9c0-4-4-6-13-6Z" transform="translate(1 0) scale(.92)" />
        <path fill="#ffd04b" d="M16 29c7 0 7-3 7-7v-3h-8v-1h10c5 0 6-4 6-8s-3-7-7-7h-3v5c0 4-3 7-7 7H8c-3 0-5 2-5 6v2c0 4 4 6 13 6Z" transform="translate(2 3) scale(.9)" />
        <circle cx="12" cy="7" r="1.5" fill="#e8f3ff" /><circle cx="21" cy="25" r="1.5" fill="#544017" />
      </svg>
    </span>
  );
  const badge = badges[key];
  const fallback = name.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "</>";
  return <span className="language-icon" aria-hidden="true" style={{
    "--icon-color": badge?.color ?? "#505878", "--icon-ink": badge?.ink ?? "#fff"
  } as CSSProperties}><b>{badge?.text ?? fallback}</b></span>;
}
