import type { AnalyticsReport } from "./analytics";

export function getDeveloperArchetype(report: AnalyticsReport) {
 const m=report.metrics;
 const value=<T,>(metric:{status:string;value:T|null})=>metric.status==="available"?metric.value:null;
 const collaboration=value(m.collaboration);
 const external=collaboration?.distinctExternalRepositoriesObserved??0;
 const repos=value(m.publicOwnedRepositoryCount);
 const languages=value(m.topLanguages)?.filter(l=>l.bytes>0).length??0;
 const contributions=value(m.totalContributions);
 if(external>=3) return {title:"The Collaborator",description:`You contributed to ${external} external repositories in the observed activity.`};
 if(repos!==null && repos>=10) return {title:"The Architect",description:`Your public portfolio includes ${repos} repositories.`};
 if(languages>=5) return {title:"The Explorer",description:`Your included repositories span ${languages} programming languages.`};
 if(contributions!==null && contributions>0) return {title:"The Builder",description:`Your year includes ${contributions.toLocaleString()} recorded contributions.`};
 return null;
}
