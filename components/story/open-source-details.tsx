"use client";

import { useEffect, useState } from "react";
import styles from "./open-source-details.module.css";

type Contribution = { title:string; url:string; kind:"pull_request"|"issue"; number?:number; merged:boolean; status?:"open"|"merged"|"closed" };
type Repository = { fullName:string; url:string; notableItems?:Contribution[] };

function AnimatedNumber({value}:{value:number}) {
  const [shown,setShown]=useState(value);
  useEffect(()=>{
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    let frame=0;
    const start=performance.now();
    const tick=(now:number)=>{
      const t=Math.min(1,(now-start)/600);
      setShown(Math.round(value*(1-(1-t)**3)));
      if(t<1)frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(frame);
  },[value]);
  return <strong aria-label={String(value)}>{shown.toLocaleString()}</strong>;
}

export function OpenSourceDetails({data}:{data:Record<string,unknown>}) {
  const repos=(Array.isArray(data.repositories)?data.repositories:[]) as Repository[];
  const orgs=(Array.isArray(data.organizations)?data.organizations:[]) as string[];
  const valid=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
  const stats: Array<[string,unknown]>=[
    ["External repositories",data.externalRepositories],
    ["PRs opened",data.pullRequestsOpened],
    ["PRs merged",data.mergedPullRequests],
  ];
  const notable=repos.flatMap(repo=>(repo.notableItems??[]).map(item=>({repo,item}))).slice(0,4);
  if(!stats.some(([,n])=>valid(n))&&!orgs.length&&!notable.length)return null;
  return <div className={styles.details}>
    <div className={styles.stats}>{stats.map(([label,value])=>valid(value)&&<div key={label}><AnimatedNumber value={value}/><span>{label}</span></div>)}</div>
    {orgs.length>0&&<p className={styles.orgs}><small>Organizations</small>{orgs.join(" · ")}</p>}
    {notable.length>0&&<div className={styles.notable}><small>Notable contributions</small>
      {notable.map(({repo,item})=><div key={item.url}>
        <a href={repo.url} target="_blank" rel="noreferrer">{repo.fullName} ↗</a>
        <a href={item.url} target="_blank" rel="noreferrer">{item.number?"#"+item.number+" · ":""}{item.title}</a>
        <span>{item.status??(item.merged?"Merged":item.kind==="issue"?"Issue":"Pull request")}</span>
      </div>)}
    </div>}
    <p className={styles.note}>Public contribution results may be partial.</p>
  </div>;
}
