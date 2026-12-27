"use client";
import Link from "next/link";
import { DeveloperPortrait } from "@/components/story/developer-portrait";
import { DeveloperHonor } from "@/components/story/developer-honor";
import { CodingDnaChapter } from "@/components/story/coding-dna-chapter";
import { DiscoveryScene } from "@/components/story/discovery-scene";
import { DiscoveryChapter } from "@/components/story/discovery-chapter";
import { SourceCodeIntro } from "@/components/story/source-code-intro";
import { OpenSourceDetails } from "@/components/story/open-source-details";
import { ProjectFeature } from "@/components/story/project-feature";
import { IdentityRevealSection } from "@/components/story/identity-reveal";
import type { IdentityReveal } from "@/shared/types/identity-reveal";
import { LanguageIcon } from "@/components/story/language-icon";
import { useCallback,useEffect,useMemo,useRef,useState } from "react";
import type { GeneratedStory,StorySlide } from "@/shared/types/story";
import type { AnalyticsReport } from "@/shared/types/analytics";
import { ContributionHeatmap, contributionCalendarDayCount } from "@/components/story/contribution-heatmap";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { StorySoundControl, useStoryAudio } from "@/components/story/story-audio";

const INTRO_DURATION = 6900;
const GRID_TICKS = Array.from({ length: 24 }, (_, i) => 2460 + i * 64);
const ENABLE_IDLE_MOTION = true;
const ENABLE_WAVE = true;

