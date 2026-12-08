import { NextRequest, NextResponse } from "next/server";
import { getSessionFromCookies } from "@/server/auth/github-oauth";
import { revokeShare } from "@/server/story/share-store";
export async function DELETE(request:NextRequest,{params}:{params:Promise<{id:string}>}){const session=await getSessionFromCookies(request.cookies);if(!session)return NextResponse.json({error:"unauthorized"},{status:401});const {id}=await params;const revoked=await revokeShare(id,session.profile.id);return NextResponse.json({revoked},{status:revoked?200:404});}
