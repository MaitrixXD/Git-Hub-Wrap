"use client";

import { useState } from "react";
import type { StorySlide } from "@/shared/types/story";

type Format = "portrait" | "landscape" | "story";
type Props = {
  targetId?: string;
  filename: string;
  label: string;
  landscape?: boolean;
  format?: Format;
  slide?: StorySlide;
  slideIndex?: number;
  slideCount?: number;
  year?: number;
};

export function PngDownload({ targetId, filename, label, landscape = false, format, slide, slideIndex = 0, slideCount = 1, year = new Date().getFullYear() }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    if (busy) return;
    const source = targetId ? document.getElementById(targetId) : null;
    if (!slide && !source) return;
    setBusy(true);
    setError("");
    try {
      const selected = format ?? (landscape ? "landscape" : "portrait");
      const width = selected === "landscape" ? 1200 : 1080;
      const height = selected === "landscape" ? 630 : selected === "story" ? 1920 : 1350;
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("PNG export is unavailable in this browser.");
      context.scale(scale, scale);
      context.fillStyle = "#0c0d12";
      context.fillRect(0, 0, width, height);
      if (slide) await drawStorySlide(context, slide, year, width, height, slideIndex, slideCount);
      else if (source?.classList.contains("poster-export__poster")) await drawPoster(context, source, width, height);
      else throw new Error("This recap image is not available for export.");

      const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Could not create PNG.")), "image/png"));
      const url = URL.createObjectURL(png);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "PNG download failed.");
    } finally {
      setBusy(false);
    }
  }

  return <span className="download-control"><button className="button button--secondary" onClick={download} disabled={busy}>{busy ? "Preparing PNG…" : label}</button>{error && <small role="alert">{error}</small>}</span>;
}

const C = { ink: "#0c0d12", surface: "#171923", white: "#f5f3ec", lime: "#d5ff6b", violet: "#a79aff", coral: "#ff8a65", muted: "#9b9eac", outline: "#2a2d3d" };
const mono = '"JetBrains Mono",monospace';
const display = '"Space Grotesk",Arial,sans-serif';

