import React, { useEffect, useRef, useState } from 'react';
import type { LangCode, ThemeMeta, TraditionType } from '../types/invite';

export type ScratchShape = 'heart' | 'diamond' | 'ticket' | 'seal';

interface ScratchHeartProps {
  theme: ThemeMeta;
  tradition: TraditionType;
  formattedDate: string;
  formattedDay: string;
  formattedTime: string;
  activeLang: LangCode;
  shape?: ScratchShape;
  onRevealed: () => void;
}

const SHAPE_PATHS: Record<ScratchShape, string> = {
  heart:
    'M150 232C150 232 30 148 30 72C30 28 63 4 97 4C119 4 138 15 150 32C162 15 181 4 203 4C237 4 270 28 270 72C270 148 150 232 150 232Z',
  diamond:
    'M150 8 L280 120 L150 232 L20 120 Z',
  ticket:
    'M22 44 H278 V94 A26 26 0 0 0 278 146 V196 H22 V146 A26 26 0 0 0 22 94 Z',
  seal:
    'M150 12 L176 28 L208 24 L224 50 L254 62 L256 94 L276 120 L256 146 L254 178 L224 190 L208 216 L176 212 L150 228 L124 212 L92 216 L76 190 L46 178 L44 146 L24 120 L44 94 L46 62 L76 50 L92 24 L124 28 Z',
};

export const ScratchHeart: React.FC<ScratchHeartProps> = ({
  theme,
  tradition,
  formattedDate,
  formattedDay,
  formattedTime,
  activeLang,
  shape = 'heart',
  onRevealed,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [confettiPieces, setConfettiPieces] = useState<
    { id: number; tx: string; ty: string; rot: string; dur: string; color: string }[]
  >([]);

  const drawingRef = useRef(false);
  const maskIndicesRef = useRef<number[]>([]);
  const revealedRef = useRef(false);

  const shapePath = SHAPE_PATHS[shape] || SHAPE_PATHS.heart;

  useEffect(() => {
    revealedRef.current = false;
    setRevealed(false);
  }, [shape, theme.key]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);

    const path = new Path2D(shapePath);
    const grad = ctx.createRadialGradient(
      W * 0.42,
      H * 0.34,
      8,
      W / 2,
      H / 2,
      W * 0.62,
    );
    grad.addColorStop(0, theme.palette.foilA);
    grad.addColorStop(1, theme.palette.foilB);
    ctx.fillStyle = grad;
    ctx.fill(path);

    ctx.save();
    ctx.clip(path);
    for (let i = 0; i < 380; i++) {
      ctx.fillStyle =
        Math.random() < 0.72
          ? 'rgba(255,255,255,0.85)'
          : 'rgba(30,30,25,0.18)';
      ctx.beginPath();
      ctx.arc(
        Math.random() * W,
        Math.random() * H,
        Math.random() * 1.5 + 0.4,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(35,24,10,0.68)';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      activeLang === 'hi'
        ? '✦ खुरचें ✦'
        : activeLang === 'ur'
          ? '✦ کھرچیں ✦'
          : '✦ SCRATCH ✦',
      W / 2,
      H / 2,
    );
    ctx.restore();

    const imgData = ctx.getImageData(0, 0, W, H).data;
    const mask: number[] = [];
    for (let i = 3; i < imgData.length; i += 16) {
      if (imgData[i] > 0) mask.push(i);
    }
    maskIndicesRef.current = mask;
  }, [theme.key, theme.palette.foilA, theme.palette.foilB, shapePath, activeLang, revealed]);

  const spawnConfetti = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const cols = [
      theme.palette.btn,
      '#e7b2ae',
      '#f5ecdd',
      theme.palette.head,
      theme.palette.foilB,
    ];
    const items = Array.from({ length: 40 }, (_, i) => ({
      id: Date.now() + i,
      tx: `${(Math.random() - 0.5) * 240}px`,
      ty: `${160 + Math.random() * 190}px`,
      rot: `${Math.random() * 720}deg`,
      dur: `${2.0 + Math.random() * 1.4}s`,
      color: cols[i % cols.length],
    }));
    setConfettiPieces(items);
    window.setTimeout(() => setConfettiPieces([]), 3600);
  };

  const eraseAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) * canvas.width) / rect.width;
    const y = ((clientY - rect.top) * canvas.height) / rect.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
  };

  const checkProgress = () => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const mask = maskIndicesRef.current;
    if (!mask.length) return;

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    for (let i = 0; i < mask.length; i++) {
      if (data[mask[i]] < 128) cleared++;
    }
    if (cleared / mask.length > 0.36) {
      revealedRef.current = true;
      setRevealed(true);
      spawnConfetti();
      onRevealed();
    }
  };

  const invitedHeading =
    activeLang === 'hi'
      ? 'शुभ आमंत्रण!'
      : activeLang === 'ur'
        ? 'آپ مدعو ہیں'
        : tradition === 'hindu'
          ? 'Save the Date'
          : "You're Invited!";

  return (
    <div className="relative w-[min(272px,82vw)] aspect-[300/240] mx-auto my-2">
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 300 240"
        aria-hidden="true"
      >
        <path
          d={shapePath}
          fill="#fffdf8"
          stroke={theme.palette.head}
          strokeWidth="2.5"
          style={{ filter: 'drop-shadow(0 12px 20px rgba(20,14,6,0.34))' }}
        />
      </svg>

      <div
        className={`absolute inset-0 flex flex-col items-center justify-center text-center px-6 ${
          shape === 'heart' ? 'pt-1' : ''
        }`}
      >
        <p className="font-script text-2xl text-[#6a4a20] leading-none">
          {invitedHeading}
        </p>
        <p className="mt-1 font-playfair font-bold text-sm text-[#2a2418]">
          {formattedDate}
        </p>
        <p className="font-display text-sm text-[#4a3a22]">{formattedDay}</p>
        {formattedTime && (
          <p className="font-playfair font-bold text-xs text-[#4a3a22] mt-0.5">
            {formattedTime}
          </p>
        )}
      </div>

      {!revealed && (
        <canvas
          ref={canvasRef}
          width={300}
          height={240}
          onPointerDown={(e) => {
            drawingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            eraseAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (drawingRef.current) eraseAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            if (!drawingRef.current) return;
            drawingRef.current = false;
            checkProgress();
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
          }}
          className="absolute inset-0 w-full h-full touch-none cursor-pointer transition-all duration-700"
          role="img"
          aria-label="Scratch the foil to reveal the date"
        />
      )}

      {confettiPieces.map((p) => (
        <span
          key={p.id}
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 w-2 h-3 rounded-sm pointer-events-none z-30 animate-confetti"
          style={
            {
              backgroundColor: p.color,
              '--tx': p.tx,
              '--ty': p.ty,
              '--rot': p.rot,
              '--cf-dur': p.dur,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
