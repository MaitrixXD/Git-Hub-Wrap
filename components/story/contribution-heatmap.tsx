"use client";

import { useMemo } from "react";

type Day = { date: string; count: number; weekday: number };

export function ContributionHeatmap({ year, days, throughDate }: { year: number; days: Day[]; throughDate?: string }) {
  const { cells, months } = useMemo(() => {
    const byDate = new Map(days.map((day) => [day.date, day]));
    const start = new Date(Date.UTC(year, 0, 1));
    const totalDays = Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000);
    const result: Array<Day & { week: number }> = [];
    const monthLabels: Array<{ label: string; week: number }> = [];
    let previousMonth = -1;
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
      result.push({ date: key, count: day?.count ?? 0, weekday: date.getUTCDay(), week });
    }
    return { cells: result, months: monthLabels };
  }, [year, days]);

  function moveFocus(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : event.key === "ArrowDown" ? 7 : event.key === "ArrowUp" ? -7 : 0;
    if (!delta) return;
    event.preventDefault();
    document.getElementById(`heatmap-${cells[Math.max(0, Math.min(cells.length - 1, index + delta))]?.date}`)?.focus();
  }

  return <div className="contribution-calendar-wrap">
    <div className="contribution-calendar" role="grid" aria-label={`Daily GitHub contributions for ${year}`}>
      <div className="contribution-calendar__months" aria-hidden="true">{months.map(({ label, week }, index) => <span key={`${label}-${index}`} style={{ gridColumn: `${week + 1} / span 4` }}>{label}</span>)}</div>
      {cells.map((day, index) => {
        const future = Boolean(throughDate && day.date > throughDate);
        const level = future ? 0 : day.count === 0 ? 0 : day.count < 3 ? 1 : day.count < 8 ? 2 : day.count < 20 ? 3 : 4;
        return <button
          key={day.date}
          id={`heatmap-${day.date}`}
          type="button"
          role="gridcell"
          tabIndex={index === 0 ? 0 : -1}
          className={`contribution-calendar__day${future ? " is-future" : ""}`}
          data-level={level}
          style={{ gridColumn: day.week + 1, gridRow: day.weekday + 2 }}
          aria-label={future ? `${day.date}: not yet elapsed` : `${day.date}: ${day.count} ${day.count === 1 ? "contribution" : "contributions"}`}
          title={future ? `${day.date}: not yet elapsed` : `${day.date}: ${day.count} ${day.count === 1 ? "contribution" : "contributions"}`}
          onKeyDown={(event) => moveFocus(event, index)}
        />;
      })}
    </div>
  </div>;
}