export function StoryPlayer({preview=false,fixture,initialSlide=0,year,refresh=false}:{preview?:boolean;fixture?:GeneratedStory;initialSlide?:number;year:number;refresh?:boolean}){
  const [payload,setPayload]=useState<{story:GeneratedStory;analytics:AnalyticsReport|null;login:string}|null>(fixture&&preview?{story:fixture,analytics:null,login:"alexdev"}:null);
  const [error,setError]=useState(""); const [index,setIndex]=useState(initialSlide); const [loading,setLoading]=useState(!(fixture&&preview));
  const [introStage,setIntroStage]=useState<"dark"|"year"|"year-settle"|"name"|"right"|"label"|"headline"|"final">(initialSlide===0?"dark":"final");
  const [introInstant,setIntroInstant]=useState(false);
  const [introPlaying,setIntroPlaying]=useState(false); const introClaimed=useRef(false); const rafRef=useRef<number|null>(null); const startRef=useRef(0); const elapsedRef=useRef(0);
  const { cue, settle } = useStoryAudio();
  useEffect(()=>{if(preview)return;let live=true;fetch(`/api/github/collection?year=${year}${refresh?"&refresh=1":""}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(b.message||"Connect your GitHub account to view your recap.");if(live)setPayload({story:b.story,analytics:b.analytics,login:b.data.profile.login})}).catch(e=>live&&setError(e.message)).finally(()=>live&&setLoading(false));return()=>{live=false}},[preview,year,refresh]);
  const slides=payload?.story.slides.filter(s=>s.displayEligibility.eligible)??[];
  const slide=slides[index]; const layout=String(slide?.visualizationData?.layout??slide?.type??"");
  const go=useCallback((n:number)=>setIndex(i=>Math.min(slides.length-1,Math.max(0,i+n))),[slides.length]);
  const finishIntro=useCallback((instant=false)=>{if(rafRef.current!==null)cancelAnimationFrame(rafRef.current);rafRef.current=null;setIntroInstant(instant);setIntroStage("final");setIntroPlaying(false);settle()},[settle]);
  useEffect(()=>{
    if(layout!=="opening"){introClaimed.current=false;if(introPlaying)finishIntro();return;}
    if(introClaimed.current)return;
    introClaimed.current=true;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(reduce){setIntroStage("final");return;}
    let live=true; let didStart=false; let lastTick=-1;
    const start=()=>{if(!live)return;if(fallback!==undefined)clearTimeout(fallback);didStart=true;setIntroInstant(false);setIntroPlaying(true);startRef.current=performance.now();let previous:string|undefined;
      const frame=(now:number)=>{if(!live)return;const elapsed=now-startRef.current;elapsedRef.current=elapsed;const next:typeof introStage=elapsed<1000?"dark":elapsed<1800?"year":elapsed<2400?"year-settle":elapsed<4400?"name":elapsed<5000?"right":elapsed<5200?"label":elapsed<6000?"headline":"final";
        if(next!==previous){previous=next;setIntroStage(next);if(next==="year")cue("swell");if(next==="name")cue("impact");if(next==="headline")cue("chord");}
        const pass=elapsed<2400?0:elapsed<4000?1+Math.floor((elapsed-2400)/550):4;
        const step=elapsed<2400?0:Math.min(24,Math.floor((elapsed-2400)/64));
        const register=document.querySelector<HTMLElement>(".story-body--opening .welcome-register");
        if(register)register.dataset.gridPass=String(pass);
        document.querySelectorAll<HTMLElement>(".story-body--opening .welcome-register i").forEach((cell,i)=>{
          const sweep=elapsed>=2400&&elapsed<4000&&i<step;
          const processing=elapsed>=3000&&elapsed<4000&&((i+pass*5)%7<3);
          if(elapsed<4000)cell.dataset.live=String(sweep||processing);else cell.dataset.live=i%3===2?"true":i%4===3?"dim":"false";
        });
        while(lastTick+1<GRID_TICKS.length&&elapsed>=GRID_TICKS[lastTick+1]){lastTick++;cue("tick");}
        if(elapsed>=INTRO_DURATION){finishIntro();return;} rafRef.current=requestAnimationFrame(frame);
      };
      rafRef.current=requestAnimationFrame(frame);
    };
    const fontReady=typeof document!="undefined"&&"fonts" in document?document.fonts.ready:Promise.resolve();
    let fallback:number|undefined; Promise.race([fontReady,new Promise<void>(resolve=>{fallback=window.setTimeout(resolve,1500)})]).then(start);
    return()=>{live=false;if(fallback!==undefined)clearTimeout(fallback);if(rafRef.current!==null)cancelAnimationFrame(rafRef.current);if(!didStart)introClaimed.current=false;};
  },[layout,cue,finishIntro]);
  useEffect(()=>{const resume=()=>{if(!introPlaying)return;const elapsed=elapsedRef.current;if(elapsed>=1000&&elapsed<2400)cue("swell");else if(elapsed>=5000&&elapsed<6000)cue("chord");};window.addEventListener("story-audio-enabled",resume);return()=>window.removeEventListener("story-audio-enabled",resume)},[introPlaying,cue]);
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(introPlaying&&(e.key==="Escape"||e.code==="Space")){e.preventDefault();finishIntro(true);return;}if(e.key==="ArrowRight")go(1);if(e.key==="ArrowLeft")go(-1)};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[go,introPlaying,finishIntro]);
  if(loading)return <main className="story-page"><p role="status">Gathering your GitHub story…</p></main>;
  if(error||!payload)return <main className="story-page"><h1>Let’s connect your GitHub</h1><p>{error}</p><Link className="button button--primary" href="/">Connect profile</Link></main>;
  if(!slides.length)return <main className="story-page"><h1>Your story is still taking shape</h1><p>No slides have enough available data yet.</p></main>;
  return <main className={`story-page ${layout==="dna"?"story-page--dna":""}`}>
    <header className={`story-topbar ${introPlaying?"is-intro":""}${layout==="personality"?" is-identity":""}`} data-intro-stage={introStage} data-intro-instant={introInstant?"true":undefined}>
      <Link href="/" className="story-logo">{layout==="award"&&<span className="honor-brand-star" aria-hidden="true">✳</span>}{layout==="dna"&&<span className="dna-brand-star" aria-hidden="true">✦</span>}CodeWrapped{layout==="dna"?".":<> <span className="brand__year">// {payload.story.year}</span></>}</Link>
      {layout==="dna"?<div className="dna-progress-menu"><details><summary>CHAPTER 09 // CODING DNA</summary><nav className="story-progress" aria-label="Story progress">{slides.map((s,i)=><button key={s.id} aria-label={`Go to slide ${i+1}: ${s.headline}`} aria-current={i===index?"step":undefined} className={i<index?"is-complete":""} onClick={()=>setIndex(i)}/>)}</nav></details></div>:<nav className="story-progress" aria-label="Story progress">{slides.map((s,i)=><button key={s.id} aria-label={`Go to slide ${i+1}: ${s.headline}`} aria-current={i===index?"step":undefined} className={i<index?"is-complete":""} style={layout==="personality"?{"--identity-progress-index":i} as React.CSSProperties:undefined} onClick={()=>setIndex(i)}/>)}</nav>}
      <div className="story-topbar__actions">{layout!=="dna"&&<StorySoundControl/>}<span className="story-skip"><button type="button" onClick={()=>introPlaying?finishIntro(true):setIndex(slides.length-1)}>SKIP RECAP</button></span></div>
    </header>
    <AnimatePresence mode="wait" initial={false}><StoryContent key={slide.id} analytics={payload.analytics} preview={preview} slide={slide} index={index} count={slides.length} introStage={layout==="opening"?introStage:"final"} introPlaying={layout==="opening"&&introPlaying} introInstant={layout==="opening"&&introInstant}/></AnimatePresence>
    <nav className={`story-controls ${introPlaying?"is-intro":""}`} data-intro-stage={introStage} data-intro-instant={introInstant?"true":undefined} aria-label="Story controls"><button className="button button--secondary" disabled={!index} onClick={()=>go(-1)}>← Previous</button><div className="story-controls__right">{layout==="dna"&&<StorySoundControl/>}<Link className="button button--secondary" href={preview?"/recap/export?preview=1":`/recap/export?year=${payload.story.year}`}>Poster & share</Link>{index===slides.length-1?<Link className="button button--primary" href={preview?"/recap/export?preview=1":`/recap/export?year=${payload.story.year}`}>Finish →</Link>:<button className="button button--primary" onClick={()=>go(1)}>Next chapter →</button>}</div></nav>{layout==="dna"&&<span className="dna-page-number">{String(index+1).padStart(2,"0")} / {String(slides.length).padStart(2,"0")}</span>}
  </main>;
}
export function StoryContent({slide,index,count,analytics=null,preview=false,introStage="final",introPlaying=false,introInstant=false}:{slide:StorySlide;index:number;count:number;analytics?:AnalyticsReport|null;preview?:boolean;introStage?:"dark"|"year"|"year-settle"|"name"|"right"|"label"|"headline"|"final";introPlaying?:boolean;introInstant?:boolean}){
  const shouldReduceMotion = useReducedMotion();
  const [rhythmStage,setRhythmStage]=useState("month");
  const layout=String(slide.visualizationData?.layout??slide.type);
  const slideMotion = layout==="opening" ? { initial:false as const, animate:{opacity:1,y:0}, exit:{opacity:0}, transition:{duration:0} } : { initial: shouldReduceMotion ? false as const : { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, exit: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }, transition: shouldReduceMotion ? { duration: 0.01 } : { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const } };
  const welcomeName=slide.headline.match(/^Hey (.*?), this was YOUR year\.$/)?.[1];
  const swipe={onTouchStart:(event:React.TouchEvent<HTMLElement>)=>{event.currentTarget.dataset.touchStart=String(event.touches[0]?.clientX??0)},onTouchEnd:(event:React.TouchEvent<HTMLElement>)=>{const start=Number(event.currentTarget.dataset.touchStart??0);const delta=(event.changedTouches[0]?.clientX??start)-start;if(Math.abs(delta)>60)window.dispatchEvent(new KeyboardEvent("keydown",{key:delta<0?"ArrowRight":"ArrowLeft"}))}};
  if(layout==="closing") return <DeveloperPortrait slide={slide}/>;
  if(layout==="award") return <DeveloperHonor slide={slide}/>;
  if(layout==="dna") return <CodingDnaChapter data={slide.visualizationData?.dimensions} analytics={analytics} preview={preview}/>;
  if(layout==="discovery") return <motion.section className="story-body story-body--discovery discovery-scene-chapter" {...slideMotion} {...swipe}>
    <DiscoveryScene/>
    <DiscoveryChapter index={index} observations={(slide.visualizationData?.observations??[slide.narrative]) as string[]}/>
  </motion.section>;
  if(layout==="opensource") return <motion.section className="story-body story-body--opensource story-body--external-hero" {...slideMotion} {...swipe}>
    <SourceCodeIntro/>
    <div className="story-copy">
      <p className="eyebrow">CHAPTER {String(index+1).padStart(2,"0")} // OPEN SOURCE JOURNEY</p>
      <h1>You built more than your own projects.</h1>
      <p className="story-copy__body">A look at the work you shared with other repositories and maintainers.</p>
      <OpenSourceDetails data={slide.visualizationData??{}}/>
    </div>
  </motion.section>;
  if(layout==="project") return <ProjectFeature slide={slide} index={index}/>;
  if(layout==="identity-reveal"){
    return <IdentityRevealSection data={slide.visualizationData?.identityReveal as IdentityReveal}/>;
  }
  if(layout==="year-summary"){
    return <YearSummary slide={slide} index={index} shouldReduceMotion={shouldReduceMotion}/>;
  }
  return <motion.section className={`story-body story-body--${layout}`} data-rhythm-stage={layout==="rhythm"?rhythmStage:undefined} data-intro-stage={layout==="opening"?introStage:undefined} data-intro-playing={layout==="opening"&&introPlaying?"true":undefined} data-intro-instant={layout==="opening"&&introInstant?"true":undefined} key={slide.id} aria-live="polite" {...slideMotion} {...swipe}><div className="story-visual"><div className="story-visual__shape" data-accent={layout==="award"||layout==="rhythm"?"coral":layout==="languages"||layout==="personality"?"violet":"lime"}>{layout==="rhythm"?<RhythmVisualization slide={slide} reducedMotion={shouldReduceMotion===true} onStage={setRhythmStage}/>:visual(slide,index,count)}</div></div><div className="story-copy"><p className="eyebrow">CHAPTER {String(index+1).padStart(2,"0")} // {chapterName(layout)}</p><h1>{layout==="opening"&&welcomeName?<>Hey {welcomeName},<br/>this was <span className="welcome-emphasis">YOUR year</span>.</>:layout==="personality"?<span className="identity-reveal__title" aria-label={slide.headline}>{Array.from(slide.headline).map((character,i)=><span key={`${character}-${i}`} aria-hidden="true" style={{"--identity-char-index":i} as React.CSSProperties}>{character===" "?"\u00a0":character}</span>)}</span>:layout==="languages"?<span className="language-headline" aria-label={slide.headline}><span aria-hidden="true">Apparently, you</span><span aria-hidden="true">speak fluent code.</span></span>:slide.headline}</h1><p className="story-copy__body">{slide.narrative}</p>{slide.metrics.length>0&&<ul className="story-metrics">{slide.metrics.map(m=><li key={m.id}><span>{m.label}: {layout==="rhythm"&&m.value&&typeof m.value==="object"?String((m.value as {label?:unknown}).label??"Unavailable"):formatMetricValue(m.value)}</span><small>{m.metric.coverage}{layout==="rhythm"?"":` · ${m.metric.definition}`}</small></li>)}</ul>}</div>{layout==="opening"&&<aside className="welcome-margin"><span>CHAPTER 01 // COVER</span><strong>Ready to unwrap the numbers?</strong><small>{String(slide.visualizationData?.dateRange??`JAN 01 — DEC 31, ${String(slide.visualizationData?.year??new Date().getFullYear())}`)}</small><a href={String(slide.visualizationData?.profileUrl??"https://github.com")} target="_blank" rel="noreferrer">@{String(slide.visualizationData?.label??"")} ↗</a></aside>}</motion.section>
}

function YearSummary({slide,index,shouldReduceMotion}:{slide:StorySlide;index:number;shouldReduceMotion:boolean|null}){
  const data=slide.visualizationData??{};
  const year=Number(data.year??2026);
  const total=Number(data.total??slide.metrics[0]?.value??0);
  const metrics=useMemo(()=>((data.extraMetrics as Array<{label:string;value:string|number}>|undefined)??slide.metrics.slice(1,5).map(metric=>({label:metric.label,value:metric.value as string|number}))).slice(0,4),[data.extraMetrics,slide.metrics]);
  const targets=useMemo(()=>metrics.map(metric=>numericCount(metric.value)),[metrics]);
  const targetKey=`${total}|${metrics.map((metric,i)=>`${metric.label}:${targets[i]??"static"}`).join("|")}`;
  const days=(data.heatmapDays as Array<{date:string;count:number;weekday:number}>|undefined)??[];
  const sectionRef=useRef<HTMLElement>(null);
  const [visible,setVisible]=useState(false);
  const [displayTotal,setDisplayTotal]=useState(0);
  const [displayMetrics,setDisplayMetrics]=useState<number[]>(()=>targets.map(()=>0));
  const [calendarStarted,setCalendarStarted]=useState(false);
  const [calendarAnimating,setCalendarAnimating]=useState(false);
  const [calendarPulsing,setCalendarPulsing]=useState(false);
  const displayTotalRef=useRef(0);
  const displayMetricsRef=useRef<number[]>([]);
  const hasCountStartedRef=useRef(false);
  const calendarHasPlayedRef=useRef(false);

  useEffect(()=>{
    if(shouldReduceMotion){setVisible(true);return;}
    const node=sectionRef.current;
    if(!node){setVisible(true);return;}
    if(!("IntersectionObserver" in window)){setVisible(true);return;}
    const observer=new IntersectionObserver((entries)=>{
      if(entries.some((entry)=>entry.isIntersecting)){setVisible(true);observer.disconnect();}
    },{threshold:.18});
    observer.observe(node);
    return()=>observer.disconnect();
  },[shouldReduceMotion]);

  useEffect(()=>{
    if(shouldReduceMotion){
      displayTotalRef.current=total;displayMetricsRef.current=targets.map((value)=>value??0);
      setDisplayTotal(total);setDisplayMetrics(targets.map((value)=>value??0));
      setCalendarStarted(true);setCalendarAnimating(false);setCalendarPulsing(false);
      return;
    }
    if(!visible)return;
    let live=true;let raf:number|undefined;let fallback:number|undefined;
    const fontReady="fonts" in document?document.fonts.ready:Promise.resolve();
    const begin=()=>{
      if(!live)return;
      if(fallback!==undefined)window.clearTimeout(fallback);
      const firstRun=!hasCountStartedRef.current;
      hasCountStartedRef.current=true;
      const fromTotal=displayTotalRef.current;
      const fromMetrics=targets.map((value,index)=>value===null?null:(displayMetricsRef.current[index]??0));
      const duration=firstRun?1800:800;
      const statOffsets=targets.map((_,index)=>(firstRun?200:0)+index*100);
      const maxStagger=1300;
      const calendarEnd=200+maxStagger+40+350;
      const endAt=Math.max(...statOffsets.map((offset)=>offset+duration),calendarEnd);
      const start=performance.now();
      if(!calendarHasPlayedRef.current){setCalendarStarted(true);setCalendarAnimating(true);setCalendarPulsing(false);}
      const frame=(now:number)=>{
        if(!live)return;
        const elapsed=now-start;
        const eased=(progress:number)=>{const t=Math.max(0,Math.min(1,progress));return 1-Math.pow(1-t,3);};
        const totalProgress=Math.max(0,Math.min(1,elapsed/duration));
        const nextTotal=Math.round(fromTotal+(total-fromTotal)*eased(totalProgress));
        displayTotalRef.current=nextTotal;setDisplayTotal(nextTotal);
        const nextMetrics=targets.map((target,index)=>{
          if(target===null)return displayMetricsRef.current[index]??0;
          const offset=statOffsets[index];
          const progress=Math.max(0,Math.min(1,(elapsed-offset)/duration));
          const startValue=fromMetrics[index]??0;
          return Math.round(startValue+(target-startValue)*eased(progress));
        });
        displayMetricsRef.current=nextMetrics;setDisplayMetrics(nextMetrics);
        if(!calendarHasPlayedRef.current&&elapsed>=calendarEnd){calendarHasPlayedRef.current=true;setCalendarAnimating(false);}
        if(elapsed>=endAt){
          displayTotalRef.current=total;displayMetricsRef.current=targets.map((value,index)=>value??displayMetricsRef.current[index]??0);
          setDisplayTotal(total);setDisplayMetrics(displayMetricsRef.current);
          if(!calendarHasPlayedRef.current){calendarHasPlayedRef.current=true;setCalendarAnimating(false);}
          setCalendarPulsing(true);
          return;
        }
        raf=requestAnimationFrame(frame);
      };
      raf=requestAnimationFrame(frame);
    };
    const timeoutPromise=new Promise<void>((resolve)=>{fallback=window.setTimeout(resolve,1500);});
    Promise.race([fontReady,timeoutPromise]).then(begin);
    return()=>{live=false;if(fallback!==undefined)window.clearTimeout(fallback);if(raf!==undefined)cancelAnimationFrame(raf);};
  },[visible,shouldReduceMotion,total,targetKey,targets]);

  const reduce=shouldReduceMotion===true;
  const shownTotal=reduce?total:displayTotal;
  const shownMetrics=reduce?targets.map((value)=>value??0):displayMetrics;
  const slideMotion=reduce?{initial:false as const,animate:{opacity:1,y:0},exit:{opacity:0},transition:{duration:.01}}:{initial:{opacity:0,y:18},animate:{opacity:1,y:0},exit:{opacity:0,y:-12},transition:{duration:.34,ease:[.22,1,.36,1] as const}};
  const swipe={onTouchStart:(event:React.TouchEvent<HTMLElement>)=>{event.currentTarget.dataset.touchStart=String(event.touches[0]?.clientX??0)},onTouchEnd:(event:React.TouchEvent<HTMLElement>)=>{const start=Number(event.currentTarget.dataset.touchStart??0);const delta=(event.changedTouches[0]?.clientX??start)-start;if(Math.abs(delta)>60)window.dispatchEvent(new KeyboardEvent("keydown",{key:delta<0?"ArrowRight":"ArrowLeft"}))}};
  const yearDays=contributionCalendarDayCount(year);
  return <motion.section ref={sectionRef} className="story-body story-body--year-summary" aria-live="off" data-volume-visible={visible?"true":"false"} {...slideMotion} {...swipe}>
    <div className="year-summary__left"><p className="eyebrow">CHAPTER {String(index+1).padStart(2,"0")} // VOLUME</p><h1>{slide.headline}</h1><div className="year-summary__total"><strong className="year-summary__counter" aria-label={`${total.toLocaleString()} contributions`} aria-live="off"><span className="year-summary__counter-reserve" aria-hidden="true">{total.toLocaleString()}</span><span className="year-summary__counter-current" aria-hidden="true">{shownTotal.toLocaleString()}</span></strong><span>CONTRIBUTIONS</span></div><div className="year-summary__metrics">{metrics.map((metric,i)=>{const target=targets[i];const shown=shownMetrics[i]??0;return <div key={`${metric.label}-${i}`}><strong className="year-summary__stat-counter" aria-label={target===null?String(metric.value):target.toLocaleString()} aria-live="off"><span className="year-summary__counter-reserve" aria-hidden="true">{target===null?String(metric.value):target.toLocaleString()}</span><span className="year-summary__counter-current" aria-hidden="true">{target===null?String(metric.value):shown.toLocaleString()}</span></strong><span>{metric.label}</span></div>})}</div><p className="story-copy__body">{slide.narrative}</p></div>
    <aside className="year-summary__density"><header><span>CONTRIBUTION CALENDAR // {year}{data.yearToDate ? " SO FAR" : ""}</span><span>{yearDays.toLocaleString()} DAYS</span></header><ContributionHeatmap year={year} throughDate={typeof data.throughDate==="string"?data.throughDate:undefined} days={days} active={calendarAnimating} started={calendarStarted} pulsing={calendarPulsing} reducedMotion={reduce}/><footer><span>LOW</span><span className="density-legend"><i/><i/><i/><i/></span><span>PEAK</span></footer></aside>
  </motion.section>;
}

function RhythmVisualization({slide,reducedMotion,onStage}:{slide:StorySlide;reducedMotion:boolean;onStage:(stage:string)=>void}) {
  const data=slide.visualizationData??{};
  const months=(data.months as Array<{month:number;label:string;contributions:number}>|undefined)??[];
  const year=Number(data.year??new Date().getFullYear());
  const streak=data.streak as {days:number;startDate:string|null;endDate:string|null}|null;
  const peak=Math.max(0,...months.map((item)=>item.contributions));
  const peakIndex=months.findIndex((item)=>item.contributions===peak);
  const [active,setActive]=useState(false),[barsStarted,setBarsStarted]=useState(false),[streakStarted,setStreakStarted]=useState(false),[captionVisible,setCaptionVisible]=useState(false),[complete,setComplete]=useState(false),[wave,setWave]=useState(false),[hovered,setHovered]=useState<number|null>(null),[tooltip,setTooltip]=useState<{text:string;left:number;top:number}|null>(null);
  const root=useRef<HTMLDivElement>(null),barRefs=useRef<Array<HTMLButtonElement|null>>([]),[focusIndex,setFocusIndex]=useState(0);
  useEffect(()=>{
    const node=root.current;if(!node){setActive(true);return;}
    if(reducedMotion){setActive(true);setBarsStarted(true);setStreakStarted(true);setCaptionVisible(true);setComplete(true);onStage("complete");return;}
    let live=true;let observer:IntersectionObserver|undefined;
    const enter=()=>{if(!live)return;setActive(true);};
    if("IntersectionObserver" in window){observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){enter();observer?.disconnect();}},{threshold:.12});observer.observe(node);}else enter();
    return()=>{live=false;observer?.disconnect();};
  },[reducedMotion,onStage]);
  useEffect(()=>{
    if(!active||reducedMotion)return;
    let live=true;const timers:number[]=[];let fallback:number|undefined;
    const begin=()=>{if(!live)return;if(fallback!==undefined)clearTimeout(fallback);onStage("month");timers.push(window.setTimeout(()=>{if(!live)return;onStage("bars");setBarsStarted(true);},320));timers.push(window.setTimeout(()=>{if(!live)return;setStreakStarted(true);onStage("streak");},1840));timers.push(window.setTimeout(()=>{if(!live)return;setCaptionVisible(true);onStage("caption");},2480));timers.push(window.setTimeout(()=>{if(!live)return;setComplete(true);onStage("complete");},2780));};
    const fontReady="fonts" in document?document.fonts.ready:Promise.resolve();
    const timeout=new Promise<void>(resolve=>{fallback=window.setTimeout(resolve,1500);});
    Promise.race([fontReady,timeout]).then(begin);
    return()=>{live=false;if(fallback!==undefined)clearTimeout(fallback);timers.forEach(clearTimeout);};
  },[active,reducedMotion,onStage]);
  useEffect(()=>{
    if(!complete||!active||reducedMotion||!ENABLE_WAVE)return;
    let timer:number;let live=true;
    const schedule=()=>{if(!live||document.hidden)return;timer=window.setTimeout(()=>{setWave(true);window.setTimeout(()=>{setWave(false);schedule();},1200);},10000+Math.random()*5000);};
    const visibility=()=>{clearTimeout(timer);setWave(false);if(!document.hidden)schedule();};
    schedule();document.addEventListener("visibilitychange",visibility);
    return()=>{live=false;clearTimeout(timer);document.removeEventListener("visibilitychange",visibility);};
  },[complete,active,reducedMotion]);
  const dismiss=()=>{setHovered(null);setTooltip(null);};
  const show=(index:number,element:HTMLButtonElement)=>{setHovered(index);const item=months[index];const d=new Date(Date.UTC(year,item.month-1,1));const month=new Intl.DateTimeFormat(undefined,{month:"short",timeZone:"UTC"}).format(d);const count=item.contributions;const text=count===0?`${month} ${year} · No contributions`:`${month} ${year} · ${count.toLocaleString()} ${count===1?"contribution":"contributions"}`;const r=element.getBoundingClientRect();const left=Math.max(132,Math.min(window.innerWidth-132,r.left+r.width/2));const above=r.top>58;setTooltip({text,left,top:above?r.top-8:r.bottom+8});};
  useEffect(()=>{const outside=(e:globalThis.PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))dismiss();};document.addEventListener("pointerdown",outside,true);return()=>document.removeEventListener("pointerdown",outside,true);},[]);
  const moveFocus=(event:React.KeyboardEvent<HTMLButtonElement>,index:number)=>{if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;event.preventDefault();const next=Math.max(0,Math.min(months.length-1,index+(event.key==="ArrowRight"?1:-1)));setFocusIndex(next);barRefs.current[next]?.focus();};
  const dots=Math.max(0,Math.trunc(streak?.days??0));
  return <div ref={root} className="slide-art slide-art--rhythm" data-rhythm-active={active} data-bars-started={barsStarted} data-streak-started={streakStarted} data-caption-visible={captionVisible} data-intro-complete={complete} data-wave={wave} data-idle-motion={ENABLE_IDLE_MOTION}>
    <strong>{String(months.find(item=>item.contributions===peak)?.label??"YEAR RHYTHM")}</strong>
    <div className="story-bars" role="grid" aria-label="Monthly contribution totals">
      {months.map((item,index)=>{const d=new Date(Date.UTC(year,item.month-1,1));const monthName=new Intl.DateTimeFormat(undefined,{month:"long",timeZone:"UTC"}).format(d);const height=Math.max(4,item.contributions/Math.max(1,peak)*100);const peakBar=index===peakIndex;const animationOrder=peakBar?months.length-1:index>peakIndex?index-1:index;return <button key={`${item.month}-${index}`} ref={el=>{barRefs.current[index]=el;}} type="button" role="gridcell" tabIndex={focusIndex===index?0:-1} aria-label={`${monthName} ${year}: ${item.contributions===0?"No contributions":`${item.contributions.toLocaleString()} ${item.contributions===1?"contribution":"contributions"}`}`} className={`story-bars__bar${hovered!==null&&hovered!==index?" is-dimmed":""}${hovered===index?" is-hovered":""}${peakBar?" is-peak":""}`} style={{"--bar-height":`${height}%`,"--bar-delay":`${animationOrder*70}ms`,"--idle-duration":`${0.48+(index%4)*0.1}s`,"--idle-delay":`${(index%5)*-.12}s`,"--wave-delay":`${index*70}ms`} as React.CSSProperties} onPointerEnter={e=>{if(e.pointerType!=="touch")show(index,e.currentTarget);}} onPointerLeave={e=>{if(e.pointerType!=="touch"&&document.activeElement!==e.currentTarget)dismiss();}} onFocus={e=>{setFocusIndex(index);show(index,e.currentTarget);}} onBlur={()=>{if(hovered===index)dismiss();}} onClick={e=>{if(hovered===index)dismiss();else show(index,e.currentTarget);}} onKeyDown={e=>moveFocus(e,index)}><i title=""/></button>;})}
    </div>
    <div className="streak-line" aria-hidden="true"><span className="streak-line__track"/>{Array.from({length:dots},(_,i)=><i key={i} style={{"--dot-delay":`${(i/Math.max(1,dots-1))*700}ms`} as React.CSSProperties}/>)}</div>
    <small>{streak?.days?`${streak.days} DAY STREAK · ${streak.startDate} — ${streak.endDate}`:"MONTHLY CONTRIBUTIONS"}</small>
    {tooltip&&<div className="story-bars__tooltip" role="tooltip" style={{left:tooltip.left,top:tooltip.top,transform:tooltip.top<90?"translate(-50%, 0)":"translate(-50%, -100%)"}}>{tooltip.text}</div>}
  </div>;
}

function numericCount(value:unknown):number|null{
  if(typeof value==="number"&&Number.isFinite(value))return Math.max(0,Math.trunc(value));
  if(typeof value==="string"&&/^\s*[\d,]+\s*$/.test(value)){const parsed=Number(value.replaceAll(",",""));return Number.isFinite(parsed)?Math.max(0,Math.trunc(parsed)):null;}
  return null;
}

function IdentityRevealArt({year}:{year:string}){
  const tilt=(event:React.PointerEvent<HTMLDivElement>)=>{
    if(event.pointerType==="touch"||!window.matchMedia("(hover: hover) and (pointer: fine)").matches)return;
    const rect=event.currentTarget.getBoundingClientRect();
    const x=(event.clientX-rect.left)/rect.width-.5;
    const y=(event.clientY-rect.top)/rect.height-.5;
    event.currentTarget.style.setProperty("--identity-tilt-x",`${Math.max(-3,Math.min(3,-y*6))}deg`);
    event.currentTarget.style.setProperty("--identity-tilt-y",`${Math.max(-3,Math.min(3,x*6))}deg`);
  };
  const reset=(event:React.PointerEvent<HTMLDivElement>)=>{
    event.currentTarget.style.setProperty("--identity-tilt-x","0deg");
    event.currentTarget.style.setProperty("--identity-tilt-y","0deg");
  };
  return <div className="slide-art slide-art--personality"><div className="identity-reveal__symbol-wrap" onPointerMove={tilt} onPointerLeave={reset} aria-hidden="true"><i className="identity-reveal__symbol">✦</i><b className="identity-reveal__particle identity-reveal__particle--one"/><b className="identity-reveal__particle identity-reveal__particle--two"/><b className="identity-reveal__particle identity-reveal__particle--three"/></div><span>IDENTITY_{year}</span></div>;
}

function chapterName(layout:string){const names:Record<string,string>={opening:"COVER", "year-summary":"VOLUME",rhythm:"RHYTHM & STREAKS",peak:"PEAK MOMENT",time:"COMMIT TIMING",languages:"LANGUAGE STACK",personality:"IDENTITY REVEAL",dna:"CODING DNA",award:"ANNUAL HONOR",opensource:"OPEN SOURCE JOURNEY",collaboration:"COLLABORATION",project:"FLAGSHIP PROJECT", "repository-achievements":"REPOSITORY MILESTONES",bookends:"FIRST & LAST",closing:"YOUR YEAR IN ONE SENTENCE"};return names[layout]??"YOUR RECAP"}
function formatMetricValue(value:unknown):string{if(value===null||value===undefined)return "Unavailable";if(typeof value==="number")return value.toLocaleString();if(typeof value==="object")return "See this slide";return String(value)}
function visual(slide:StorySlide,index:number,count:number){
  const data=slide.visualizationData??{};
  const rows=(data.languages??data.buckets??[]) as Array<Record<string,unknown>>;
  const layout=String(data.layout??slide.type);
  if(layout==="opening") return <div className="slide-art slide-art--opening"><span className="welcome-watermark">{String(data.year??"")}</span>{Boolean(data.avatarUrl)&&<img crossOrigin="anonymous" className="opening-avatar" src={String(data.avatarUrl)} alt={`${String(data.displayName??data.label)} GitHub avatar`}/>}<strong>{String(data.displayName??data.label??"")}</strong><div className="welcome-register" data-grid-pass="0">{Array.from({length:24},(_,i)=><i key={i}/>)}</div></div>;
  if(layout==="year-summary") return <div className="slide-art slide-art--numbers"><strong>{Number(data.total??0).toLocaleString()}</strong><span>CONTRIBUTIONS</span><div className="slide-art__mini-metrics">{((data.extraMetrics as Array<{label:string;value:string|number}>|undefined)??[]).slice(0,4).map((metric,i)=><span key={i}><b>{String(metric.value)}</b>{metric.label}</span>)}</div></div>;
  if(layout==="rhythm"){
    return null;
  }
  if(layout==="peak"){
    const peak=data.peakDay as Record<string,unknown>|undefined;
    const peakDate=String(peak?.date??"");
    const rawPeakCount=Number(peak?.contributions??0);
    const peakCount=Number.isFinite(rawPeakCount)?Math.max(0,rawPeakCount):0;
    const peakPulseDuration=`${Math.max(2.05,Math.min(2.85,2.85-Math.log10(peakCount+1)*.32)).toFixed(2)}s`;
    const peakPulseEnergy=Math.min(.82,.52+Math.log10(peakCount+1)*.1);
    const tiltPeakOrbit=(event:React.PointerEvent<HTMLSpanElement>)=>{
      if(event.pointerType==="touch"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
      const bounds=event.currentTarget.getBoundingClientRect();
      const x=(event.clientX-bounds.left)/bounds.width-.5;
      const y=(event.clientY-bounds.top)/bounds.height-.5;
      event.currentTarget.style.setProperty("--peak-tilt-x",`${-y*3}deg`);
      event.currentTarget.style.setProperty("--peak-tilt-y",`${x*3}deg`);
    };
    const resetPeakOrbit=(event:React.PointerEvent<HTMLSpanElement>)=>{
      event.currentTarget.style.setProperty("--peak-tilt-x","0deg");
      event.currentTarget.style.setProperty("--peak-tilt-y","0deg");
    };
    return <div className="slide-art slide-art--peak"><span className="peak-orbit" role="img" style={{"--peak-pulse-duration":peakPulseDuration,"--peak-pulse-energy":peakPulseEnergy} as React.CSSProperties} onPointerMove={tiltPeakOrbit} onPointerLeave={resetPeakOrbit} aria-label={`Peak day: ${peakCount} contributions on ${peakDate}`}><span className="peak-orbit__wave" aria-hidden="true"/><i aria-hidden="true"/><b aria-hidden="true">{String(peak?.contributions??"—")}</b></span><strong>{String(peak?.weekday??"PEAK DAY")}</strong><small>{peakDate}</small></div>;
  }
  if(layout==="time") return <div className="slide-art slide-art--time"><strong>COMMIT TIMESTAMP WINDOWS</strong>{rows.map((row,i)=><div className="time-bucket" key={String(row.id??i)}><span>{String(row.label??row.id??"")}</span><div><i style={{width:`${Math.max(2,Number(row.share??0)*100)}%`}}/></div><b>{Number(row.count??0).toLocaleString()}</b></div>)}<small>Timezone: {String(data.timezone??"UTC")}</small></div>;
  if(layout==="languages") return <div className="slide-art slide-art--languages" aria-label="Most used languages">
    {rows.slice(0,5).map((row,i)=>{
      const share=Number(row.share??0);
      const percent=Number.isFinite(share)?Math.max(0,Math.min(100,share*100)):0;
      return <div className="language-row" key={String(row.name??i)}>
        <span className="language-row__name"><LanguageIcon name={String(row.name??"")}/><span>{String(row.name??"")}</span></span>
        <span className="language-row__track" aria-hidden="true"><i style={{width:`${percent}%`}}/></span>
      </div>;
    })}
  </div>;
  if(layout==="dna") return <div className="slide-art slide-art--dna"><div className="dna-orbit">{Array.from({length:20},(_,i)=><i key={i} style={{transform:`rotate(${i*18}deg) translateY(-${20+(i%5)*9}px)`}}/>)}</div><div className="dna-dimensions">{((data.dimensions??[]) as Array<Record<string,unknown>>).map((dimension,i)=><div key={String(dimension.id??i)}><span>{String(dimension.label??"")}</span><b>{dimension.value===null?"Unavailable":`${Math.round(Number(dimension.value)*100)}%`}</b><i><em style={{width:dimension.value===null?"0%":`${Math.max(0,Math.min(100,Number(dimension.value)*100))}%`}}/></i></div>)}</div><span>ACTIVITY × REPOSITORIES × COMMUNITY × TIME × LANGUAGE</span></div>;
  if(layout==="bookends"){
    const first=data.first as Record<string,unknown>|undefined,last=data.last as Record<string,unknown>|undefined;
    return <div className="slide-art slide-art--bookends"><span>FIRST<br/><b>{String(first?.authoredAt??"").slice(0,10)||"—"}</b><small>{String(first?.repositoryFullName??"")}</small><small>{String(first?.message??"")}</small>{first?.url ? <a href={String(first.url)} target="_blank" rel="noreferrer">View commit ↗</a> : null}</span><i>→</i><span>LAST<br/><b>{String(last?.authoredAt??"").slice(0,10)||"—"}</b><small>{String(last?.repositoryFullName??"")}</small><small>{String(last?.message??"")}</small>{last?.url ? <a href={String(last.url)} target="_blank" rel="noreferrer">View commit ↗</a> : null}</span></div>;
  }
  if(layout==="project") {const repo=data.repository as Record<string,unknown>|undefined;return <div className="slide-art slide-art--project"><span>FLAGSHIP PROJECT</span><strong>{String(repo?.repositoryFullName??"PROJECT")}</strong><i>&lt;/&gt;</i><small>{String(repo?.authoredCommitsObserved??"—")} OBSERVED COMMITS</small>{repo?.description ? <small>{String(repo.description)}</small> : null}<small>{String(repo?.primaryLanguage??"Language unavailable")} · {Number(repo?.stars??0)} stars · {Number(repo?.forks??0)} forks</small>{repo?.repositoryUrl ? <a href={String(repo.repositoryUrl)} target="_blank" rel="noreferrer">Open repository ↗</a> : null}</div>; }
  if(layout==="award") return <div className="slide-art slide-art--award"><i>✳</i><span>ANNUAL HONOR</span></div>;
  if(layout==="repository-achievements") return <div className="slide-art slide-art--repository-achievements"><strong>REPOSITORY SNAPSHOTS</strong><div className="achievement-counts"><span><b>{String(data.newRepositories??"—")}</b>NEW REPOS</span><span><b>{String(data.contributedRepositories??"—")}</b>CONTRIBUTED TO</span></div>{((data.highlights??[]) as Array<Record<string,unknown>>).map((repo,i)=><article key={i}><span>{String(repo.kind??"Repository")}</span><a href={String(repo.url)} target="_blank" rel="noreferrer">{String(repo.name)} ↗</a><small>{String(repo.description??"")}</small><b>{repo.kind==="Most starred"?`${String(repo.stars)} stars`:repo.kind==="Most forked"?`${String(repo.forks)} forks`:String(repo.createdAt??"").slice(0,10)}</b></article>)}</div>;
  if(layout==="personality") return <IdentityRevealArt year={String(slide.visualizationData?.year??2026)}/>;
  if(layout==="opensource") return <div className="slide-art slide-art--opensource-list"><strong>EXTERNAL REPOSITORIES // {String(data.externalRepositories??"—")}</strong><small>{((data.organizations??[]) as string[]).slice(0,5).join(" · ")}</small>{((data.repositories??[]) as Array<Record<string,unknown>>).slice(0,5).map((repository,i)=><article key={i}><a href={String(repository.url)} target="_blank" rel="noreferrer">{String(repository.fullName)} ↗</a>{((repository.notableItems??[]) as Array<Record<string,unknown>>).slice(0,2).map((item,j)=><small key={j}><a href={String(item.url)} target="_blank" rel="noreferrer">{String(item.title)}</a>{item.merged?" · merged":""}</small>)}</article>)}</div>;
  if(layout==="collaboration") return <div className="slide-art slide-art--collaboration"><div className="collaboration-orbit"><i/><i/><i/></div><strong>CODE WITH OTHERS</strong><small>{String(data.pullRequestsOpened??"—")} PULL REQUESTS · {String(data.pullRequestsMerged??"—")} MERGED · {String(data.reviews??"—")} REVIEWS</small><small>{String(data.externalRepositories??"—")} EXTERNAL REPOSITORIES</small></div>;
  if(layout==="discovery") return <div className="slide-art slide-art--discovery"><span className="discovery-ring"><i>↗</i></span><small>UNEXPECTED PATTERN // {String(index+1).padStart(2,"0")}</small><strong>{slide.headline}</strong></div>;
  if(layout==="closing") return <div className="slide-art slide-art--closing"><strong>“</strong><span>{slide.narrative}</span></div>;
  return <div className="slide-art slide-art--opening"><small>CODEWRAPPED // {count} CHAPTERS</small><strong>&lt;/&gt;</strong></div>;
}

