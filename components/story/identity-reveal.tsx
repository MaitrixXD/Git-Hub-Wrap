"use client";

import { identityLayout, type IdentityFeature, type IdentityReveal } from "@/shared/types/identity-reveal";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./identity-reveal.module.css";

const headings = {
  developer: ["HOW YOU BUILD", "CADENCE"],
  timing: ["WHEN YOU CREATE", "ORBIT"],
  language: ["WHAT YOU SPEAK", "SYNTAX"],
} as const;

function CountValue({ value }: { value: string }) {
  const ref=useRef<HTMLElement>(null);
  const [shown,setShown]=useState(value);
  useEffect(()=>{
    const el=ref.current;
    const match=value.match(/^([\d,]+(?:\.\d+)?)(%| days)?$/);
    if(!el||!match||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const target=Number(match[1].replaceAll(",",""));
    const decimals=match[1].split(".")[1]?.length??0;
    let frame=0;
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      observer.disconnect();
      const start=performance.now();
      const tick=(now:number)=>{
        const t=Math.min(1,(now-start)/1400);
        const n=target*(1-Math.pow(1-t,3));
        setShown(t===1?value:n.toLocaleString("en-US",{minimumFractionDigits:decimals,maximumFractionDigits:decimals})+(match[2]??""));
        if(t<1)frame=requestAnimationFrame(tick);
      };
      frame=requestAnimationFrame(tick);
    },{threshold:.15});
    observer.observe(el);
    return()=>{observer.disconnect();cancelAnimationFrame(frame)};
  },[value]);
  return <strong ref={ref} aria-label={value}>{shown}</strong>;
}

function ActivityVisual({ data }: { data: IdentityReveal }) {
  if (!data.days.length) return null;
  const start = Date.UTC(data.year, 0, 1);
  const offset = new Date(start).getUTCDay();
  const cells = data.days.flatMap(day => {
    const n = Math.round((Date.parse(day.date + "T00:00:00Z") - start) / 86400000);
    if (!Number.isFinite(n) || n < 0 || n >= 366) return [];
    const index = n + offset;
    return [{ ...day, x: Math.floor(index / 7), y: index % 7 }];
  });
  const weeks = Math.max(1, ...cells.map(c => c.x + 1));
  const width = weeks * 12 + 20;
  const range = data.streakRange;
  const dateLabel = (date: string) => new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" }).toUpperCase();
  return <aside className={styles.activity}>
    <div className={styles.meta}><span>CONTRIBUTION MATRIX</span><span>{data.publicRepositories !== undefined ? data.publicRepositories + " PUBLIC REPOS" : data.year}</span></div>
    <svg viewBox={`0 0 ${width} 112`} role="img" aria-label="Contribution calendar">
      <defs><linearGradient id="identity-matrix-light"><stop stopColor="#dbeafe" stopOpacity="0"/><stop offset=".5" stopColor="#dbeafe" stopOpacity=".16"/><stop offset="1" stopColor="#dbeafe" stopOpacity="0"/></linearGradient></defs>
      <path d="M0 8 H10 M5 3 V13" stroke="#8ca8ff" opacity=".6"/>
      <g transform="translate(12 14)">{cells.map(c => <rect className={styles.cell} style={{"--cell-delay":`${c.x*20+c.y*7}ms`} as CSSProperties} key={c.date} x={c.x*12} y={c.y*12} width="9" height="9" rx=".5"
        fill={c.count === 0 ? "#0a2e8a" : c.count < 3 ? "#1e40af" : c.count < 8 ? "#2563eb" : c.count < 20 ? "#60a5fa" : "#dbeafe"}><title>{`${c.date}: ${c.count} contributions`}</title></rect>)}</g>
      <rect className={styles.matrixSweep} x="-70" y="14" width="70" height="81" fill="url(#identity-matrix-light)" pointerEvents="none" style={{"--matrix-width":`${width+70}px`} as CSSProperties}/>
      <path d={`M${width-10} 103 h10 M${width-5} 98 v10`} stroke="#8ca8ff" opacity=".6"/>
    </svg>
    <div className={styles.visualStats}>
      {range && <div><small>PEAK STREAK WINDOW</small><strong>{dateLabel(range.startDate)} — {dateLabel(range.endDate)}</strong></div>}
      <div><small>CALENDAR YEAR</small><strong>{data.year}</strong></div>
    </div>
  </aside>;
}

