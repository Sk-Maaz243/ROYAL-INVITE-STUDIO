import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Dream3DDesignTheme } from './designThemes';

interface Dream3DWalkthroughSceneProps {
  theme: Dream3DDesignTheme;
  stageIdx: number; // 0..4
  isHindu: boolean;
  tiltX?: number;
  tiltY?: number;
  onWebGLUnavailable?: () => void;
}

/** Detect weak/software WebGL so older mobile GPUs gracefully fall back to Cinema Art. */
function isSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const name = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software/i.test(name)) return true;
    }
    return false;
  } catch {
    return true;
  }
}

/** Generate subtle veined marble/stone diffuse CanvasTexture (zero external 404s). */
function makeStoneTexture(baseHex: string, veinHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = veinHex;
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 18; i++) {
      ctx.lineWidth = 0.8 + (i % 3) * 0.6;
      ctx.beginPath();
      const yStart = (i * 19) % 256;
      ctx.moveTo(0, yStart);
      for (let x = 0; x <= 256; x += 24) {
        const y = yStart + Math.sin(x * 0.04 + i) * 14 + Math.cos(x * 0.09 - i) * 6;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Helper to assemble a sculpted royal wedding chair with velvet cushion & gold trim. */
function buildRoyalChair(
  goldMat: THREE.Material,
  velvetMat: THREE.Material,
  marbleMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  // Carved legs
  const legGeo = new THREE.CylinderGeometry(0.04, 0.032, 0.48, 10);
  const legCoords = [
    [-0.32, 0.24, -0.28],
    [0.32, 0.24, -0.28],
    [-0.32, 0.24, 0.28],
    [0.32, 0.24, 0.28],
  ];
  legCoords.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, goldMat);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    g.add(leg);
  });
  // Seat frame & velvet cushion
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.66), goldMat);
  frame.position.y = 0.5;
  frame.castShadow = true;
  g.add(frame);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.56), velvetMat);
  cushion.position.y = 0.57;
  g.add(cushion);

  // Backrest arch
  const backFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.08), goldMat);
  backFrame.position.set(0, 1.0, -0.29);
  backFrame.castShadow = true;
  g.add(backFrame);

  const backVelvet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.07), velvetMat);
  backVelvet.position.set(0, 1.0, -0.25);
  g.add(backVelvet);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 10, 24, Math.PI), goldMat);
  crown.position.set(0, 1.44, -0.29);
  g.add(crown);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), marbleMat);
  finial.position.set(0, 1.72, -0.29);
  g.add(finial);

  return g;
}

/** Helper to assemble a stylized multi-part groom or bride figure seated/standing flush at y=0. */
function buildCoupleFigure(
  role: 'groom' | 'bride',
  attireColor: number,
  accentColor: number,
  skinColor: number,
  seated = false,
): THREE.Group {
  const g = new THREE.Group();
  const attireMat = new THREE.MeshStandardMaterial({
    color: attireColor,
    roughness: 0.68,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.35,
    metalness: 0.65,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x201511, roughness: 0.85 });

  const baseOffsetY = seated ? -0.18 : 0;

  // Lower skirt / sherwani robe
  const skirtGeo =
    role === 'bride'
      ? new THREE.ConeGeometry(seated ? 0.56 : 0.5, seated ? 0.85 : 1.18, 18)
      : new THREE.CylinderGeometry(0.22, 0.28, seated ? 0.72 : 1.05, 14);
  const skirt = new THREE.Mesh(skirtGeo, attireMat);
  skirt.position.y = (seated ? 0.44 : 0.58) + baseOffsetY;
  skirt.castShadow = true;
  g.add(skirt);

  // Decorative hem border
  const hem = new THREE.Mesh(
    new THREE.TorusGeometry(role === 'bride' ? (seated ? 0.52 : 0.47) : 0.27, 0.025, 8, 20),
    trimMat,
  );
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.08 + baseOffsetY;
  g.add(hem);

  // Torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(role === 'bride' ? 0.16 : 0.21, role === 'bride' ? 0.19 : 0.22, 0.54, 14),
    attireMat,
  );
  torso.position.y = (seated ? 1.0 : 1.32) + baseOffsetY;
  torso.castShadow = true;
  g.add(torso);

  // Shawl / Dupatta sash
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 8, 16, Math.PI * 1.15), trimMat);
  sash.position.set(0, (seated ? 1.12 : 1.44) + baseOffsetY, 0.04);
  sash.rotation.set(0.35, 0.2, -0.4);
  g.add(sash);

  // Head & hair/veil
  const headY = (seated ? 1.46 : 1.78) + baseOffsetY;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 16), skinMat);
  head.position.y = headY;
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hair.position.set(0, headY + 0.02, -0.02);
  g.add(hair);

  if (role === 'bride') {
    const veilMat = new THREE.MeshStandardMaterial({
      color: attireColor,
      transparent: true,
      opacity: 0.72,
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.42, 0.9, 14, 1, true, Math.PI * 0.2, Math.PI * 1.6), veilMat);
    veil.position.set(0, headY - 0.34, -0.06);
    g.add(veil);
  } else {
    // Royal groom turban/sehra highlight band
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.026, 8, 18), trimMat);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.y = headY + 0.09;
    g.add(crownBand);
  }

  return g;
}

