"use client";

import { useState } from "react";
import Link from "next/link";
import { IdentityRevealSection } from "@/components/story/identity-reveal";
import { sampleIdentityReveal as sample } from "@/shared/fixtures/identity-reveal";
import type { IdentityCategory } from "@/shared/types/identity-reveal";

const categories: IdentityCategory[] = ["developer", "timing", "language"];

export default function IdentityPreview() {
  const [mask, setMask] = useState(7);
  const features = sample.features.filter((_, i) => mask & (1 << i));
  return <main style={{background:"#090b13", minHeight:"100vh"}}>
    <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center",padding:"16px 24px",color:"#fff",borderBottom:"1px solid #34384a"}}>
      <Link href="/preview" style={{color:"#b1f52f"}}>← Gallery</Link>
      <Link href="/recap?preview=1&slide=4" style={{color:"#b1f52f"}}>Open in recap →</Link>
      <span>Sample availability</span>
      {categories.map((c,i)=><label key={c} style={{display:"flex",gap:5,alignItems:"center",textTransform:"capitalize"}}>
        <input type="checkbox" checked={Boolean(mask & (1<<i))} onChange={()=>setMask(m=>m^(1<<i))}/>{c}
      </label>)}
    </div>
    <IdentityRevealSection data={{...sample, features}}/>
  </main>;
}
