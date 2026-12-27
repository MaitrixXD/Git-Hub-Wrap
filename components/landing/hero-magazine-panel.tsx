"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { LivingContributionGrid } from "@/components/landing/living-contribution-grid";

export function HeroMagazinePanel() {
  const [transforming, setTransforming] = useState(false);
  const [showTagline, setShowTagline] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setTimeout(() => setTransforming(true), 4000);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  useEffect(() => {
    // Reveal the message as soon as the front sheet starts moving away,
    // so the back sheet never sits empty for several seconds.
    const timer = window.setTimeout(() => setShowTagline(true), 4000);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <>
      <p className={`landing-art__tagline${showTagline ? " is-visible" : ""}`}>
        <span>Your</span> <em>commits</em><br />
        <span>Your</span> <em>chaos</em><br />
        <span>Your</span> <em>comeback</em>
      </p>
      <div className={`landing-art__sheet landing-art__sheet--front${transforming ? " is-transforming" : ""}`}>
        <div className="landing-art__rule" />
        <small>A YEAR IN REVIEW</small>
        <strong>YOU<br />SHOWED<br /><em>UP.</em></strong>
        <LivingContributionGrid isTransferring={transforming} />
        <div className="landing-art__sheetfoot"><span>YOUR YEAR IN CODE</span><span>SCROLL TO REVEAL ↓</span></div>
      </div>
      <ContributionGridTransfer active={transforming} />
    </>
  );
}

function ContributionGridTransfer({ active }: { active: boolean }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const layer = layerRef.current;
    if (!active || reduceMotion || !layer) return;
    const art = layer.closest<HTMLElement>(".landing-art");
    const source = art?.querySelector<HTMLElement>(".landing-art__heat");
    const destination = art?.querySelector<HTMLElement>(".landing-art__sheet--back");
    if (!art || !source || !destination) return;

    const cells = Array.from(source.querySelectorAll<HTMLElement>("[data-grid-cell]"));
    if (!cells.length) return;

    const artRect = art.getBoundingClientRect();
    const sourceStyle = getComputedStyle(source);
    const destinationStyle = getComputedStyle(destination);
    const destinationRect = destination.getBoundingClientRect();
    const sourceCellRect = cells[0].getBoundingClientRect();
    const cellWidth = sourceCellRect.width;
    const cellHeight = sourceCellRect.height;
    const gapX = Number.parseFloat(sourceStyle.columnGap) || 4;
    const gapY = Number.parseFloat(sourceStyle.rowGap) || gapX;
    const padLeft = Number.parseFloat(destinationStyle.paddingLeft) || 20;
    const padRight = Number.parseFloat(destinationStyle.paddingRight) || 20;
    const padTop = Number.parseFloat(destinationStyle.paddingTop) || 20;
    const padBottom = Number.parseFloat(destinationStyle.paddingBottom) || 20;
    const borderLeft = Number.parseFloat(destinationStyle.borderLeftWidth) || 0;
    const borderTop = Number.parseFloat(destinationStyle.borderTopWidth) || 0;
    const contentWidth = destination.offsetWidth - borderLeft - (Number.parseFloat(destinationStyle.borderRightWidth) || 0) - padLeft - padRight;
    const contentHeight = destination.offsetHeight - borderTop - (Number.parseFloat(destinationStyle.borderBottomWidth) || 0) - padTop - padBottom;
    const gridHeight = cellHeight * 8 + gapY * 7;
    const gridWidth = cellWidth * 12 + gapX * 11;
    const movingBlackIndexes = [34, 61];
    const localGridLeft = -destination.offsetWidth / 2 + borderLeft + padLeft + Math.max(0, (contentWidth - gridWidth) / 2);
    const localGridTop = -destination.offsetHeight / 2 + borderTop + padTop + Math.max(0, contentHeight - gridHeight - 30);
    const destinationCenterX = destinationRect.left + destinationRect.width / 2;
    const destinationCenterY = destinationRect.top + destinationRect.height / 2;
    const destinationRadians = 8 * Math.PI / 180;
    const animations: Animation[] = [];

    // Match the contribution palette in the requested reference: clear lime,
    // muted green, and ink-dark squares. Snapshot by the stable base class so
    // transient ripple colors cannot tint tiles during or after the transfer.
    const sourceColors = cells.map((cell, index) => movingBlackIndexes.includes(index)
      ? "#c2df70"
      : cell.classList.contains("hot")
        ? "#171923"
      : cell.classList.contains("soft")
        ? "#9ab159"
        : "#c2df70");

    source.classList.add("is-transferring");
    layer.replaceChildren();
    layer.classList.add("is-active");

    const sourceGridRect = source.getBoundingClientRect();
    const sourceCenterX = sourceGridRect.left + sourceGridRect.width / 2 - artRect.left;
    const sourceCenterY = sourceGridRect.top + sourceGridRect.height / 2 - artRect.top;
    const targetLocalX = localGridLeft + gridWidth / 2;
    const targetLocalY = localGridTop + gridHeight / 2;
    const targetCenterX = destinationCenterX + targetLocalX * Math.cos(destinationRadians) - targetLocalY * Math.sin(destinationRadians) - artRect.left;
    const targetCenterY = destinationCenterY + targetLocalX * Math.sin(destinationRadians) + targetLocalY * Math.cos(destinationRadians) - artRect.top;
    const gridGroup = document.createElement("div");
    gridGroup.className = "landing-art__grid-flight-group";
    gridGroup.style.width = `${gridWidth}px`;
    gridGroup.style.height = `${gridHeight}px`;
    gridGroup.style.gridTemplateColumns = `repeat(12, ${cellWidth}px)`;
    gridGroup.style.gridTemplateRows = `repeat(8, ${cellHeight}px)`;
    gridGroup.style.columnGap = `${gapX}px`;
    gridGroup.style.rowGap = `${gapY}px`;
    cells.forEach((_, index) => {
      const tile = document.createElement("i");
      tile.className = "landing-art__grid-flight";
      tile.style.backgroundColor = sourceColors[index];
      gridGroup.appendChild(tile);
    });
    layer.appendChild(gridGroup);

    const sourcePivotX = sourceCenterX;
    const sourcePivotY = sourceCenterY + gridHeight / 2;
    const targetPivotX = targetCenterX;
    const targetPivotY = targetCenterY + gridHeight / 2;
    const travelX = targetPivotX - sourcePivotX;
    const travelY = targetPivotY - sourcePivotY;
    const travelDistance = Math.hypot(travelX, travelY) || 1;
    const arcX = travelY / travelDistance * -58;
    const arcY = -travelX / travelDistance * -58;
    const groupPoint = (progress: number) => ({
      x: sourcePivotX + travelX * progress + Math.sin(Math.PI * progress) * arcX,
      y: sourcePivotY + travelY * progress + Math.sin(Math.PI * progress) * arcY,
    });
    const groupTransform = (progress: number, angle: number) => {
      const point = groupPoint(progress);
      return `translate3d(${point.x - gridWidth / 2}px,${point.y - gridHeight}px,0) rotate(${angle}deg)`;
    };
    gridGroup.style.transform = groupTransform(0, -3);
    animations.push(gridGroup.animate([
      { transform: groupTransform(0, -3) },
      { transform: groupTransform(1, 8) },
    ], { duration: 2200, easing: "cubic-bezier(.22,.61,.36,1)", fill: "forwards" }));

    const cellPosition = (index: number) =>
      `translate3d(${(index % 12) * (cellWidth + gapX)}px,${Math.floor(index / 12) * (cellHeight + gapY)}px,0)`;
    const rowPath = Array.from({ length: 8 }, (_, row) => Array.from({ length: 12 }, (_, column) => row * 12 + (row % 2 ? 11 - column : column))).flat();
    const columnPath = Array.from({ length: 12 }, (_, column) => Array.from({ length: 8 }, (_, row) => (column % 2 ? 7 - row : row) * 12 + column)).flat();
    const runnerPaths = [rowPath, columnPath];
    const runnerIndexes = [...movingBlackIndexes];
    const runnerCursors = runnerPaths.map((path, index) => Math.max(0, path.indexOf(runnerIndexes[index])));
    const runners = runnerIndexes.map((index) => {
      const runner = document.createElement("i");
      runner.className = "landing-art__grid-runner";
      runner.style.width = `${cellWidth}px`;
      runner.style.height = `${cellHeight}px`;
      runner.style.transform = cellPosition(index);
      gridGroup.appendChild(runner);
      return runner;
    });
    let runnerTimer = 0;
    let runnerObserver: IntersectionObserver | undefined;
    let running = false;
    let pageVisible = !document.hidden;
    let disposed = false;
    const moveRunners = () => {
      if (disposed || !running || !pageVisible) return;
      runners.forEach((runner, runnerIndex) => {
        const path = runnerPaths[runnerIndex];
        let next = runnerIndexes[runnerIndex];
        do {
          runnerCursors[runnerIndex] = (runnerCursors[runnerIndex] + 1) % path.length;
          next = path[runnerCursors[runnerIndex]];
        } while (next === runnerIndexes[1 - runnerIndex]);
        runnerIndexes[runnerIndex] = next;
        runner.style.transform = cellPosition(next);
      });
      runnerTimer = window.setTimeout(moveRunners, 440);
    };
    runnerObserver = new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting;
      window.clearTimeout(runnerTimer);
      if (running && pageVisible) moveRunners();
    }, { threshold: 0.1 });
    runnerObserver.observe(art);
    const onVisibilityChange = () => {
      pageVisible = !document.hidden;
      window.clearTimeout(runnerTimer);
      if (pageVisible && running) moveRunners();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    running = art.getBoundingClientRect().bottom > 0 && art.getBoundingClientRect().top < window.innerHeight;
    if (running && pageVisible) moveRunners();

    return () => {
      disposed = true;
      animations.forEach((animation) => animation.cancel());
      window.clearTimeout(runnerTimer);
      runnerObserver?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      source.classList.remove("is-transferring");
      layer.replaceChildren();
      layer.classList.remove("is-active");
    };
  }, [active, reduceMotion]);

  return <div ref={layerRef} className="landing-art__grid-transfer" aria-hidden="true" />;
}
