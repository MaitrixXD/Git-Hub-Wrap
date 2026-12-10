"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";

type Day = { date: string; count: number; weekday: number };
type CalendarCell = Day & { week: number; level: number; future: boolean };
type TooltipState = { text: string; left: number; top: number; placement: "above" | "below" };

export function contributionCalendarDayCount(year: number) {
  return Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000);
}

export function ContributionHeatmap({
  year,
  days,
  throughDate,
  active = false,
  started = false,
  pulsing = false,
  reducedMotion = false,
}: {
  year: number;
  days: Day[];
  throughDate?: string;
  active?: boolean;
  started?: boolean;
  pulsing?: boolean;
  reducedMotion?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLButtonElement | null>(null);
  const touchPointerRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [pulsingIndices, setPulsingIndices] = useState<Set<number>>(() => new Set());

  const { cells, months, weekCount } = useMemo(() => {
    const byDate = new Map(days.map((day) => [day.date, day]));
    const start = new Date(Date.UTC(year, 0, 1));
    const result: CalendarCell[] = [];
    const monthLabels: Array<{ label: string; week: number }> = [];
    let previousMonth = -1;
    const totalDays = contributionCalendarDayCount(year);
    for (let index = 0; index < totalDays; index += 1) {
      const date = new Date(start.getTime() + index * 86_400_000);
      const key = date.toISOString().slice(0, 10);
      const month = date.getUTCMonth();
      const week = Math.floor((index + start.getUTCDay()) / 7);
      if (month !== previousMonth) {
        monthLabels.push({ label: date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), week });
        previousMonth = month;
      }
      const day = byDate.get(key);
      const count = day?.count ?? 0;
      const future = Boolean(throughDate && key > throughDate);
      const level = future || count <= 0 ? 0 : count < 3 ? 1 : count < 8 ? 2 : count < 20 ? 3 : 4;
      result.push({ date: key, count, weekday: date.getUTCDay(), week, level, future });
    }
    return { cells: result, months: monthLabels, weekCount: Math.max(1, ...result.map((cell) => cell.week + 1)) };
  }, [year, days, throughDate]);

  const shimmerCells = useMemo(() => {
    const activeCells = cells.filter((cell) => cell.level > 0);
    if (!activeCells.length) return [];
    const highestLevel = Math.max(...activeCells.map((cell) => cell.level));
    const highest = activeCells.filter((cell) => cell.level === highestLevel);
    return (highest.length <= 6 ? highest : [...highest].sort((a, b) => b.count - a.count).slice(0, 6)).map((cell) => cells.indexOf(cell));
  }, [cells]);

  const describeDate = (date: string) => {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!Number.isFinite(parsed.getTime())) return "";
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(parsed);
  };

  const updateTooltip = useCallback((index: number, element: HTMLButtonElement) => {
    const cell = cells[index];
    const date = cell ? describeDate(cell.date) : "";
    if (!cell || !date) {
      setTooltip(null);
      return;
    }
    const text = cell.count === 0 ? `${date} · No contributions` : `${date} · ${cell.count.toLocaleString()} ${cell.count === 1 ? "contribution" : "contributions"}`;
    const rect = element.getBoundingClientRect();
    const halfWidth = Math.min(140, Math.max(80, window.innerWidth / 2 - 12));
    const left = Math.max(halfWidth + 8, Math.min(window.innerWidth - halfWidth - 8, rect.left + rect.width / 2));
    const estimatedHeight = 40;
    const canPlaceAbove = rect.top >= estimatedHeight + 12;
    const canPlaceBelow = window.innerHeight - rect.bottom >= estimatedHeight + 12;
    const placement = canPlaceAbove && (!canPlaceBelow || rect.top > window.innerHeight - rect.bottom) ? "above" : "below";
    const desiredTop = placement === "above" ? rect.top - 8 : rect.bottom + 8;
    setTooltip({ text, left, top: Math.max(8, Math.min(window.innerHeight - estimatedHeight - 8, desiredTop)), placement });
  }, [cells]);

  const showCell = useCallback((index: number, element: HTMLButtonElement) => {
    targetRef.current = element;
    setActiveIndex(index);
    updateTooltip(index, element);
  }, [updateTooltip]);

  const dismissTooltip = useCallback(() => {
    targetRef.current = null;
    setActiveIndex(null);
    setTooltip(null);
  }, []);

  useEffect(() => {
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) dismissTooltip();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    const reposition = () => {
      if (activeIndex !== null && targetRef.current) updateTooltip(activeIndex, targetRef.current);
    };
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [activeIndex, dismissTooltip, updateTooltip]);

  useEffect(() => {
    if (!pulsing || reducedMotion || shimmerCells.length === 0) {
      setPulsingIndices(new Set());
      return;
    }
    let live = true;
    const timers = new Map<number, number>();
    const active = new Set<number>();
    const clearTimers = () => {
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
    };
    const schedule = (index: number) => {
      if (!live || document.hidden) return;
      const delay = 5000 + Math.random() * 4000;
      timers.set(index, window.setTimeout(() => {
        timers.delete(index);
        if (!live || document.hidden) return;
        active.add(index);
        setPulsingIndices(new Set(active));
        timers.set(index, window.setTimeout(() => {
          timers.delete(index);
          active.delete(index);
          if (!live) return;
          setPulsingIndices(new Set(active));
          schedule(index);
        }, 1200));
      }, delay));
    };
    const onVisibilityChange = () => {
      clearTimers();
      active.clear();
      setPulsingIndices(new Set());
      if (!document.hidden) shimmerCells.forEach(schedule);
    };
    shimmerCells.forEach(schedule);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      live = false;
      clearTimers();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      setPulsingIndices(new Set());
    };
  }, [pulsing, reducedMotion, shimmerCells]);

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : event.key === "ArrowDown" ? 7 : event.key === "ArrowUp" ? -7 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(cells.length - 1, index + delta));
    setFocusedIndex(next);
    document.getElementById(`heatmap-${cells[next]?.date}`)?.focus();
  }

  const maxWeek = Math.max(1, weekCount - 1);
  return <div ref={rootRef} className="contribution-calendar-wrap" data-calendar-active={active ? "true" : "false"} data-calendar-started={started || reducedMotion ? "true" : "false"} data-reduced-motion={reducedMotion ? "true" : "false"}>
    <div className="contribution-calendar" role="grid" aria-label={`Daily GitHub contributions for ${year}`}>
      <div className="contribution-calendar__months" aria-hidden="true">{months.map(({ label, week }, index) => <span key={`${label}-${index}`} style={{ gridColumn: `${week + 1} / span 4` }}>{label}</span>)}</div>
      {cells.map((day, index) => {
        const dateLabel = describeDate(day.date);
        const accessibleCount = day.future ? "not yet elapsed" : day.count === 0 ? "no contributions" : `${day.count.toLocaleString()} ${day.count === 1 ? "contribution" : "contributions"}`;
        const isAnimating = active && !reducedMotion && day.level > 0;
        const stagger = 200 + Math.round((day.week / maxWeek) * 1300) + day.level * 10;
        const style = isAnimating ? { "--cell-delay": `${stagger}ms` } as CSSProperties : undefined;
        return <button
          key={day.date}
          id={`heatmap-${day.date}`}
          type="button"
          role="gridcell"
          tabIndex={focusedIndex === index ? 0 : -1}
          className={`contribution-calendar__day${day.future ? " is-future" : ""}${isAnimating ? " is-activating" : ""}${pulsingIndices.has(index) ? " is-pulsing" : ""}`}
          data-level={day.level}
          data-active-day={day.level > 0 ? "true" : "false"}
          style={{ gridColumn: day.week + 1, gridRow: day.weekday + 2, ...style }}
          aria-label={`${dateLabel}: ${accessibleCount}`}
          aria-describedby={activeIndex === index && tooltip ? `heatmap-tooltip-${year}` : undefined}
          onPointerDown={(event: PointerEvent<HTMLButtonElement>) => { touchPointerRef.current = event.pointerType === "touch"; }}
          onPointerEnter={(event: PointerEvent<HTMLButtonElement>) => { if (event.pointerType !== "touch") showCell(index, event.currentTarget); }}
          onPointerLeave={(event: PointerEvent<HTMLButtonElement>) => {
            if (event.pointerType === "touch" || activeIndex !== index || document.activeElement === event.currentTarget) return;
            dismissTooltip();
          }}
          onFocus={(event) => { setFocusedIndex(index); showCell(index, event.currentTarget); }}
          onBlur={() => { if (activeIndex === index) dismissTooltip(); }}
          onClick={(event) => {
            if (!touchPointerRef.current) return;
            touchPointerRef.current = false;
            if (activeIndex === index) dismissTooltip();
            else showCell(index, event.currentTarget);
          }}
          onKeyDown={(event) => moveFocus(event, index)}
        />;
      })}
    </div>
    {tooltip && typeof document !== "undefined" ? createPortal(<div id={`heatmap-tooltip-${year}`} className={`contribution-calendar__tooltip is-${tooltip.placement}`} role="tooltip" style={{ left: tooltip.left, top: tooltip.top, transform: tooltip.placement === "above" ? "translate(-50%, -100%)" : "translate(-50%, 0)" }}>{tooltip.text}</div>, document.body) : null}
  </div>;
}
