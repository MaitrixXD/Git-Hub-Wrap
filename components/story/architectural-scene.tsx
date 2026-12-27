"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

type CameraMotion = { x: number; y: number; camera: number };
const cubic = (a: number[], b: number[], c: number[], d: number[], t: number) =>
  a.map((v,i)=>(1-t)**3*v+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i]);

function upper(u: number) {
  return u < .5
    ? cubic([105,-180],[218,12],[304,154],[440,273],u*2)
    : cubic([440,273],[574,388],[749,534],[940,710],u*2-1);
}
function lower(u: number) {
  return u < .35
    ? cubic([-160,590],[-40,488],[17,426],[96,415],u/.35)
    : cubic([96,415],[245,398],[504,571],[735,830],(u-.35)/.65);
}
function surface(u: number, v: number) {
  const a=upper(u), b=lower(u);
  return new THREE.Vector3(a[0]*(1-v)+b[0]*v, -(a[1]*(1-v)+b[1]*v),
    45*Math.sin(u*Math.PI)+12*Math.sin(v*Math.PI));
}

/** A demand-rendered panel mesh. The parent drives the camera from its motion loop. */
export function ArchitecturalScene({ onReady }: { onReady: () => void }) {
  const host=useRef<HTMLDivElement>(null);
  const ready=useRef(onReady);
  ready.current=onReady;
  useEffect(()=>{
    const element=host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
    } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=.85;
    element.appendChild(renderer.domElement);
    const scene=new THREE.Scene();
    const camera=new THREE.OrthographicCamera(0,1000,0,-700,.1,5000);
    camera.position.z=1200;
    const pmrem=new THREE.PMREMGenerator(renderer);
    const room=new RoomEnvironment();
    const environment=pmrem.fromScene(room,.04);
    scene.environment=environment.texture;
    scene.environmentIntensity=.8;
    room.dispose();
    const structure=new THREE.Group();
    scene.add(structure);
    const materials: THREE.Material[]=[];
    const geometries: THREE.BufferGeometry[]=[];
    const frame=new THREE.MeshStandardMaterial({color:0x202935,metalness:.85,roughness:.34,side:THREE.DoubleSide});
    materials.push(frame);
    const glass=Array.from({length:5},(_,i)=>{
      const material=new THREE.MeshPhysicalMaterial({
        color:new THREE.Color().setHSL(.59,.09,.22+i*.025),
        metalness:.68,roughness:.22+i*.025,clearcoat:1,clearcoatRoughness:.18,
        envMapIntensity:1.15,side:THREE.DoubleSide,
      });
      materials.push(material);
      return material;
    });
    function patch(u0:number,u1:number,v0:number,v1:number,offset:number) {
      const points=[surface(u0,v0),surface(u1,v0),surface(u1,v1),surface(u0,v1)];
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute("position",new THREE.Float32BufferAttribute(points.flatMap(p=>[p.x,p.y,p.z+offset]),3));
      geometry.setIndex([0,1,2,0,2,3]);
      geometry.computeVertexNormals();
      geometries.push(geometry);
      return geometry;
    }
    const columns=22, rows=6;
    for(let c=0;c<columns;c++) for(let r=0;r<rows;r++){
      const u=c/columns,v=r/rows;
      structure.add(new THREE.Mesh(patch(u,(c+1)/columns,v,(r+1)/rows,0),frame));
      const panel=new THREE.Mesh(patch(u+.0018,(c+1)/columns-.0018,v+.006,(r+1)/rows-.006,1.5),glass[(c*7+r*3)%5]);
      structure.add(panel);
    }
    // Batch panels by material to keep the continuous scene inexpensive.
    const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
    for(const object of structure.children) {
      const mesh=object as THREE.Mesh<THREE.BufferGeometry,THREE.Material>;
      const list=batches.get(mesh.material) ?? [];
      list.push(mesh.geometry);
      batches.set(mesh.material,list);
    }
    structure.clear();
    for(const [material,parts] of batches) {
      const merged=mergeGeometries(parts);
      if(merged) { geometries.push(merged); structure.add(new THREE.Mesh(merged,material)); }
      else parts.forEach(g=>structure.add(new THREE.Mesh(g,material)));
    }
    scene.add(structure);
    scene.add(new THREE.AmbientLight(0xa6b6d2,.35));
    const key=new THREE.DirectionalLight(0xc0d2ee,2.3);
    key.position.set(100,500,650);
    scene.add(key);
    const fill=new THREE.DirectionalLight(0x879bb9,.6);
    fill.position.set(800,-200,350);
    scene.add(fill);
    let motion:CameraMotion={x:0,y:0,camera:0};
    const draw=()=>{
      structure.rotation.y=0;
      structure.rotation.x=0;
      key.position.x=100+motion.x*80;
      renderer.render(scene,camera);
    };
    const resize=()=>{
      const w=element.clientWidth,h=element.clientHeight;
      if(!w||!h)return;
      renderer.setSize(w,h);
      const scale=h*1.08/700;
      camera.left=0;camera.right=w/scale;camera.top=0;camera.bottom=-h/scale;
      camera.updateProjectionMatrix();
      structure.position.y=0;
      draw();
      ready.current();
    };
    const update=(event:Event)=>{
      motion=(event as CustomEvent<CameraMotion>).detail;
      draw();
    };
    const parent=element.parentElement;
    parent?.addEventListener("architectural-motion",update);
    // Selected glass inserts travel in staggered lanes over the fixed frame.
    // A single batched mesh keeps the moving geometry to one draw call.
    const lanes=6, inserts=3, count=lanes*inserts, verticesPerPanel=8;
    const movingGeometry=new THREE.BufferGeometry();
    const positions=new THREE.BufferAttribute(new Float32Array(count*verticesPerPanel*3),3);
    const colors=new THREE.BufferAttribute(new Float32Array(count*verticesPerPanel*4),4);
    positions.setUsage(THREE.DynamicDrawUsage);
    colors.setUsage(THREE.DynamicDrawUsage);
    const indices:number[]=[];
    for(let i=0;i<count;i++){
      const n=i*verticesPerPanel;
      indices.push(n,n+1,n+2,n,n+2,n+3);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        indices.push(n+j,n+k,n+4+k,n+j,n+4+k,n+4+j);
      }
    }
    movingGeometry.setIndex(indices);
    movingGeometry.setAttribute("position",positions);
    movingGeometry.setAttribute("color",colors);
    const movingMaterial=new THREE.MeshPhysicalMaterial({
      color:0x8193aa,metalness:.65,roughness:.25,clearcoat:1,
      transparent:true,opacity:.48,vertexColors:true,depthWrite:false,side:THREE.DoubleSide
    });
    const insertsMesh=new THREE.Mesh(movingGeometry,movingMaterial);
    insertsMesh.frustumCulled=false;
    scene.add(insertsMesh);
    const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
    let frameId=0;
    let origin=performance.now();
    const animate=(now:number)=>{
      if(preference.matches)return;
      const elapsed=(now-origin)/4200;
      for(let lane=0;lane<lanes;lane++) for(let j=0;j<inserts;j++){
        const i=lane*inserts+j;
        const phase=((elapsed+j/inserts+lane*.065)%1+1)%1;
        // Smooth velocity modulation preserves a continuous, forward-only path.
        const progress=phase-Math.sin(phase*Math.PI*2)*.035;
        const u=1-progress;
        const fade=Math.min(1,phase*12,(1-phase)*12);
        const u0=Math.max(0,u-1/22),u1=Math.max(u0,Math.min(1,u));
        const v0=lane/lanes+.006,v1=(lane+1)/lanes-.006;
        const corners=[surface(u0,v0),surface(u1,v0),surface(u1,v1),surface(u0,v1)];
        for(let k=0;k<4;k++){
          const p=corners[k], n=i*verticesPerPanel+k;
          positions.setXYZ(n,p.x,p.y,p.z+3);
          positions.setXYZ(n+4,p.x,p.y,p.z+1);
          colors.setXYZW(n,1,1,1,Math.max(0,fade));
          colors.setXYZW(n+4,.55,.6,.7,Math.max(0,fade));
        }
      }
      positions.needsUpdate=true;
      colors.needsUpdate=true;
      movingGeometry.computeVertexNormals();
      draw();
      frameId=requestAnimationFrame(animate);
    };
    const syncPreference=()=>{
      cancelAnimationFrame(frameId);
      insertsMesh.visible=!preference.matches;
      if(!preference.matches){ origin=performance.now();frameId=requestAnimationFrame(animate); }
      else draw();
    };
    preference.addEventListener("change",syncPreference);
    const observer=new ResizeObserver(resize);
    observer.observe(element);
    resize();
    syncPreference();
    return()=>{
      cancelAnimationFrame(frameId);
      preference.removeEventListener("change",syncPreference);
      movingGeometry.dispose();
      movingMaterial.dispose();
      observer.disconnect();
      parent?.removeEventListener("architectural-motion",update);
      geometries.forEach(g=>g.dispose());
      materials.forEach(m=>m.dispose());
      environment.dispose();pmrem.dispose();renderer.dispose();
      renderer.domElement.remove();
    };
  },[]);
  return <div ref={host} style={{position:"absolute",inset:0,pointerEvents:"none"}} aria-hidden="true"/>;
}
