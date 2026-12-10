"use client";

import { useEffect, useState } from "react";

const identityCards = [
  { name: "Coding Identity", category: "CODING IDENTITY", caption: "A STORY IN THE MAKING", mark: "✳", style: "original" },
  { name: "Google Antigravity", category: "AGENTIC DEVELOPMENT", caption: "IDEAS IN ORBIT", mark: "Antigravity", style: "antigravity" },
  { name: "Claude", category: "CLAUDE · ANTHROPIC", caption: "THOUGHTFUL BY DESIGN", mark: "Claude", style: "claude" },
  { name: "OpenAI Codex", category: "OPENAI · CODEX", caption: "FROM PROMPT TO PULL REQUEST", mark: "Codex", style: "codex" },
  { name: "Alibaba Qwen", category: "QWEN · ALIBABA", caption: "OPEN MODELS, NEW IDEAS", mark: "Qwen", style: "qwen" },
  { name: "Trae", category: "TRAE · BUILT FOR BUILDERS", caption: "MAKE THE NEXT THING", mark: "Trae", style: "trae" },
];

export function CodingIdentityStack() {
  const [frontIndex, setFrontIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(media.matches);
    updatePreference();
    media.addEventListener("change", updatePreference);

    let timer: ReturnType<typeof setInterval> | undefined;
    if (!media.matches) {
      timer = setInterval(() => setFrontIndex((index) => (index + 1) % identityCards.length), 3000);
    }

    return () => {
      media.removeEventListener("change", updatePreference);
      if (timer) clearInterval(timer);
    };
  }, []);

  return (
    <div className={`landing-art__mini${reducedMotion ? " is-static" : ""}`} aria-label="Coding identity tools">
      {identityCards.map((card, index) => {
        const layer = (index - frontIndex + identityCards.length) % identityCards.length;
        return (
          <article
            className={`landing-art__identity-card landing-art__identity-card--${card.style}`}
            data-layer={layer < 3 ? layer : "hidden"}
            aria-hidden={layer !== 0}
            key={card.name}
          >
            <span className="landing-art__identity-category">{card.category}</span>
            <strong className="landing-art__identity-mark" aria-label={card.name}>{card.style === "original" ? card.mark : <ToolMark style={card.style} />}</strong>
            <small className="landing-art__identity-caption">{card.caption}</small>
          </article>
        );
      })}
    </div>
  );
}

function ToolMark({ style }: { style: string }) {
  if (style === "antigravity") {
    return <img className="identity-tool-icon identity-tool-icon--antigravity" src="https://antigravity.google/assets/image/brand/antigravity-icon__full-color.svg" alt="" />;
  }
  if (style === "codex") {
    return <img className="identity-tool-icon identity-tool-icon--codex" src="https://devicons.io/devicons/icons/codex-icon.svg" alt="" />;
  }
  if (style === "claude" || style === "qwen") {
    const brandColor = style === "claude" ? "CC785C" : "615CED";
    return <img className={`identity-tool-icon identity-tool-icon--${style}`} src={`https://cdn.simpleicons.org/${style}/${brandColor}`} alt="" />;
  }
  const marks: Record<string, React.ReactNode> = {
    trae: <path transform="scale(2)" d="M24 20.541H3.428v-3.426H0V3.4h24V20.54zM3.428 17.115h17.144V6.827H3.428v10.288zm8.573-5.196l-2.425 2.424-2.424-2.424 2.424-2.424 2.425 2.424zm6.857-.001l-2.424 2.423-2.425-2.423 2.425-2.425 2.424 2.425z" />,
  };
  return <svg className={`identity-tool-icon identity-tool-icon--${style}`} viewBox="0 0 48 48" aria-hidden="true">{marks[style]}</svg>;
}
