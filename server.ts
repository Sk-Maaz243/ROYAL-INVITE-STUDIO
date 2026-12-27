import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GEMINI_TTS_MODEL,
  extractInteractionText,
  extractJsonObject,
  GEMINI_MISSING_KEY_MESSAGE,
  getGeminiAudioClient,
  getGeminiClient,
  isGeminiConfigured,
  withGeminiRetry,
} from './server/geminiClient.ts';
import {
  deriveOrderStatuses,
  EXCEL_WORKBOOK_FILENAME,
  isSubmittedOrder,
  readPermanentExcelBuffer,
  syncPermanentExcelWorkbook,
  upsertOrderInExcel,
} from './server/excelManager.ts';
import {
  CREATOR_AUTHOR,
  CREATOR_LINK_TAG,
  CREATOR_SIGNATURE,
  DEMO_INVITE,
  formatDesignLabel,
  getCategoryMeta,
  HINDU_DEMO_INVITE,
  OWNER_GPAY_QR_IMAGE,
  OWNER_UPI_NAME,
  resolveThemeKey,
  STUDIO_WHATSAPP_NUMBER,
  THEMES,
  type InviteData,
  type LangCode,
  type PaymentOrderRecord,
  type ProgrammeStyle,
  type RitualIconKey,
  type StoredInvite,
  type TraditionType,
  type WeddingEvent,
} from './src/types/invite.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const INVITES_FILE = path.join(DATA_DIR, 'invitations.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const PROFILES_FILE = path.join(DATA_DIR, 'profiles.json');
const NOTIFICATIONS_FILE = path.join(DATA_DIR, 'notifications.json');
const CHATS_FILE = path.join(DATA_DIR, 'chats.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const PHOTOS_DIR = path.join(UPLOADS_DIR, 'photos');
const AUDIO_DIR = path.join(UPLOADS_DIR, 'audio');
const SCREENSHOTS_DIR = path.join(UPLOADS_DIR, 'screenshots');
const CHAT_IMAGES_DIR = path.join(UPLOADS_DIR, 'chat_images');
const SUPPORT_IMAGES_DIR = path.join(UPLOADS_DIR, 'support_images');
const SCREENSHOT_OWNERS_FILE = path.join(DATA_DIR, 'screenshot_owners.json');
const CHAT_IMAGE_META_FILE = path.join(DATA_DIR, 'chat_image_meta.json');
const SUPPORT_IMAGE_META_FILE = path.join(DATA_DIR, 'support_image_meta.json');
const OWNER_EMAIL = 'smaiagent243@gmail.com';
const FIREBASE_PROJECT_ID = 'pro-edition-zdx1j';

const PRICE_INR = 499;
const PRICE_PAISE = 49900;
const SESSION_TTL_SEC = 12 * 60 * 60;
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface AdminRecord {
  salt: string;
  passcodeHash: string;
  claimedAt: string;
}

const VALID_PROGRAMME_STYLES: ProgrammeStyle[] = [
  'timeline',
  'carousel',
  'booklet',
  'arch-chart',
];

const VALID_RITUALS: RitualIconKey[] = [
  'haldi',
  'mehendi',
  'sangeet',
  'vivah',
  'nikah',
  'walima',
  'reception',
  'anand',
  'generic',
];

const STRING_FIELDS: (keyof Omit<
  InviteData,
  'events' | 'theme' | 'tradition' | 'programmeStyle' | 'languages'
>)[] = [
  'bride',
  'groom',
  'bride_of',
  'bride_tag',
  'groom_of',
  'groom_tag',
  'date',
  'time',
  'venue',
  'address',
  'maps',
  'host',
  'message',
  'whatsapp',
  'music',
  'musicLabel',
  'photo',
  'customBackgroundUrl',
  'dress_women',
  'dress_men',
  'transport',
  'accommodation',
  'gifts',
  'bride_ur',
  'groom_ur',
  'bride_of_ur',
  'bride_tag_ur',
  'groom_of_ur',
  'groom_tag_ur',
  'host_ur',
  'venue_ur',
  'address_ur',
  'message_ur',
  'dress_women_ur',
  'dress_men_ur',
  'transport_ur',
  'accommodation_ur',
  'gifts_ur',
  'bride_hi',
  'groom_hi',
  'bride_of_hi',
  'bride_tag_hi',
  'groom_of_hi',
  'groom_tag_hi',
  'host_hi',
  'venue_hi',
  'address_hi',
  'message_hi',
  'dress_women_hi',
  'dress_men_hi',
  'transport_hi',
  'accommodation_hi',
  'gifts_hi',
];

function cleanStr(value: unknown, max = 250): string {
  if (value === null || value === undefined) return '';
  return String(value).trim().slice(0, max);
}

function isSafeMediaUrl(url: string): boolean {
  if (!url) return false;
  return /^(https:\/\/|\/assets\/|\/src\/assets\/|\/api\/media\/|\/api\/payments\/screenshots\/)/i.test(
    url,
  );
}

function normaliseInvite(raw: unknown): InviteData {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid invitation payload.');
  }
  const input = raw as Record<string, unknown>;
  const theme = resolveThemeKey(cleanStr(input.theme, 40));
  const themeMeta = THEMES[theme];
  const traditionRaw = cleanStr(input.tradition, 16);
  const tradition: TraditionType =
    traditionRaw === 'hindu' || traditionRaw === 'nikah'
      ? traditionRaw
      : themeMeta.tradition;

  const progRaw = cleanStr(input.programmeStyle, 24) as ProgrammeStyle;
  const programmeStyle: ProgrammeStyle = VALID_PROGRAMME_STYLES.includes(progRaw)
    ? progRaw
    : themeMeta.programmeStyle;

  const rawLangs = Array.isArray(input.languages) ? input.languages : null;
  let languages: LangCode[] = rawLangs
    ? rawLangs
        .map((l) => cleanStr(l, 4) as LangCode)
        .filter((l): l is LangCode => l === 'en' || l === 'hi' || l === 'ur')
    : [];
  if (languages.length === 0) {
    languages = tradition === 'hindu' ? ['en', 'hi'] : ['en', 'ur'];
  }
  languages = Array.from(new Set(languages));

  const fallbackSource = tradition === 'hindu' ? HINDU_DEMO_INVITE : DEMO_INVITE;

  const rawBgMode = cleanStr(input.backgroundMode, 16);
  const rawMusicMode = cleanStr(input.musicMode, 16);
  const rawCat = cleanStr(input.eventCategory, 32);
  const rawGreeting = cleanStr(input.greetingStyle, 16);

  const result: Record<string, unknown> = {
    theme,
    tradition,
    programmeStyle,
    languages,
    ...(rawGreeting === 'universal' ||
    rawGreeting === 'arabic' ||
    rawGreeting === 'sanskrit'
      ? { greetingStyle: rawGreeting }
      : {}),
    ...(rawCat ? { eventCategory: rawCat } : {}),
    ...(rawBgMode === 'custom' || rawBgMode === 'demo'
      ? { backgroundMode: rawBgMode }
      : {}),
    ...(rawMusicMode === 'demo' ||
    rawMusicMode === 'library' ||
    rawMusicMode === 'upload' ||
    rawMusicMode === 'custom' ||
    rawMusicMode === 'off'
      ? { musicMode: rawMusicMode }
      : {}),
  };

  for (const field of STRING_FIELDS) {
    const limit =
      field === 'message' || field === 'message_ur' || field === 'message_hi'
        ? 500
        : field === 'customBackgroundUrl' || field === 'music'
          ? 320
          : 250;
    const rawVal =
      input[field] !== undefined ? input[field] : fallbackSource[field];
    let val = cleanStr(rawVal, limit);
    if (
      field === 'maps' ||
      field === 'music' ||
      field === 'photo' ||
      field === 'customBackgroundUrl'
    ) {
      if (val && !isSafeMediaUrl(val)) {
        val = '';
      }
    }
    result[field] = val;
  }

  const isWeddingCat =
    !rawCat || rawCat === 'wedding-nikah' || rawCat === 'wedding-hindu';
  if (!result.bride || !result.date || !result.venue) {
    throw new Error('Please fill Title/Bride Name, Date, and Venue.');
  }
  if (isWeddingCat && !result.groom) {
    throw new Error('Please fill Bride, Groom, Date, and Venue.');
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(result.date))) {
    throw new Error('Please enter a valid wedding date (YYYY-MM-DD).');
  }

  const rawEvents = Array.isArray(input.events) ? input.events : [];
  const events: WeddingEvent[] = [];
  for (const ev of rawEvents.slice(0, 8)) {
    if (!ev || typeof ev !== 'object') continue;
    const e = ev as Record<string, unknown>;
    const name = cleanStr(e.name, 80);
    if (!name) continue;
    const rRaw = cleanStr(e.ritual, 24) as RitualIconKey;
    const ritual = VALID_RITUALS.includes(rRaw) ? rRaw : undefined;
    events.push({
      name,
      name_ur: cleanStr(e.name_ur, 80),
      name_hi: cleanStr(e.name_hi, 80),
      date: cleanStr(e.date, 20),
      time: cleanStr(e.time, 20),
      subtitle: cleanStr(e.subtitle, 140) || undefined,
      ritual,
    });
  }

  result.events = events;

  // Preserve optional 3D Cinematic Wedding fields safely
  if (input.is3D === true) {
    result.is3D = true;
    const tradChoice = cleanStr(input.weddingTraditionChoice, 16);
    if (tradChoice === 'muslim' || tradChoice === 'hindu' || tradChoice === 'other') {
      result.weddingTraditionChoice = tradChoice;
    }
    const presetRaw = cleanStr(input.scene3DPreset, 64);
    result.scene3DPreset = VALID_3D_PRESETS.has(presetRaw)
      ? presetRaw
      : 'grand-courtyard-arch';
    result.welcomeTitle = cleanStr(input.welcomeTitle, 140);
    result.weddingStory = cleanStr(input.weddingStory, 800);
    result.familyMessage = cleanStr(input.familyMessage, 600);
    result.closingMessage = cleanStr(input.closingMessage, 400);

    if (Array.isArray(input.venuePhotos)) {
      const safePhotos: { id: string; label: string; url: string; name?: string }[] = [];
      for (const p of input.venuePhotos.slice(0, 8)) {
        if (!p || typeof p !== 'object') continue;
        const po = p as Record<string, unknown>;
        const url = cleanStr(po.url, 320);
        if (!url || !isSafeMediaUrl(url)) continue;
        const lbl = cleanStr(po.label, 24);
        safePhotos.push({
          id: cleanStr(po.id, 40) || `vp_${safePhotos.length + 1}`,
          label: VALID_VENUE_PHOTO_LABELS.has(lbl) ? lbl : 'hall',
          url,
          name: cleanStr(po.name, 120) || undefined,
        });
      }
      result.venuePhotos = safePhotos;
    }

    if (input.aiPhotoAnalysis && typeof input.aiPhotoAnalysis === 'object') {
      const a = input.aiPhotoAnalysis as Record<string, unknown>;
      result.aiPhotoAnalysis = {
        buildingStructure: cleanStr(a.buildingStructure, 280),
        entranceDesign: cleanStr(a.entranceDesign, 280),
        dominantColors: Array.isArray(a.dominantColors)
          ? a.dominantColors.map((c) => cleanStr(c, 40)).filter(Boolean).slice(0, 6)
          : [],
        decorationStyle: cleanStr(a.decorationStyle, 280),
        lightingMood: cleanStr(a.lightingMood, 220),
        surroundingEnvironment: cleanStr(a.surroundingEnvironment, 280),
        sceneRecommendation: cleanStr(a.sceneRecommendation, 320),
        analyzedAt: cleanStr(a.analyzedAt, 40) || new Date().toISOString(),
      };
    }
  }

  return result as unknown as InviteData;
}
function getPublicOrigin(req: Request): string {
  const envUrl = cleanStr(process.env.APP_URL, 240);
  const host = cleanStr(req.get('x-forwarded-host') || req.get('host'), 180);
  const protoHeader = cleanStr(req.get('x-forwarded-proto'), 20).split(',')[0].trim();
  const proto = protoHeader === 'https' || protoHeader === 'http' ? protoHeader : req.protocol || 'http';
  if (host && !/localhost|127\.0\.0\.1/i.test(host)) {
    return `${proto}://${host}`;
  }
  if (envUrl && /^https?:\/\//i.test(envUrl) && !/MY_APP_URL/i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  return host ? `${proto}://${host}` : 'http://localhost:3000';
}

const VALID_3D_PRESETS = new Set([
  'grand-courtyard-arch',
  'crescent-starlight-pavilion',
  'pearl-marble-terrace',
  'lantern-garden-sanctuary',
  'royal-emerald-darbar',
  'carved-sandstone-spire',
  'lotus-pillar-mandap',
  'heritage-palace-gateway',
  'sacred-riverfront-courtyard',
  'crystal-garden-estate',
]);

const VALID_VENUE_PHOTO_LABELS = new Set([
  'home',
  'entrance',
  'mandap',
  'masjid',
  'temple',
  'hall',
  'stage',
  'garden',
]);

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const text = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

const writeQueues = new Map<string, Promise<void>>();

async function writeJsonFile(filePath: string, payload: unknown): Promise<void> {
  const prev = writeQueues.get(filePath) || Promise.resolve();
  const next = prev.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpFile = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(payload, null, 2), 'utf8');
    await fs.rename(tmpFile, filePath);
  });
  writeQueues.set(
    filePath,
    next.catch(() => undefined),
  );
  return next;
}

