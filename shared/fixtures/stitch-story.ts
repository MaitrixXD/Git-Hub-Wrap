import type { GeneratedStory, StorySlide } from "@/shared/types/story";
import { sampleRecap } from "@/shared/fixtures/recap";

const sampleMonths = [
  [1, 720], [2, 510], [3, 940], [4, 1120], [5, 680], [6, 1260],
  [7, 1040], [8, 1390], [9, 1230], [10, 1820], [11, 970], [12, 800],
].map(([month, contributions]) => ({ month, label: new Date(Date.UTC(2026, month - 1, 1)).toLocaleString("en-US", { month: "long", timeZone: "UTC" }), contributions }));
const sampleHeatmap = Array.from({ length: 365 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 0, index + 1));
  return { date: date.toISOString().slice(0, 10), weekday: date.getUTCDay(), count: (index * 11 + Math.floor(index / 7) * 3) % 19 };
});

const rows: Array<[string,string,string,string,Record<string,unknown>]> = [
  ["opening","opening","Hey Alex, this was YOUR year.","365 days of ideas, experiments, late nights, and code.",{layout:"opening",year:2026,label:sampleRecap.username}],
  ["year-summary","year_summary","123 contributions in 2026 so far","GitHub recorded 123 contributions across 40 active dates in the returned calendar. Category totals are shown separately because they can overlap.",{layout:"year-summary",year:2026,yearToDate:true,total:123,days:40,extraMetrics:[{label:"Commits",value:62},{label:"Pull requests",value:0},{label:"Issues",value:0},{label:"Reviews",value:0}],heatmapDays:sampleHeatmap}],
  ["contributions","contributions","Consistency looks good on you.","28 days in a row. October was your most active month.",{layout:"rhythm",months:sampleMonths,streak:{days:28,startDate:"2026-09-01",endDate:"2026-09-28"}}],
  ["peak-day","peak_moment","October 13 was your peak day.","Tuesday brought 84 GitHub contributions — the highest daily count in this sample year.",{layout:"peak",peakDay:{weekday:"Tuesday",date:"2026-10-13",contributions:84}}],
  ["languages","language_personality","Apparently, you speak fluent code.","JavaScript leads your sample repository language mix.",{layout:"languages",languages:[{name:"JavaScript",share:.58},{name:"TypeScript",share:.24},{name:"Python",share:.12},{name:"CSS",share:.06}]}],
  ["developer-personality","developer_personality","THE NIGHT OWL","Your sample activity leaned toward evening commits. This is a playful label, not a personality assessment.",{layout:"personality"}],
  ["repository","repository","portfolio-platform","Your sample flagship project, appearing across the year.",{layout:"project",repository:{repositoryFullName:"alexdev/portfolio-platform",authoredCommitsObserved:146}}],
  ["open-source","open_source","You built more than your own projects.","A look at the work you shared with other repositories and maintainers.",{layout:"opensource",externalRepositories:12,pullRequestsOpened:18,mergedPullRequests:11}],
  ["discovery","discovery","You contributed on 64% of your weekends.","In this sample story, weekends became a favorite time to contribute.",{layout:"discovery"}],
  ["coding-dna","coding_dna","This is your coding DNA.","A visual fingerprint built from activity, language mix, and rhythm.",{layout:"dna"}],
  ["developer-award","award","THE CONSISTENCY CHAMPION","For showing up throughout your sample year.",{layout:"award"}],
  ["year-in-one-sentence","closing","2026 was the year you turned curiosity into projects, experiments into progress, and consistency into your greatest strength.","A year in one sentence.",{layout:"closing"}],
];
export const stitchStory: GeneratedStory = { schemaVersion:1,year:2026,generatedAt:new Date().toISOString(),slides:rows.map(([id,type,headline,narrative,visualizationData])=>({id,type:type as StorySlide["type"],headline,narrative,metrics:[],visualizationData,displayEligibility:{eligible:true}}))};