async function drawPoster(ctx: CanvasRenderingContext2D, source: HTMLElement, width: number, height: number) {
  const landscape = width > height * 1.25;
  const pad = landscape ? 42 : 54;
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = C.white;
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, width - 4, height - 4);
  ctx.textBaseline = "top";
  const brand = text(source, ".poster-export__brand", "CODEWRAPPED // YEAR");
  const handle = text(source, ".poster-export__handle", "@developer");
  const avatar = source.querySelector<HTMLImageElement>(".poster-export__header img");
  const avatarSize = 40;
  let drewAvatar = false;
  if (avatar?.src) {
    try {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = avatar.src;
      await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Avatar could not be loaded")); });
      ctx.save();
      ctx.beginPath();
      ctx.arc(width - pad - avatarSize / 2, pad + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(image, width - pad - avatarSize, pad, avatarSize, avatarSize);
      ctx.restore();
      drewAvatar = true;
    } catch { /* Use the geometric CodeWrapped identity mark if the avatar blocks canvas access. */ }
  }
  if (!drewAvatar) {
    ctx.strokeStyle = C.violet;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(width - pad - avatarSize / 2, pad + avatarSize / 2, avatarSize / 2 - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = C.lime;
    ctx.font = `30px ${display}`;
    ctx.textAlign = "center";
    ctx.fillText("◇", width - pad - avatarSize / 2, pad + 3);
    ctx.textAlign = "left";
  }
  ctx.fillStyle = C.lime;
  ctx.font = `500 ${Math.max(11, width * .011)}px ${mono}`;
  ctx.fillText(brand, pad, pad + 2);
  ctx.fillStyle = C.violet;
  ctx.font = `500 ${Math.max(13, width * .014)}px ${mono}`;
  ctx.fillText(handle, pad, pad + 23);
  rule(ctx, pad, pad + avatarSize + 16, width - pad);

  const heroY = pad + avatarSize + 42;
  const hero = text(source, ".poster-export__hero strong", "Unavailable");
  const caption = text(source, ".poster-export__hero span", "TOTAL CONTRIBUTIONS");
  ctx.fillStyle = C.lime;
  ctx.font = `700 ${landscape ? 70 : 112}px ${display}`;
  ctx.fillText(hero, pad, heroY, landscape ? width * .48 : width * .52);
  ctx.fillStyle = C.white;
  ctx.font = `500 ${Math.max(10, width * .011)}px ${mono}`;
  ctx.fillText(caption, pad, heroY + (landscape ? 76 : 120));

  const cells = Array.from(source.querySelectorAll<HTMLElement>(".poster-export__heatmap i"));
  const columns = 10;
  const rows = Math.ceil(cells.length / columns);
  const gridX = landscape ? width * .61 : width * .63;
  const gridY = landscape ? heroY + 2 : heroY + 25;
  const gridWidth = width - pad - gridX;
  const gap = Math.max(4, width * .004);
  const cell = Math.min((gridWidth - gap * (columns - 1)) / columns, landscape ? 24 : 34);
  cells.forEach((element, index) => {
    const style = getComputedStyle(element);
    ctx.globalAlpha = Number(style.opacity || 1);
    ctx.fillStyle = style.backgroundColor.includes("0, 0, 0, 0") ? C.lime : style.backgroundColor;
    ctx.fillRect(gridX + (index % columns) * (cell + gap), gridY + Math.floor(index / columns) * (cell + gap), cell, cell);
  });
  ctx.globalAlpha = 1;

  const metricNodes = Array.from(source.querySelectorAll<HTMLElement>(".poster-export__metric"));
  const metricTop = landscape ? height * .53 : height * .32;
  const metricWidth = (width - pad * 2 - 24) / 2;
  const metricHeight = landscape ? height * .12 : height * .14;
  metricNodes.forEach((metric, index) => {
    const col = index % 2;
    const rowIndex = Math.floor(index / 2);
    const x = pad + col * (metricWidth + 24);
    const y = metricTop + rowIndex * metricHeight;
    rule(ctx, x, y, x + metricWidth);
    ctx.fillStyle = C.muted;
    ctx.font = `500 ${Math.max(9, width * .009)}px ${mono}`;
    ctx.fillText(text(metric, "span", ""), x, y + 10, metricWidth);
    ctx.fillStyle = index === 1 ? C.lime : index === 2 ? C.violet : C.white;
    ctx.font = `600 ${landscape ? 20 : 27}px ${display}`;
    drawWrappedText(ctx, text(metric, "strong", "Unavailable"), x, y + 34, metricWidth, landscape ? 22 : 31, 2);
  });

  const awardY = landscape ? height * .87 : height * .73;
  rule(ctx, pad, awardY - 14, width - pad);
  ctx.fillStyle = C.muted;
  ctx.font = `500 ${Math.max(9, width * .009)}px ${mono}`;
  ctx.fillText(text(source, ".poster-export__signature small", "YOUR AWARD"), pad, awardY);
  ctx.fillStyle = C.white;
  ctx.font = `600 ${landscape ? 18 : 25}px ${display}`;
  ctx.fillText(text(source, ".poster-export__signature strong", "Unavailable"), pad, awardY + 18, width * .68);
  ctx.fillStyle = C.muted;
  ctx.font = `500 ${Math.max(9, width * .009)}px ${mono}`;
  ctx.textAlign = "right";
  ctx.fillText("CODEWRAPPED.DEV", width - pad, awardY + 8);
  ctx.textAlign = "left";
}

async function drawStorySlide(ctx: CanvasRenderingContext2D, slide: StorySlide, year: number, width: number, height: number, index: number, count: number) {
  const data = slide.visualizationData ?? {};
  const layout = String(data.layout ?? slide.type);
  const pad = width > height * 1.25 ? 54 : 68;
  const closing = layout === "closing";
  ctx.fillStyle = closing ? C.lime : C.ink;
  ctx.fillRect(0, 0, width, height);
  if (!closing) {
    ctx.strokeStyle = "rgba(42,45,61,.35)";
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
    for (let y = 0; y < height; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
  }
  const chapter = String(index + 1).padStart(2, "0");
  const name = ({ opening: "COVER", "year-summary": "VOLUME", rhythm: "RHYTHM & STREAKS", peak: "PEAK MOMENT", languages: "LANGUAGE STACK", personality: "IDENTITY REVEAL", dna: "CODING DNA", award: "ANNUAL HONOR", opensource: "OPEN SOURCE", collaboration: "COLLABORATION", project: "FLAGSHIP PROJECT", bookends: "FIRST & LAST", discovery: "AN UNEXPECTED DISCOVERY", closing: "YOUR YEAR IN ONE SENTENCE" } as Record<string, string>)[layout] ?? "YOUR RECAP";
  ctx.textBaseline = "top";
  ctx.fillStyle = closing ? C.ink : C.lime;
  ctx.font = `500 ${Math.max(11, width * .011)}px ${mono}`;
  ctx.fillText(`CODEWRAPPED // ${year} · CHAPTER ${chapter} // ${name}`, pad, pad);

  const textX = width * .58;
  const textWidth = width - textX - pad;
  const headline = slide.headline;
  ctx.fillStyle = closing ? C.ink : C.white;
  ctx.font = `700 ${layout === "year-summary" ? 68 : 54}px ${display}`;
  drawWrappedText(ctx, headline, textX, height * .3, textWidth, layout === "year-summary" ? 68 : 58, 4);
  ctx.fillStyle = closing ? C.ink : C.muted;
  ctx.font = `400 20px Inter,Arial,sans-serif`;
  drawWrappedText(ctx, slide.narrative, textX, height * .54, textWidth, 31, 6);

  const dataX = pad;
  const artW = width * .49;
  const artY = height * .2;
  const artH = height * .58;
  if (layout === "opening") {
    ctx.fillStyle = C.outline;
    ctx.font = `700 ${Math.min(220, width * .2)}px ${display}`;
    ctx.fillText(String(data.year ?? year), dataX, artY, artW);
    ctx.fillStyle = C.lime;
    ctx.font = `500 14px ${mono}`;
    ctx.fillText(`@${String(data.label ?? "developer")}`, dataX + 8, artY + 170);
    drawMotif(ctx, "opening", dataX, artY + 230, artW, artH * .35);
  } else if (layout === "year-summary") {
    ctx.fillStyle = C.lime;
    ctx.font = `700 ${Math.min(124, width * .12)}px ${display}`;
    ctx.fillText(Number(data.total ?? 0).toLocaleString(), dataX, artY, artW);
    ctx.fillStyle = C.white;
    ctx.font = `500 12px ${mono}`;
    ctx.fillText("CONTRIBUTIONS", dataX, artY + 120);
    const heatDays = (data.heatmapDays as Array<{count:number}>|undefined) ?? [];
    drawHeatmap(ctx, heatDays, dataX, artY + 165, artW, artH * .38);
    const extra = (data.extraMetrics as Array<{label:string;value:string|number}>|undefined) ?? [];
    extra.slice(0, 4).forEach((metric, i) => { const x = dataX + (i % 2) * (artW / 2); const y = artY + artH * .58 + Math.floor(i / 2) * 65; ctx.fillStyle = C.white; ctx.font = `600 22px ${display}`; ctx.fillText(String(metric.value), x, y); ctx.fillStyle = C.muted; ctx.font = `10px ${mono}`; ctx.fillText(metric.label.toUpperCase(), x, y + 28); });
  } else if (layout === "rhythm") {
    const months = (data.months as Array<{label:string;contributions:number}>|undefined) ?? [];
    const max = Math.max(1, ...months.map((month) => month.contributions));
    drawBars(ctx, months.map((month) => month.contributions), dataX, artY + 130, artW, artH * .5, C.lime);
    ctx.fillStyle = C.coral;
    ctx.font = `700 56px ${display}`;
    ctx.fillText(`${String((data.streak as {days?:number}|undefined)?.days ?? 0)} DAYS`, dataX, artY);
    ctx.fillStyle = C.muted;
    ctx.font = `10px ${mono}`;
    ctx.fillText(`MONTHLY ACTIVITY · MAX ${max.toLocaleString()}`, dataX, artY + artH * .64);
  } else if (layout === "peak") {
    const peak = data.peakDay as {weekday?:string;date?:string;contributions?:number}|undefined;
    ctx.strokeStyle = C.coral;
    ctx.lineWidth = 2;
    [artW * .35, artW * .25, artW * .15].forEach((radius) => { ctx.beginPath(); ctx.arc(dataX + artW / 2, artY + artH / 2, radius, 0, Math.PI * 2); ctx.stroke(); });
    ctx.fillStyle = C.coral;
    ctx.font = `700 78px ${display}`;
    ctx.textAlign = "center";
    ctx.fillText(String(peak?.contributions ?? "—"), dataX + artW / 2, artY + artH / 2 - 38);
    ctx.textAlign = "left";
    ctx.fillStyle = C.white;
    ctx.font = `600 28px ${display}`;
    ctx.fillText(String(peak?.weekday ?? "PEAK DAY").toUpperCase(), dataX, artY + artH + 12);
  } else if (layout === "languages") {
    const languages = (data.languages as Array<{name:string;share:number}>|undefined) ?? [];
    languages.slice(0, 5).forEach((language, i) => { const y = artY + i * 72; ctx.fillStyle = C.white; ctx.font = `600 19px ${display}`; ctx.fillText(language.name, dataX, y, artW); ctx.fillStyle = C.outline; ctx.fillRect(dataX, y + 32, artW, 10); ctx.fillStyle = C.violet; ctx.fillRect(dataX, y + 32, artW * Math.min(1, language.share), 10); ctx.fillStyle = C.muted; ctx.font = `11px ${mono}`; ctx.fillText(`${(language.share * 100).toFixed(1)}%`, dataX + artW - 62, y); });
  } else if (layout === "dna") drawMotif(ctx, "dna", dataX, artY, artW, artH);
  else if (layout === "personality") drawMotif(ctx, "personality", dataX, artY, artW, artH);
  else if (layout === "award") drawMotif(ctx, "award", dataX, artY, artW, artH);
  else if (layout === "project") {
    ctx.fillStyle = C.surface; ctx.fillRect(dataX, artY, artW, artH * .68); ctx.strokeStyle = C.outline; ctx.strokeRect(dataX, artY, artW, artH * .68);
    ctx.fillStyle = C.muted; ctx.font = `10px ${mono}`; ctx.fillText("FLAGSHIP PROJECT", dataX + 30, artY + 28);
    ctx.fillStyle = C.white; ctx.font = `600 34px ${display}`; drawWrappedText(ctx, String((data.repository as Record<string,unknown>|undefined)?.repositoryFullName ?? "PROJECT"), dataX + 30, artY + 92, artW - 60, 42, 4);
    ctx.fillStyle = C.lime; ctx.font = `700 70px ${mono}`; ctx.fillText("</>", dataX + artW - 150, artY + artH * .38);
  } else if (layout === "opensource") drawMotif(ctx, "opensource", dataX, artY, artW, artH);
  else if (layout === "collaboration") drawMotif(ctx, "collaboration", dataX, artY, artW, artH);
  else if (layout === "discovery") drawMotif(ctx, "discovery", dataX, artY, artW, artH);
  else if (layout === "bookends") {
    const first = data.first as Record<string,unknown>|undefined, last = data.last as Record<string,unknown>|undefined;
    ctx.fillStyle = C.white; ctx.font = `11px ${mono}`; ctx.fillText("FIRST", dataX, artY); ctx.fillText("LAST", dataX + artW * .57, artY);
    ctx.fillStyle = C.lime; ctx.font = `600 24px ${display}`; ctx.fillText(String(first?.authoredAt ?? "").slice(0,10) || "—", dataX, artY + 40); ctx.fillText(String(last?.authoredAt ?? "").slice(0,10) || "—", dataX + artW * .57, artY + 40);
    rule(ctx, dataX, artY + 90, dataX + artW); ctx.fillStyle = C.muted; ctx.font = `12px ${mono}`; drawWrappedText(ctx, String(first?.repositoryFullName ?? ""), dataX, artY + 110, artW * .4, 18, 4); drawWrappedText(ctx, String(last?.repositoryFullName ?? ""), dataX + artW * .57, artY + 110, artW * .4, 18, 4);
  } else if (closing) drawMotif(ctx, "closing", dataX, artY, artW, artH);

  ctx.fillStyle = closing ? "rgba(12,13,18,.3)" : C.outline;
  ctx.fillRect(pad, height - pad - 2, width - pad * 2, 1);
  ctx.fillStyle = closing ? C.ink : C.muted;
  ctx.font = `10px ${mono}`;
  ctx.fillText(`${chapter} / ${String(count).padStart(2,"0")}`, pad, height - pad + 12);
  ctx.textAlign = "right";
  ctx.fillText("CODEWRAPPED.DEV", width - pad, height - pad + 12);
  ctx.textAlign = "left";
}

function drawMotif(ctx:CanvasRenderingContext2D,kind:string,x:number,y:number,w:number,h:number){
  const cx=x+w/2,cy=y+h/2,r=Math.min(w,h)*.38;
  if(kind==="dna"||kind==="personality"||kind==="award"||kind==="discovery"||kind==="closing"){
    const colors=kind==="award"?[C.coral,C.white]:kind==="personality"||kind==="dna"?[C.violet,C.lime]:[C.lime,C.coral];
    [r,r*.72,r*.44].forEach((radius,i)=>{ctx.strokeStyle=colors[i%2];ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.stroke();});
    for(let i=0;i<16;i++){const a=i*Math.PI/8;ctx.fillStyle=colors[i%2];ctx.beginPath();ctx.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r,4,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle=colors[0];ctx.font=`700 ${kind==="award"?78:60}px ${display}`;ctx.textAlign="center";ctx.fillText(kind==="award"?"✳":kind==="closing"?"“":kind==="discovery"?"↗":"✦",cx,cy-35);ctx.textAlign="left";
  }else{
    ctx.strokeStyle=C.outline;ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
    const points=kind==="collaboration"?[[.33,.5],[.67,.5],[.5,.36],[.5,.64]]:[[.5,.5],[.27,.3],[.75,.28],[.3,.72],[.73,.7],[.5,.13],[.5,.87]];
    points.forEach(([px,py],i)=>{ctx.fillStyle=[C.lime,C.violet,C.coral][i%3];ctx.beginPath();ctx.arc(x+w*px,y+h*py,i===0?18:8,0,Math.PI*2);ctx.fill();if(i>0){ctx.strokeStyle=C.outline;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x+w*px,y+h*py);ctx.stroke();}});
  }
}
function drawBars(ctx:CanvasRenderingContext2D,values:number[],x:number,y:number,width:number,height:number,color:string){
  if(!values.length)return;const gap=6,bar=(width-gap*(values.length-1))/values.length,max=Math.max(1,...values);ctx.fillStyle=color;values.forEach((value,index)=>{const h=Math.max(4,height*value/max);ctx.fillRect(x+index*(bar+gap),y+height-h,bar,h);});
}
function drawHeatmap(ctx:CanvasRenderingContext2D,days:Array<{count:number}>,x:number,y:number,width:number,height:number){
  const columns=16,total=256,rows=16,gap=5,cell=Math.min((width-gap*(columns-1))/columns,(height-gap*(rows-1))/rows);
  for(let index=0;index<total;index++){const from=Math.floor(index*days.length/total),to=Math.max(from+1,Math.floor((index+1)*days.length/total));const group=days.slice(from,to);const avg=group.length?group.reduce((sum,day)=>sum+day.count,0)/group.length:0;const color=avg===0?C.outline:avg<3?C.muted:C.lime;ctx.globalAlpha=avg===0?.6:avg<3?.32:Math.min(1,.35+avg/16);ctx.fillStyle=color;const size=avg>18?cell*.9:avg>8?cell*.7:avg>0?cell*.5:cell*.35;ctx.fillRect(x+(index%columns)*(cell+gap)+(cell-size)/2,y+Math.floor(index/columns)*(cell+gap)+(cell-size)/2,size,size);}ctx.globalAlpha=1;
}
function drawWrappedText(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,maxWidth:number,lineHeight:number,maxLines:number){
  const words=text.split(/\s+/);let line="",lineIndex=0;for(const word of words){const next=line?`${line} ${word}`:word;if(ctx.measureText(next).width>maxWidth&&line){ctx.fillText(line,x,y+lineIndex*lineHeight,maxWidth);line=word;lineIndex++;if(lineIndex>=maxLines)return;}else line=next;}if(line)ctx.fillText(line,x,y+lineIndex*lineHeight,maxWidth);
}
function rule(ctx:CanvasRenderingContext2D,x1:number,y:number,x2:number){ctx.strokeStyle=C.outline;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke();}
function text(root:HTMLElement,selector:string,fallback:string){return root.querySelector<HTMLElement>(selector)?.textContent?.replace(/\s+/g," ").trim()??fallback;}
