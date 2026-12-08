import { SharedStory } from "@/components/story/shared-story";
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <SharedStory id={id}/>}
