import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Mail, MailOpen, Rotate3D } from 'lucide-react';

export type Invite3DCategory = 'wedding' | 'baby-born' | 'birthday';

export interface Interactive3DInviteModelProps {
  title?: string;
  subtitle?: string;
  dateText?: string;
  venueText?: string;
  monogram?: string;
  photoUrl?: string;
  category?: Invite3DCategory;
  envelopeHex?: string;
  accentHex?: string;
  heightClass?: string;
  initialOpen?: boolean;
  scrollDriven?: boolean;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    g.addColorStop(0, 'rgba(0,0,0,0.52)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawCardFrontTexture(
  canvas: HTMLCanvasElement,
  opts: {
    title: string;
    subtitle: string;
    dateText: string;
    venueText: string;
    monogram: string;
    accentHex: string;
    category: Invite3DCategory;
    photoImg?: HTMLImageElement | null;
  },
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Pearl-ivory textured paper stock gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (opts.category === 'baby-born') {
    bg.addColorStop(0, '#fdf9f6');
    bg.addColorStop(0.5, '#f4f6fc');
    bg.addColorStop(1, '#fcf2f5');
  } else if (opts.category === 'birthday') {
    bg.addColorStop(0, '#fffaf2');
    bg.addColorStop(0.5, '#fbf1f5');
    bg.addColorStop(1, '#f4eefb');
  } else {
    bg.addColorStop(0, '#fdf9f0');
    bg.addColorStop(0.52, '#f5ebd8');
    bg.addColorStop(1, '#efe2ca');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle paper fiber grain
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130,98,52,0.035)' : 'rgba(255,255,255,0.22)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  // Outer double gold foil frame
  ctx.strokeStyle = opts.accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(155, 118, 52, 0.55)';
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // Decorative top diamond flourish
  ctx.fillStyle = opts.accentHex;
  ctx.beginPath();
  ctx.moveTo(w / 2, 54);
  ctx.lineTo(w / 2 + 8, 62);
  ctx.lineTo(w / 2, 70);
  ctx.lineTo(w / 2 - 8, 62);
  ctx.closePath();
  ctx.fill();

  const hasPhoto = Boolean(opts.photoImg && opts.photoImg.complete && opts.photoImg.naturalWidth > 0);
  if (hasPhoto && opts.photoImg) {
    // Draw arched customer real photograph cleanly inside upper portion of card
    const cx = w / 2;
    const archW = 280;
    const archH = 290;
    const archTop = 86;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2, Math.PI, 0, false);
    ctx.lineTo(cx + archW / 2, archTop + archH);
    ctx.lineTo(cx - archW / 2, archTop + archH);
    ctx.closePath();
    ctx.clip();

    const img = opts.photoImg;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = archW / archH;
    let drawW = archW;
    let drawH = archH;
    let dx = cx - archW / 2;
    let dy = archTop;
    if (imgRatio > boxRatio) {
      drawH = archH;
      drawW = archH * imgRatio;
      dx = cx - drawW / 2;
    } else {
      drawW = archW;
      drawH = archW / imgRatio;
      dy = archTop - (drawH - archH) * 0.25;
    }
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();

    // Gold arched border around customer photograph
    ctx.strokeStyle = opts.accentHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2, Math.PI, 0, false);
    ctx.lineTo(cx + archW / 2, archTop + archH);
    ctx.lineTo(cx - archW / 2, archTop + archH);
    ctx.closePath();
    ctx.stroke();
  } else {
    // Engraved circular monogram crest when no photo is provided
    const cy = 195;
    ctx.strokeStyle = opts.accentHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, cy, 86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(w / 2, cy, 98, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#5c182c';
    ctx.font = 'italic 600 64px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.monogram || 'SK', w / 2, cy + 4);
  }

  // Subtitle eyebrow
  const textBaseY = hasPhoto ? 420 : 340;
  ctx.fillStyle = '#8d6426';
  ctx.font = '600 18px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((opts.subtitle || 'CORDIALLY INVITED').toUpperCase().slice(0, 32), w / 2, textBaseY);

  // Main headline (names / celebration title)
  ctx.fillStyle = '#3b1522';
  const titleFontSize = opts.title.length > 18 ? 44 : 54;
  ctx.font = `600 ${titleFontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(opts.title.slice(0, 28), w / 2, textBaseY + 58);

  // Ornamental divider
  ctx.strokeStyle = opts.accentHex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 90, textBaseY + 104);
  ctx.lineTo(w / 2 + 90, textBaseY + 104);
  ctx.stroke();

  // Date & Venue
  ctx.fillStyle = '#4e3c29';
  ctx.font = '600 22px "DM Sans", sans-serif';
  ctx.fillText((opts.dateText || 'SAVE THE DATE').slice(0, 30), w / 2, textBaseY + 148);

  ctx.fillStyle = '#6c563f';
  ctx.font = '400 18px "DM Sans", sans-serif';
  ctx.fillText((opts.venueText || 'Royal Celebration Venue').slice(0, 38), w / 2, textBaseY + 188);

  // Tiny footer crest
  ctx.fillStyle = '#9c7838';
  ctx.font = '500 14px "DM Sans", sans-serif';
  ctx.fillText('ROYAL INVITE STUDIO · 3D EDITION', w / 2, h - 54);
}

function createCardBackTexture(monogram: string, accentHex: string, envHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 704;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f6efe1';
    ctx.fillRect(0, 0, 512, 704);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 464, 656);
    ctx.strokeStyle = envHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 352, 84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = envHex;
    ctx.font = 'italic 600 58px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(monogram || 'SK', 256, 356);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSealTexture(monogram: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(96, 84, 16, 128, 128, 124);
    g.addColorStop(0, '#fae5ad');
    g.addColorStop(0.55, '#c99842');
    g.addColorStop(1, '#7e5619');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255,248,224,0.6)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(128, 128, 96, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#3b240c';
    ctx.font = 'italic 700 72px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((monogram || 'SK').slice(0, 5), 128, 132);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVelvetTexture(baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export const Interactive3DInviteModel: React.FC<Interactive3DInviteModelProps> = ({
  title = 'Royal Celebration',
  subtitle = 'Interactive 3D Invitation',
  dateText = '14 February 2027',
  venueText = 'Grand Heritage Courtyard',
  monogram = 'SK',
  photoUrl,
  category = 'wedding',
  envelopeHex = '#5d1428',
  accentHex = '#e2be70',
  heightClass = 'h-[360px] sm:h-[420px] lg:h-[450px]',
  initialOpen = true,
  scrollDriven = true,
  scrollContainerRef,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rootWrapRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(initialOpen);
  const [loading, setLoading] = useState(true);
  const isOpenRef = useRef(initialOpen);
  const cardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardTexRef = useRef<THREE.CanvasTexture | null>(null);
  const propsRef = useRef({
    title,
    subtitle,
    dateText,
    venueText,
    monogram,
    accentHex,
    category,
    photoUrl,
  });

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    propsRef.current = {
      title,
      subtitle,
      dateText,
      venueText,
      monogram,
      accentHex,
      category,
      photoUrl,
    };
    const canvas = cardCanvasRef.current;
    const tex = cardTexRef.current;
    if (!canvas || !tex) return;

    const redraw = (img?: HTMLImageElement | null) => {
      drawCardFrontTexture(canvas, { ...propsRef.current, photoImg: img });
      tex.needsUpdate = true;
    };

    if (photoUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => redraw(img);
      img.onerror = () => redraw(null);
      img.src = photoUrl;
    } else {
      redraw(null);
    }
  }, [title, subtitle, dateText, venueText, monogram, accentHex, category, photoUrl]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const scene = new THREE.Scene();

    const width = Math.max(260, container.clientWidth || 360);
    const height = Math.max(260, container.clientHeight || 400);
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.35, 7.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy?.() || 4;

    // Mandatory studio reflection map via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRt = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRt.texture;
    pmrem.dispose();
    track(envRt);

    // 3-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf6f0ff, 0x2a1820, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0d2, 2.25);
    keyLight.position.set(3.8, 5.2, 4.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc9b5ff, 1.15);
    rimLight.position.set(-4.2, 2.4, -3.8);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xffcf88, 1.2, 16, 2);
    warmFill.position.set(0, -1.2, 3.6);
    scene.add(warmFill);

    // Soft grounded studio contact shadow
    const shadowTex = track(createContactShadowTexture());
    const shadowGeo = track(new THREE.PlaneGeometry(5.6, 3.2));
    const shadowMat = track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      }),
    );
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.02;
    scene.add(shadowPlane);

    // Hero Root Pivot (scaled & rotated smoothly)
    const heroGroup = new THREE.Group();
    heroGroup.position.set(0, -0.08, 0);
    scene.add(heroGroup);

    // --- MATERIALS ---
    const velvetTex = track(createVelvetTexture(envelopeHex));
    velvetTex.anisotropy = maxAniso;
    const velvetMat = track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(envelopeHex),
        map: velvetTex,
        roughness: 0.78,
        metalness: 0.08,
        sheen: 0.9,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color('#d8a8b4'),
      }),
    );

    const goldMat = track(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(accentHex),
        metalness: 0.92,
        roughness: 0.2,
        clearcoat: 0.45,
        clearcoatRoughness: 0.18,
      }),
    );

    const paperEdgeMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#e3c178'),
        metalness: 0.85,
        roughness: 0.26,
      }),
    );

    // Envelope dimensions
    const envW = 2.86;
    const envH = 2.02;
    const envD = 0.14;

    // 1. Envelope Back Body
    const backShape = createRoundedRectShape(envW, envH, 0.1);
    const backGeo = track(
      new THREE.ExtrudeGeometry(backShape, {
        depth: 0.045,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      }),
    );
    const backMesh = new THREE.Mesh(backGeo, velvetMat);
    backMesh.position.set(0, -0.35, -envD / 2);
    backMesh.castShadow = !isSoftwareGl;
    backMesh.receiveShadow = !isSoftwareGl;
    heroGroup.add(backMesh);

    // 2. Gold Foil Inner Liner visible when envelope opens
    const linerShape = createRoundedRectShape(envW - 0.16, envH - 0.16, 0.06);
    const linerGeo = track(new THREE.ShapeGeometry(linerShape));
    const linerMesh = new THREE.Mesh(linerGeo, goldMat);
    linerMesh.position.set(0, -0.35, -envD / 2 + 0.068);
    heroGroup.add(linerMesh);

    // 3. Envelope Front Pocket (authentic notched V-shape!)
    const pocketShape = new THREE.Shape();
    pocketShape.moveTo(-envW / 2, -envH / 2);
    pocketShape.lineTo(envW / 2, -envH / 2);
    pocketShape.lineTo(envW / 2, envH / 2 - 0.04);
    pocketShape.lineTo(0, 0.08);
    pocketShape.lineTo(-envW / 2, envH / 2 - 0.04);
    pocketShape.closePath();

    const pocketGeo = track(
      new THREE.ExtrudeGeometry(pocketShape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.01,
        bevelSegments: 2,
      }),
    );
    const pocketMesh = new THREE.Mesh(pocketGeo, velvetMat);
    pocketMesh.position.set(0, -0.35, envD / 2);
    pocketMesh.castShadow = !isSoftwareGl;
    pocketMesh.receiveShadow = !isSoftwareGl;
    heroGroup.add(pocketMesh);

    // Gold V-trim border accent along pocket opening
    const vPoints = [
      new THREE.Vector3(-envW / 2 + 0.02, envH / 2 - 0.05, envD / 2 + 0.048),
      new THREE.Vector3(0, 0.08, envD / 2 + 0.048),
      new THREE.Vector3(envW / 2 - 0.02, envH / 2 - 0.05, envD / 2 + 0.048),
    ];
    const vCurve = new THREE.CatmullRomCurve3(vPoints);
    const vTrimGeo = track(new THREE.TubeGeometry(vCurve, 24, 0.016, 8, false));
    const vTrimMesh = new THREE.Mesh(vTrimGeo, goldMat);
    vTrimMesh.position.y = -0.35;
    heroGroup.add(vTrimMesh);

    // 4. Triangular 3D Folding Envelope Flap pivoted at top edge hinge
    const flapPivot = new THREE.Group();
    flapPivot.position.set(0, -0.35 + envH / 2, -envD / 2 + 0.052);
    heroGroup.add(flapPivot);

    const flapShape = new THREE.Shape();
    flapShape.moveTo(-envW / 2, 0);
    flapShape.lineTo(envW / 2, 0);
    flapShape.quadraticCurveTo(0.14, -envH * 0.62, 0, -envH * 0.64);
    flapShape.quadraticCurveTo(-0.14, -envH * 0.62, -envW / 2, 0);
    flapShape.closePath();

    const flapGeo = track(
      new THREE.ExtrudeGeometry(flapShape, {
        depth: 0.028,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
      }),
    );
    const flapMesh = new THREE.Mesh(flapGeo, velvetMat);
    flapMesh.castShadow = !isSoftwareGl;
    flapPivot.add(flapMesh);

    // 5. Raised Gold Wax Seal Medallion (LatheGeometry + monogram cap)
    const sealTex = track(createSealTexture(monogram));
    sealTex.anisotropy = maxAniso;
    const sealGroup = new THREE.Group();
    sealGroup.position.set(0, -envH * 0.56, 0.048);
    sealGroup.name = 'wax-seal';
    flapPivot.add(sealGroup);

    const sealRimGeo = track(new THREE.TorusGeometry(0.24, 0.036, 14, 32));
    const sealRim = new THREE.Mesh(sealRimGeo, goldMat);
    sealGroup.add(sealRim);

    const sealDiscGeo = track(new THREE.CylinderGeometry(0.23, 0.25, 0.045, 32));
    const sealDiscMat = track(
      new THREE.MeshPhysicalMaterial({
        map: sealTex,
        metalness: 0.72,
        roughness: 0.24,
        clearcoat: 0.6,
        clearcoatRoughness: 0.2,
      }),
    );
    const sealDisc = new THREE.Mesh(sealDiscGeo, sealDiscMat);
    sealDisc.rotation.x = Math.PI / 2;
    sealGroup.add(sealDisc);

    // 6. Layered Ivory Cotton Invitation Card inside Envelope
    const cardW = 2.38;
    const cardH = 3.16;
    const cardD = 0.05;

    const cardCanvas = document.createElement('canvas');
    cardCanvas.width = 512;
    cardCanvas.height = 704;
    cardCanvasRef.current = cardCanvas;
    drawCardFrontTexture(cardCanvas, { ...propsRef.current, photoImg: null });

    const cardFrontTex = track(new THREE.CanvasTexture(cardCanvas));
    cardFrontTex.colorSpace = THREE.SRGBColorSpace;
    cardFrontTex.anisotropy = maxAniso;
    cardTexRef.current = cardFrontTex;

    const cardBackTex = track(createCardBackTexture(monogram, accentHex, envelopeHex));
    cardBackTex.anisotropy = maxAniso;

    const cardFrontMat = track(
      new THREE.MeshPhysicalMaterial({
        map: cardFrontTex,
        roughness: 0.56,
        metalness: 0.04,
        clearcoat: 0.14,
        clearcoatRoughness: 0.45,
      }),
    );
    const cardBackMat = track(
      new THREE.MeshStandardMaterial({
        map: cardBackTex,
        roughness: 0.6,
        metalness: 0.06,
      }),
    );

    const cardGroup = new THREE.Group();
    cardGroup.position.set(0, -0.35, 0.015);
    heroGroup.add(cardGroup);

    const cardBodyGeo = track(new THREE.BoxGeometry(cardW, cardH, cardD));
    const cardBody = new THREE.Mesh(cardBodyGeo, [
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      cardFrontMat,
      cardBackMat,
    ]);
    cardBody.castShadow = !isSoftwareGl;
    cardBody.receiveShadow = !isSoftwareGl;
    cardGroup.add(cardBody);

    // Subtle secondary backing card layered directly behind for realistic invitation deck thickness
    const subCardGeo = track(new THREE.BoxGeometry(cardW + 0.08, cardH - 0.16, 0.025));
    const subCardMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#efe4cf'),
        roughness: 0.72,
        metalness: 0.05,
      }),
    );
    const subCard = new THREE.Mesh(subCardGeo, subCardMat);
    subCard.position.set(0.05, -0.06, -0.05);
    subCard.rotation.z = -0.035;
    cardGroup.add(subCard);

    // Load actual customer real photograph onto card if provided
    if (photoUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cardCanvasRef.current || !cardTexRef.current) return;
        drawCardFrontTexture(cardCanvasRef.current, { ...propsRef.current, photoImg: img });
        cardTexRef.current.needsUpdate = true;
      };
      img.src = photoUrl;
    }

    // 7. Category-Specific 3D Floating Accents
    const accentGroup = new THREE.Group();
    heroGroup.add(accentGroup);

    if (category === 'baby-born') {
      // Soft glowing pastel crescent moon
      const moonShape = new THREE.Shape();
      moonShape.absarc(0, 0, 0.44, 0.25 * Math.PI, 1.75 * Math.PI, false);
      moonShape.absarc(0.18, 0.04, 0.36, 1.68 * Math.PI, 0.32 * Math.PI, true);
      const moonGeo = track(
        new THREE.ExtrudeGeometry(moonShape, {
          depth: 0.12,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.02,
          bevelSegments: 2,
        }),
      );
      const moonMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xfbe7b2,
          metalness: 0.45,
          roughness: 0.25,
          emissive: 0xffe09c,
          emissiveIntensity: 0.22,
        }),
      );
      const moonMesh = new THREE.Mesh(moonGeo, moonMat);
      moonMesh.position.set(-1.95, 1.45, -0.3);
      moonMesh.rotation.z = 0.25;
      accentGroup.add(moonMesh);

      // Puffy 3D cloud clusters
      const cloudMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.85,
          metalness: 0,
          sheen: 0.6,
          sheenColor: new THREE.Color('#f7dce8'),
        }),
      );
      const cloudSphere = track(new THREE.SphereGeometry(0.22, 16, 12));
      const addCloud = (cx: number, cy: number, cz: number, s: number) => {
        const g = new THREE.Group();
        [
          [-0.22, 0, 0, 0.85],
          [0, 0.1, 0, 1.08],
          [0.24, 0, 0, 0.82],
        ].forEach(([ox, oy, oz, r]) => {
          const m = new THREE.Mesh(cloudSphere, cloudMat);
          m.position.set(ox, oy, oz);
          m.scale.setScalar(r);
          g.add(m);
        });
        g.position.set(cx, cy, cz);
        g.scale.setScalar(s);
        accentGroup.add(g);
      };
      addCloud(1.85, 1.28, -0.5, 0.95);
      addCloud(-1.75, -1.2, 0.4, 0.72);
    } else if (category === 'birthday') {
      // Glossy metallic 3D balloons + curved ribbon strings
      const balloonGeo = track(new THREE.SphereGeometry(0.32, 22, 18));
      const balloonSpecs = [
        { pos: [-1.95, 1.25, -0.25], color: '#f3b7c4', scale: 1.05 },
        { pos: [1.92, 1.38, -0.3], color: '#e6c27a', scale: 0.98 },
        { pos: [1.7, 0.62, 0.2], color: '#f7ece6', scale: 0.78 },
        { pos: [-1.62, 0.55, 0.3], color: '#d7b5e8', scale: 0.82 },
      ];
      const stringMat = track(
        new THREE.MeshStandardMaterial({ color: 0xe6c788, metalness: 0.85, roughness: 0.3 }),
      );
      balloonSpecs.forEach((b, idx) => {
        const mat = track(
          new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(b.color),
            metalness: 0.55,
            roughness: 0.14,
            clearcoat: 1.0,
            clearcoatRoughness: 0.08,
          }),
        );
        const bg = new THREE.Group();
        const ball = new THREE.Mesh(balloonGeo, mat);
        ball.scale.set(1, 1.14, 1);
        bg.add(ball);

        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, -0.36, 0),
          new THREE.Vector3(idx % 2 === 0 ? 0.08 : -0.08, -0.78, 0.05),
          new THREE.Vector3(0, -1.18, -0.02),
        ]);
        const strGeo = track(new THREE.TubeGeometry(curve, 12, 0.012, 6, false));
        bg.add(new THREE.Mesh(strGeo, stringMat));
        bg.position.set(b.pos[0], b.pos[1], b.pos[2]);
        bg.scale.setScalar(b.scale);
        accentGroup.add(bg);
      });
    } else {
      // Wedding: Sculpted brushed-gold arch halo ring & soft floral clusters
      const haloGeo = track(new THREE.TorusGeometry(2.15, 0.026, 12, 80));
      const halo = new THREE.Mesh(haloGeo, goldMat);
      halo.position.set(0, 0.18, -0.58);
      accentGroup.add(halo);

      const innerHaloGeo = track(new THREE.TorusGeometry(1.98, 0.012, 10, 80));
      const innerHalo = new THREE.Mesh(innerHaloGeo, goldMat);
      innerHalo.position.set(0, 0.18, -0.56);
      accentGroup.add(innerHalo);

      const petalGeo = track(new THREE.SphereGeometry(0.14, 12, 10));
      const roseMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xf4cfd6,
          roughness: 0.72,
          metalness: 0,
          sheen: 0.7,
          sheenColor: new THREE.Color('#fff2f5'),
        }),
      );
      const ivoryMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xfcf4e6,
          roughness: 0.68,
          metalness: 0,
          sheen: 0.5,
        }),
      );
      const leafMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x627c63,
          roughness: 0.75,
          metalness: 0.05,
        }),
      );

      const addBlossomCluster = (cx: number, cy: number, cz: number, s: number) => {
        const g = new THREE.Group();
        [
          [0, 0, 0, 1.1, ivoryMat],
          [-0.18, 0.12, -0.04, 0.9, roseMat],
          [0.19, -0.08, -0.02, 0.95, roseMat],
          [0.06, 0.22, -0.08, 0.75, ivoryMat],
          [-0.26, -0.1, -0.08, 0.7, leafMat],
          [0.28, 0.1, -0.08, 0.7, leafMat],
        ].forEach(([ox, oy, oz, r, mat]) => {
          const m = new THREE.Mesh(petalGeo, mat as THREE.Material);
          m.position.set(ox as number, oy as number, oz as number);
          m.scale.set(r as number, r as number, (r as number) * 0.72);
          g.add(m);
        });
        g.position.set(cx, cy, cz);
        g.scale.setScalar(s);
        accentGroup.add(g);
      };
      addBlossomCluster(-1.82, 1.12, -0.35, 1.15);
      addBlossomCluster(1.82, -0.78, 0.15, 1.0);
    }

    // 8. Instanced Floating Golden Spark Motes (silky 60fps on mobile!)
    const moteCount = 44;
    const moteGeo = track(new THREE.OctahedronGeometry(0.036, 0));
    const moteMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfff0c8,
        metalness: 0.85,
        roughness: 0.15,
        emissive: 0xe6be68,
        emissiveIntensity: 0.45,
      }),
    );
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteData = Array.from({ length: moteCount }, (_, i) => ({
      x: (Math.random() - 0.5) * 6.2,
      y: (Math.random() - 0.5) * 4.4,
      z: -1.4 + Math.random() * 2.8,
      speed: 0.45 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      scale: 0.55 + Math.random() * 0.95,
      tint: i % 3 === 0 ? 0xffe9aa : i % 3 === 1 ? 0xf6d4e4 : 0xd5ede4,
    }));
    moteData.forEach((m, i) => {
      _color.setHex(m.tint);
      motes.setColorAt(i, _color);
    });
    if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
    motes.frustumCulled = false;
    scene.add(motes);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    setLoading(false);

    // --- INTERACTION STATE ---
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let pointerMovedDist = 0;
    let targetRotY = -0.18;
    let targetRotX = 0.06;
    let rotY = -0.35;
    let rotX = 0.1;
    let openProgress = initialOpen ? 1 : 0;
    let scrollFactor = 0;
    let lastDragTime = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      pointerMovedDist = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      lastDragTime = performance.now();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      pointerMovedDist += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.009;
      targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.006, -0.45, 0.52);
      lastDragTime = performance.now();
    };
    const onPointerUp = (e: PointerEvent) => {
      if (dragging && pointerMovedDist < 8) {
        // Check quick tap on envelope/seal to toggle Open/Close
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects([flapMesh, sealDisc, pocketMesh, cardBody], true);
        if (hits.length > 0) {
          setIsOpen((prev) => !prev);
        }
      }
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Passive scroll choreography
    const updateScroll = () => {
      if (!scrollDriven || !rootWrapRef.current) return;
      const rect = rootWrapRef.current.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = THREE.MathUtils.clamp((vh - rect.top) / (vh + rect.height), 0, 1);
      scrollFactor = progress;
    };
    updateScroll();
    const scrollTarget: EventTarget = scrollContainerRef?.current || window;
    scrollTarget.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('scroll', updateScroll, { passive: true });

    // Responsive ResizeObserver
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const rw = Math.max(240, Math.floor(entry.contentRect.width));
      const rh = Math.max(240, Math.floor(entry.contentRect.height));
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh, false);
    });
    ro.observe(container);

    // Safe animation loop (software-WebGL paced via afterDraw)
    let frameId = 0;
    let alive = true;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!alive) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = (now?: number) => {
      if (!alive) return;
      const t = now ?? performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (t - lastTime) / 1000));
      lastTime = t;
      const elapsed = t * 0.001;

      // Graceful idle auto-rotation
      if (!dragging && t - lastDragTime > 1200) {
        targetRotY += Math.sin(elapsed * 0.35) * 0.0014;
      }

      const targetOpen = isOpenRef.current ? 1 : 0;
      openProgress = THREE.MathUtils.damp(openProgress, targetOpen, 4.5, dt);

      const scrollZoom = scrollDriven ? (scrollFactor - 0.5) * 0.9 : 0;
      const camZ = THREE.MathUtils.clamp(7.55 - scrollZoom * 0.85, 6.2, 8.2);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camZ, 3.5, dt);

      rotY = THREE.MathUtils.damp(rotY, targetRotY + (scrollDriven ? (scrollFactor - 0.5) * 0.35 : 0), 5.2, dt);
      rotX = THREE.MathUtils.damp(rotX, targetRotX, 5.2, dt);

      heroGroup.rotation.y = rotY;
      heroGroup.rotation.x = rotX;
      heroGroup.position.y = -0.08 + Math.sin(elapsed * 1.15) * 0.085;

      // Flap unfolds smoothly around hinge; card glides upward out of envelope pocket
      flapPivot.rotation.x = -openProgress * (Math.PI * 0.96);
      sealGroup.visible = openProgress < 0.55;
      cardGroup.position.y = THREE.MathUtils.lerp(-0.42, 0.72, openProgress);
      cardGroup.position.z = THREE.MathUtils.lerp(0.015, 0.16, openProgress);
      cardGroup.rotation.x = THREE.MathUtils.lerp(0, -0.04, openProgress);

      accentGroup.rotation.z = Math.sin(elapsed * 0.38) * 0.04;

      // Animate floating sparkle motes
      for (let i = 0; i < moteCount; i++) {
        const m = moteData[i];
        _dummy.position.set(
          m.x + Math.sin(elapsed * m.speed + m.phase) * 0.18,
          m.y + Math.cos(elapsed * (m.speed * 0.8) + m.phase) * 0.22,
          m.z,
        );
        _dummy.rotation.set(elapsed * 0.6 + m.phase, elapsed * 0.9, 0);
        const s = m.scale * (0.65 + 0.35 * Math.sin(elapsed * 2.2 + m.phase));
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        motes.setMatrixAt(i, _dummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(() => tick());
      else frameId = requestAnimationFrame(tick);
    };

    tick(performance.now());

    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      scrollTarget.removeEventListener('scroll', updateScroll);
      window.removeEventListener('scroll', updateScroll);
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore disposal errors
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [category, envelopeHex, accentHex, initialOpen, scrollDriven, scrollContainerRef]);

  return (
    <div ref={rootWrapRef} className={`relative w-full ${heightClass} select-none ${className}`}>
      {/* Isolated WebGL canvas mount node */}
      <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* Loading Spinner */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-10 h-10 rounded-full border-2 border-[#e2be70]/30 border-t-[#e2be70] animate-spin" />
        </div>
      )}

      {/* Minimal non-occluding bottom action pill (zero backdrop-filter over WebGL!) */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="px-3.5 py-1.5 rounded-full bg-[#1a131c]/90 border border-[#e2be70]/50 text-[#fae4ad] text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-lg hover:bg-[#2a1d2e] transition-colors cursor-pointer whitespace-nowrap"
        >
          {isOpen ? <Mail className="w-3.5 h-3.5" /> : <MailOpen className="w-3.5 h-3.5" />}
          {isOpen ? 'Close Envelope' : 'Open Envelope'}
        </button>
        <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#141016]/82 border border-white/15 text-[10px] font-medium text-[#e6d9c5] whitespace-nowrap">
          <Rotate3D className="w-3 h-3 text-[#e2be70]" />
          Drag to Rotate
        </span>
      </div>
    </div>
  );
};

export default Interactive3DInviteModel;
