"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";

export function ProfileConnect({ profile, year }: { profile: string; year: number }) {
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const progressValueRef = useRef(0);
  const reduceMotion = useReducedMotion();

  function paintProgress(progress: number) {
    const line = progressRef.current;
    const fill = fillRef.current;
    const button = line?.parentElement;
    if (!button || !line || !fill) return;

    const value = Math.max(0, Math.min(1, progress));
    progressValueRef.current = value;
    fill.style.width = `${value * 100}%`;
    line.style.transform = `translateX(${(button.clientWidth - line.offsetWidth) * value}px)`;
    const green = [213, 255, 107];
    const rgb = green.map((channel) => Math.round(255 + (channel - 255) * value));
    line.style.backgroundColor = `rgb(${rgb.join(", ")})`;
  }

  function stopProgress() {
    if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = null;
  }

  function animateProgress(target: number, duration: number, onComplete?: () => void) {
    stopProgress();
    if (reduceMotion) {
      paintProgress(target);
      onComplete?.();
      return;
    }

    const start = performance.now();
    const from = progressValueRef.current;
    const distance = target - from;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      paintProgress(from + distance * eased);
      if (t < 1) animationFrameRef.current = requestAnimationFrame(step);
      else {
        animationFrameRef.current = null;
        onComplete?.();
      }
    };
    animationFrameRef.current = requestAnimationFrame(step);
  }

  function handlePointerEnter() {
    if (!pendingRef.current && !reduceMotion) {
      paintProgress(0);
      if (progressRef.current) progressRef.current.style.opacity = "1";
      animateProgress(0.5, 1450);
    }
  }

  function handlePointerLeave() {
    if (pendingRef.current) return;
    stopProgress();
    if (progressRef.current) progressRef.current.style.opacity = "0";
    paintProgress(0);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    if (progressRef.current) progressRef.current.style.opacity = "1";
    const remaining = 1 - progressValueRef.current;
    animateProgress(1, Math.max(120, 340 * remaining), () => formRef.current?.submit());
  }

  useEffect(() => () => stopProgress(), []);

  return (
    <div className="connect-permissions__buttons">
      <form ref={formRef} action="/api/auth/github" method="get" onSubmit={handleSubmit}>
        <input type="hidden" name="profile" value={`https://github.com/${profile}`} />
        <input type="hidden" name="year" value={year} />
        <Button
          className="connect-submit"
          type="submit"
          disabled={pending}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
        >
          <span className="connect-submit__label">{pending ? "Opening GitHub…" : "Continue with GitHub"}</span>
          <span className="connect-submit__arrow" aria-hidden="true">↗</span>
          <span className="connect-submit__fill" aria-hidden="true" ref={fillRef} />
          <span className="connect-submit__progress" aria-hidden="true" ref={progressRef} />
        </Button>
      </form>
      <Link className="button button--quiet" href="/">Change GitHub profile</Link>
      <p className="connect-permissions__fine">READ-ONLY PROFILE ACCESS // NO REPOSITORY WRITE PERMISSION</p>
    </div>
  );
}
