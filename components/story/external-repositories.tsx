"use client";

import { useEffect, useRef, useState } from "react";
import type { StorySlide } from "@/shared/types/story";
import styles from "./external-repositories.module.css";

type Item = { title: string; url: string; kind?: "pull_request" | "issue"; merged?: boolean; number?: number; status?: "open" | "merged" | "closed" };
type Repository = { fullName: string; url: string; notableItems?: Item[] };

function Count({ value }: { value: number | null }) {
  const [shown,setShown]=useState<number|null>(value);
  useEffect(()=>{
    if(value===null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame=0;
    const start=performance.now();
    const tick=(now:number)=>{
      const t=Math.min(1,(now-start)/700);
      setShown(Math.round(value*(1-(1-t)**3)));
      if(t<1)frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[value]);
  return <strong aria-label={value===null?"Unavailable":value.toLocaleString()}>{shown===null?"—":shown.toLocaleString()}</strong>;
}

function Contribution({ item }: { item: Item }) {
  const status=item.status ?? (item.merged?"merged":undefined);
  return <div className={styles.contribution}>
    <a href={item.url} target="_blank" rel="noreferrer">
      {item.number!==undefined && <small>#{item.number} · </small>}{item.title} ↗
    </a>
    {status && <span className={`${styles.status} ${styles[status]}`}>{status}</span>}
    {item.kind==="issue" && <small>Issue</small>}
  </div>;
}

export function ExternalRepositories({ slide }: { slide: StorySlide }) {
  const data=slide.visualizationData ?? {};
  const repos=(Array.isArray(data.repositories)?data.repositories:[]) as Repository[];
  const orgs=(Array.isArray(data.organizations)?data.organizations:[]) as string[];
  const number=(v:unknown)=>typeof v==="number" && Number.isFinite(v) && v>=0?v:null;
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const cards=root.current?.querySelectorAll<HTMLElement>("[data-repo-card]");
    if(!cards || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){entry.target.classList.add(styles.visible);observer.unobserve(entry.target);}
      });
    },{threshold:.08});
    cards.forEach(card=>{card.classList.add(styles.reveal);observer.observe(card);});
    return ()=>observer.disconnect();
  },[]);
  const notable=repos.flatMap(repo=>(repo.notableItems??[]).filter(item=>item.merged || item.status==="merged").map(item=>({item,repo})));
  return <section ref={root} className={styles.chapter} aria-label="Open-source contributions">
    <header className={styles.header}>
      <p>CHAPTER 07 // OPEN SOURCE JOURNEY</p>
      <h1>External repositories</h1>
      <p className={styles.intro}>A look at your contributions beyond your own repositories.</p>
    </header>
    <div className={styles.stats}>
      <article><small>PULL REQUESTS OPENED</small><Count value={number(data.pullRequestsOpened)}/></article>
      <article><small>PULL REQUESTS MERGED</small><Count value={number(data.mergedPullRequests)}/></article>
    </div>
    <section className={styles.list}>
      <div className={styles.sectionHead}><h2>External repositories</h2>
        {number(data.externalRepositories)!==null && <span>{number(data.externalRepositories)?.toLocaleString()} observed</span>}
      </div>
      {repos.length ? <div className={styles.cards}>{repos.map(repo=>{
        const [owner,name]=repo.fullName.split("/");
        return <article key={repo.fullName} data-repo-card className={styles.card}>
          <small>{owner}</small><h3><a href={repo.url} target="_blank" rel="noreferrer">{name??repo.fullName} ↗</a></h3>
          {(repo.notableItems??[]).map(item=><Contribution key={item.url} item={item}/>)}
        </article>;
      })}</div> : <p className={styles.empty}>Repository details are unavailable for this recap.</p>}
    </section>
    {(orgs.length>0 || notable.length>0) && <section className={styles.notable}>
      <h2>Organizations &amp; notable contributions</h2>
      {orgs.length>0 && <p>Organizations · {orgs.join(" · ")}</p>}
      {notable.map(({item,repo})=><article key={item.url}><small>{repo.fullName}</small><Contribution item={item}/></article>)}
    </section>}
  </section>;
}
