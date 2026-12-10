import { StoryPlayer } from "@/components/story/story-player";
import { stitchStory } from "@/shared/fixtures/stitch-story";

export default async function RecapPage({searchParams}:{searchParams:Promise<{preview?:string;slide?:string;year?:string;refresh?:string}>}) {
  const {preview,slide,year:yearParam,refresh}=await searchParams;
  const parsedYear=Number(yearParam);
  const year=Number.isInteger(parsedYear)&&parsedYear>=2008&&parsedYear<=new Date().getUTCFullYear()?parsedYear:new Date().getUTCFullYear();
  const initialSlide=preview==="1"&&slide?Math.max(0,Math.min(11,Number(slide)||0)):0;
  return <StoryPlayer preview={preview==="1"} fixture={stitchStory} initialSlide={initialSlide} year={year} refresh={refresh==="1"}/>;
}
