"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

const COLUMNS = 12;
const ROWS = 8;
const CELL_COUNT = COLUMNS * ROWS;

type Pattern = "row" | "column" | "drift" | "cluster";

function randomInt(max: number) {
  return Math.floor(Math.random() * max);
}

function makePath(pattern: Pattern, origin: number): number[] {
  const originRow = Math.floor(origin / COLUMNS);
  const originColumn = origin % COLUMNS;

  if (pattern === "row") {
    let column = originColumn;
    let direction = Math.random() > 0.5 ? 1 : -1;
    const path = [origin];
    for (let step = 0; step < 16; step += 1) {
      if (column + direction < 0 || column + direction >= COLUMNS) direction *= -1;
      column += direction;
      path.push(originRow * COLUMNS + column);
    }
    return path;
  }

  if (pattern === "column") {
    let row = originRow;
    let direction = Math.random() > 0.5 ? 1 : -1;
    const path = [origin];
    for (let step = 0; step < 16; step += 1) {
      if (row + direction < 0 || row + direction >= ROWS) direction *= -1;
      row += direction;
      path.push(row * COLUMNS + originColumn);
    }
    return path;
  }

  let row = originRow;
  let column = originColumn;
  let heading = { row: 0, column: Math.random() > 0.5 ? 1 : -1 };
  const path = [origin];
  const steps = 16;
  for (let step = 0; step < steps; step += 1) {
    if (Math.random() < (pattern === "cluster" ? 0.52 : 0.42)) {
      const directions = [
        { row: 0, column: 1 }, { row: 0, column: -1 },
        { row: 1, column: 0 }, { row: -1, column: 0 },
        { row: 1, column: 1 }, { row: 1, column: -1 },
        { row: -1, column: 1 }, { row: -1, column: -1 },
      ];
      const directionIndex = randomInt(directions.length);
      heading = directions[directionIndex];
    }
    let nextRow = row + heading.row;
    let nextColumn = column + heading.column;
    if (nextRow < 0 || nextRow >= ROWS || nextColumn < 0 || nextColumn >= COLUMNS) {
      heading = { row: -heading.row, column: -heading.column };
      nextRow = row + heading.row;
      nextColumn = column + heading.column;
    }
    row = nextRow;
    column = nextColumn;
    path.push(row * COLUMNS + column);
  }
  return path;
}

export function LivingContributionGrid({ isTransferring = false }: { isTransferring?: boolean }) {
  const gridRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || reduceMotion || isTransferring) return;

    const cells = Array.from(grid.querySelectorAll<HTMLElement>("[data-grid-cell]"));
    const travelers = Array.from(grid.querySelectorAll<HTMLElement>("[data-traveler]"));
    if (!travelers.length || cells.length !== CELL_COUNT) return;

    let visible = false;
    let pageVisible = !document.hidden;
    const currentCells: Array<number | null> = travelers.map(() => null);
    let paths: number[][] = [];
    let pathIndex = 0;
    let lastPattern: Pattern | null = null;
    let mainTimer: number | undefined;
    let disposed = false;
    const timers = new Set<number>();
    const transientVersions = new WeakMap<HTMLElement, Map<string, number>>();

    const timeout = (callback: () => void, delay: number) => {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        if (!disposed) callback();
      }, delay);
      timers.add(timer);
      return timer;
    };

    const setTransient = (cellIndex: number, className: string, duration: number, strong = false) => {
      const cell = cells[cellIndex];
      if (!cell) return;
      const versions = transientVersions.get(cell) ?? new Map<string, number>();
      const stamp = (versions.get(className) ?? 0) + 1;
      versions.set(className, stamp);
      transientVersions.set(cell, versions);
      cell.classList.toggle(`${className}--strong`, strong);
      cell.classList.add(className);
      timeout(() => {
        if (versions.get(className) !== stamp) return;
        cell.classList.remove(className, `${className}--strong`);
      }, duration);
    };

    const rippleAround = (center: number) => {
      const centerRow = Math.floor(center / COLUMNS);
      const centerColumn = center % COLUMNS;
      for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
        for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
          if (!rowOffset && !columnOffset) continue;
          const row = centerRow + rowOffset;
          const column = centerColumn + columnOffset;
          if (row < 0 || row >= ROWS || column < 0 || column >= COLUMNS) continue;
          const index = row * COLUMNS + column;
          const distance = Math.abs(rowOffset) + Math.abs(columnOffset);
          timeout(() => setTransient(index, "is-ripple", 360 + randomInt(180), Math.random() > 0.68), 30 + distance * 52 + randomInt(95));
        }
      }
    };

    const moveTo = (travelerIndex: number, index: number) => {
      const cell = cells[index];
      if (!cell) return;
      const traveler = travelers[travelerIndex];
      const previousCell = currentCells[travelerIndex];
      if (previousCell !== null && previousCell !== index) setTransient(previousCell, "is-trail", 780 + randomInt(320));
      traveler.style.setProperty("--move-time", `${245 + randomInt(125)}ms`);
      traveler.style.width = `${cell.offsetWidth}px`;
      traveler.style.height = `${cell.offsetHeight}px`;
      traveler.style.transform = `translate3d(${cell.offsetLeft}px, ${cell.offsetTop}px, 0)`;
      traveler.classList.add("is-visible");
      currentCells[travelerIndex] = index;
      rippleAround(index);
    };

    // Seed both runners immediately so neither waits on a later pattern tick
    // to become visible. Their next paths begin from these exact cells.
    travelers.forEach((_, index) => moveTo(index, randomInt(CELL_COUNT)));

    const scheduleTick = (delay: number) => {
      if (!visible || !pageVisible || disposed) return;
      if (mainTimer !== undefined) window.clearTimeout(mainTimer);
      mainTimer = window.setTimeout(() => {
        mainTimer = undefined;
        tick();
      }, delay);
    };

    const beginPattern = () => {
      const choices: Pattern[] = ["row", "column", "drift", "cluster"];
      const available = choices.filter((choice) => choice !== lastPattern);
      lastPattern = available[randomInt(available.length)];
      paths = currentCells.map((cell) => makePath(lastPattern!, cell ?? randomInt(CELL_COUNT)));
      pathIndex = 0;
    };

    function tick() {
      if (!visible || !pageVisible || disposed) return;
      if (!paths.length || pathIndex >= paths[0].length) {
        beginPattern();
        scheduleTick(480 + randomInt(720));
        return;
      }
      paths.forEach((travelerPath, index) => moveTo(index, travelerPath[pathIndex]));
      pathIndex += 1;
      scheduleTick(245 + randomInt(145));
    }

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && pageVisible) scheduleTick(250);
      else if (mainTimer !== undefined) window.clearTimeout(mainTimer);
    }, { threshold: 0.12 });
    visibilityObserver.observe(grid);

    const onVisibilityChange = () => {
      pageVisible = !document.hidden;
      if (pageVisible && visible) scheduleTick(180);
      else if (mainTimer !== undefined) window.clearTimeout(mainTimer);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      disposed = true;
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (mainTimer !== undefined) window.clearTimeout(mainTimer);
      timers.forEach(window.clearTimeout);
    };
  }, [reduceMotion, isTransferring]);

  return (
    <div className="landing-art__heat" ref={gridRef} aria-hidden="true">
      {Array.from({ length: CELL_COUNT }, (_, index) => <i data-grid-cell key={index} className={index % 7 === 0 || index % 13 === 0 ? "hot" : index % 5 === 0 ? "soft" : ""} />)}
      <span className="landing-art__traveler" data-traveler="0" />
      <span className="landing-art__traveler" data-traveler="1" />
    </div>
  );
}
