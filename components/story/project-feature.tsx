"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePresence } from "framer-motion";
import type { StorySlide } from "@/shared/types/story";
import styles from "./project-feature.module.css";

const ArchitecturalScene = dynamic(() => import("./architectural-scene").then(m=>m.ArchitecturalScene), { ssr:false });

export function ProjectFeature({ slide, index }: { slide: StorySlide; index: number }) {
  const [isPresent, safeToRemove] = usePresence();
  const [sceneReady,setSceneReady] = useState(false);
  const markReady = useCallback(()=>setSceneReady(true),[]);
  const visual = useRef<HTMLDivElement>(null);
  const motion = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, camera: 0, targetCamera: 0, frame: 0 });
  const repo = slide.visualizationData?.repository as Record<string, unknown> | undefined;
  const fullName = String(repo?.repositoryFullName ?? slide.headline);
  const name = fullName.split("/").pop() ?? fullName;

  useEffect(() => {
    const state = motion.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse), (max-width: 800px)");
    const reset = () => {
      state.targetX = 0;
      state.targetY = 0;
      state.targetCamera = 0;
      if (reduced.matches) {
        cancelAnimationFrame(state.frame);
        state.frame = 0;
        state.x = state.y = state.camera = 0;
        visual.current?.style.setProperty("--camera", "0");
        visual.current?.style.setProperty("--px", "0");
        visual.current?.style.setProperty("--py", "0");
      } else if (!state.frame) animate();
    };
    function animate() {
      visual.current?.dispatchEvent(new CustomEvent("architectural-motion",{detail:{x:state.x,y:state.y,camera:state.camera}}));
      state.x += (state.targetX - state.x) * .075;
      state.y += (state.targetY - state.y) * .075;
      state.camera += (state.targetCamera - state.camera) * .065;
      visual.current?.style.setProperty("--camera", String(state.camera));
      visual.current?.parentElement?.style.setProperty("--scene-x", String(state.x));
      visual.current?.parentElement?.style.setProperty("--scene-y", String(state.y));
      visual.current?.style.setProperty("--px", String(state.x));
      visual.current?.style.setProperty("--py", String(state.y));
      if (Math.abs(state.targetX-state.x) + Math.abs(state.targetY-state.y) + Math.abs(state.targetCamera-state.camera) > .02) state.frame = requestAnimationFrame(animate);
      else state.frame = 0;
    }
    const move = (event: PointerEvent) => {
      if (reduced.matches || event.pointerType === "touch") return;
      const box = visual.current?.parentElement?.getBoundingClientRect();
      if (!box) return;
      state.targetX = ((event.clientX-box.left)/box.width-.5)*2;
      state.targetY = ((event.clientY-box.top)/box.height-.5)*2;
      if (!state.frame) animate();
    };
    const wheel = (event: WheelEvent) => {
      if (reduced.matches) return;
      state.targetCamera = Math.max(-1, Math.min(1, state.targetCamera + event.deltaY * .001));
      if (!state.frame) animate();
    };
    const section = visual.current?.parentElement;
    section?.addEventListener("pointermove", move);
    section?.addEventListener("wheel", wheel, { passive: true });
    section?.addEventListener("pointerleave", reset);
    reduced.addEventListener("change", reset);
    return () => {
      section?.removeEventListener("pointermove", move);
      section?.removeEventListener("wheel", wheel);
      section?.removeEventListener("pointerleave", reset);
      reduced.removeEventListener("change", reset);
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    };
  }, []);

  useEffect(()=>{
    if (isPresent) return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state=motion.current;
    if (!reduced) {
      state.targetCamera=1;
      visual.current?.dispatchEvent(new CustomEvent("architectural-motion",{detail:{x:state.x,y:state.y,camera:1}}));
    }
    const timer=window.setTimeout(()=>safeToRemove?.(),reduced ? 0 : 360);
    return ()=>window.clearTimeout(timer);
  },[isPresent,safeToRemove]);

  return <section className={styles.section} data-exiting={!isPresent} aria-label="Flagship project">
    <div className={styles.visual} ref={visual} aria-hidden="true">
      <div className={styles.atmosphere}/>
      <div className={styles.risingScene}>
      <div className={styles.architecture} data-scene-ready={sceneReady}>
        <div className={styles.facade}/>
        <div className={styles.reflection}/>
        <ArchitecturalScene onReady={markReady}/>
      </div>
      </div>
      <div className={styles.shade}/>
      <div className={styles.light}/>
    </div>
    <div className={styles.projectName}><span>{fullName}</span></div>
    <div className={styles.info}>
      <p>CHAPTER {String(index+1).padStart(2,"0")} // FLAGSHIP PROJECT</p>
      <h1>{name}</h1>
      <div className={styles.description}>{slide.narrative}</div>
      {repo?.repositoryUrl ? <a href={String(repo.repositoryUrl)} target="_blank" rel="noreferrer">Open repository ↗</a> : null}
    </div>
  </section>;
}
