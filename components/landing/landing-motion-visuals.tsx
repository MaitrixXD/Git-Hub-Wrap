"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";

export function KineticIntroHeading() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const heading = headingRef.current;
    if (!heading || reduceMotion || !("IntersectionObserver" in window)) return;

    heading.classList.add("is-armed");
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      heading.classList.remove("is-armed");
      heading.classList.add("is-revealed");
      observer.disconnect();
    }, { threshold: 0.25 });

    observer.observe(heading);
    return () => observer.disconnect();
  }, [reduceMotion]);

  return (
    <h2 ref={headingRef} className="landing-intro-title" aria-label="Your year had more than commits.">
      <span className="landing-intro-title__line" aria-hidden="true">Your year had</span>
      <span className="landing-intro-title__line landing-intro-title__line--more" data-text="more" aria-hidden="true">more</span>
      <span className="landing-intro-title__line" aria-hidden="true">than commits.</span>
    </h2>
  );
}

export function AnimatedStreakCount() {
  const countRef = useRef<HTMLSpanElement>(null);
  const startedRef = useRef(false);
  const [count, setCount] = useState(28);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const element = countRef.current;
    if (!element || reduceMotion) return;

    let timeouts: ReturnType<typeof setTimeout>[] = [];
    const revealCount = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      setCount(1);
      const sequence = [2, 3, 6, 7, 8, 10, 14, 17, 20, 23, 26, 28];
      sequence.forEach((value, index) => {
        timeouts.push(setTimeout(() => setCount(value), 100 + index * 90));
      });
      observer.disconnect();
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) revealCount();
    }, { threshold: 0.3 });
    observer.observe(element);
    return () => {
      observer.disconnect();
      timeouts.forEach(clearTimeout);
    };
  }, [reduceMotion]);

  return <strong className="landing-preview-card__streak" aria-label="28 days"><span ref={countRef} aria-hidden="true">{count}</span> days</strong>;
}

export function NightOwlStar() {
  return (
    <svg className="landing-preview-card__glyph" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {Array.from({ length: 8 }, (_, index) => (
        <line
          key={index}
          x1="50" y1="50" x2="50" y2="6"
          style={{ "--ray-angle": `${index * 45}deg`, "--ray-delay": `${index * 90}ms`, "--ray-duration": `${6.8 + (index % 3) * 0.35}s` } as CSSProperties}
        />
      ))}
    </svg>
  );
}

function useViewportMotion(ref: { current: HTMLElement | null }) {
  const [active, setActive] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element || reduceMotion || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), {
      threshold: 0.12,
      rootMargin: "24px 0px",
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, reduceMotion]);

  return active;
}

export function IdentityCodeMark() {
  const markRef = useRef<HTMLDivElement>(null);
  const active = useViewportMotion(markRef);

  return (
    <div ref={markRef} className={`landing-identity${active ? " is-active" : ""}`} aria-hidden="true">
      <span>YOUR CODE</span>
      <strong>
        <span className="landing-identity__brace landing-identity__brace--left">{"{"}</span>
        <span className="landing-identity__quotes" aria-hidden="true">
          <span className="landing-identity__code-window">
            <span className="landing-identity__code-track">
              <code>{`const year = 2026;\nconst story = [];\n\nfor (const idea of ideas) {\n  const draft = build(idea);\n  if (draft.works) story.push(draft);\n}\n\ngit commit -m "keep going"\nawait nextChapter();\nreturn story;`}</code>
              <code aria-hidden="true">{`const year = 2026;\nconst story = [];\n\nfor (const idea of ideas) {\n  const draft = build(idea);\n  if (draft.works) story.push(draft);\n}\n\ngit commit -m "keep going"\nawait nextChapter();\nreturn story;`}</code>
            </span>
          </span>
        </span>
        <span className="landing-identity__brace landing-identity__brace--right">{"}"}</span>
      </strong>
      <i>SHAPED BY CURIOSITY</i>
    </div>
  );
}

const projectBlocks = [
  { width: "78%", top: "9%", duration: "3.2s", delay: "-1.05s" },
  { width: "61%", top: "34%", duration: "2.85s", delay: "-2.1s" },
  { width: "88%", top: "59%", duration: "3.7s", delay: "-0.45s" },
  { width: "69%", top: "82%", duration: "3.35s", delay: "-2.65s" },
];

export function ProjectFlowVisual() {
  const visualRef = useRef<HTMLDivElement>(null);
  const active = useViewportMotion(visualRef);

  return (
    <div ref={visualRef} className={`landing-creation__motion${active ? " is-active" : ""}`} aria-hidden="true">
      <div className="landing-creation__projects">
        {projectBlocks.map((block, index) => (
          <i
            className={`landing-creation__project landing-creation__project--${index + 1}`}
            key={index}
            style={{ "--project-width": block.width, "--project-top": block.top, "--project-duration": block.duration, "--project-delay": block.delay } as CSSProperties}
          >
            <span /><span />
          </i>
        ))}
      </div>
      <strong>
        <svg viewBox="0 0 64 64" focusable="false">
          <path className="landing-creation__shaft" d="M11 53 53 11" />
          <path className="landing-creation__head-one" d="M31 11h22" />
          <path className="landing-creation__head-two" d="M53 11v22" />
        </svg>
      </strong>
    </div>
  );
}
