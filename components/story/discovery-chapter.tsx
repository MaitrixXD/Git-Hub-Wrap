import styles from "./discovery-chapter.module.css";

function InsightIcon({kind}:{kind:"calendar"|"code"|"spark"}) {
  return <span className={styles.icon} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {kind==="calendar"?<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h1m5 0h1m-7 4h1m5 0h1"/></>:kind==="code"?<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16"/>:<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>}
  </svg></span>;
}

export function DiscoveryChapter({index,observations}:{index:number;observations:string[]}) {
  return <div className={styles.layout}>
    <div className={styles.intro}>
      <p className={styles.chapter}>CHAPTER {String(index+1).padStart(2,"0")}<span>AN UNEXPECTED DISCOVERY</span></p>
      <h1 aria-label="We discovered new patterns in your contributions.">{["We","discovered","new","patterns","in","your","contributions."].map((word,i)=><span key={word} className={styles.word} style={{"--word-index":i} as React.CSSProperties}>{word==="patterns"?<em>{word}</em>:word}</span>)}</h1>
      <span className={styles.rule} aria-hidden="true"/>
    </div>
    <div className={styles.insights} aria-label="Contribution insights">
      {observations.map((text,i)=>{
        const weekend=text.match(/^([\d,]+) contributions fell on weekends/);
        const language=text.match(/^(.+?) makes up ([\d.]+%) of current language bytes/);
        const kind=weekend?"calendar":language?"code":"spark";
        return <article className={styles.card} key={`${i}-${text}`}>
          <InsightIcon kind={kind}/>
          <p>{weekend?<><strong>{weekend[1]}</strong> contributions<br/>on weekends.</>:language?<>{language[1]}<br/><strong className={styles.blue}>{language[2]}</strong> of your code.</>:text}</p>
        </article>;
      })}
    </div>
  </div>;
}