async function readStore(): Promise<Record<string, StoredInvite>> {
  return readJsonFile<Record<string, StoredInvite>>(INVITES_FILE, {});
}

async function writeStore(store: Record<string, StoredInvite>): Promise<void> {
  return writeJsonFile(INVITES_FILE, store);
}

async function readOrders(): Promise<Record<string, PaymentOrderRecord>> {
  return readJsonFile<Record<string, PaymentOrderRecord>>(ORDERS_FILE, {});
}

async function writeOrders(
  orders: Record<string, PaymentOrderRecord>,
): Promise<void> {
  return writeJsonFile(ORDERS_FILE, orders);
}

interface StoredCustomerProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  phoneVerified?: boolean;
  photoURL?: string;
  updatedAt: string;
}

interface StoredNotification {
  id: string;
  ownerUid: string;
  orderId: string;
  type:
    | 'order_received'
    | 'payment_confirmed'
    | 'payment_rejected'
    | 'profile_updated'
    | 'chat_message';
  title: string;
  message: string;
  guestUrl?: string;
  editUrl?: string;
  read: boolean;
  createdAt: string;
}

interface StoredChatMessage {
  id: string;
  chatId: string;
  senderUid: string;
  senderRole: 'customer' | 'owner';
  senderName: string;
  text: string;
  attachmentUrl?: string;
  createdAt: string;
}

async function readProfiles(): Promise<Record<string, StoredCustomerProfile>> {
  return readJsonFile<Record<string, StoredCustomerProfile>>(PROFILES_FILE, {});
}

async function writeProfiles(
  profiles: Record<string, StoredCustomerProfile>,
): Promise<void> {
  return writeJsonFile(PROFILES_FILE, profiles);
}

async function readNotifications(): Promise<Record<string, StoredNotification[]>> {
  return readJsonFile<Record<string, StoredNotification[]>>(NOTIFICATIONS_FILE, {});
}

async function pushCustomerNotification(
  ownerUid: string,
  entry: Omit<StoredNotification, 'ownerUid' | 'read' | 'createdAt'>,
): Promise<void> {
  if (!ownerUid) return;
  const all = await readNotifications();
  const list = Array.isArray(all[ownerUid]) ? all[ownerUid] : [];
  // Deduplicate strictly by notification id
  if (list.some((n) => n.id === entry.id)) return;
  list.unshift({
    ...entry,
    ownerUid,
    read: false,
    createdAt: new Date().toISOString(),
  });
  all[ownerUid] = list.slice(0, 100);
  await writeJsonFile(NOTIFICATIONS_FILE, all);
}

async function readChats(): Promise<Record<string, StoredChatMessage[]>> {
  return readJsonFile<Record<string, StoredChatMessage[]>>(CHATS_FILE, {});
}

async function writeChats(
  chats: Record<string, StoredChatMessage[]>,
): Promise<void> {
  return writeJsonFile(CHATS_FILE, chats);
}

let utrSubmitLock: Promise<unknown> = Promise.resolve();

async function trySyncOrderToExcel(
  order: PaymentOrderRecord,
  orders: Record<string, PaymentOrderRecord>,
  origin: string,
): Promise<{ synced: boolean; error?: string }> {
  try {
    await upsertOrderInExcel(DATA_DIR, order, orders, origin);
    order.excelSyncStatus = 'synced';
    delete order.excelSyncError;
    return { synced: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Excel write failed';
    console.error('[Excel Sync Error]', msg);
    order.excelSyncStatus = 'failed';
    order.excelSyncError = msg.slice(0, 200);
    return { synced: false, error: order.excelSyncError };
  }
}

async function readAdminRecord(): Promise<AdminRecord | null> {
  try {
    const text = await fs.readFile(ADMIN_FILE, 'utf8');
    const parsed = JSON.parse(text) as AdminRecord;
    if (parsed && parsed.salt && parsed.passcodeHash) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function signSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = Buffer.from(
    JSON.stringify({ role: 'owner', exp, nonce }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqual(expectedSig, sig)) return false;
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as { role?: string; exp?: number };
    if (parsed.role !== 'owner') return false;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

let cachedCerts: { map: Record<string, string>; expiresAt: number } | null = null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && cachedCerts.expiresAt > now) {
    return cachedCerts.map;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
  );
  if (!resp.ok) {
    throw new Error('Unable to fetch Firebase public keys.');
  }
  const map = (await resp.json()) as Record<string, string>;
  const maxAgeMatch = /max-age=(\d+)/i.exec(resp.headers.get('cache-control') || '');
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  cachedCerts = { map, expiresAt: now + Math.max(60_000, ttlMs) };
  return map;
}

async function verifyFirebaseIdToken(
  token: string,
): Promise<VerifiedFirebaseUser | null> {
  if (!token || token.split('.').length !== 3) return null;
  try {
    const [headerB64, payloadB64, sigB64] = token.split('.');
    const header = JSON.parse(
      Buffer.from(headerB64, 'base64url').toString('utf8'),
    ) as { alg?: string; kid?: string };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const certs = await getGooglePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const sigBuf = Buffer.from(sigB64, 'base64url');
    if (!verifier.verify(cert, sigBuf)) return null;

    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`)
      return null;
    if (!payload.sub || !payload.email) return null;
    if (!payload.exp || payload.exp < nowSec) return null;
    if (payload.iat && payload.iat > nowSec + 300) return null;

    return {
      uid: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: payload.email_verified === true,
      name: payload.name,
      picture: payload.picture,
    };
  } catch {
    return null;
  }
}

async function getRequestBearer(req: Request): Promise<string> {
  const auth = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(auth.trim());
  return match?.[1] || '';
}

async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = await getRequestBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  if (verifySessionToken(token)) {
    next();
    return;
  }
  const fbUser = await verifyFirebaseIdToken(token);
  if (fbUser && fbUser.emailVerified && fbUser.email === OWNER_EMAIL) {
    next();
    return;
  }
  res.status(401).json({ error: 'Owner authentication required.' });
}

function safeFilePath(baseDir: string, rawFilename: string): string | null {
  if (!/^[a-f0-9]{16,64}\.(jpg|jpeg|png|webp|mp3|m4a|wav|ogg)$/i.test(rawFilename)) {
    return null;
  }
  const resolved = path.resolve(baseDir, rawFilename);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  return resolved;
}

function parseDataUrlUpload(
  raw: unknown,
  allowedMimes: Record<string, string>,
  maxBytes: number,
): { buffer: Buffer; ext: string; mime: string } {
  const dataUrl = typeof raw === 'string' ? raw.trim() : '';
  const match = /^data:([a-z0-9/+\-.]+);base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl,
  );
  if (!match) {
    throw new Error('Invalid file format.');
  }
  const mime = match[1].toLowerCase();
  const ext = allowedMimes[mime];
  if (!ext) {
    throw new Error('Unsupported file type.');
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    throw new Error(
      `File size exceeds limit (${Math.round(maxBytes / 1024 / 1024)}MB max).`,
    );
  }
  if (!hasValidMagicBytes(buffer, ext)) {
    throw new Error('File content does not match the declared media type.');
  }
  return { buffer, ext, mime };
}

function hasValidMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === 'png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (ext === 'webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (ext === 'mp3') {
    const id3 = buf.subarray(0, 3).toString('ascii') === 'ID3';
    const frameSync =
      buf[0] === 0xff && (buf[1] === 0xfb || buf[1] === 0xf3 || buf[1] === 0xf2);
    return id3 || frameSync;
  }
  if (ext === 'wav') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WAVE'
    );
  }
  if (ext === 'ogg') {
    return buf.subarray(0, 4).toString('ascii') === 'OggS';
  }
  if (ext === 'm4a') {
    return buf.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  return false;
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      cleanStr(req.ip || req.socket.remoteAddress || 'unknown', 80) || 'unknown';
    const now = Date.now();
    let entry = buckets.get(ip);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(ip, entry);
      if (buckets.size > 5000) {
        for (const [k, v] of buckets) {
          if (now > v.resetAt) buckets.delete(k);
        }
      }
    }
    entry.count += 1;
    if (entry.count > maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a minute and try again.',
      });
      return;
    }
    next();
  };
}

const STUDIO_GUIDE_SYSTEM_INSTRUCTION = `
You are "AI Chat" — the friendly, natural chat assistant for Royal Invite Studio (created by SK).

LANGUAGE RULE:
Always reply in the exact same language and script the user uses:
- Hinglish / Roman Urdu -> friendly Hinglish / Roman Urdu
- Hindi (Devanagari) -> natural Hindi
- Urdu script -> natural Urdu
- English -> natural English

CHAT STYLE RULES (VERY IMPORTANT):
- Reply like a real, helpful friend chatting on WhatsApp — warm, crisp, easy to scan.
- Keep replies SHORT (usually 2 to 5 short lines). Only give longer steps if the user specifically asks for full steps.
- NEVER use markdown symbols like **, *, #, backticks, or walls of text. Write plain, clean text with simple line breaks or numbered lines like "1)", "2)", "3)" only when listing steps.
- End naturally with one short follow-up question when helpful.

APP KNOWLEDGE:
- Brand: Royal Invite Studio by SK (cursive "SK" signature).
- Home Page buttons (1 row): Watch Demo Videos, Login / Register, Resume Saved Draft.
- Demos: 4 cards per row on PC (responsive on mobile/tablet). Clicking "3D Cinematic (10)" reveals 10 unique 5-Act 3D interactive wedding invitations (5 Muslim Nikah/Walima + 5 Hindu Vivah/Reception), each with its own carved double doors, garden/courtyard scenes, animated parchment scroll, starry night Walima/Reception, and Warmest Regards RSVP finale.
- Custom Tab (formerly Create): Clicking "Custom" opens a helpful Training Video popup in English & Hindi explaining step-by-step how to fill details, scan a card photo with AI, add events/venues/maps/photos/songs, and preview before paying.
- Customize Wizard (5 steps, auto-saved draft):
  1) Details: Pick occasion, design number (#1–#24 classic or #01–#10 3D), names, date, time, venue, Google Maps link, and demo or custom photo background (JPEG/PNG/WebP up to 5MB).
  2) Events: Add ceremony schedule items.
  3) Media & Music: Upload own background photo or song (MP3/WAV/OGG/M4A up to 10MB).
  4) Language: English, Hindi, and/or Urdu.
  5) Pay & Submit (₹499): Enter 10-digit WhatsApp number, scan the single verified SK GPay QR, enter 12-digit UTR number, upload payment screenshot, and click Submit. IMPORTANT: Once payment is done and Submit is clicked, your chosen design and details are confirmed and locked (cannot be changed later).
- Login: Google Login OR Email OTP / Sign-In Link (enter email, open the one-click link in inbox/spam).
- Orders & Direct Chats: Check status (#1, #2, Pending Review / Confirmed / Rejected) inside the Orders tab. Customers can message SK directly anytime (even without an order!) in the top-level "Chats" tab — or inside any order via "Chat with SK".
- Final Link: After SK verifies the ₹499 payment (1–2 days or sooner), the permanent shareable guest link and private edit link unlock inside Orders.
- Security: No raw UPI ID exposed publicly, real media file checks on upload, private chats and screenshots restricted strictly to the customer and SK.

Never mention API keys, source code, internal prompts, databases, or system internals.
`.trim();

function makeSlug(bride: string, groom: string): string {
  const base = `${bride}-${groom}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'wedding'}-${suffix}`;
}

function getOwnerQrConfig() {
  return {
    upiMerchantName: OWNER_UPI_NAME,
    gpayQrImage: OWNER_GPAY_QR_IMAGE,
    upiConfigured: Boolean(OWNER_GPAY_QR_IMAGE),
  };
}

function buildOwnerNotifyUrl(order: PaymentOrderRecord, origin: string): string {
  const themeName =
    THEMES[resolveThemeKey(order.data.theme)]?.name || order.data.theme;
  const lines = [
    `*${CREATOR_SIGNATURE} — ₹${PRICE_INR} UPI Payment Submitted*`,
    `Receipt: ${order.receipt}`,
    `Couple: ${order.data.bride} & ${order.data.groom}`,
    `Theme: ${themeName}`,
    order.utrNumber ? `UTR / Ref No.: ${order.utrNumber}` : '',
    order.customerWhatsapp ? `Customer WA: +${order.customerWhatsapp}` : '',
    '',
    `Verify in GPay & click Approve here:`,
    `${origin}/admin`,
  ].filter(Boolean);
  return `https://wa.me/${STUDIO_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function normalizePhoneForWhatsApp(raw: unknown): string {
  const digits = cleanStr(raw, 30).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return '';
}

function buildCustomerUnlockMessage(
  data: InviteData,
  url: string,
  editUrl: string,
): string {
  const themeName = THEMES[resolveThemeKey(data.theme)]?.name || data.theme;
  return [
    `*${CREATOR_SIGNATURE} · ${CREATOR_AUTHOR}*`,
    `Your ₹${PRICE_INR} Lifetime Wedding Invitation is unlocked and live!`,
    '',
    `*Couple:* ${data.bride} & ${data.groom}`,
    `*Theme:* ${themeName}`,
    '',
    `*Guest Invitation Link (Share on WhatsApp):*`,
    url,
    '',
    `*Private Edit Link (Keep Secret):*`,
    editUrl,
  ].join('\n');
}

