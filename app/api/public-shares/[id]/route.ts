import { NextResponse } from "next/server";
import { readShare } from "@/server/story/share-store";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){const {id}=await params;const share=await readShare(id);if(!share)return NextResponse.json({error:"not_found"},{status:404,headers:{"Cache-Control":"no-store"}});return NextResponse.json({story:share.story},{headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}});}
