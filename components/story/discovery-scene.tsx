import { useEffect, useRef } from "react";
import styles from "./discovery-scene.module.css";



export function DiscoveryScene() {
  const walker=useRef<SVGGElement>(null);
  useEffect(()=>{
    const root=walker.current;
    if(!root||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const part=(name:string)=>root.querySelector<SVGGElement>(`[data-part="${name}"]`);
    const body=part("body"), left=part("left"), right=part("right"), lk=part("left-knee"), rk=part("right-knee"), la=part("left-arm"), ra=part("right-arm");
    let frame=0, start=0;
    const tick=(now:number)=>{
      if(!start)start=now;
      const progress=Math.min(1,(now-start)/48000);
      const x=540+1120*progress;
      const y=x<=1380?929-(x-540)*213/840:716-(x-1380)*32/280;
      const phase=(x-540)/28*Math.PI;
      const wave=Math.sin(phase);
      const liftL=Math.max(0,wave), liftR=Math.max(0,-wave);
      const scale=1.45-.69*progress;
      root.setAttribute("transform",`translate(${x} ${y}) scale(${scale})`);
      body?.setAttribute("transform",`translate(${1.2*wave} ${-Math.abs(wave)*1.2})`);
      left?.setAttribute("transform",`rotate(${-5*wave} 0 -42)`);
      right?.setAttribute("transform",`rotate(${5*wave} 0 -42)`);
      lk?.setAttribute("transform",`rotate(${17*liftL} 0 -23) translate(0 ${-2*liftL})`);
      rk?.setAttribute("transform",`rotate(${-17*liftR} 0 -23) translate(0 ${-2*liftR})`);
      la?.setAttribute("transform",`rotate(${6*wave} -12 -86)`);
      ra?.setAttribute("transform",`rotate(${-6*wave} 12 -86)`);
      if(progress<1)frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(frame);
  },[]);
  return <div className={styles.scene} aria-hidden="true">
    <svg viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice">
      <image href="/scenes/discovery-architecture.webp" width="1672" height="941"/>
      <g ref={walker} className={styles.walker} transform="translate(540 929) scale(1.45)">
        <g>
          <path d="M-5 -2L7 0 -35 24 -53 23Z" fill="#02060a" opacity=".65"/>
          <defs>
            <clipPath id="person-upper"><path d="M-12 -116H12L12 -88 12 -77 11 -41H-11L-12 -77 -12 -88Z"/></clipPath>
            <clipPath id="person-arm-left"><path d="M-12 -91L-8 -85 -13 -69 -15 -48 -22 -48 -22 -71 -17 -86Z"/></clipPath>
            <clipPath id="person-arm-right"><path d="M12 -91L8 -85 13 -69 15 -48 22 -48 22 -71 17 -86Z"/></clipPath>
            <clipPath id="person-thigh"><rect x="-35" y="-46" width="65" height="24"/></clipPath>
            <clipPath id="person-shin"><rect x="-35" y="-23" width="65" height="25"/></clipPath>
            <clipPath id="person-left-track"><rect x="-40" y="-46" width="40" height="55"/></clipPath>
            <clipPath id="person-right-track"><rect x="0" y="-46" width="40" height="55"/></clipPath>
            <clipPath id="person-left"><rect x="-35" y="-42" width="35" height="43"/></clipPath>
            <clipPath id="person-right"><rect x="0" y="-42" width="30" height="43"/></clipPath>
          </defs>
          <g data-part="body">
            <g clipPath="url(#person-left-track)"><g data-part="left">
              <g clipPath="url(#person-left)">
                <image href="/scenes/discovery-person.png" x="-35" y="-116" width="65" height="130" clipPath="url(#person-thigh)"/>
                <g data-part="left-knee">
                  <image href="/scenes/discovery-person.png" x="-35" y="-116" width="65" height="130" clipPath="url(#person-shin)"/>
                </g>
              </g>
            </g></g>
            <g clipPath="url(#person-right-track)"><g data-part="right">
              <g clipPath="url(#person-right)">
                <image href="/scenes/discovery-person.png" x="-35" y="-116" width="65" height="130" clipPath="url(#person-thigh)"/>
                <g data-part="right-knee">
                  <image href="/scenes/discovery-person.png" x="-35" y="-116" width="65" height="130" clipPath="url(#person-shin)"/>
                </g>
              </g>
            </g></g>
            <image href="/scenes/discovery-person.png" x="-35" y="-116" width="65" height="130" clipPath="url(#person-upper)"/>
            <g data-part="left-arm"><image href="/scenes/discovery-person.png" x="-35" y="-116" width="65" height="130" clipPath="url(#person-arm-left)"/></g>
            <g data-part="right-arm"><image href="/scenes/discovery-person.png" x="-35" y="-116" width="65" height="130" clipPath="url(#person-arm-right)"/></g>
          </g>
        </g>
      </g>
      <g className={styles.still} transform="translate(540 929) scale(1.45)">
        <image href="/scenes/discovery-person.png" x="-35" y="-116" width="65" height="130"/>
      </g>
    </svg>
  </div>;
}
