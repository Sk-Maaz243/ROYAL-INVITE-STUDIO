/**
 * Year-round invitation engagement utilities:
 * - Personalized guest name URL parsing & generation (?guest=Sharma+Family)
 * - Live countdown timer calculator
 * - Google Calendar deep link & universal .ics download (Apple/Google/Outlook)
 * - Vertical 1080×1920 Instagram Story / WhatsApp Status teaser PNG export
 * - Safe Ola/Uber/Maps ride helpers
 */

export function getGuestNameFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('guest') || params.get('to') || params.get('dear') || '';
    return raw.trim().slice(0, 64);
  } catch {
    return '';
  }
}

export function buildPersonalizedGuestUrl(baseUrl: string, guestName: string): string {
  const cleanGuest = guestName.trim();
  if (!cleanGuest) return baseUrl;
  try {
    const u = new URL(baseUrl, typeof window !== 'undefined' ? window.location.origin : 'https://royalinvitestudio.app');
    u.searchParams.set('guest', cleanGuest);
    return u.toString();
  } catch {
    const sep = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${sep}guest=${encodeURIComponent(cleanGuest)}`;
  }
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  passed: boolean;
}

function parseEventDateTime(dateStr: string, timeStr?: string): Date {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  let y = 2026;
  let m = 11;
  let d = 29;
  if (iso) {
    y = Number(iso[1]);
    m = Number(iso[2]) - 1;
    d = Number(iso[3]);
  } else {
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  let hh = 19;
  let mm = 0;
  const tm = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(timeStr || '');
  if (tm) {
    hh = Number(tm[1]);
    mm = Number(tm[2]);
    if (tm[3]) {
      const isPm = tm[3].toUpperCase() === 'PM';
      if (isPm && hh < 12) hh += 12;
      if (!isPm && hh === 12) hh = 0;
    }
  }
  return new Date(y, m, d, hh, mm, 0);
}

export function getCountdownParts(dateStr: string, timeStr?: string): CountdownParts {
  const target = parseEventDateTime(dateStr, timeStr).getTime();
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, passed: true };
  }
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return { days, hours, minutes, seconds, passed: false };
}

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function buildGoogleCalendarUrl(opts: {
  title: string;
  dateStr: string;
  timeStr?: string;
  venue?: string;
  address?: string;
  details?: string;
}): string {
  const start = parseEventDateTime(opts.dateStr, opts.timeStr);
  const end = new Date(start.getTime() + 3 * 3_600_000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: opts.title,
    dates: `${toIcsUtc(start)}/${toIcsUtc(end)}`,
    location: [opts.venue, opts.address].filter(Boolean).join(', '),
    details: opts.details || 'Invited via Royal Invite Studio (SK)',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadCalendarIcs(opts: {
  title: string;
  dateStr: string;
  timeStr?: string;
  venue?: string;
  address?: string;
  details?: string;
}): void {
  const start = parseEventDateTime(opts.dateStr, opts.timeStr);
  const end = new Date(start.getTime() + 3 * 3_600_000);
  const location = [opts.venue, opts.address].filter(Boolean).join(', ');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Royal Invite Studio SK//Invitation//EN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@royalinvitestudio.sk`,
    `DTSTAMP:${toIcsUtc(new Date())}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${opts.title.replace(/\n/g, ' ')}`,
    `LOCATION:${location.replace(/\n/g, ' ')}`,
    `DESCRIPTION:${(opts.details || 'Warmly invited via Royal Invite Studio (SK)').replace(/\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${opts.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'event'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Generate & download a crisp 1080×1920 vertical Instagram Story / WhatsApp Status teaser PNG */
export function exportStoryTeaserPng(opts: {
  monogram: string;
  headline: string;
  subtitle?: string;
  dateLabel: string;
  venue: string;
  guestName?: string;
  accentHex?: string;
  bgBase?: string;
  tagLabel?: string;
}): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const base = opts.bgBase || '#05143a';
  const accent = opts.accentHex || '#7dd3fc';

  // Rich luxury vertical gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1920);
  bgGrad.addColorStop(0, base);
  bgGrad.addColorStop(0.5, '#0b2560');
  bgGrad.addColorStop(1, '#020817');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Soft radial central spotlight aura
  const glow = ctx.createRadialGradient(540, 860, 80, 540, 860, 680);
  glow.addColorStop(0, `${accent}44`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1920);

  // Double ornate frame border
  ctx.strokeStyle = `${accent}aa`;
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 76, 968, 1768);
  ctx.strokeStyle = `${accent}44`;
  ctx.lineWidth = 2;
  ctx.strokeRect(82, 102, 916, 1716);

  // Subtle decorative stars/bokeh
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 227) % 940) + 70;
    const sy = ((i * 389) % 1720) + 100;
    const sr = (i % 3) + 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';

  // Top tagline
  ctx.fillStyle = accent;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText((opts.tagLabel || 'SAVE THE DATE').toUpperCase(), 540, 290);

  if (opts.guestName) {
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '600 34px Georgia, serif';
    ctx.fillText(`Dear ${opts.guestName}`, 540, 380);
  }

  // Embossed circular monogram seal
  ctx.save();
  ctx.beginPath();
  ctx.arc(540, 660, 145, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(5, 16, 40, 0.72)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(540, 660, 126, 0, Math.PI * 2);
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = `${accent}bb`;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 82px Georgia, serif';
  ctx.fillText(opts.monogram || 'SK', 540, 690);

  // Main Headline (Couple / Shop / Honoree)
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic bold 92px Georgia, serif';
  const words = opts.headline.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (test.length > 18 && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  lines.slice(0, 3).forEach((line, idx) => {
    ctx.fillText(line, 540, 960 + idx * 108);
  });

  if (opts.subtitle) {
    ctx.fillStyle = accent;
    ctx.font = '500 38px Georgia, serif';
    ctx.fillText(opts.subtitle.slice(0, 48), 540, 1290);
  }

  // Divider line
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(280, 1365);
  ctx.lineTo(800, 1365);
  ctx.stroke();

  // Date & Venue
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(opts.dateLabel.toUpperCase(), 540, 1455);

  ctx.fillStyle = '#cbe4ff';
  ctx.font = '500 36px Georgia, serif';
  ctx.fillText(opts.venue.slice(0, 44), 540, 1530);

  // Footer Brand
  ctx.fillStyle = `${accent}cc`;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('TAP LINK TO OPEN 3D INVITATION', 540, 1690);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('ROYAL INVITE STUDIO · SK', 540, 1755);

  const link = document.createElement('a');
  link.download = `${opts.headline.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'invite'}-story.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  link.remove();
}