function point(hour: number, radius: number) {
  const angle = (hour / 24 * 360 - 90) * Math.PI / 180;
  return [150 + radius * Math.cos(angle), 150 + radius * Math.sin(angle)];
}
function TimingVisual({ data }: { data: IdentityReveal }) {
  const dominant = [...data.buckets].sort((a,b)=>b.count-a.count)[0];
  const hours: Record<string, [number,number]> = { early_bird:[5,9], daytime:[9,17], evening:[17,22], night_owl:[22,29] };
  const window = dominant && hours[dominant.id];
  const start = window && point(window[0],102);
  const end = window && point(window[1],102);
  return <div className={styles.orbit}>
    <svg viewBox="0 0 300 300" role="img" aria-label="24-hour commit window">
      <circle className={styles.outerOrbit} cx="150" cy="150" r="132" fill="none" stroke="#bb99ff" strokeDasharray="3 5" opacity=".45"/>
      <g className={styles.middleOrbit}><circle cx="150" cy="150" r="102" fill="none" stroke="#bb99ff" opacity=".3"/><circle cx="150" cy="48" r="2" fill="#bb99ff"/></g>
      {start && end && <g className={styles.arc}><path pathLength="1" d={`M ${start[0]} ${start[1]} A 102 102 0 0 1 ${end[0]} ${end[1]}`} fill="none" stroke="#bb99ff" strokeWidth="14"/><path pathLength="1" d={`M ${start[0]} ${start[1]} A 102 102 0 0 1 ${end[0]} ${end[1]}`} fill="none" stroke="white" strokeWidth="2"/></g>}
      <g className={styles.moon}><circle cx="150" cy="150" r="56" fill="#5b00c5"/><circle cx="166" cy="140" r="46" fill="#250059"/></g>
      {[0,90,180,270].map(a=><line key={a} x1="150" y1="10" x2="150" y2="26" stroke="#bb99ff" transform={`rotate(${a} 150 150)`}/>)}
      {[[150,42,"00:00"],[256,154,"06:00"],[150,266,"12:00"],[44,154,"18:00"]].map(([x,y,t])=><text key={t} x={x} y={y} textAnchor="middle" fill="#e7d7ff" fontFamily="monospace" fontSize="10">{t}</text>)}
    </svg>
  </div>;
}
function LanguageVisual({ data }: { data: IdentityReveal }) {
  return <aside className={styles.terminal}>
    <div className={styles.meta}><span>LANGUAGE BYTES</span><span> / SYNTAX</span></div>
    <div className={styles.languageList}>{data.languages.slice(0,3).map((l,i)=><div key={l.name}>
      <span>0{i+1} // {l.name}</span><CountValue value={`${(l.share*100).toFixed(1)}%`}/><small>{l.bytes.toLocaleString()} bytes</small><i className={styles.shareTrack} style={{"--share":l.share} as CSSProperties} aria-hidden="true"/>
    </div>)}</div>
  </aside>;
}
function Feature({ feature, data, solo }: { feature: IdentityFeature; data: IdentityReveal; solo: boolean }) {
  const [label, chapter] = headings[feature.category];
  const ref=useRef<HTMLElement>(null);
  useEffect(()=>{
    const el=ref.current;
    if(!el||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){el.dataset.visible="true";observer.disconnect();}
    },{threshold:.08});
    el.dataset.motion="ready";
    observer.observe(el);
    return()=>{observer.disconnect();delete el.dataset.motion;delete el.dataset.visible};
  },[]);
  const words=feature.title.split(" ");
  return <article ref={ref} className={`${styles.feature} ${styles[feature.category]} ${solo ? styles.solo : ""}`} data-category={feature.category}>
    <div className={styles.copy}>
      <div className={styles.meta}><span>{label}</span><span>{solo ? "SOLO FEATURE" : "CHAPTER"} // {chapter}</span></div>
      {feature.category === "timing" && !solo && <TimingVisual data={data}/>}
      <div className={styles.titleBlock}>
        <h2>{feature.category!=="timing"&&words.length>1? <><span className={styles.titleLine}>{words.slice(0,-1).join(" ")}</span><span className={styles.titleLine}>{words.at(-1)}</span></>:feature.title}</h2><p>{feature.description}</p>
      </div>
      <div className={styles.stats}>{feature.stats.map(s=><div key={s.label}><CountValue value={s.value}/><small>{s.label}</small></div>)}</div>
    </div>
    {feature.category === "developer" && <ActivityVisual data={data}/>}
    {feature.category === "timing" && solo && <TimingVisual data={data}/>}
    {feature.category === "language" && <LanguageVisual data={data}/>}
  </article>;
}

export function IdentityRevealSection({ data }: { data: IdentityReveal }) {
  const layout = identityLayout(data.features.length);
  const state = { three: "A", two: "B", single: "C", empty: "D" }[layout];
  return <section className={styles.section} aria-label="Developer identities">
    <div className={styles.masthead}><span>CODEWRAPPED // {data.year}{data.login && <> &nbsp; / &nbsp; @{data.login}</>}</span><span>STATE {state} // {String(data.features.length).padStart(2,"0")} IDENTITIES</span></div>
    <header className={styles.heading}><h1>YOUR DEVELOPER IDENTITIES / {data.year}</h1><p>{data.features.length === 1 ? "One signal from your coding activity." : data.features.length ? "Independent signals from your coding activity." : "Identity reveal"}</p></header>
    {layout === "empty" ? <div className={styles.empty}><div aria-hidden="true">▦</div><h2>Your developer identities are waiting.</h2><p>There’s not enough activity data to generate your identities yet.</p></div> :
      <div className={`${styles.grid} ${styles[layout]}`}>
        {data.features.map(f=><Feature key={f.category} feature={f} data={data} solo={layout === "single"}/>)}
      </div>}
    <footer className={styles.foot}><span>CODEWRAPPED {data.year}</span><span>NO RANKINGS // NO SCORES</span></footer>
  </section>;
}