/** Hanging glowing brass lantern or diya pillar prop. */
function buildLantern(brassMat: THREE.Material, glowColor: number): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.12, 8), brassMat);
  base.position.y = 0.06;
  g.add(base);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.1, 0.28, 8),
    new THREE.MeshStandardMaterial({
      color: glowColor,
      emissive: glowColor,
      emissiveIntensity: 1.5,
      roughness: 0.18,
    }),
  );
  glass.position.y = 0.26;
  g.add(glass);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 8), brassMat);
  cap.position.y = 0.48;
  g.add(cap);
  return g;
}

export const Dream3DWalkthroughScene: React.FC<Dream3DWalkthroughSceneProps> = ({
  theme,
  stageIdx,
  isHindu,
  tiltX = 0,
  tiltY = 0,
  onWebGLUnavailable,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageIdxRef = useRef(stageIdx);
  const tiltRef = useRef({ x: tiltX, y: tiltY });

  useEffect(() => {
    stageIdxRef.current = stageIdx;
  }, [stageIdx]);

  useEffect(() => {
    tiltRef.current = { x: tiltX, y: tiltY };
  }, [tiltX, tiltY]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (isSoftwareWebGL()) {
      onWebGLUnavailable?.();
      return;
    }

    const width = Math.max(300, container.clientWidth || window.innerWidth);
    const height = Math.max(300, container.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fogColor = new THREE.Color(isHindu ? 0xf5e6d2 : 0xefe5d4);
    scene.background = fogColor.clone();
    scene.fog = new THREE.FogExp2(fogColor.getHex(), 0.021);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 110);
    camera.position.set(0, 2.35, 16.5);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRt = pmrem.fromScene(new RoomEnvironment(), 0.05);
    scene.environment = envRt.texture;
    pmrem.dispose();

    // Materials library synced to theme & tradition
    const accentColor = new THREE.Color(theme.accentHex || '#d8a64c');
    const stoneTex = makeStoneTexture(isHindu ? '#f3dfbe' : '#f4eee2', isHindu ? '#c98a4b' : '#c6b79f');
    stoneTex.repeat.set(6, 12);

    const marbleMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.34,
      metalness: 0.06,
    });
    const carpetMat = new THREE.MeshStandardMaterial({
      color: isHindu ? 0xa3261f : 0x6e1a28,
      roughness: 0.88,
      metalness: 0.04,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.28,
      metalness: 0.82,
    });
    const velvetMat = new THREE.MeshStandardMaterial({
      color: isHindu ? 0x9b241c : 0x5c1826,
      roughness: 0.84,
      metalness: 0.08,
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      color: isHindu ? 0xebd0b0 : 0xf2ece1,
      roughness: 0.56,
      metalness: 0.04,
    });
    const floralMat1 = new THREE.MeshStandardMaterial({
      color: isHindu ? 0xf59e0b : 0xf4cdd6,
      roughness: 0.72,
    });
    const floralMat2 = new THREE.MeshStandardMaterial({
      color: isHindu ? 0xd9381e : 0x8f1d32,
      roughness: 0.74,
    });
    const lawnMat = new THREE.MeshStandardMaterial({
      color: isHindu ? 0x455a36 : 0x465b3d,
      roughness: 0.94,
    });

    // Global 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight(0xfff4df, 0x443528, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe9c2, 1.95);
    sunLight.position.set(12, 22, 18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 65;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 24;
    sunLight.shadow.camera.bottom = -28;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);

    const nightFill = new THREE.PointLight(0xffcb78, 1.8, 30, 1.6);
    nightFill.position.set(0, 3.8, -24);
    scene.add(nightFill);

    // Wide continuous ground plane extending into fog (never floating!)
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(140, 160), lawnMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(0, -0.02, -14);
    lawn.receiveShadow = true;
    scene.add(lawn);

    // Central raised ceremonial carpet runner from stairs all the way to finale
    const mainWalkway = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 48), marbleMat);
    mainWalkway.position.set(0, 0.04, -15);
    mainWalkway.receiveShadow = true;
    scene.add(mainWalkway);

    // ==================== 1. GRAND HALL ENTRANCE STAIRS / GHAR STEPS (z = 13 -> 7) ====================
    const stairGroup = new THREE.Group();
    const stepCount = 7;
    for (let i = 0; i < stepCount; i++) {
      const y = i * 0.22;
      const z = 12.6 - i * 0.65;
      const w = 6.2 - i * 0.14;
      const step = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, 0.72), marbleMat);
      step.position.set(0, y + 0.11, z);
      step.receiveShadow = true;
      step.castShadow = true;
      stairGroup.add(step);

      // Runner carpet & gold nosing trim on every step
      const runner = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.23, 0.74), carpetMat);
      runner.position.set(0, y + 0.115, z);
      stairGroup.add(runner);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.03, 0.04), goldMat);
      trim.position.set(0, y + 0.225, z + 0.36);
      stairGroup.add(trim);

      // Glowing brass lanterns/diyas seated flush on alternating stair sides
      if (i % 2 === 0) {
        const lLeft = buildLantern(goldMat, 0xffd07a);
        lLeft.position.set(-w / 2 + 0.26, y + 0.22, z);
        stairGroup.add(lLeft);

        const lRight = buildLantern(goldMat, 0xffd07a);
        lRight.position.set(w / 2 - 0.26, y + 0.22, z);
        stairGroup.add(lRight);
      }
    }

    // Fluted balustrades & floral entrance arch at top of stairs (z = 8.4)
    [-2.75, 2.75].forEach((x) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.4, 16), pillarMat);
      col.position.set(x, 3.6, 8.2);
      col.castShadow = true;
      stairGroup.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.75), goldMat);
      cap.position.set(x, 5.85, 8.2);
      stairGroup.add(cap);
    });
    const gateArch = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.24, 12, 32, Math.PI), floralMat1);
    gateArch.position.set(0, 5.75, 8.2);
    stairGroup.add(gateArch);
    const gateArchGold = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.09, 10, 32, Math.PI), goldMat);
    gateArchGold.position.set(0, 5.75, 8.25);
    stairGroup.add(gateArchGold);

    scene.add(stairGroup);

    // ==================== 2. STAGE 0 — GARDEN SWING & COUPLE CHAIRS (z = 3.5) ====================
    const swingStage = new THREE.Group();
    swingStage.position.set(0, 1.38, 3.2);

    // Elevated two-tier circular marble dais connected to stairs
    const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.24, 32), marbleMat);
    dais1.position.y = 0.02;
    dais1.receiveShadow = true;
    swingStage.add(dais1);

    const daisFloor = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.4, 7.6), marbleMat);
    daisFloor.position.set(0, -0.7, 0);
    daisFloor.receiveShadow = true;
    swingStage.add(daisFloor);

    // Pergola frame with floral garland beam
    [-2.4, 2.4].forEach((x) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.1, 14), pillarMat);
      p.position.set(x, 2.05, 0);
      p.castShadow = true;
      swingStage.add(p);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.34, 0.42), goldMat);
    beam.position.set(0, 4.1, 0);
    swingStage.add(beam);

    // Floral clusters draped across pergola beam
    for (let i = -5; i <= 5; i++) {
      const flower = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24 + (Math.abs(i) % 2) * 0.06, 0),
        i % 2 === 0 ? floralMat1 : floralMat2,
      );
      flower.position.set(i * 0.48, 3.92 + Math.sin(i) * 0.08, 0.16);
      swingStage.add(flower);
    }

    // Swinging royal bench / couple chairs
    const swingPivot = new THREE.Group();
    swingPivot.position.set(0, 3.95, 0);
    const chainGeo = new THREE.CylinderGeometry(0.02, 0.02, 2.55, 6);
    [-1.15, 1.15].forEach((x) => {
      const ch = new THREE.Mesh(chainGeo, goldMat);
      ch.position.set(x, -1.28, 0);
      swingPivot.add(ch);
    });
    const swingSeat = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.16, 0.9), velvetMat);
    swingSeat.position.set(0, -2.55, 0);
    swingPivot.add(swingSeat);
    const swingBack = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.65, 0.12), goldMat);
    swingBack.position.set(0, -2.2, -0.38);
    swingPivot.add(swingBack);

    const groomS0 = buildCoupleFigure('groom', 0xf6efe2, accentColor.getHex(), 0xd7a886, true);
    groomS0.position.set(-0.52, -2.5, 0);
    swingPivot.add(groomS0);

    const brideS0 = buildCoupleFigure('bride', isHindu ? 0xb92226 : 0x7c1d32, accentColor.getHex(), 0xe0b594, true);
    brideS0.position.set(0.52, -2.5, 0);
    swingPivot.add(brideS0);

    swingStage.add(swingPivot);
    scene.add(swingStage);

    // Decorative flanking garden trees using InstancedMesh tint variation
    const treePositions = [
      [-6.8, 4.2], [6.8, 4.2], [-7.4, -2.0], [7.4, -2.0], [-8.0, -9.5], [8.0, -9.5], [-7.2, -19.5], [7.2, -19.5],
    ];
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.4, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3a2a, roughness: 0.92 });
    const leafGeo = new THREE.DodecahedronGeometry(1.15, 0);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, treePositions.length * 2);
    const dummy = new THREE.Object3D();
    let idx = 0;
    treePositions.forEach(([x, z], ti) => {
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(x, 1.2, z);
      trunk.castShadow = true;
      scene.add(trunk);
      for (let b = 0; b < 2; b++) {
        dummy.position.set(x + (b === 0 ? -0.35 : 0.42), 2.7 + b * 0.65, z + (b === 0 ? 0.2 : -0.2));
        const sc = 0.88 + ((ti + b) % 3) * 0.14;
        dummy.scale.set(sc, sc * 0.85, sc);
        dummy.updateMatrix();
        leafInst.setMatrixAt(idx, dummy.matrix);
        leafInst.setColorAt(idx, new THREE.Color(b === 0 ? 0x4e6b44 : 0x627a51));
        idx++;
      }
    });
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    scene.add(leafInst);

    // ==================== 3. STAGE 1 — CORINTHIAN SCROLL PEDESTAL (z = -4.5) ====================
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.set(0, 0.08, -4.8);
    const pedBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 1.3), marbleMat);
    pedBase.position.y = 0.14;
    pedestalGroup.add(pedBase);
    const pedShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.65, 18), pillarMat);
    pedShaft.position.y = 1.1;
    pedShaft.castShadow = true;
    pedestalGroup.add(pedShaft);
    const pedCap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 1.1), goldMat);
    pedCap.position.y = 2.02;
    pedestalGroup.add(pedCap);
    // Glowing golden parchment scroll plane
    const scrollMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 2.35),
      new THREE.MeshStandardMaterial({
        color: 0xf8ecd2,
        emissive: 0xffe4ad,
        emissiveIntensity: 0.24,
        roughness: 0.6,
        side: THREE.DoubleSide,
      }),
    );
    scrollMesh.position.set(0, 3.25, 0);
    pedestalGroup.add(scrollMesh);
    [-1.22, 1.22].forEach((yOff) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.35, 12), goldMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, 3.25 + yOff, 0);
      pedestalGroup.add(rod);
    });
    scene.add(pedestalGroup);

    // ==================== 4. STAGE 2 — NIKAH COURTYARD OR SACRED MANDAP (z = -14.5) ====================
    const ceremonyGroup = new THREE.Group();
    ceremonyGroup.position.set(0, 0.08, -14.5);

    const hallDais = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.36, 7.2), marbleMat);
    hallDais.position.y = 0.18;
    hallDais.receiveShadow = true;
    ceremonyGroup.add(hallDais);

    // 4 Carved Mandap / Courtyard Pillars
    [
      [-3.4, -2.5], [3.4, -2.5], [-3.4, 2.5], [3.4, 2.5],
    ].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.8, 16), pillarMat);
      col.position.set(px, 2.75, pz);
      col.castShadow = true;
      ceremonyGroup.add(col);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.05, 8, 16), goldMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(px, 4.9, pz);
      ceremonyGroup.add(band);

      // Lantern/diya beside pillar
      const lan = buildLantern(goldMat, 0xffd275);
      lan.position.set(px * 0.78, 0.36, pz * 0.85);
      ceremonyGroup.add(lan);
    });

    // Canopy roof & floral toran garlands
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.26, 5.8), isHindu ? floralMat1 : pillarMat);
    roof.position.y = 5.25;
    ceremonyGroup.add(roof);
    const domeCap = new THREE.Mesh(
      isHindu
        ? new THREE.ConeGeometry(2.6, 1.85, 8)
        : new THREE.SphereGeometry(2.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      goldMat,
    );
    domeCap.position.y = isHindu ? 6.28 : 5.36;
    ceremonyGroup.add(domeCap);

    // Twin Royal Couple Chairs facing inward
    const chairLeft = buildRoyalChair(goldMat, velvetMat, marbleMat);
    chairLeft.position.set(-1.75, 0.36, 0);
    chairLeft.rotation.y = Math.PI * 0.42;
    ceremonyGroup.add(chairLeft);

    const chairRight = buildRoyalChair(goldMat, velvetMat, marbleMat);
    chairRight.position.set(1.75, 0.36, 0);
    chairRight.rotation.y = -Math.PI * 0.42;
    ceremonyGroup.add(chairRight);

    // Couple figures seated on the royal chairs
    const groomC = buildCoupleFigure('groom', 0xf6efe2, accentColor.getHex(), 0xd7a886, true);
    groomC.position.set(-1.62, 0.72, 0);
    groomC.rotation.y = Math.PI * 0.42;
    ceremonyGroup.add(groomC);

    const brideC = buildCoupleFigure('bride', isHindu ? 0xc02626 : 0x7a1c30, accentColor.getHex(), 0xe0b594, true);
    brideC.position.set(1.62, 0.72, 0);
    brideC.rotation.y = -Math.PI * 0.42;
    ceremonyGroup.add(brideC);

    let flameMesh: THREE.Mesh | null = null;
    if (isHindu) {
      // Sacred Havan Kund fire pit in center of Mandap
      const kund = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.1), marbleMat);
      kund.position.set(0, 0.56, 0);
      ceremonyGroup.add(kund);
      const fireGeo = new THREE.ConeGeometry(0.32, 0.85, 8);
      flameMesh = new THREE.Mesh(
        fireGeo,
        new THREE.MeshBasicMaterial({ color: 0xffa62b }),
      );
      flameMesh.position.set(0, 1.12, 0);
      ceremonyGroup.add(flameMesh);
      const havanLight = new THREE.PointLight(0xff8c24, 3.2, 12, 1.8);
      havanLight.position.set(0, 1.5, 0);
      ceremonyGroup.add(havanLight);
    } else {
      // Delicate golden translucent Parda curtain between bride & groom seating
      const parda = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 3.9),
        new THREE.MeshStandardMaterial({
          color: 0xfff3da,
          transparent: true,
          opacity: 0.42,
          roughness: 0.45,
          side: THREE.DoubleSide,
        }),
      );
      parda.position.set(0, 2.35, 0);
      parda.rotation.y = Math.PI / 2;
      ceremonyGroup.add(parda);
    }
    scene.add(ceremonyGroup);

    // ==================== 5. STAGE 3 — STARRY CANDLE-LIT AISLE (z = -20 -> -30) ====================
    const aisleGroup = new THREE.Group();
    const aisleCarpet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 14), marbleMat);
    aisleCarpet.position.set(0, 0.08, -25);
    aisleGroup.add(aisleCarpet);

    for (let i = 0; i < 6; i++) {
      const z = -19.5 - i * 2.1;
      [-1.75, 1.75].forEach((x) => {
        const lantern = buildLantern(goldMat, 0xffe29a);
        lantern.position.set(x, 0.08, z);
        aisleGroup.add(lantern);

        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.45, 0),
          i % 2 === 0 ? floralMat1 : floralMat2,
        );
        bush.position.set(x * 1.28, 0.35, z);
        aisleGroup.add(bush);
      });
    }

    // Standing couple walking arm-in-arm down the starry aisle
    const groomWalk = buildCoupleFigure('groom', 0x161922, accentColor.getHex(), 0xd7a886, false);
    groomWalk.position.set(0.36, 0.12, -26.5);
    aisleGroup.add(groomWalk);

    const brideWalk = buildCoupleFigure('bride', isHindu ? 0xb91c22 : 0xf6f3ee, accentColor.getHex(), 0xe0b594, false);
    brideWalk.position.set(-0.36, 0.12, -26.5);
    aisleGroup.add(brideWalk);
    scene.add(aisleGroup);

    // Twinkling 3D stars above Walima / Reception night zone
    const starPositions = new Float32Array(240 * 3);
    for (let i = 0; i < 240; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 70;
      starPositions[i * 3 + 1] = 8 + Math.random() * 24;
      starPositions[i * 3 + 2] = -55 + Math.random() * 48;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff8dc,
      size: 0.24,
      transparent: true,
      opacity: 0.85,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // ==================== 6. STAGE 4 — GRAND FINALE ARCHWAY & STEPS (z = -36) ====================
    const finaleGroup = new THREE.Group();
    finaleGroup.position.set(0, 0.08, -36);
    for (let s = 0; s < 5; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(6.4 - s * 0.4, 0.22, 0.85), marbleMat);
      st.position.set(0, s * 0.22 + 0.11, 2.2 - s * 0.72);
      finaleGroup.add(st);
    }
    [-3.1, 3.1].forEach((x) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 6.2, 16), pillarMat);
      p.position.set(x, 3.1, -1.6);
      finaleGroup.add(p);
    });
    const finaleArch = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.26, 12, 36, Math.PI), goldMat);
    finaleArch.position.set(0, 6.1, -1.6);
    finaleGroup.add(finaleArch);
    const finaleGlow = new THREE.PointLight(0xffd78c, 3.5, 22, 1.5);
    finaleGlow.position.set(0, 4.4, -0.5);
    finaleGroup.add(finaleGlow);
    scene.add(finaleGroup);

    // Smooth camera waypoints per act (stairs -> couple swing -> scroll -> courtyard/mandap -> starry aisle -> finale arch)
    const camWaypoints = [
      { pos: new THREE.Vector3(0, 2.45, 16.0), target: new THREE.Vector3(0, 2.9, 3.0) },
      { pos: new THREE.Vector3(0, 3.25, -0.4), target: new THREE.Vector3(0, 3.15, -4.8) },
      { pos: new THREE.Vector3(0, 2.85, -8.5), target: new THREE.Vector3(0, 2.05, -14.5) },
      { pos: new THREE.Vector3(0, 2.35, -19.2), target: new THREE.Vector3(0, 1.55, -28.0) },
      { pos: new THREE.Vector3(0, 2.75, -29.2), target: new THREE.Vector3(0, 3.2, -37.2) },
    ];
    const currentPos = camWaypoints[0].pos.clone();
    const currentTarget = camWaypoints[0].target.clone();
    const desiredSky = fogColor.clone();
    const daySky = new THREE.Color(isHindu ? 0xf5e6d2 : 0xefe5d4);
    const nightSky = new THREE.Color(0x0c132d);
    const finaleSky = new THREE.Color(isHindu ? 0xead5be : 0xe9ddcb);

    const onResize = () => {
      const w = Math.max(300, container.clientWidth || window.innerWidth);
      const h = Math.max(300, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const idxSafe = Math.max(0, Math.min(4, stageIdxRef.current));
      const wp = camWaypoints[idxSafe];

      // Subtle breathing + user mouse/gyro parallax
      const px = tiltRef.current.x * 0.16;
      const py = tiltRef.current.y * 0.11;
      const targetPos = new THREE.Vector3(
        wp.pos.x + px + Math.sin(elapsed * 0.45) * 0.22,
        wp.pos.y + py + Math.cos(elapsed * 0.38) * 0.08,
        wp.pos.z,
      );
      currentPos.lerp(targetPos, 0.045);
      currentTarget.lerp(wp.target, 0.05);
      camera.position.copy(currentPos);
      camera.lookAt(currentTarget);

      // Gentle swing sway & sacred fire flicker
      swingPivot.rotation.x = Math.sin(elapsed * 0.9) * 0.055;
      if (flameMesh) {
        flameMesh.scale.set(
          1 + Math.sin(elapsed * 11) * 0.08,
          1 + Math.cos(elapsed * 13) * 0.16,
          1 + Math.sin(elapsed * 9) * 0.08,
        );
      }

      // Dynamic day-to-starry-night atmosphere shift
      const nextSky = idxSafe === 3 ? nightSky : idxSafe === 4 ? finaleSky : daySky;
      desiredSky.lerp(nextSky, 0.035);
      (scene.background as THREE.Color).copy(desiredSky);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(desiredSky);
        scene.fog.density = idxSafe === 3 ? 0.017 : 0.021;
      }
      sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, idxSafe === 3 ? 0.38 : 1.95, 0.04);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, idxSafe === 3 ? 0.45 : 1.05, 0.04);
      starMat.opacity = THREE.MathUtils.lerp(starMat.opacity, idxSafe === 3 ? 0.95 : 0.0, 0.04);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      envRt.dispose();
      stoneTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme, isHindu, onWebGLUnavailable]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
};
