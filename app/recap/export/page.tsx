import Link from "next/link";
import { StoryExport } from "@/components/story/story-export";
import { StitchExportPreview } from "@/components/story/stitch-export-preview";

export default async function ExportPage({searchParams}:{searchParams:Promise<{preview?:string;year?:string;refresh?:string}>}) { const {preview,year:yearParam,refresh}=await searchParams; const parsed=Number(yearParam);const year=Number.isInteger(parsed)&&parsed>=2008&&parsed<=new Date().getUTCFullYear()?parsed:new Date().getUTCFullYear();return preview==="1"?<StitchExportPreview/>:<StoryExport year={year} refresh={refresh==="1"}/>; }