function buildWhatsAppSelfShareUrl(
  phone: string,
  data: InviteData,
  url: string,
  editUrl: string,
): string {
  const text = buildCustomerUnlockMessage(data, url, editUrl);
  return phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}



let fulfillLock: Promise<unknown> = Promise.resolve();

async function fulfillPaidOrder(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  origin: string,
) {
  const run = fulfillLock.then(async () => {
    const orders = await readOrders();
    const order = orders[razorpayOrderId];
    if (!order) {
      throw new Error('Order not found.');
    }

    const store = await readStore();
    if (order.status === 'paid' && order.slug && store[order.slug]) {
      const existing = store[order.slug];
      const existingUrl = `${origin}/invite/${existing.slug}?by=${CREATOR_LINK_TAG}`;
      const existingEditUrl = `${origin}/edit/${existing.slug}?key=${existing.editKey}`;
      return {
        paid: true,
        slug: existing.slug,
        url: existingUrl,
        editUrl: existingEditUrl,
        editKey: existing.editKey,
        priceInr: PRICE_INR,
        neverExpires: true as const,
        createdBy: existing.createdBy || CREATOR_SIGNATURE,
        customerWhatsapp: order.customerWhatsapp || '',
        whatsappAutoSent: Boolean(order.whatsappAutoSent),
        whatsappSelfShareUrl: buildWhatsAppSelfShareUrl(
          order.customerWhatsapp || '',
          existing.data,
          existingUrl,
          existingEditUrl,
        ),
      };
    }

    let slug = makeSlug(order.data.bride, order.data.groom);
    while (store[slug]) {
      slug = makeSlug(order.data.bride, order.data.groom);
    }
    const editKey = crypto.randomBytes(16).toString('hex');
    const now = new Date().toISOString();

    const record: StoredInvite = {
      slug,
      editKey,
      plan: 'lifetime-900',
      priceInr: PRICE_INR,
      neverExpires: true,
      createdBy: CREATOR_SIGNATURE,
      createdAt: now,
      updatedAt: now,
      paymentOrderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      data: order.data,
    };

    store[slug] = record;
    await writeStore(store);

    const inviteUrl = `${origin}/invite/${slug}?by=${CREATOR_LINK_TAG}`;
    const editUrl = `${origin}/edit/${slug}?key=${editKey}`;
    const customerWhatsapp = order.customerWhatsapp || '';
    const whatsappAutoSent = false;

    order.status = 'paid';
    order.paymentStatus = 'Approved';
    order.orderStatus = 'Invitation Generated';
    order.invitationStatus = 'Generated';
    order.tokenStatus = 'consumed';
    order.razorpayPaymentId = razorpayPaymentId;
    order.slug = slug;
    order.editKey = editKey;
    order.paidAt = now;
    order.approvedAt = now;
    order.updatedAt = now;
    order.whatsappAutoSent = whatsappAutoSent;
    orders[razorpayOrderId] = order;

    await trySyncOrderToExcel(order, orders, origin);
    await writeOrders(orders);

    if (order.ownerUid) {
      await pushCustomerNotification(order.ownerUid, {
        id: `approved_${order.razorpayOrderId}`,
        orderId: order.razorpayOrderId,
        type: 'payment_confirmed',
        title: `Payment Approved — ${order.data.bride}${order.data.groom ? ` · ${order.data.groom}` : ''}`,
        message:
          'Aapka ₹499 payment approve ho gaya hai! Permanent invitation link aur private edit link ab unlock ho gaye hain.',
        guestUrl: inviteUrl,
        editUrl,
      });
    }

    return {
      paid: true,
      slug,
      url: inviteUrl,
      editUrl,
      editKey,
      priceInr: PRICE_INR,
      neverExpires: true as const,
      createdBy: CREATOR_SIGNATURE,
      customerWhatsapp,
      whatsappAutoSent,
      whatsappSelfShareUrl: buildWhatsAppSelfShareUrl(
        customerWhatsapp,
        order.data,
        inviteUrl,
        editUrl,
      ),
    };
  });

  fulfillLock = run.catch(() => undefined);
  return run;
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers (omit X-Frame-Options so iframe preview works cleanly)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  const adminAuthLimiter = createRateLimiter(12, 60 * 1000);
  const assistantLimiter = createRateLimiter(20, 60 * 1000);
  const aiLimiter = createRateLimiter(20, 60 * 1000);
  const uploadLimiter = createRateLimiter(20, 60 * 1000);
  const checkoutLimiter = createRateLimiter(15, 60 * 1000);

  // Fixed SK Google Pay QR mode — no external payment webhook needed

  // Dedicated high-limit JSON parser for safe base64 media uploads & AI card scanning
  app.use('/api/uploads', uploadLimiter, express.json({ limit: '16mb' }));
  app.use('/api/ai', aiLimiter, express.json({ limit: '12mb' }));
  app.use('/api/checkout', checkoutLimiter);
  app.use('/api/assistant', assistantLimiter);
  app.use('/api/admin/login', adminAuthLimiter);
  app.use('/api/admin/claim', adminAuthLimiter);
  app.use(express.json({ limit: '512kb' }));

  const IMAGE_MIMES: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const AUDIO_MIMES: Record<string, string> = {
    'audio/mpeg': 'mp3',
    'audio/mp3': 'mp3',
    'audio/mp4': 'm4a',
    'audio/x-m4a': 'm4a',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'audio/ogg': 'ogg',
  };

  app.post('/api/uploads/photo', async (req, res) => {
    try {
      const parsed = parseDataUrlUpload(
        (req.body as { dataUrl?: string })?.dataUrl,
        IMAGE_MIMES,
        5 * 1024 * 1024,
      );
      await fs.mkdir(PHOTOS_DIR, { recursive: true });
      const filename = `${crypto.randomBytes(16).toString('hex')}.${parsed.ext}`;
      const target = path.join(PHOTOS_DIR, filename);
      await fs.writeFile(target, parsed.buffer);
      res.json({ url: `/api/media/photo/${filename}`, filename });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to upload photo.',
      });
    }
  });

  app.post('/api/uploads/audio', async (req, res) => {
    try {
      const parsed = parseDataUrlUpload(
        (req.body as { dataUrl?: string })?.dataUrl,
        AUDIO_MIMES,
        10 * 1024 * 1024,
      );
      await fs.mkdir(AUDIO_DIR, { recursive: true });
      const filename = `${crypto.randomBytes(16).toString('hex')}.${parsed.ext}`;
      const target = path.join(AUDIO_DIR, filename);
      await fs.writeFile(target, parsed.buffer);
      res.json({ url: `/api/media/audio/${filename}`, filename });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to upload audio.',
      });
    }
  });

  app.post('/api/uploads/screenshot', async (req, res) => {
    try {
      const token = await getRequestBearer(req);
      const fbUser = await verifyFirebaseIdToken(token);
      if (!fbUser || !fbUser.emailVerified) {
        res.status(401).json({ error: 'Please sign in first to upload your payment screenshot.' });
        return;
      }
      const body = (req.body || {}) as {
        dataUrl?: string;
        fileName?: string;
        orderId?: string;
        orderToken?: string;
      };
      const parsed = parseDataUrlUpload(
        body.dataUrl,
        IMAGE_MIMES,
        5 * 1024 * 1024,
      );
      await fs.mkdir(SCREENSHOTS_DIR, { recursive: true });
      const filename = `${crypto.randomBytes(16).toString('hex')}.${parsed.ext}`;
      const target = path.join(SCREENSHOTS_DIR, filename);
      await fs.writeFile(target, parsed.buffer);
      const screenshotUrl = `/api/payments/screenshots/${filename}`;
      const originalName = cleanStr(body.fileName, 120);

      // Record uploader ownership so draft previews remain accessible across reloads before final submit
      const ownersMap = await readJsonFile<Record<string, string>>(SCREENSHOT_OWNERS_FILE, {});
      ownersMap[filename] = fbUser.uid;
      await writeJsonFile(SCREENSHOT_OWNERS_FILE, ownersMap);

      // If linked to an active draft order, persist screenshot metadata on the draft (never marks submitted!)
      const draftOrderId = cleanStr(body.orderId, 80);
      const draftOrderToken = cleanStr(body.orderToken, 128);
      if (draftOrderId && draftOrderToken) {
        const orders = await readOrders();
        const draftOrder = orders[draftOrderId];
        if (
          draftOrder &&
          safeEqual(draftOrder.orderToken, draftOrderToken) &&
          draftOrder.status === 'pending' &&
          !draftOrder.submitted
        ) {
          draftOrder.ownerUid = fbUser.uid;
          draftOrder.ownerEmail = fbUser.email;
          draftOrder.screenshotUrl = screenshotUrl;
          draftOrder.screenshotName = originalName;
          draftOrder.updatedAt = new Date().toISOString();
          orders[draftOrderId] = draftOrder;
          await writeOrders(orders);
        }
      }

      res.json({
        url: screenshotUrl,
        filename,
        originalName,
      });
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error ? err.message : 'Unable to upload screenshot.',
      });
    }
  });

  // Private Order Chat Image Upload (strictly JPG/PNG/WebP max 5MB, verified user only)
  app.post('/api/uploads/chat-image', async (req, res) => {
    try {
      const token = await getRequestBearer(req);
      const fbUser = await verifyFirebaseIdToken(token);
      const isPasscodeAdmin = token && verifySessionToken(token);
      const isOwnerAdmin = Boolean(
        fbUser && fbUser.emailVerified && fbUser.email === OWNER_EMAIL,
      );
      if (!isPasscodeAdmin && (!fbUser || !fbUser.emailVerified)) {
        res.status(401).json({ error: 'Please sign in first to attach an image.' });
        return;
      }
      const body = (req.body || {}) as {
        dataUrl?: string;
        fileName?: string;
        orderId?: string;
      };
      const orderId = cleanStr(body.orderId, 80);
      if (!orderId) {
        res.status(400).json({ error: 'Missing order reference for chat image.' });
        return;
      }
      const orders = await readOrders();
      const order = orders[orderId];
      if (!isPasscodeAdmin && !isOwnerAdmin) {
        if (!order || order.ownerUid !== fbUser!.uid) {
          res.status(403).json({ error: 'Not authorized to attach images to this order.' });
          return;
        }
      }

      const parsed = parseDataUrlUpload(body.dataUrl, IMAGE_MIMES, 5 * 1024 * 1024);
      await fs.mkdir(CHAT_IMAGES_DIR, { recursive: true });
      const filename = `${crypto.randomBytes(16).toString('hex')}.${parsed.ext}`;
      await fs.writeFile(path.join(CHAT_IMAGES_DIR, filename), parsed.buffer);

      const meta = await readJsonFile<Record<string, { orderId: string; ownerUid: string }>>(
        CHAT_IMAGE_META_FILE,
        {},
      );
      meta[filename] = {
        orderId,
        ownerUid: order?.ownerUid || fbUser?.uid || '',
      };
      await writeJsonFile(CHAT_IMAGE_META_FILE, meta);

      res.json({
        url: `/api/payments/chat-images/${filename}`,
        filename,
        originalName: cleanStr(body.fileName, 120) || 'image',
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to upload chat image.',
      });
    }
  });

  // Private Direct Support Chat Image Upload (strictly JPG/PNG/WebP max 5MB, verified user only)
  app.post('/api/uploads/support-image', async (req, res) => {
    try {
      const token = await getRequestBearer(req);
      const fbUser = await verifyFirebaseIdToken(token);
      const isPasscodeAdmin = token && verifySessionToken(token);
      const isOwnerAdmin = Boolean(
        fbUser && fbUser.emailVerified && fbUser.email === OWNER_EMAIL,
      );
      if (!isPasscodeAdmin && (!fbUser || !fbUser.emailVerified)) {
        res.status(401).json({ error: 'Please sign in first to attach an image.' });
        return;
      }
      const body = (req.body || {}) as {
        dataUrl?: string;
        fileName?: string;
        customerUid?: string;
      };
      const targetCustomerUid =
        isPasscodeAdmin || isOwnerAdmin
          ? cleanStr(body.customerUid, 128)
          : fbUser!.uid;
      if (!targetCustomerUid || !/^[a-zA-Z0-9_\-]+$/.test(targetCustomerUid)) {
        res.status(400).json({ error: 'Invalid chat participant reference.' });
        return;
      }
      if (!isPasscodeAdmin && !isOwnerAdmin && body.customerUid && body.customerUid !== fbUser!.uid) {
        res.status(403).json({ error: 'Not authorized to attach images to this chat.' });
        return;
      }

      const parsed = parseDataUrlUpload(body.dataUrl, IMAGE_MIMES, 5 * 1024 * 1024);
      await fs.mkdir(SUPPORT_IMAGES_DIR, { recursive: true });
      const filename = `${crypto.randomBytes(16).toString('hex')}.${parsed.ext}`;
      await fs.writeFile(path.join(SUPPORT_IMAGES_DIR, filename), parsed.buffer);

      const meta = await readJsonFile<Record<string, { customerUid: string }>>(
        SUPPORT_IMAGE_META_FILE,
        {},
      );
      meta[filename] = { customerUid: targetCustomerUid };
      await writeJsonFile(SUPPORT_IMAGE_META_FILE, meta);

      res.json({
        url: `/api/payments/support-images/${filename}`,
        filename,
        originalName: cleanStr(body.fileName, 120) || 'image',
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to upload chat image.',
      });
    }
  });

  app.get('/api/media/photo/:filename', async (req, res) => {
    const resolved = safeFilePath(PHOTOS_DIR, cleanStr(req.params.filename, 100));
    if (!resolved) {
      res.status(400).send('Invalid file.');
      return;
    }
    try {
      await fs.access(resolved);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.sendFile(resolved);
    } catch {
      res.status(404).send('Not found.');
    }
  });

  app.get('/api/media/audio/:filename', async (req, res) => {
    const resolved = safeFilePath(AUDIO_DIR, cleanStr(req.params.filename, 100));
    if (!resolved) {
      res.status(400).send('Invalid file.');
      return;
    }
    try {
      await fs.access(resolved);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.sendFile(resolved);
    } catch {
      res.status(404).send('Not found.');
    }
  });

  app.get('/api/payments/screenshots/:filename', async (req, res) => {
    const filename = cleanStr(req.params.filename, 100);
    const resolved = safeFilePath(SCREENSHOTS_DIR, filename);
    if (!resolved) {
      res.status(400).json({ error: 'Invalid screenshot path.' });
      return;
    }
    const token = await getRequestBearer(req);
    const isPasscodeAdmin = token && verifySessionToken(token);
    const fbUser = !isPasscodeAdmin && token ? await verifyFirebaseIdToken(token) : null;
    const isOwnerAdmin = Boolean(
      fbUser && fbUser.emailVerified && fbUser.email === OWNER_EMAIL,
    );

    if (!isPasscodeAdmin && !isOwnerAdmin) {
      if (!fbUser || !fbUser.emailVerified) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const orders = await readOrders();
      const targetUrl = `/api/payments/screenshots/${filename}`;
      const matchedOrder = Object.values(orders).find(
        (o) => o.screenshotUrl === targetUrl && o.ownerUid === fbUser.uid,
      );
      const ownersMap = await readJsonFile<Record<string, string>>(SCREENSHOT_OWNERS_FILE, {});
      const isUploaderOwner = ownersMap[filename] === fbUser.uid;
      if (!matchedOrder && !isUploaderOwner) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
    }

    try {
      await fs.access(resolved);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.sendFile(resolved);
    } catch {
      res.status(404).json({ error: 'Screenshot not found.' });
    }
  });

  // Private Order Chat Image serving (strictly order customer or verified owner)
  app.get('/api/payments/chat-images/:filename', async (req, res) => {
    const filename = cleanStr(req.params.filename, 100);
    const resolved = safeFilePath(CHAT_IMAGES_DIR, filename);
    if (!resolved) {
      res.status(400).json({ error: 'Invalid image path.' });
      return;
    }
    const token = await getRequestBearer(req);
    const isPasscodeAdmin = token && verifySessionToken(token);
    const fbUser = !isPasscodeAdmin && token ? await verifyFirebaseIdToken(token) : null;
    const isOwnerAdmin = Boolean(
      fbUser && fbUser.emailVerified && fbUser.email === OWNER_EMAIL,
    );

    if (!isPasscodeAdmin && !isOwnerAdmin) {
      if (!fbUser || !fbUser.emailVerified) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const meta = await readJsonFile<Record<string, { orderId: string; ownerUid: string }>>(
        CHAT_IMAGE_META_FILE,
        {},
      );
      const info = meta[filename];
      if (!info || info.ownerUid !== fbUser.uid) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
    }

    try {
      await fs.access(resolved);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.sendFile(resolved);
    } catch {
      res.status(404).json({ error: 'Chat image not found.' });
    }
  });

  // Private Direct Support Chat Image serving (strictly owning customer or verified admin)
  app.get('/api/payments/support-images/:filename', async (req, res) => {
    const filename = cleanStr(req.params.filename, 100);
    const resolved = safeFilePath(SUPPORT_IMAGES_DIR, filename);
    if (!resolved) {
      res.status(400).json({ error: 'Invalid image path.' });
      return;
    }
    const token = await getRequestBearer(req);
    const isPasscodeAdmin = token && verifySessionToken(token);
    const fbUser = !isPasscodeAdmin && token ? await verifyFirebaseIdToken(token) : null;
    const isOwnerAdmin = Boolean(
      fbUser && fbUser.emailVerified && fbUser.email === OWNER_EMAIL,
    );

    if (!isPasscodeAdmin && !isOwnerAdmin) {
      if (!fbUser || !fbUser.emailVerified) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const meta = await readJsonFile<Record<string, { customerUid: string }>>(
        SUPPORT_IMAGE_META_FILE,
        {},
      );
      const info = meta[filename];
      if (!info || info.customerUid !== fbUser.uid) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
    }

    try {
      await fs.access(resolved);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.sendFile(resolved);
    } catch {
      res.status(404).json({ error: 'Chat image not found.' });
    }
  });

  // Autosave incomplete payment draft (UTR + screenshot reference) WITHOUT submitting the order
  app.post('/api/checkout/save-draft-progress', async (req, res) => {
    const body = (req.body || {}) as {
      orderId?: unknown;
      orderToken?: unknown;
      utrNumber?: unknown;
      screenshotUrl?: unknown;
      screenshotName?: unknown;
    };
    const orderId = cleanStr(body.orderId, 80);
    const orderToken = cleanStr(body.orderToken, 128);
    if (!orderId || !orderToken) {
      res.status(400).json({ error: 'Missing draft order token.' });
      return;
    }
    const orders = await readOrders();
    const order = orders[orderId];
    if (!order || !safeEqual(order.orderToken, orderToken)) {
      res.status(403).json({ error: 'Draft order not authorized.' });
      return;
    }
    if (order.submitted || order.status !== 'pending') {
      res.json({ ok: true, alreadySubmitted: true });
      return;
    }

    const token = await getRequestBearer(req);
    const fbUser = token ? await verifyFirebaseIdToken(token) : null;
    if (fbUser && fbUser.emailVerified) {
      order.ownerUid = fbUser.uid;
      order.ownerEmail = fbUser.email;
    }
    const cleanedUtr = cleanStr(body.utrNumber, 40)
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase();
    if (cleanedUtr) order.utrNumber = cleanedUtr;

    const ssUrl = cleanStr(body.screenshotUrl, 300);
    if (ssUrl.startsWith('/api/payments/screenshots/')) {
      order.screenshotUrl = ssUrl;
    }
    const ssName = cleanStr(body.screenshotName, 140);
    if (ssName) order.screenshotName = ssName;

    order.updatedAt = new Date().toISOString();
    orders[orderId] = order;
    await writeOrders(orders);
    res.json({ ok: true, orderId, savedDraft: true });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public fixed-QR payment configuration status
  app.get('/api/payments/config', async (_req, res) => {
    const { upiMerchantName, gpayQrImage } = getOwnerQrConfig();
    const envPasscode = cleanStr(process.env.ADMIN_PASSCODE, 128);
    const savedAdmin = await readAdminRecord();
    res.json({
      paymentMode: 'gpay_qr',
      upiConfigured: Boolean(gpayQrImage),
      upiMerchantName,
      gpayQrImage,
      canCheckout: Boolean(gpayQrImage),
      amountInr: PRICE_INR,
      amountPaise: PRICE_PAISE,
      currency: 'INR',
      adminConfigured: Boolean(envPasscode || savedAdmin),
    });
  });

  // Direct Payment App Launcher (GPay / PhonePe / Paytm / UPI) — targets the fixed SK Google Pay QR payee server-side only
  app.get('/api/payments/open/:app', async (req, res) => {
    const appKey = cleanStr(req.params.app, 20).toLowerCase();
    const orderId = cleanStr(req.query.orderId, 80);
    const token = cleanStr(req.query.token, 128);
    if (!orderId || !token) {
      res.status(400).send('Invalid payment link.');
      return;
    }
    const orders = await readOrders();
    const order = orders[orderId];
    if (!order || !safeEqual(order.orderToken, token)) {
      res.status(403).send('Payment session expired or unauthorized.');
      return;
    }

    const fixedQrVpa = 'mdmaaz243-1@okicici';
    const merchantName = OWNER_UPI_NAME;
    const amountStr = `${Number(order.amountInr || PRICE_INR)}.00`;
    const query = `pa=${encodeURIComponent(fixedQrVpa)}&pn=${encodeURIComponent(merchantName)}&am=${amountStr}&cu=INR&tn=${encodeURIComponent(order.receipt)}&tr=${encodeURIComponent(order.receipt)}`;

    let targetUrl = `upi://pay?${query}`;
    if (appKey === 'gpay') targetUrl = `tez://upi/pay?${query}`;
    else if (appKey === 'phonepe') targetUrl = `phonepe://pay?${query}`;
    else if (appKey === 'paytm') targetUrl = `paytmmp://pay?${query}`;
    else if (appKey !== 'upi') {
      res.status(400).send('Unsupported payment app.');
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.redirect(302, targetUrl);
  });

  // Owner Admin Auth Routes
  app.get('/api/admin/status', async (_req, res) => {
    const { upiMerchantName, gpayQrImage } = getOwnerQrConfig();
    const envPasscode = cleanStr(process.env.ADMIN_PASSCODE, 128);
    const savedAdmin = await readAdminRecord();
    res.json({
      adminConfigured: Boolean(envPasscode || savedAdmin),
      envLocked: Boolean(envPasscode),
      paymentMode: 'gpay_qr',
      upiConfigured: Boolean(gpayQrImage),
      upiMerchantName,
      gpayQrImage,
      priceInr: PRICE_INR,
    });
  });

  app.post('/api/admin/claim', async (req, res) => {
    const envPasscode = cleanStr(process.env.ADMIN_PASSCODE, 128);
    if (envPasscode) {
      res
        .status(409)
        .json({ error: 'Owner passcode is already configured in Secrets.' });
      return;
    }
    const existing = await readAdminRecord();
    if (existing) {
      res.status(409).json({ error: 'Owner passcode is already set.' });
      return;
    }
    const passcode = cleanStr((req.body as { passcode?: unknown })?.passcode, 128);
    if (passcode.length < 6) {
      res
        .status(400)
        .json({ error: 'Please choose an owner passcode of at least 6 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const passcodeHash = hashPasscode(passcode, salt);
    await writeJsonFile(ADMIN_FILE, {
      salt,
      passcodeHash,
      claimedAt: new Date().toISOString(),
    } satisfies AdminRecord);

    res.status(201).json({
      token: signSessionToken(),
      expiresInSec: SESSION_TTL_SEC,
    });
  });

  app.post('/api/admin/login', async (req, res) => {
    const passcode = cleanStr((req.body as { passcode?: unknown })?.passcode, 128);
    if (!passcode) {
      res.status(400).json({ error: 'Enter your owner passcode.' });
      return;
    }

    const envPasscode = cleanStr(process.env.ADMIN_PASSCODE, 128);
    if (envPasscode) {
      if (!safeEqual(envPasscode, passcode)) {
        res.status(401).json({ error: 'Incorrect owner passcode.' });
        return;
      }
      res.json({
        token: signSessionToken(),
        expiresInSec: SESSION_TTL_SEC,
      });
      return;
    }

    const saved = await readAdminRecord();
    if (!saved) {
      res.status(409).json({ error: 'Owner passcode not claimed yet.' });
      return;
    }
    const candidateHash = hashPasscode(passcode, saved.salt);
    if (!safeEqual(saved.passcodeHash, candidateHash)) {
      res.status(401).json({ error: 'Incorrect owner passcode.' });
      return;
    }
    res.json({
      token: signSessionToken(),
      expiresInSec: SESSION_TTL_SEC,
    });
  });

  // Protected Owner Dashboard Orders & Manual Approval
  app.get('/api/admin/orders', requireAdmin, async (req, res) => {
    const orders = await readOrders();
    const invites = await readStore();
    const origin = `${req.protocol}://${req.get('host')}`;

    // Assign stable ascending sequential order numbers (#1, #2, ...)
    const ascIds = Object.values(orders)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((o) => o.razorpayOrderId);
    const orderNumMap = new Map<string, string>();
    ascIds.forEach((id, idx) => orderNumMap.set(id, `#${idx + 1}`));

    const orderList = Object.values(orders)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => {
        const inviteUrl = o.slug
          ? `${origin}/invite/${o.slug}?by=${CREATOR_LINK_TAG}`
          : undefined;
        const editUrl =
          o.slug && o.editKey
            ? `${origin}/edit/${o.slug}?key=${o.editKey}`
            : undefined;
        const derived = deriveOrderStatuses(o);
        return {
          orderNumber: orderNumMap.get(o.razorpayOrderId) || '#1',
          designLabel: formatDesignLabel(o.data.theme),
          receipt: o.receipt,
          razorpayOrderId: o.razorpayOrderId,
          razorpayPaymentId: o.razorpayPaymentId,
          mode: o.mode,
          submitted: isSubmittedOrder(o),
          submittedAt: o.submittedAt,
          customerWhatsapp: o.customerWhatsapp,
          ownerUid: o.ownerUid,
          ownerEmail: o.ownerEmail,
          ownerName: o.ownerName,
          screenshotUrl: o.screenshotUrl,
          screenshotName: o.screenshotName,
          eventCategory: o.eventCategory || o.data.eventCategory,
          backgroundMode: o.data.backgroundMode || 'demo',
          customBackgroundUrl: o.data.customBackgroundUrl,
          musicMode: o.data.musicMode || 'demo',
          musicLabel: o.data.musicLabel,
          tokenStatus: o.tokenStatus || (o.status === 'paid' ? 'consumed' : 'pending'),
          utrNumber: o.utrNumber,
          utrReleased: Boolean(o.utrReleased),
          rejectionReason: o.rejectionReason,
          rejectedAt: o.rejectedAt,
          approvedAt: o.approvedAt,
          updatedAt: o.updatedAt || o.createdAt,
          paymentStatus: o.paymentStatus || derived.paymentStatus,
          orderStatus: o.orderStatus || derived.orderStatus,
          invitationStatus: o.invitationStatus || derived.invitationStatus,
          excelSyncStatus: o.excelSyncStatus || (isSubmittedOrder(o) ? 'pending' : undefined),
          excelSyncError: o.excelSyncError,
          whatsappAutoSent: Boolean(o.whatsappAutoSent),
          status: o.status,
          amountInr: o.amountInr,
          bride: o.data.bride,
          groom: o.data.groom,
          date: o.data.date,
          venue: o.data.venue,
          theme: o.data.theme,
          createdAt: o.createdAt,
          paidAt: o.paidAt,
          url: inviteUrl,
          editUrl,
          whatsappSendUrl:
            o.status === 'paid' && inviteUrl && editUrl
              ? buildWhatsAppSelfShareUrl(
                  o.customerWhatsapp || '',
                  o.data,
                  inviteUrl,
                  editUrl,
                )
              : undefined,
        };
      });

    const inviteList = Object.values(invites)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((inv) => {
        const linkedOrder = inv.paymentOrderId
          ? orders[inv.paymentOrderId]
          : undefined;
        const inviteUrl = `${origin}/invite/${inv.slug}?by=${CREATOR_LINK_TAG}`;
        const editUrl = `${origin}/edit/${inv.slug}?key=${inv.editKey}`;
        const customerWhatsapp = linkedOrder?.customerWhatsapp || '';
        return {
          slug: inv.slug,
          designLabel: formatDesignLabel(inv.data.theme),
          orderNumber: inv.paymentOrderId
            ? orderNumMap.get(inv.paymentOrderId)
            : undefined,
          bride: inv.data.bride,
          groom: inv.data.groom,
          date: inv.data.date,
          theme: inv.data.theme,
          priceInr: inv.priceInr,
          paymentOrderId: inv.paymentOrderId,
          paymentId: inv.paymentId,
          customerWhatsapp,
          createdAt: inv.createdAt,
          url: inviteUrl,
          editUrl,
          whatsappSendUrl: buildWhatsAppSelfShareUrl(
            customerWhatsapp,
            inv.data,
            inviteUrl,
            editUrl,
          ),
        };
      });

    const submittedOrdersList = orderList.filter((o) => o.submitted);
    const totalDrafts = orderList.filter((o) => !o.submitted).length;
    const paidOrders = submittedOrdersList.filter((o) => o.status === 'paid').length;
    const rejectedOrders = submittedOrdersList.filter((o) => o.status === 'rejected').length;
    const pendingPayments = submittedOrdersList.filter(
      (o) => o.status !== 'paid' && o.status !== 'rejected',
    ).length;
    const excelFailures = submittedOrdersList.filter(
      (o) => o.excelSyncStatus === 'failed',
    ).length;

    res.json({
      totalOrders: orderList.length,
      totalDrafts,
      submittedOrders: submittedOrdersList.length,
      pendingPayments,
      paidOrders,
      rejectedOrders,
      excelFailures,
      excelFileName: EXCEL_WORKBOOK_FILENAME,
      totalInvites: inviteList.length,
      totalRevenueInr: inviteList.reduce(
        (acc, cur) => acc + (cur.priceInr || PRICE_INR),
        0,
      ),
      orders: orderList,
      invites: inviteList,
    });
  });

  // Safe retry endpoint to synchronize the SINGLE permanent Excel workbook
  app.post('/api/admin/orders/sync-excel', requireAdmin, async (req, res) => {
    try {
      const orders = await readOrders();
      const origin = `${req.protocol}://${req.get('host')}`;
      const result = await syncPermanentExcelWorkbook(DATA_DIR, orders, origin);
      const now = new Date().toISOString();
      for (const o of Object.values(orders)) {
        if (isSubmittedOrder(o)) {
          o.excelSyncStatus = 'synced';
          delete o.excelSyncError;
          o.updatedAt = o.updatedAt || now;
        }
      }
      await writeOrders(orders);
      res.json({
        ok: true,
        fileName: EXCEL_WORKBOOK_FILENAME,
        rowCount: result.rowCount,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to sync Excel workbook.',
      });
    }
  });

  // Protected Download of the SINGLE permanent Excel workbook `data/Royal_Invite_Orders.xlsx`
  app.get('/api/admin/orders/export.xlsx', requireAdmin, async (req, res) => {
    try {
      const orders = await readOrders();
      const origin = `${req.protocol}://${req.get('host')}`;
      const buffer = await readPermanentExcelBuffer(DATA_DIR, orders, origin);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${EXCEL_WORKBOOK_FILENAME}"`,
      );
      res.send(buffer);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to export Excel workbook.',
      });
    }
  });

  // Multilingual SK Studio Guide Assistant (Gemini Interactions API — shared key via server/geminiClient.ts)
  app.post('/api/assistant', async (req, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: GEMINI_MISSING_KEY_MESSAGE,
      });
      return;
    }

    const body = (req.body || {}) as {
      message?: unknown;
      history?: unknown;
    };
    const userMessage = cleanStr(body.message, 1000);
    if (!userMessage) {
      res.status(400).json({ error: 'Please type a question first.' });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-4) : [];
    const transcriptLines: string[] = [];
    for (const entry of rawHistory) {
      if (!entry || typeof entry !== 'object') continue;
      const role = (entry as { role?: unknown }).role === 'assistant' ? 'Assistant' : 'User';
      const text = cleanStr((entry as { text?: unknown }).text, 360);
      if (text) transcriptLines.push(`${role}: ${text}`);
    }
    const promptInput =
      transcriptLines.length > 0
        ? `Conversation so far:\n${transcriptLines.join('\n')}\n\nUser: ${userMessage}`
        : userMessage;

    try {
      const ai = getGeminiClient();
      const interaction = await withGeminiRetry(() =>
        ai.interactions.create({
          model: DEFAULT_GEMINI_MODEL,
          input: promptInput,
          system_instruction: STUDIO_GUIDE_SYSTEM_INSTRUCTION,
          generation_config: { thinking_level: 'low' },
          store: false,
        }),
      );
      const reply = extractInteractionText(interaction);
      if (!reply) {
        res.status(502).json({
          error: 'Could not generate a response right now. Please try again.',
        });
        return;
      }
      res.json({ reply });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/429|quota|rate/i.test(msg)) {
        res.status(429).json({
          error: 'SK Guide is busy right now. Please wait a moment and try again.',
        });
        return;
      }
      if (/401|403|api.?key/i.test(msg)) {
        res.status(503).json({
          error: 'AI guide authentication failed. Please check GEMINI_API_KEY in Secrets.',
        });
        return;
      }
      console.error('[SK Guide] assistant error:', msg);
      res.status(500).json({
        error: 'SK Guide encountered an error. Please try again shortly.',
      });
    }
  });

  app.post('/api/admin/orders/:orderId/mark-paid', requireAdmin, async (req, res) => {
    try {
      const orderId = cleanStr(req.params.orderId, 80);
      const origin = getPublicOrigin(req);
      const result = await fulfillPaidOrder(
        orderId,
        `upi_verified_${Date.now()}`,
        origin,
      );
      const orders = await readOrders();
      if (orders[orderId]) {
        orders[orderId].tokenStatus = 'consumed';
        await writeOrders(orders);
      }
      res.json({ ...result, tokenStatus: 'consumed' });
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : 'Order not found.',
      });
    }
  });

  // Admin 1-click Generate / Unlock Link for any order
  app.post('/api/admin/orders/:orderId/generate-link', requireAdmin, async (req, res) => {
    try {
      const orderId = cleanStr(req.params.orderId, 80);
      const origin = getPublicOrigin(req);
      const result = await fulfillPaidOrder(
        orderId,
        `manual_link_${Date.now()}`,
        origin,
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to generate link for this order.',
      });
    }
  });

  // AI availability status check (never exposes keys)
  app.get('/api/ai/status', (_req, res) => {
    res.json({ configured: isGeminiConfigured(), ttsModel: DEFAULT_GEMINI_TTS_MODEL });
  });

  // AI Training Video Voiceover (Gemini 3.8 TTS on v1beta — English & Hindi)
  app.post('/api/ai/guide-tts', async (req, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({ error: GEMINI_MISSING_KEY_MESSAGE });
      return;
    }
    const body = (req.body || {}) as { text?: unknown; lang?: unknown };
    const text = cleanStr(body.text, 900);
    const lang = body.lang === 'hi' ? 'hi' : 'en';
    if (!text) {
      res.status(400).json({ error: 'Missing narration text.' });
      return;
    }
    try {
      const audioAi = getGeminiAudioClient();
      const interaction = await withGeminiRetry(
        () =>
          audioAi.interactions.create({
            model: DEFAULT_GEMINI_TTS_MODEL,
            input: [
              {
                type: 'text',
                text,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style:
                      lang === 'hi'
                        ? 'Warm, energetic, friendly young Indian male tutorial presenter explaining wedding app steps clearly in natural Hindi'
                        : 'Warm, energetic, friendly young Indian male tutorial presenter explaining wedding app steps clearly in natural Indian English',
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  language: lang === 'hi' ? 'hi-IN' : 'en-IN',
                  voice: 'Puck',
                },
              ],
            },
            store: false,
          }),
        1,
      );
      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'No audio returned from AI TTS.' });
        return;
      }
      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[Guide TTS] error:', msg);
      res.status(502).json({
        error: 'Voiceover could not be generated right now.',
      });
    }
  });

  // AI Invitation Card / Note Photo Scanner -> Auto-Fills Classic & 3D Studio Forms
  app.post('/api/ai/extract-invite-details', async (req, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: GEMINI_MISSING_KEY_MESSAGE,
      });
      return;
    }

    const body = (req.body || {}) as {
      imageDataUrl?: unknown;
      mode?: unknown;
      hintCategory?: unknown;
    };
    const rawDataUrl = cleanStr(body.imageDataUrl, 10 * 1024 * 1024);
    const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(rawDataUrl);
    if (!match) {
      res.status(400).json({
        error: 'Please upload or capture a clear JPG, PNG, or WebP photo of your invitation details.',
      });
      return;
    }
    const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    const base64Data = match[2].replace(/\s+/g, '');
    if (base64Data.length > 8 * 1024 * 1024) {
      res.status(413).json({ error: 'Photo is too large. Please upload a photo under 6 MB.' });
      return;
    }

    const modeLabel = body.mode === '3d' ? '3D Wedding Studio' : 'Classic Invitation Studio';
    const hintCategory = cleanStr(body.hintCategory, 40) || 'auto-detect';

    const extractionPrompt = `You are a careful multilingual Indian invitation card reader for "${modeLabel}".
Read ALL visible text from this photo (printed card, WhatsApp screenshot, flyer, or handwritten notebook page in English, Hindi, Hinglish, Urdu, Arabic, Marathi, Gujarati, Tamil, Telugu, etc.).
Current form category hint: ${hintCategory}.

Rules:
- Copy exact names, parent names, dates, times, venue names, addresses, phone numbers, and ceremony schedule from the photo. NEVER invent missing information — leave unknown fields as empty strings "".
- Convert the main event date to YYYY-MM-DD format if a clear day/month/year is visible; otherwise "".
- For eventCategory, choose one of: "wedding-nikah", "wedding-hindu", "muslim-festival", "hindu-festival", "baby-born", "house-opening", "blood-donation", "dawat", "celebration", or "" if unclear.
- For weddingTraditionChoice, choose "muslim", "hindu", "other", or "" if unclear.
- For events array, extract each ceremony/function (e.g., Haldi, Mehendi, Sangeet, Nikah, Baraat, Pheras, Reception, Walima, Dinner, Lunch, Opening Puja, etc.) with name, date (YYYY-MM-DD or readable text), time, and short venue/note subtitle.
- If the card is Hindi/Urdu/regional script, write clean English/romanized names when natural, preserving exact spelling shown on the card.
- Return ONLY valid JSON matching the schema.`;

    try {
      const ai = getGeminiClient();
      const interaction = await withGeminiRetry(() =>
        ai.interactions.create({
          model: DEFAULT_GEMINI_MODEL,
          input: [
            {
              type: 'image',
              mime_type: mimeType,
              data: base64Data,
            },
            {
              type: 'text',
              text: extractionPrompt,
            },
          ],
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                eventCategory: { type: 'string' },
                weddingTraditionChoice: { type: 'string' },
                bride: { type: 'string' },
                groom: { type: 'string' },
                bride_of: { type: 'string' },
                groom_of: { type: 'string' },
                date: { type: 'string' },
                time: { type: 'string' },
                venue: { type: 'string' },
                address: { type: 'string' },
                phone: { type: 'string' },
                maps: { type: 'string' },
                welcomeTitle: { type: 'string' },
                message: { type: 'string' },
                familyMessage: { type: 'string' },
                closingMessage: { type: 'string' },
                babyTitle: { type: 'string' },
                babyParents: { type: 'string' },
                babyGrandparents: { type: 'string' },
                babyWeight: { type: 'string' },
                houseTitle: { type: 'string' },
                houseHosts: { type: 'string' },
                houseTagline: { type: 'string' },
                campTitle: { type: 'string' },
                campOrganizer: { type: 'string' },
                campEligibility: { type: 'string' },
                campNotes: { type: 'string' },
                festivalTitle: { type: 'string' },
                festivalHost: { type: 'string' },
                events: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      date: { type: 'string' },
                      time: { type: 'string' },
                      subtitle: { type: 'string' },
                    },
                    required: ['name', 'date', 'time', 'subtitle'],
                  },
                },
                summary: { type: 'string' },
              },
              required: [
                'bride',
                'groom',
                'date',
                'time',
                'venue',
                'address',
                'events',
                'summary',
              ],
            },
          },
        }),
      );

      const parsed = extractJsonObject<Record<string, unknown>>(extractInteractionText(interaction));
      const safeEvents = Array.isArray(parsed.events)
        ? parsed.events
            .map((ev) => {
              const e = ev as Record<string, unknown>;
              const name = cleanStr(e?.name, 80);
              if (!name) return null;
              return {
                name,
                date: cleanStr(e?.date, 40),
                time: cleanStr(e?.time, 40),
                subtitle: cleanStr(e?.subtitle, 120),
              };
            })
            .filter((x): x is { name: string; date: string; time: string; subtitle: string } => Boolean(x))
            .slice(0, 10)
        : [];

      const rawCat = cleanStr(parsed.eventCategory, 32);
      const allowedCats = new Set([
        'wedding-nikah',
        'wedding-hindu',
        'muslim-festival',
        'hindu-festival',
        'baby-born',
        'house-opening',
        'blood-donation',
        'dawat',
        'celebration',
      ]);
      const rawTrad = cleanStr(parsed.weddingTraditionChoice, 20);
      const allowedTrads = new Set(['muslim', 'hindu', 'other']);

      res.json({
        extracted: {
          eventCategory: allowedCats.has(rawCat) ? rawCat : '',
          weddingTraditionChoice: allowedTrads.has(rawTrad) ? rawTrad : '',
          bride: cleanStr(parsed.bride, 120),
          groom: cleanStr(parsed.groom, 120),
          bride_of: cleanStr(parsed.bride_of, 180),
          groom_of: cleanStr(parsed.groom_of, 180),
          date: /^\d{4}-\d{2}-\d{2}$/.test(cleanStr(parsed.date, 20)) ? cleanStr(parsed.date, 20) : '',
          time: cleanStr(parsed.time, 50),
          venue: cleanStr(parsed.venue, 160),
          address: cleanStr(parsed.address, 260),
          phone: cleanStr(parsed.phone, 40),
          maps: cleanStr(parsed.maps, 300),
          welcomeTitle: cleanStr(parsed.welcomeTitle, 120),
          message: cleanStr(parsed.message, 500),
          familyMessage: cleanStr(parsed.familyMessage, 320),
          closingMessage: cleanStr(parsed.closingMessage, 320),
          babyTitle: cleanStr(parsed.babyTitle, 120),
          babyParents: cleanStr(parsed.babyParents, 160),
          babyGrandparents: cleanStr(parsed.babyGrandparents, 180),
          babyWeight: cleanStr(parsed.babyWeight, 60),
          houseTitle: cleanStr(parsed.houseTitle, 140),
          houseHosts: cleanStr(parsed.houseHosts, 160),
          houseTagline: cleanStr(parsed.houseTagline, 180),
          campTitle: cleanStr(parsed.campTitle, 140),
          campOrganizer: cleanStr(parsed.campOrganizer, 160),
          campEligibility: cleanStr(parsed.campEligibility, 180),
          campNotes: cleanStr(parsed.campNotes, 220),
          festivalTitle: cleanStr(parsed.festivalTitle, 140),
          festivalHost: cleanStr(parsed.festivalHost, 160),
          events: safeEvents,
          summary: cleanStr(parsed.summary, 280),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[AI Card Scanner] error:', msg);
      if (/401|403|api.?key/i.test(msg)) {
        res.status(503).json({
          error: 'API key check karein (.env file ya Settings > Secrets mein GEMINI_API_KEY).',
        });
        return;
      }
      if (/429|quota|rate/i.test(msg)) {
        res.status(429).json({
          error: 'AI Scanner abhi busy hai, thodi der mein dobara try karein.',
        });
        return;
      }
      res.status(502).json({
        error: 'Photo read nahi ho paaya. Please ek saaf aur seedhi photo upload ya click karein.',
      });
    }
  });

  // Real AI Image Analysis for uploaded 3D wedding location photographs (shared key)
  app.post('/api/3d/analyze-photos', async (req, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: GEMINI_MISSING_KEY_MESSAGE,
      });
      return;
    }

    const body = (req.body || {}) as {
      photos?: unknown;
      tradition?: unknown;
    };
    const rawPhotos = Array.isArray(body.photos) ? body.photos.slice(0, 4) : [];
    if (rawPhotos.length === 0) {
      res.status(400).json({ error: 'Please upload at least 1 location photograph first.' });
      return;
    }

    const tradition = cleanStr(body.tradition, 24) || 'custom wedding';
    const inputBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    for (const item of rawPhotos) {
      if (!item || typeof item !== 'object') continue;
      const p = item as { url?: unknown; label?: unknown };
      const url = cleanStr(p.url, 320);
      const label = cleanStr(p.label, 32) || 'location';
      const localMatch = /^\/api\/media\/photo\/([a-zA-Z0-9._\-]+)$/.exec(url);
      if (!localMatch) continue;
      const resolved = safeFilePath(PHOTOS_DIR, localMatch[1]);
      if (!resolved) continue;
      try {
        const buf = await fs.readFile(resolved);
        if (buf.length > 5 * 1024 * 1024) continue;
        const ext = path.extname(localMatch[1]).toLowerCase();
        const mime =
          ext === '.png'
            ? 'image/png'
            : ext === '.webp'
              ? 'image/webp'
              : 'image/jpeg';
        inputBlocks.push({
          type: 'image',
          mime_type: mime,
          data: buf.toString('base64'),
        });
        inputBlocks.push({
          type: 'text',
          text: `Reference photo category: ${label}.`,
        });
      } catch {
        // skip unreadable file
      }
    }

    if (inputBlocks.length === 0) {
      res.status(400).json({
        error: 'Uploaded location photographs could not be read on the server. Please re-upload JPG, PNG, or WebP photos.',
      });
      return;
    }

    inputBlocks.push({
      type: 'text',
      text: `Analyze these real ${tradition} wedding location photograph(s) accurately so our 3D/2.5D cinematic invitation respects their actual architecture. Return concise JSON describing building structure, entrance design, 3-5 dominant colors (names or hex), decoration style, lighting mood, surrounding environment, and a practical 2.5D depth/lighting scene recommendation.`,
    });

    try {
      const ai = getGeminiClient();
      const interaction = await withGeminiRetry(() =>
        ai.interactions.create({
          model: DEFAULT_GEMINI_MODEL,
          input: inputBlocks,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                buildingStructure: { type: 'string' },
                entranceDesign: { type: 'string' },
                dominantColors: { type: 'array', items: { type: 'string' } },
                decorationStyle: { type: 'string' },
                lightingMood: { type: 'string' },
                surroundingEnvironment: { type: 'string' },
                sceneRecommendation: { type: 'string' },
              },
              required: [
                'buildingStructure',
                'entranceDesign',
                'dominantColors',
                'decorationStyle',
                'lightingMood',
                'surroundingEnvironment',
                'sceneRecommendation',
              ],
            },
          },
        }),
      );
      const parsed = extractJsonObject<Record<string, unknown>>(extractInteractionText(interaction));
      res.json({
        analysis: {
          buildingStructure: cleanStr(parsed.buildingStructure, 280),
          entranceDesign: cleanStr(parsed.entranceDesign, 280),
          dominantColors: Array.isArray(parsed.dominantColors)
            ? parsed.dominantColors.map((c) => cleanStr(c, 40)).filter(Boolean).slice(0, 6)
            : [],
          decorationStyle: cleanStr(parsed.decorationStyle, 280),
          lightingMood: cleanStr(parsed.lightingMood, 220),
          surroundingEnvironment: cleanStr(parsed.surroundingEnvironment, 280),
          sceneRecommendation: cleanStr(parsed.sceneRecommendation, 320),
          analyzedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[3D Photo Analysis] error:', msg);
      res.status(502).json({
        error: /429|quota/i.test(msg)
          ? 'AI Photo Analysis is busy right now. Please try again shortly.'
          : 'Could not analyze the uploaded photos right now. Please try again.',
      });
    }
  });

  // Real AI Personalized Wedding Invitation Copy Generator (shared key)
  app.post('/api/3d/generate-copy', async (req, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: GEMINI_MISSING_KEY_MESSAGE,
      });
      return;
    }

    const body = (req.body || {}) as {
      tradition?: unknown;
      bride?: unknown;
      groom?: unknown;
      brideParents?: unknown;
      groomParents?: unknown;
      venue?: unknown;
      date?: unknown;
      events?: unknown;
    };
    const tradition = cleanStr(body.tradition, 24) || 'other';
    const bride = cleanStr(body.bride, 100);
    const groom = cleanStr(body.groom, 100);
    const brideParents = cleanStr(body.brideParents, 140);
    const groomParents = cleanStr(body.groomParents, 140);
    const venue = cleanStr(body.venue, 140);
    const date = cleanStr(body.date, 40);
    const eventsList = Array.isArray(body.events)
      ? body.events.map((e) => cleanStr(e, 60)).filter(Boolean).slice(0, 8)
      : [];

    if (!bride || !groom) {
      res.status(400).json({ error: 'Please enter both Bride and Groom names first.' });
      return;
    }

    const prompt = `Write warm, luxurious, respectful wedding invitation copy for a "${tradition}" wedding.
EXACT details (NEVER change or invent any names, dates, or venues):
- Bride: ${bride}
- Groom: ${groom}
- Bride's parents: ${brideParents || 'Bride family'}
- Groom's parents: ${groomParents || 'Groom family'}
- Date: ${date || 'upcoming date'}
- Venue: ${venue || 'our wedding venue'}
- Ceremonies: ${eventsList.join(', ') || 'Wedding Ceremony & Reception'}

Tone rules:
- If tradition is "muslim", write refined, graceful Islamic-appropriate wording without inventing unrequested text.
- If tradition is "hindu", write warm, traditional Indian royal wedding wording without inventing unrequested text.
- If tradition is "other", write universally warm, elegant celebration wording with zero religion assumptions.
Return JSON with short, polished English copy for every field.`;

    try {
      const ai = getGeminiClient();
      const interaction = await withGeminiRetry(() =>
        ai.interactions.create({
          model: DEFAULT_GEMINI_MODEL,
          input: prompt,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                welcomeTitle: { type: 'string' },
                message: { type: 'string' },
                familyMessage: { type: 'string' },
                weddingStory: { type: 'string' },
                closingMessage: { type: 'string' },
                eventDescriptions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      subtitle: { type: 'string' },
                    },
                    required: ['name', 'subtitle'],
                  },
                },
              },
              required: [
                'welcomeTitle',
                'message',
                'familyMessage',
                'weddingStory',
                'closingMessage',
                'eventDescriptions',
              ],
            },
          },
        }),
      );
      const parsed = extractJsonObject<Record<string, unknown>>(extractInteractionText(interaction));
      res.json({ copy: parsed });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[3D Copy Gen] error:', msg);
      res.status(502).json({
        error: 'Could not generate personalized copy right now. Please try again.',
      });
    }
  });

  app.post('/api/admin/orders/:orderId/reject', requireAdmin, async (req, res) => {
    const orderId = cleanStr(req.params.orderId, 80);
    const body = (req.body || {}) as {
      rejectionReason?: unknown;
      releaseUtr?: unknown;
    };
    const rejectionReason = cleanStr(body.rejectionReason, 300);
    const releaseUtr = Boolean(body.releaseUtr);

    const orders = await readOrders();
    const order = orders[orderId];
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.status === 'paid') {
      res.status(400).json({ error: 'Paid orders cannot be rejected.' });
      return;
    }
    const now = new Date().toISOString();
    order.status = 'rejected';
    order.paymentStatus = 'Rejected';
    order.orderStatus = 'Rejected';
    order.invitationStatus = 'Not Generated';
    order.tokenStatus = 'revoked';
    order.rejectionReason =
      rejectionReason || 'Payment could not be matched with the entered UTR / screenshot.';
    order.rejectedAt = now;
    order.updatedAt = now;
    if (releaseUtr) {
      order.utrReleased = true;
    }
    orders[orderId] = order;

    const origin = `${req.protocol}://${req.get('host')}`;
    await trySyncOrderToExcel(order, orders, origin);
    await writeOrders(orders);

    if (order.ownerUid) {
      await pushCustomerNotification(order.ownerUid, {
        id: `rejected_${order.razorpayOrderId}_${Date.now()}`,
        orderId: order.razorpayOrderId,
        type: 'payment_rejected',
        title: `Payment Rejected — ${order.receipt}`,
        message: order.rejectionReason,
      });
    }

    res.json({
      ok: true,
      orderId,
      status: 'rejected',
      tokenStatus: 'revoked',
      rejectionReason: order.rejectionReason,
      utrReleased: Boolean(order.utrReleased),
      excelSyncStatus: order.excelSyncStatus,
    });
  });

  app.post('/api/admin/orders/:orderId/release-utr', requireAdmin, async (req, res) => {
    const orderId = cleanStr(req.params.orderId, 80);
    const orders = await readOrders();
    const order = orders[orderId];
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.status !== 'rejected') {
      res.status(400).json({ error: 'Only rejected orders can have their UTR released.' });
      return;
    }
    order.utrReleased = true;
    order.updatedAt = new Date().toISOString();
    orders[orderId] = order;
    await writeOrders(orders);
    res.json({ ok: true, orderId, utrReleased: true });
  });

  // Customer Authenticated APIs (strictly Firebase ID token verified)
  async function requireVerifiedCustomer(req: Request, res: Response) {
    const bearer = await getRequestBearer(req);
    const fbUser = bearer ? await verifyFirebaseIdToken(bearer) : null;
    if (!fbUser || !fbUser.emailVerified) {
      res.status(401).json({ error: 'Please sign in with a verified account first.' });
      return null;
    }
    return fbUser;
  }

  app.get('/api/customer/orders', async (req, res) => {
    const fbUser = await requireVerifiedCustomer(req, res);
    if (!fbUser) return;
    const orders = await readOrders();
    const origin = `${req.protocol}://${req.get('host')}`;
    const mine = Object.values(orders)
      .filter((o) => o.ownerUid === fbUser.uid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => {
        const derived = deriveOrderStatuses(o);
        return {
          orderId: o.razorpayOrderId,
          receipt: o.receipt,
          bride: o.data.bride,
          groom: o.data.groom,
          date: o.data.date,
          theme: o.data.theme,
          designLabel: formatDesignLabel(o.data.theme),
          amountInr: o.amountInr,
          utrNumber: o.utrNumber,
          screenshotUrl: o.screenshotUrl,
          status: o.status,
          submitted: isSubmittedOrder(o),
          paymentStatus: o.paymentStatus || derived.paymentStatus,
          orderStatus: o.orderStatus || derived.orderStatus,
          invitationStatus: o.invitationStatus || derived.invitationStatus,
          rejectionReason: o.rejectionReason,
          guestUrl: o.slug ? `${origin}/invite/${o.slug}?by=${CREATOR_LINK_TAG}` : undefined,
          editUrl:
            o.slug && o.editKey ? `${origin}/edit/${o.slug}?key=${o.editKey}` : undefined,
          createdAt: o.createdAt,
          submittedAt: o.submittedAt,
          approvedAt: o.approvedAt || o.paidAt,
        };
      });
    res.json({ orders: mine });
  });

  app.get('/api/customer/profile', async (req, res) => {
    const fbUser = await requireVerifiedCustomer(req, res);
    if (!fbUser) return;
    const profiles = await readProfiles();
    const saved = profiles[fbUser.uid];
    const smsConfigured = Boolean(
      cleanStr(process.env.TWILIO_ACCOUNT_SID, 64) ||
        cleanStr(process.env.SMS_OTP_API_KEY, 64),
    );
    res.json({
      profile: {
        uid: fbUser.uid,
        email: fbUser.email,
        displayName: saved?.displayName || fbUser.name || fbUser.email.split('@')[0],
        phone: saved?.phone || '',
        phoneVerified: Boolean(saved?.phoneVerified),
        photoURL: saved?.photoURL || fbUser.picture || '',
        updatedAt: saved?.updatedAt || new Date().toISOString(),
      },
      smsOtpConfigured: smsConfigured,
    });
  });

  app.put('/api/customer/profile', async (req, res) => {
    const fbUser = await requireVerifiedCustomer(req, res);
    if (!fbUser) return;
    const body = (req.body || {}) as {
      displayName?: unknown;
      phone?: unknown;
      photoURL?: unknown;
    };
    const profiles = await readProfiles();
    const existing = profiles[fbUser.uid];

    const displayName = cleanStr(body.displayName, 120);
    if (!displayName || displayName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (min 2 characters).' });
      return;
    }

    const requestedPhone = cleanStr(body.phone, 20).replace(/\D/g, '');
    const currentPhone = (existing?.phone || '').replace(/\D/g, '');
    const smsConfigured = Boolean(
      cleanStr(process.env.TWILIO_ACCOUNT_SID, 64) ||
        cleanStr(process.env.SMS_OTP_API_KEY, 64),
    );

    if (requestedPhone && requestedPhone !== currentPhone && !smsConfigured) {
      res.status(503).json({
        code: 'SMS_OTP_UNCONFIGURED',
        error:
          'Mobile number changes require verified SMS OTP. SMS OTP provider is not configured yet (set TWILIO_ACCOUNT_SID / SMS_OTP_API_KEY in Secrets).',
      });
      return;
    }

    const rawPhoto = cleanStr(body.photoURL, 500);
    const safePhoto =
      rawPhoto && isSafeMediaUrl(rawPhoto) ? rawPhoto : existing?.photoURL || fbUser.picture || '';

    const updated: StoredCustomerProfile = {
      uid: fbUser.uid,
      email: fbUser.email,
      displayName,
      phone: currentPhone,
      phoneVerified: Boolean(existing?.phoneVerified),
      photoURL: safePhoto,
      updatedAt: new Date().toISOString(),
    };
    profiles[fbUser.uid] = updated;
    await writeProfiles(profiles);

    await pushCustomerNotification(fbUser.uid, {
      id: `profile_${Date.now()}`,
      orderId: 'profile',
      type: 'profile_updated',
      title: 'Profile Updated',
      message: `Your profile name has been updated to "${displayName}".`,
    });

    res.json({ ok: true, profile: updated });
  });

  app.get('/api/customer/notifications', async (req, res) => {
    const fbUser = await requireVerifiedCustomer(req, res);
    if (!fbUser) return;
    const all = await readNotifications();
    const list = Array.isArray(all[fbUser.uid]) ? all[fbUser.uid] : [];
    res.json({
      notifications: list,
      unreadCount: list.filter((n) => !n.read).length,
    });
  });

  app.post('/api/customer/notifications/:id/read', async (req, res) => {
    const fbUser = await requireVerifiedCustomer(req, res);
    if (!fbUser) return;
    const notifId = cleanStr(req.params.id, 120);
    const all = await readNotifications();
    const list = Array.isArray(all[fbUser.uid]) ? all[fbUser.uid] : [];
    const target = list.find((n) => n.id === notifId);
    if (target) {
      target.read = true;
      all[fbUser.uid] = list;
      await writeJsonFile(NOTIFICATIONS_FILE, all);
    }
    res.json({ ok: true });
  });

  // Private Customer <-> Owner Chat APIs (server-side authorization enforced)
  app.get('/api/chats', async (req, res) => {
    const fbUser = await requireVerifiedCustomer(req, res);
    if (!fbUser) return;
    const isAdminUser = fbUser.email.toLowerCase() === OWNER_EMAIL;
    const orders = await readOrders();
    const chats = await readChats();
    const visibleOrders = Object.values(orders)
      .filter((o) => isSubmittedOrder(o))
      .filter((o) => isAdminUser || o.ownerUid === fbUser.uid)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({
      chats: visibleOrders.map((o) => {
        const msgs = chats[o.razorpayOrderId] || [];
        const last = msgs[msgs.length - 1];
        return {
          chatId: o.razorpayOrderId,
          receipt: o.receipt,
          title: o.data.groom ? `${o.data.bride} — ${o.data.groom}` : o.data.bride,
          customerName: o.ownerName || 'Guest',
          customerEmail: o.ownerEmail || '',
          status: o.status,
          messageCount: msgs.length,
          lastMessage: last?.text || '',
          lastMessageAt: last?.createdAt || o.createdAt,
        };
      }),
    });
  });

  app.get('/api/chats/:chatId/messages', async (req, res) => {
    const fbUser = await requireVerifiedCustomer(req, res);
    if (!fbUser) return;
    const chatId = cleanStr(req.params.chatId, 80);
    const orders = await readOrders();
    const order = orders[chatId];
    const isAdminUser = fbUser.email.toLowerCase() === OWNER_EMAIL;
    if (!order || (!isAdminUser && order.ownerUid !== fbUser.uid)) {
      res.status(403).json({ error: 'Not authorized to view this conversation.' });
      return;
    }
    const chats = await readChats();
    res.json({ messages: chats[chatId] || [] });
  });

  app.post('/api/chats/:chatId/messages', async (req, res) => {
    const fbUser = await requireVerifiedCustomer(req, res);
    if (!fbUser) return;
    const chatId = cleanStr(req.params.chatId, 80);
    const orders = await readOrders();
    const order = orders[chatId];
    const isAdminUser = fbUser.email.toLowerCase() === OWNER_EMAIL;
    if (!order || (!isAdminUser && order.ownerUid !== fbUser.uid)) {
      res.status(403).json({ error: 'Not authorized to post in this conversation.' });
      return;
    }
    const body = (req.body || {}) as { text?: unknown; attachmentUrl?: unknown };
    const text = cleanStr(body.text, 1000);
    if (!text) {
      res.status(400).json({ error: 'Message text cannot be empty.' });
      return;
    }
    const rawAtt = cleanStr(body.attachmentUrl, 300);
    const safeAtt = rawAtt && isSafeMediaUrl(rawAtt) ? rawAtt : undefined;

    const msg: StoredChatMessage = {
      id: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      chatId,
      senderUid: fbUser.uid,
      senderRole: isAdminUser ? 'owner' : 'customer',
      senderName: isAdminUser
        ? 'SK'
        : (fbUser.name || fbUser.email.split('@')[0]).slice(0, 80),
      text,
      attachmentUrl: safeAtt,
      createdAt: new Date().toISOString(),
    };

    const chats = await readChats();
    const list = Array.isArray(chats[chatId]) ? chats[chatId] : [];
    list.push(msg);
    chats[chatId] = list.slice(-300);
    await writeChats(chats);

    if (isAdminUser && order.ownerUid) {
      await pushCustomerNotification(order.ownerUid, {
        id: `chat_${msg.id}`,
        orderId: chatId,
        type: 'chat_message',
        title: `New Message from SK — ${order.receipt}`,
        message: text.slice(0, 180),
      });
    }

    res.status(201).json({ message: msg });
  });

  // Automated Customer QR + Checkout Order Creation (₹499 Lifetime Plan)
  app.post('/api/checkout/create-order', async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const data = normaliseInvite(body);
      const customerWhatsapp = normalizePhoneForWhatsApp(
        body.customerWhatsapp || data.whatsapp,
      );

      const { upiMerchantName, gpayQrImage } = getOwnerQrConfig();

      if (!gpayQrImage) {
        res.status(503).json({
          code: 'QR_UNCONFIGURED',
          error: 'Owner Google Pay QR is not configured yet.',
        });
        return;
      }

      const receipt = `RIS${Date.now().toString().slice(-8)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const orderToken = crypto.randomBytes(16).toString('hex');
      const origin = `${req.protocol}://${req.get('host')}`;
      const orders = await readOrders();

      // Fixed Official SK Google Pay QR Checkout (₹499 — manual owner verification)
      const orderId = `upi_${receipt}`;

      const record: PaymentOrderRecord = {
        receipt,
        razorpayOrderId: orderId,
        customerWhatsapp,
        mode: 'upi_manual',
        orderToken,
        status: 'pending',
        amountPaise: PRICE_PAISE,
        amountInr: PRICE_INR,
        currency: 'INR',
        createdAt: new Date().toISOString(),
        data,
      };
      orders[orderId] = record;
      await writeOrders(orders);

      res.status(201).json({
        orderId,
        mode: 'upi_manual',
        amount: PRICE_PAISE,
        amountInr: PRICE_INR,
        currency: 'INR',
        receipt,
        orderToken,
        gpayQrImage,
        upiMerchantName,
        ownerNotifyUrl: buildOwnerNotifyUrl(record, origin),
        customerWhatsapp,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to start checkout.',
      });
    }
  });

  // Customer submits UPI UTR / Reference ID + Mandatory Screenshot (atomic mutex prevents race duplicates)
  app.post('/api/checkout/submit-utr', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const orderId = cleanStr(body.orderId, 80);
    const orderToken = cleanStr(body.orderToken, 128);
    const utrNumber = cleanStr(body.utrNumber, 40)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    const screenshotUrl = cleanStr(body.screenshotUrl, 240);
    const screenshotName = cleanStr(body.screenshotName, 140);

    if (!orderId || !orderToken) {
      res.status(400).json({ error: 'Missing order verification token.' });
      return;
    }
    if (utrNumber.length < 8 || utrNumber.length > 30) {
      res.status(400).json({
        error: 'Enter a valid UPI Ref / UTR number (8–30 alphanumeric characters).',
      });
      return;
    }

    // Require verified Firebase ID token — never trust browser-sent UID
    const bearer = await getRequestBearer(req);
    const fbUser = bearer ? await verifyFirebaseIdToken(bearer) : null;
    if (!fbUser || !fbUser.emailVerified) {
      res.status(401).json({
        error: 'Please sign in with your verified account before submitting your order.',
      });
      return;
    }

    // Mandatory payment screenshot check + confirm file exists on disk
    const ssMatch = /^\/api\/payments\/screenshots\/([a-f0-9]{16,64}\.(jpg|jpeg|png|webp))$/i.exec(
      screenshotUrl,
    );
    if (!ssMatch) {
      res.status(400).json({
        error: 'Payment screenshot upload is mandatory before submitting your order.',
      });
      return;
    }
    const ssPath = safeFilePath(SCREENSHOTS_DIR, ssMatch[1]);
    if (!ssPath) {
      res.status(400).json({ error: 'Invalid payment screenshot reference.' });
      return;
    }
    try {
      await fs.access(ssPath);
    } catch {
      res.status(400).json({
        error: 'Uploaded payment screenshot could not be found. Please upload it again.',
      });
      return;
    }

    const origin = `${req.protocol}://${req.get('host')}`;

    // Atomic mutex prevents two simultaneous requests from submitting the same UTR
    const submitRun = utrSubmitLock.then(async () => {
      const orders = await readOrders();
      const order = orders[orderId];
      if (!order || !safeEqual(order.orderToken, orderToken)) {
        return {
          statusCode: 403,
          payload: { error: 'Order verification mismatch.' },
        };
      }
      if (order.status === 'paid') {
        return {
          statusCode: 200,
          payload: {
            ok: true,
            utrNumber: order.utrNumber || utrNumber,
            status: 'paid',
          },
        };
      }

      // Check duplicate UTR across ALL submitted orders (unsubmitted drafts do not lock UTR; rejected orders stay locked unless owner explicitly releases)
      const duplicate = Object.values(orders).find(
        (o) =>
          o.razorpayOrderId !== orderId &&
          Boolean(o.submitted || o.status === 'paid' || o.status === 'rejected') &&
          !o.utrReleased &&
          o.utrNumber &&
          o.utrNumber.toUpperCase().replace(/[^A-Z0-9]/g, '') === utrNumber,
      );
      if (duplicate) {
        return {
          statusCode: 409,
          payload: {
            error:
              'This UTR number has already been submitted. Please check your payment reference number.',
          },
        };
      }

      const now = new Date().toISOString();
      order.utrNumber = utrNumber;
      order.utrReleased = false;
      order.screenshotUrl = screenshotUrl;
      order.screenshotName = screenshotName;
      order.ownerUid = fbUser.uid;
      order.ownerEmail = fbUser.email;
      order.ownerName = (fbUser.name || fbUser.email.split('@')[0]).slice(0, 120);
      order.eventCategory = order.data.eventCategory;
      order.submitted = true;
      order.submittedAt = order.submittedAt || now;
      order.updatedAt = now;
      order.status = 'pending';
      order.paymentStatus = 'Under Verification';
      order.orderStatus = 'Under Verification';
      order.invitationStatus = 'Not Generated';
      order.tokenStatus = 'pending';
      delete order.rejectionReason;
      orders[orderId] = order;

      const excelRes = await trySyncOrderToExcel(order, orders, origin);
      await writeOrders(orders);

      await pushCustomerNotification(fbUser.uid, {
        id: `submitted_${orderId}`,
        orderId,
        type: 'order_received',
        title: `Order Submitted — ${order.receipt}`,
        message:
          'Your ₹499 payment proof is under manual verification by SK. Your permanent invitation link will unlock right here once approved.',
      });

      return {
        statusCode: 200,
        payload: {
          ok: true,
          utrNumber,
          screenshotUrl: order.screenshotUrl,
          status: order.status,
          orderStatus: order.orderStatus,
          paymentStatus: order.paymentStatus,
          excelSyncStatus: excelRes.synced ? 'synced' : 'failed',
          ownerNotifyUrl: buildOwnerNotifyUrl(order, origin),
        },
      };
    });

    utrSubmitLock = submitRun.catch(() => undefined);
    const result = await submitRun;
    res.status(result.statusCode).json(result.payload);
  });

  // Customer resubmits payment proof (new UTR + screenshot) for their own rejected order
  app.post('/api/customer/resubmit-order', async (req, res) => {
    const bearer = await getRequestBearer(req);
    const fbUser = bearer ? await verifyFirebaseIdToken(bearer) : null;
    if (!fbUser || !fbUser.emailVerified) {
      res.status(401).json({ error: 'Please sign in first to resubmit your payment proof.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const orderId = cleanStr(body.orderId, 80);
    const utrNumber = cleanStr(body.utrNumber, 40)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    const screenshotUrl = cleanStr(body.screenshotUrl, 240);
    const screenshotName = cleanStr(body.screenshotName, 140);

    if (!orderId) {
      res.status(400).json({ error: 'Missing order ID.' });
      return;
    }
    if (utrNumber.length < 8 || utrNumber.length > 30) {
      res.status(400).json({
        error: 'Enter a valid UPI Ref / UTR number (8–30 alphanumeric characters).',
      });
      return;
    }
    const ssMatch = /^\/api\/payments\/screenshots\/([a-f0-9]{16,64}\.(jpg|jpeg|png|webp))$/i.exec(
      screenshotUrl,
    );
    if (!ssMatch) {
      res.status(400).json({
        error: 'Payment screenshot upload is mandatory before resubmitting.',
      });
      return;
    }
    const ssPath = safeFilePath(SCREENSHOTS_DIR, ssMatch[1]);
    if (!ssPath) {
      res.status(400).json({ error: 'Invalid payment screenshot reference.' });
      return;
    }
    try {
      await fs.access(ssPath);
    } catch {
      res.status(400).json({
        error: 'Uploaded payment screenshot could not be found. Please upload it again.',
      });
      return;
    }

    const origin = `${req.protocol}://${req.get('host')}`;
    const resubmitRun = utrSubmitLock.then(async () => {
      const orders = await readOrders();
      const order = orders[orderId];
      if (!order || order.ownerUid !== fbUser.uid) {
        return {
          statusCode: 403,
          payload: { error: 'Not authorized to resubmit this order.' },
        };
      }
      if (order.status === 'paid') {
        return {
          statusCode: 400,
          payload: { error: 'This order is already approved.' },
        };
      }
      if (order.status !== 'rejected') {
        return {
          statusCode: 400,
          payload: { error: 'Only rejected orders can be resubmitted here.' },
        };
      }

      const duplicate = Object.values(orders).find(
        (o) =>
          o.razorpayOrderId !== orderId &&
          Boolean(o.submitted || o.status === 'paid' || o.status === 'rejected') &&
          !o.utrReleased &&
          o.utrNumber &&
          o.utrNumber.toUpperCase().replace(/[^A-Z0-9]/g, '') === utrNumber,
      );
      if (duplicate) {
        return {
          statusCode: 409,
          payload: {
            error:
              'This UTR number has already been submitted. Please check your payment reference number.',
          },
        };
      }

      const now = new Date().toISOString();
      order.utrNumber = utrNumber;
      order.utrReleased = false;
      order.screenshotUrl = screenshotUrl;
      order.screenshotName = screenshotName;
      order.submitted = true;
      order.updatedAt = now;
      order.status = 'pending';
      order.paymentStatus = 'Under Verification';
      order.orderStatus = 'Under Verification';
      order.invitationStatus = 'Not Generated';
      order.tokenStatus = 'pending';
      delete order.rejectionReason;
      orders[orderId] = order;

      await trySyncOrderToExcel(order, orders, origin);
      await writeOrders(orders);

      await pushCustomerNotification(fbUser.uid, {
        id: `resubmitted_${orderId}_${Date.now()}`,
        orderId,
        type: 'order_received',
        title: `Payment Resubmitted — ${order.receipt}`,
        message:
          'Your updated UTR and payment screenshot have been received and are under verification by SK.',
      });

      return {
        statusCode: 200,
        payload: {
          ok: true,
          utrNumber,
          screenshotUrl: order.screenshotUrl,
          screenshotName: order.screenshotName,
          status: 'pending',
          paymentStatus: 'Under Verification',
          orderStatus: 'Under Verification',
        },
      };
    });

    utrSubmitLock = resubmitRun.catch(() => undefined);
    const result = await resubmitRun;
    res.status(result.statusCode).json(result.payload);
  });

  app.post('/api/checkout/verify', (_req, res) => {
    res.status(410).json({
      error:
        'Automatic gateway verification is disabled. Payments are verified manually via the official SK Google Pay QR code.',
    });
  });

  app.get('/api/checkout/status/:orderId', async (req, res) => {
    const orderId = cleanStr(req.params.orderId, 80);
    const token = cleanStr(req.query.token, 128);
    const orders = await readOrders();
    const order = orders[orderId];
    if (!order || !token || !safeEqual(order.orderToken, token)) {
      res.status(403).json({ error: 'Invalid order lookup token.' });
      return;
    }

    const origin = `${req.protocol}://${req.get('host')}`;

    const inviteUrl = order.slug
      ? `${origin}/invite/${order.slug}?by=${CREATOR_LINK_TAG}`
      : undefined;
    const editUrl =
      order.slug && order.editKey
        ? `${origin}/edit/${order.slug}?key=${order.editKey}`
        : undefined;

    res.json({
      status: order.status,
      slug: order.slug,
      url: inviteUrl,
      editUrl,
      editKey: order.editKey,
      utrNumber: order.utrNumber,
      customerWhatsapp: order.customerWhatsapp || '',
      whatsappAutoSent: Boolean(order.whatsappAutoSent),
      whatsappSelfShareUrl:
        order.status === 'paid' && inviteUrl && editUrl
          ? buildWhatsAppSelfShareUrl(
              order.customerWhatsapp || '',
              order.data,
              inviteUrl,
              editUrl,
            )
          : undefined,
      priceInr: PRICE_INR,
      neverExpires: true,
      createdBy: CREATOR_SIGNATURE,
    });
  });

  // Admin-only direct link creation (for WhatsApp / manual orders)
  app.post('/api/invites', requireAdmin, async (req, res) => {
    try {
      const data = normaliseInvite(req.body);
      const store = await readStore();
      let slug = makeSlug(data.bride, data.groom);
      while (store[slug]) {
        slug = makeSlug(data.bride, data.groom);
      }
      const editKey = crypto.randomBytes(16).toString('hex');
      const now = new Date().toISOString();
      const record: StoredInvite = {
        slug,
        editKey,
        plan: 'lifetime-900',
        priceInr: PRICE_INR,
        neverExpires: true,
        createdBy: CREATOR_SIGNATURE,
        createdAt: now,
        updatedAt: now,
        data,
      };
      store[slug] = record;
      await writeStore(store);

      const origin = getPublicOrigin(req);
      res.status(201).json({
        slug,
        url: `${origin}/invite/${slug}?by=${CREATOR_LINK_TAG}`,
        editUrl: `${origin}/edit/${slug}?key=${editKey}`,
        editKey,
        plan: record.plan,
        priceInr: record.priceInr,
        neverExpires: record.neverExpires,
        createdBy: record.createdBy,
        createdAt: record.createdAt,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not create invitation.',
      });
    }
  });

  app.get('/api/invites/:slug', async (req, res) => {
    const slug = cleanStr(req.params.slug, 80);
    const store = await readStore();
    const record = store[slug];
    if (!record) {
      res.status(404).json({ error: 'Invitation not found.' });
      return;
    }
    res.json({
      slug: record.slug,
      plan: record.plan,
      priceInr: record.priceInr,
      neverExpires: record.neverExpires,
      createdBy: record.createdBy || CREATOR_SIGNATURE,
      createdAt: record.createdAt,
      data: {
        ...record.data,
        theme: resolveThemeKey(record.data.theme),
      },
    });
  });

  app.get('/api/invites/:slug/edit', async (req, res) => {
    const slug = cleanStr(req.params.slug, 80);
    const key = cleanStr(req.query.key, 128);
    const store = await readStore();
    const record = store[slug];
    if (!record || !key || !safeEqual(record.editKey, key)) {
      res.status(403).json({ error: 'Invalid or missing private edit key.' });
      return;
    }
    res.json({
      slug: record.slug,
      editKey: record.editKey,
      plan: record.plan,
      priceInr: record.priceInr,
      neverExpires: record.neverExpires,
      createdBy: record.createdBy || CREATOR_SIGNATURE,
      createdAt: record.createdAt,
      data: {
        ...record.data,
        theme: resolveThemeKey(record.data.theme),
      },
    });
  });

  app.put('/api/invites/:slug', async (req, res) => {
    const slug = cleanStr(req.params.slug, 80);
    const body = req.body as Record<string, unknown>;
    const key = cleanStr(body?.editKey, 128);
    const store = await readStore();
    const record = store[slug];
    if (!record || !key || !safeEqual(record.editKey, key)) {
      res.status(403).json({ error: 'Invalid or missing private edit key.' });
      return;
    }
    try {
      const data = normaliseInvite(body);
      record.data = data;
      record.updatedAt = new Date().toISOString();
      store[slug] = record;
      await writeStore(store);

      const origin = getPublicOrigin(req);
      res.json({
        slug,
        url: `${origin}/invite/${slug}?by=${CREATOR_LINK_TAG}`,
        editUrl: `${origin}/edit/${slug}?key=${record.editKey}`,
        editKey: record.editKey,
        plan: record.plan,
        priceInr: record.priceInr,
        neverExpires: record.neverExpires,
        createdBy: record.createdBy || CREATOR_SIGNATURE,
        updatedAt: record.updatedAt,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not update invitation.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Keep listening on all interfaces so local devices and hosting can reach the server.
  // Show the convenient local development URL in the terminal.
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Royal Invite Studio running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
