import styles from "./source-code-intro.module.css";

const lines = [
  'type Contribution = {',
  '  repository: string;',
  '  pullRequests: number;',
  '};',
  '',
  'const external = contributions.filter(',
  '  (item) => item.owner !== username',
  ');',
  '',
  'const repositories = new Set(',
  '  external.map((item) => item.repository)',
  ');',
];

function Highlight({line}:{line:string}) {
  const tokens=line.split(/(\b(?:type|const|number|string|new|Set)\b|\b(?:filter|map)\b|=>|!==)/g);
  return <>{tokens.map((token,i)=><span key={i} className={
    /^(type|const|new)$/.test(token)?styles.keyword:
    /^(number|string|Set|filter|map|=>|!==)$/.test(token)?styles.syntax:undefined
  }>{token}</span>)}</>;
}

export function SourceCodeIntro() {
  return <div className={styles.stage}>
    <div className={styles.code} aria-hidden="true">
      <div className={styles.codeLabel}>contributions.ts</div>
      {lines.map((line,i)=><div className={styles.line} key={i}>
        <span className={styles.lineNumber}>{String(i+1).padStart(2,"0")}</span>
        <code><Highlight line={line||" "}/></code>
      </div>)}
    </div>
    <h1 className={styles.title}>EXTERNAL<br/>REPOSITORIES</h1>
  </div>;
}
