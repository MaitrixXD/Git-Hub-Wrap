"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type SymbolKind = "github" | "brackets" | "branch" | "commit";

type SpiralArmEntry = {
  group: THREE.Group;
  speedZ: number;
  baseRotZ: number;
};

type PanelEntry = {
  mesh: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  baseS: number;
  travelSpeed: number;
  tiltPhase: number;
};

function createTunnelStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x030405);

  const addSoftbox = (
    color: number,
    intensity: number,
    pos: [number, number, number],
    scale: [number, number, number]
  ) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  };

  addSoftbox(0xffffff, 4.4, [0, 10, 6], [15, 2.4, 1]);
  addSoftbox(0xd6e4f0, 2.8, [-6, 8, -3], [10, 2.2, 1]);
  addSoftbox(0xff9438, 3.8, [-10, -5, 5], [10, 3.6, 1]);
  addSoftbox(0x58b4f0, 3.4, [9, 6, 4], [9, 3.2, 1]);
  addSoftbox(0x88de54, 3.4, [9, -6, 4], [9, 3.2, 1]);
  addSoftbox(0xfff0dc, 2.2, [0, -10, 4], [12, 2.0, 1]);

  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return rt.texture;
}

/**
 * Generates an inward-spiralling 3D tunnel curve: radius shrinks continuously
 * from outer rim into the central focal point as angle winds and Z recedes.
 */
function createSpiralTunnelCurve(
  baseAngle: number,
  turns: number,
  innerR: number,
  outerR: number,
  zNear: number,
  zFar: number,
  ellipticalX: number,
  ellipticalY: number,
  undulationAmp: number
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps; // 0 = inner core, 1 = outer rim
    const theta = baseAngle + s * turns * Math.PI * 2;
    const r = innerR + Math.pow(s, 1.32) * (outerR - innerR);
    const wave = Math.sin(s * Math.PI * 3 + baseAngle) * undulationAmp * s;
    const x = Math.cos(theta) * (r + wave) * ellipticalX;
    const y = Math.sin(theta) * (r - wave * 0.5) * ellipticalY;
    const z = zFar + Math.pow(s, 1.1) * (zNear - zFar);
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
}

/**
 * Builds a dimensional, chamfered metallic ribbon mesh along a 3D spiral curve
 * with variable width (narrower deep in the tunnel, broader toward the foreground).
 */
function createSpiralRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  innerWidth: number,
  outerWidth: number,
  thickness: number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  // 6-vertex beveled rectangular cross-section per step
  const profile: Array<[number, number]> = [
    [-0.5, -0.35],
    [-0.38, -0.5],
    [0.38, -0.5],
    [0.5, -0.35],
    [0.5, 0.35],
    [0.38, 0.5],
    [-0.38, 0.5],
    [-0.5, 0.35],
  ];
  const pLen = profile.length;

  for (let i = 0; i <= segments; i++) {
    const s = i / segments;
    const pt = curve.getPointAt(s);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const w = innerWidth + Math.pow(s, 1.15) * (outerWidth - innerWidth);
    const h = thickness * (0.55 + s * 0.65);

    for (let j = 0; j < pLen; j++) {
      const [px, py] = profile[j];
      const vx = pt.x + N.x * (px * w) + B.x * (py * h);
      const vy = pt.y + N.y * (px * w) + B.y * (py * h);
      const vz = pt.z + N.z * (px * w) + B.z * (py * h);
      positions.push(vx, vy, vz);

      const nx = N.x * px + B.x * py;
      const ny = N.y * px + B.y * py;
      const nz = N.z * px + B.z * py;
      const len = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / len, ny / len, nz / len);
    }
  }

  for (let i = 0; i < segments; i++) {
    const rowA = i * pLen;
    const rowB = (i + 1) * pLen;
    for (let j = 0; j < pLen; j++) {
      const jNext = (j + 1) % pLen;
      const a = rowA + j;
      const b = rowB + j;
      const c = rowB + jNext;
      const d = rowA + jNext;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createGlassSlabGeometry(width: number, height: number, skew: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + skew, -hh);
  shape.lineTo(hw, -hh + skew * 0.35);
  shape.lineTo(hw - skew * 0.65, hh);
  shape.lineTo(-hw, hh - skew * 0.45);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 4,
    curveSegments: 8,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createSymbolTexture(kind: SymbolKind, accentHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = "#f2f7f5";
  ctx.fillStyle = "#f2f7f5";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 14;

  const cx = size / 2;
  const cy = size / 2;

  if (kind === "brackets") {
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy - 28);
    ctx.lineTo(cx - 64, cy);
    ctx.lineTo(cx - 32, cy + 28);
    ctx.moveTo(cx + 32, cy - 28);
    ctx.lineTo(cx + 64, cy);
    ctx.lineTo(cx + 32, cy + 28);
    ctx.moveTo(cx + 14, cy - 38);
    ctx.lineTo(cx - 14, cy + 38);
    ctx.stroke();
  } else if (kind === "branch") {
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy - 38);
    ctx.lineTo(cx - 24, cy + 38);
    ctx.moveTo(cx - 24, cy + 14);
    ctx.bezierCurveTo(cx - 24, cy - 6, cx + 28, cy + 8, cx + 28, cy - 22);
    ctx.stroke();
    for (const [x, y] of [
      [cx - 24, cy - 38],
      [cx - 24, cy + 38],
      [cx + 28, cy - 22],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "commit") {
    ctx.beginPath();
    ctx.moveTo(cx - 60, cy);
    ctx.lineTo(cx - 22, cy);
    ctx.moveTo(cx + 22, cy);
    ctx.lineTo(cx + 60, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy - 26);
    ctx.lineTo(cx - 34, cy - 50);
    ctx.lineTo(cx - 8, cy - 36);
    ctx.moveTo(cx + 28, cy - 26);
    ctx.lineTo(cx + 34, cy - 50);
    ctx.lineTo(cx + 8, cy - 36);
    ctx.fill();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(cx - 14, cy + 2, 7, 0, Math.PI * 2);
    ctx.arc(cx + 14, cy + 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCoreGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255, 245, 228, 0.88)");
  grad.addColorStop(0.24, "rgba(242, 158, 72, 0.24)");
  grad.addColorStop(0.58, "rgba(140, 82, 32, 0.05)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function OrbitalCodeVortex({ className }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTexture = createTunnelStudioEnv(renderer);
    scene.environment = envTexture;
    scene.fog = new THREE.FogExp2(0x030406, 0.032);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 12.6);

    const resize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Central focal point at ~68% viewport width and ~55% height on desktop
    const vortexRoot = new THREE.Group();
    const updateVortexPlacement = () => {
      const narrow = container.clientWidth < 760;
      vortexRoot.position.set(narrow ? 0 : 2.35, narrow ? 0.85 : -0.22, 0);
      vortexRoot.scale.setScalar(narrow ? 0.72 : 1.0);
    };
    updateVortexPlacement();
    // Shared subtle tunnel tilt toward the left-side copy
    vortexRoot.rotation.set(0.14, -0.22, -0.08);
    scene.add(vortexRoot);

    // Lighting
    scene.add(new THREE.AmbientLight(0x11161c, 0.95));

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.0);
    keyLight.position.set(2, 7, 8);
    vortexRoot.add(keyLight);

    const coreLight = new THREE.PointLight(0xffecd4, 15, 14, 1.5);
    coreLight.position.set(0, 0, -2.6);
    vortexRoot.add(coreLight);

    const amberLight = new THREE.PointLight(0xff9438, 24, 20, 1.35);
    const blueLight = new THREE.PointLight(0x58b4f0, 20, 20, 1.35);
    const greenLight = new THREE.PointLight(0x88de54, 20, 20, 1.35);
    vortexRoot.add(amberLight, blueLight, greenLight);

    // Soft warm-white central starburst deep inside the spiral tunnel
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 0, -3.35);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfff5e4 });
    const needleGeo = new THREE.OctahedronGeometry(0.016, 0);
    for (let i = 0; i < 4; i++) {
      const ray = new THREE.Mesh(needleGeo, starMat);
      ray.scale.set(0.68, i % 2 === 0 ? 16 : 10, 0.68);
      ray.rotation.z = (i * Math.PI) / 4;
      coreGroup.add(ray);
    }
    coreGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 16), starMat));

    const haloTex = createCoreGlowTexture();
    const haloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    haloSprite.scale.set(2.5, 2.5, 1);
    haloSprite.position.z = -0.1;
    coreGroup.add(haloSprite);
    vortexRoot.add(coreGroup);

    // Physical metallic materials
    const metalMaterials = [
      new THREE.MeshPhysicalMaterial({
        color: 0x3b4550,
        metalness: 0.94,
        roughness: 0.24,
        clearcoat: 0.65,
        clearcoatRoughness: 0.14,
        envMapIntensity: 2.1,
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x606e7c,
        metalness: 0.98,
        roughness: 0.15,
        clearcoat: 0.85,
        clearcoatRoughness: 0.08,
        envMapIntensity: 2.5,
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x262e36,
        metalness: 0.95,
        roughness: 0.22,
        clearcoat: 0.6,
        clearcoatRoughness: 0.14,
        envMapIntensity: 2.0,
      }),
    ];

    // 14 cohesive inward-spiralling metallic tunnel ribbons
    const armCount = 14;
    const spiralEntries: SpiralArmEntry[] = [];
    const spiralCurves: THREE.CatmullRomCurve3[] = [];

    for (let i = 0; i < armCount; i++) {
      const baseAngle = (i / armCount) * Math.PI * 2;
      const turns = 1.25 + (i % 3) * 0.18;
      const innerR = 0.48 + (i % 3) * 0.08;
      const outerR = 4.5 + (i % 3) * 0.48;
      const zNear = 2.1 + (i % 3) * 0.28;
      const zFar = -3.3 + (i % 2) * 0.18;

      const curve = createSpiralTunnelCurve(
        baseAngle,
        turns,
        innerR,
        outerR,
        zNear,
        zFar,
        1.14,
        0.86,
        0.09 + (i % 2) * 0.05
      );
      spiralCurves.push(curve);

      const armGroup = new THREE.Group();
      const geo = createSpiralRibbonGeometry(
        curve,
        140,
        0.036,
        0.13 + (i % 3) * 0.04,
        0.048
      );
      const mesh = new THREE.Mesh(geo, metalMaterials[i % metalMaterials.length]);
      armGroup.add(mesh);

      // Subtle colored edge highlight filament along select spiral bands
      if (i % 2 === 0) {
        const accentColor = i % 6 === 0 ? 0xff9438 : i % 6 === 2 ? 0x58b4f0 : 0x88de54;
        const rimGeo = new THREE.TubeGeometry(curve, 120, 0.009, 6, false);
        const rimMat = new THREE.MeshBasicMaterial({
          color: accentColor,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
        });
        const rimMesh = new THREE.Mesh(rimGeo, rimMat);
        rimMesh.position.z = 0.035;
        armGroup.add(rimMesh);
      }

      vortexRoot.add(armGroup);
      spiralEntries.push({
        group: armGroup,
        speedZ: (i % 2 === 0 ? 1 : 0.72) * (0.048 + (i % 3) * 0.012),
        baseRotZ: 0,
      });
    }

    // 14 larger irregular smoked-glass GitHub panels embedded along the spiral depth
    const symbolKinds: SymbolKind[] = ["github", "brackets", "branch", "commit"];
    const accentPalette = [0xff9438, 0x58b4f0, 0x88de54];
    const accentHexes = ["#ff9438", "#58b4f0", "#88de54"];
    const symbolTextures = symbolKinds.map((kind, idx) =>
      createSymbolTexture(kind, accentHexes[idx % accentHexes.length])
    );

    const glassMaterials = [
      new THREE.MeshPhysicalMaterial({
        color: 0x0a1015,
        metalness: 0.14,
        roughness: 0.08,
        transmission: 0.4,
        transparent: true,
        opacity: 0.84,
        thickness: 0.55,
        ior: 1.5,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 2.2,
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x0d1d28,
        metalness: 0.12,
        roughness: 0.08,
        transmission: 0.45,
        transparent: true,
        opacity: 0.82,
        thickness: 0.5,
        ior: 1.52,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 2.3,
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x1a120a,
        metalness: 0.12,
        roughness: 0.08,
        transmission: 0.42,
        transparent: true,
        opacity: 0.82,
        thickness: 0.5,
        ior: 1.5,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 2.2,
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x0c1b0f,
        metalness: 0.12,
        roughness: 0.08,
        transmission: 0.44,
        transparent: true,
        opacity: 0.82,
        thickness: 0.5,
        ior: 1.5,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 2.2,
      }),
    ];

    const panelGeos = [
      createGlassSlabGeometry(1.16, 0.9, 0.18, 0.065),
      createGlassSlabGeometry(1.04, 1.02, 0.14, 0.07),
      createGlassSlabGeometry(1.24, 0.84, 0.2, 0.06),
    ];
    const panelEdgeGeos = panelGeos.map((g) => new THREE.EdgesGeometry(g, 24));
    const faceGeo = new THREE.PlaneGeometry(0.64, 0.64);

    const panelEntries: PanelEntry[] = [];
    const panelCount = 14;
    for (let i = 0; i < panelCount; i++) {
      const panelGroup = new THREE.Group();
      const shapeIdx = i % panelGeos.length;

      panelGroup.add(new THREE.Mesh(panelGeos[shapeIdx], glassMaterials[i % glassMaterials.length]));
      panelGroup.add(
        new THREE.LineSegments(
          panelEdgeGeos[shapeIdx],
          new THREE.LineBasicMaterial({ color: 0xbac6d2, transparent: true, opacity: 0.72 })
        )
      );
      const accentEdge = new THREE.LineSegments(
        panelEdgeGeos[shapeIdx],
        new THREE.LineBasicMaterial({ color: accentPalette[i % accentPalette.length], transparent: true, opacity: 0.62 })
      );
      accentEdge.scale.setScalar(1.012);
      panelGroup.add(accentEdge);

      const faceMat = new THREE.MeshBasicMaterial({
        map: symbolTextures[i % symbolTextures.length],
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const frontFace = new THREE.Mesh(faceGeo, faceMat);
      frontFace.position.z = 0.058;
      const backFace = new THREE.Mesh(faceGeo, faceMat);
      backFace.position.z = -0.058;
      backFace.rotation.y = Math.PI;
      panelGroup.add(frontFace, backFace);

      const armIdx = i % armCount;
      const baseS = 0.24 + (i / (panelCount - 1)) * 0.68;
      const scale = 0.44 + baseS * 0.78;
      panelGroup.scale.setScalar(scale);

      spiralEntries[armIdx].group.add(panelGroup);
      panelEntries.push({
        mesh: panelGroup,
        curve: spiralCurves[armIdx],
        baseS,
        travelSpeed: 0.014 + (i % 3) * 0.004,
        tiltPhase: i * 0.85,
      });
    }

    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.targetX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointer.targetY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", updateVortexPlacement, { passive: true });

    let rafId = 0;
    const clock = new THREE.Clock();

    const renderFrame = (elapsed: number) => {
      pointer.x += (pointer.targetX - pointer.x) * 0.045;
      pointer.y += (pointer.targetY - pointer.y) * 0.045;

      camera.position.x = pointer.x * 0.45 + Math.sin(elapsed * 0.22) * 0.12;
      camera.position.y = -pointer.y * 0.28 + Math.cos(elapsed * 0.18) * 0.08;
      camera.lookAt(vortexRoot.position.x * 0.55, vortexRoot.position.y * 0.5, -1.2);

      amberLight.position.set(-4.6 + Math.cos(elapsed * 0.28) * 1.4, -3.2 + Math.sin(elapsed * 0.28) * 1.2, 2.8);
      blueLight.position.set(4.4 + Math.cos(elapsed * 0.24 + 2.1) * 1.3, 3.6 + Math.sin(elapsed * 0.24 + 2.1) * 1.1, 2.4);
      greenLight.position.set(4.6 + Math.cos(elapsed * 0.2 + 4.2) * 1.3, -3.4 + Math.sin(elapsed * 0.2 + 4.2) * 1.1, 2.6);

      coreGroup.scale.setScalar(1 + Math.sin(elapsed * 1.0) * 0.035);

      for (const arm of spiralEntries) {
        arm.group.rotation.z = arm.baseRotZ + elapsed * arm.speedZ;
      }

      for (const p of panelEntries) {
        // Smoothly oscillate along the spiral segment so panels never pop or teleport
        const s = Math.min(0.95, Math.max(0.2, p.baseS + Math.sin(elapsed * p.travelSpeed * 6 + p.tiltPhase) * 0.07));
        const pos = p.curve.getPointAt(s);
        const tangent = p.curve.getTangentAt(s);
        p.mesh.position.set(pos.x, pos.y, pos.z + 0.08);

        const angle = Math.atan2(tangent.y, tangent.x);
        p.mesh.rotation.z = angle;
        p.mesh.rotation.x = 0.22 + Math.sin(elapsed * 0.35 + p.tiltPhase) * 0.16;
        p.mesh.rotation.y = -0.18 + Math.cos(elapsed * 0.28 + p.tiltPhase) * 0.18;
      }

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      renderFrame(1.4);
    } else {
      const tick = () => {
        renderFrame(clock.getElapsedTime());
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", updateVortexPlacement);
      ro.disconnect();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      symbolTextures.forEach((t) => t.dispose());
      haloTex.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className={className} aria-hidden="true" />;
}
