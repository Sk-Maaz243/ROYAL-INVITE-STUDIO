export type ThemeKey =
  | 'emerald'
  | 'blush'
  | 'sapphire'
  | 'heritage'
  | 'grace'
  | 'obsidian-gold'
  | 'mughal-ivory'
  | 'ruby-darbar'
  | 'nizami-teal'
  | 'champagne-silk'
  | 'ivory-daisy-nikah'
  | 'rose-gazebo-nikah'
  | 'kashi-mandir'
  | 'udaipur-mandap'
  | 'south-gopuram'
  | 'vrindavan-mandir'
  | 'tirupati-shrine'
  | 'jaipur-surya'
  | 'himalayan-shiva'
  | 'amrit-sarovar'
  | 'peshwa-mandap'
  | 'bengali-alpana'
  | 'crimson-udaipur-scroll'
  | 'garden-lake-mandap';

export type OpeningStyle =
  | 'envelope'
  | 'heart-join'
  | 'laser-gate'
  | 'auditorium'
  | 'ribbon-gate'
  | 'palace-ivory-doors'
  | 'crimson-rose-leather'
  | 'sage-ribbon-lace'
  | 'blush-scallop-bow'
  | 'french-glass-arch'
  | 'emerald-diamond-fold'
  | 'linen-monogram-plaque'
  | 'blush-palace-arch';

export type ProgrammeStyle =
  | 'timeline'
  | 'carousel'
  | 'booklet'
  | 'arch-chart';

export type TraditionType = 'nikah' | 'hindu';

export type LangCode = 'en' | 'hi' | 'ur';

export type RitualIconKey =
  | 'haldi'
  | 'mehendi'
  | 'sangeet'
  | 'vivah'
  | 'nikah'
  | 'walima'
  | 'reception'
  | 'anand'
  | 'generic';

export interface WeddingEvent {
  name: string;
  name_ur?: string;
  name_hi?: string;
  date: string;
  time: string;
  subtitle?: string;
  ritual?: RitualIconKey;
}

export type EventCategory =
  | 'wedding-nikah'
  | 'wedding-hindu'
  | 'shop-opening'
  | 'muslim-festival'
  | 'hindu-festival'
  | 'dawat'
  | 'baby-born'
  | 'house-opening'
  | 'blood-donation'
  | 'celebration';

export type GreetingStyle = 'universal' | 'arabic' | 'sanskrit';

export interface InviteData {
  theme: ThemeKey;
  tradition: TraditionType;
  greetingStyle?: GreetingStyle;
  eventCategory?: EventCategory;
  backgroundMode?: 'demo' | 'custom';
  customBackgroundUrl?: string;
  musicMode?: 'demo' | 'library' | 'upload' | 'custom' | 'off';
  musicLabel?: string;
  programmeStyle: ProgrammeStyle;
  languages: LangCode[];
  bride: string;
  groom: string;
  bride_of: string;
  bride_tag: string;
  groom_of: string;
  groom_tag: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  maps: string;
  host: string;
  message: string;
  whatsapp: string;
  music: string;
  photo: string;
  dress_women: string;
  dress_men: string;
  transport: string;
  accommodation: string;
  gifts: string;
  bride_ur: string;
  groom_ur: string;
  bride_of_ur: string;
  bride_tag_ur: string;
  groom_of_ur: string;
  groom_tag_ur: string;
  host_ur: string;
  venue_ur: string;
  address_ur: string;
  message_ur: string;
  dress_women_ur: string;
  dress_men_ur: string;
  transport_ur: string;
  accommodation_ur: string;
  gifts_ur: string;
  bride_hi?: string;
  groom_hi?: string;
  bride_of_hi?: string;
  bride_tag_hi?: string;
  groom_of_hi?: string;
  groom_tag_hi?: string;
  host_hi?: string;
  venue_hi?: string;
  address_hi?: string;
  message_hi?: string;
  dress_women_hi?: string;
  dress_men_hi?: string;
  transport_hi?: string;
  accommodation_hi?: string;
  gifts_hi?: string;
  events: WeddingEvent[];
  // Optional 3D Cinematic Wedding Generator fields (backward-compatible)
  is3D?: boolean;
  weddingTraditionChoice?: 'muslim' | 'hindu' | 'other';
  scene3DPreset?: string;
  venuePhotos?: { id: string; label: string; url: string; name?: string }[];
  welcomeTitle?: string;
  weddingStory?: string;
  familyMessage?: string;
  closingMessage?: string;
  aiPhotoAnalysis?: {
    buildingStructure: string;
    entranceDesign: string;
    dominantColors: string[];
    decorationStyle: string;
    lightingMood: string;
    surroundingEnvironment: string;
    sceneRecommendation: string;
    analyzedAt: string;
  };
  // Year-round engagement fields (explicitly NO voice message, NO digital shagun/gift QR)
  personalizedGuestDefault?: string;
  parkingInfo?: string;
  hotelInfo?: string;
  weatherNote?: string;
  memoryAlbum?: { id: string; url: string; caption?: string; uploadedBy?: string; addedAt: string }[];
  duaWall?: { id: string; name: string; wish: string; addedAt: string }[];
}

export interface StoredInvite {
  slug: string;
  editKey: string;
  plan: 'lifetime-900';
  priceInr: number;
  neverExpires: true;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  paymentOrderId?: string;
  paymentId?: string;
  data: InviteData;
}

export type PaymentOrderStatus = 'pending' | 'paid' | 'failed' | 'rejected';

export type LifecycleOrderStatus =
  | 'Draft'
  | 'Submitted'
  | 'Payment Pending'
  | 'Under Verification'
  | 'Approved'
  | 'Rejected'
  | 'Invitation Generated'
  | 'Completed';

export interface PaymentOrderRecord {
  receipt: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpayQrId?: string;
  qrDataUrl?: string;
  qrImageUrl?: string;
  customerWhatsapp?: string;
  ownerUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  screenshotUrl?: string;
  screenshotName?: string;
  eventCategory?: EventCategory;
  tokenStatus?: 'pending' | 'consumed' | 'revoked';
  utrNumber?: string;
  utrReleased?: boolean;
  submitted?: boolean;
  submittedAt?: string;
  orderStatus?: LifecycleOrderStatus;
  paymentStatus?: 'Draft' | 'Pending' | 'Under Verification' | 'Approved' | 'Rejected';
  invitationStatus?: 'Not Generated' | 'Generated';
  rejectionReason?: string;
  rejectedAt?: string;
  approvedAt?: string;
  updatedAt?: string;
  excelSyncStatus?: 'synced' | 'failed' | 'pending';
  excelSyncError?: string;
  whatsappAutoSent?: boolean;
  mode: 'razorpay_qr' | 'razorpay_checkout' | 'upi_manual';
  orderToken: string;
  status: PaymentOrderStatus;
  amountPaise: number;
  amountInr: number;
  currency: 'INR';
  slug?: string;
  editKey?: string;
  createdAt: string;
  paidAt?: string;
  data: InviteData;
}

export interface ThemeMeta {
  key: ThemeKey;
  name: string;
  tradition: TraditionType;
  categoryLabel: string;
  openingStyle: OpeningStyle;
  openingLabel: string;
  openingSummary: string;
  programmeStyle: ProgrammeStyle;
  programmeLabel: string;
  artwork: string;
  artFilter?: string;
  gatePreview?: string;
  palette: {
    page: string;
    ink: string;
    head: string;
    linen: string;
    btn: string;
    wall: string;
    accent: string;
    foilA: string;
    foilB: string;
    t1: string;
    t2: string;
    t3: string;
    t4: string;
  };
}

export interface BuiltinSong {
  id: 'romantic' | 'dupatta' | 'nachange';
  label: string;
  subtitle: string;
  url: string;
}

export const DEFAULT_SONG_URL = '/assets/aistudio/song_a7cdf33d.mp3';
export const BUILTIN_SONGS: BuiltinSong[] = [
  {
    id: 'romantic',
    label: 'Romantic Melody',
    subtitle: 'Soft Instrumental (Default)',
    url: DEFAULT_SONG_URL,
  },
  {
    id: 'dupatta',
    label: 'Dupatta Tera',
    subtitle: 'Sangeet Dance Beat',
    url: '/assets/aistudio/Friends_Sangeet_Dance_Performance_Wedding_Dance_Dupatta_Tera_Bride_Team_Dance_Squad_Shaadi_-_Fab_Occasions__128k__002686c9.mp3',
  },
  {
    id: 'nachange',
    label: 'Nachange Saari Raat',
    subtitle: 'Sangeet Party Vibes',
    url: '/assets/aistudio/Sisters_Stealing_the_Show_at_Sangeet_Night_Wedding_Dance_Sisterhood_Dance_Video_Shaadi_Vibes_-_Fab_Occasions__128k__e69ee973.mp3',
  },
];

// 3-by-3 song division across both 12-theme collections
export const THEME_SONG_GROUPS: Record<ThemeKey, BuiltinSong['id']> = {
  // 12 Royal & Nikah (4 groups of 3)
  emerald: 'romantic',
  blush: 'romantic',
  sapphire: 'romantic',
  heritage: 'dupatta',
  grace: 'dupatta',
  'obsidian-gold': 'dupatta',
  'mughal-ivory': 'nachange',
  'ruby-darbar': 'nachange',
  'nizami-teal': 'nachange',
  'champagne-silk': 'romantic',
  'ivory-daisy-nikah': 'romantic',
  'rose-gazebo-nikah': 'romantic',
  // 12 Hindu & Mandir (4 groups of 3)
  'kashi-mandir': 'romantic',
  'udaipur-mandap': 'romantic',
  'south-gopuram': 'romantic',
  'vrindavan-mandir': 'dupatta',
  'tirupati-shrine': 'dupatta',
  'jaipur-surya': 'dupatta',
  'himalayan-shiva': 'nachange',
  'amrit-sarovar': 'nachange',
  'peshwa-mandap': 'nachange',
  'bengali-alpana': 'romantic',
  'crimson-udaipur-scroll': 'romantic',
  'garden-lake-mandap': 'romantic',
};

export function getDefaultSongForTheme(themeKey: ThemeKey): BuiltinSong {
  const songId = THEME_SONG_GROUPS[themeKey] || 'romantic';
  return BUILTIN_SONGS.find((s) => s.id === songId) || BUILTIN_SONGS[0];
}
export const CREATOR_SIGNATURE = 'Royal Invite Studio';
export const CREATOR_AUTHOR = 'SK';
export const CREATOR_LINK_TAG = 'Royal-Invite-Studio-SK';
export const STUDIO_WHATSAPP_NUMBER = '917385852596';
export const STUDIO_WHATSAPP_DISPLAY = '7385852596';
export const OWNER_UPI_NAME = 'SK';
export const OWNER_GPAY_QR_IMAGE = '/assets/aistudio/image_90a8e23d.png';

export const BISMILLAH_ARABIC = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ';
export const BISMILLAH_ENGLISH =
  'In the name of Allah, the Most Gracious, the Most Merciful';

export const HINDU_MANTRA_SANSKRIT = 'ॐ श्री गणेशाय नमः';
export const HINDU_MANTRA_ENGLISH =
  'In the auspicious name of Lord Ganesha · Shubh Vivah';

export const HINDU_NAMASTE_HINDI = '🙏 नमस्ते · सपरिवार सादर आमंत्रण';
export const HINDU_NAMASTE_ENGLISH = '🙏 Namaste · With Warmest Regards';

export const UNIVERSAL_GREETING_TITLE = 'With Warmth & Joyful Hearts';
export const UNIVERSAL_GREETING_SUBTITLE =
  'We warmly invite you and your family to celebrate together';

export const PROGRAMME_STYLE_OPTIONS: {
  key: ProgrammeStyle;
  label: string;
  shortDesc: string;
}[] = [
  {
    key: 'carousel',
    label: 'Slide Cards',
    shortDesc: 'Swipeable cards with ritual motifs (Haldi, Mehendi, Vivah)',
  },
  {
    key: 'booklet',
    label: 'Flip Book',
    shortDesc: 'One dedicated royal page per ceremony with page flip',
  },
  {
    key: 'arch-chart',
    label: 'Arch Charts',
    shortDesc: 'Ornate temple/palace arched ceremony chart grid',
  },
  {
    key: 'timeline',
    label: 'Royal Timeline',
    shortDesc: 'Classic vertical ceremonial schedule grouped by day',
  },
];

export const LANGUAGE_PRESETS: {
  id: string;
  label: string;
  languages: LangCode[];
  hint: string;
}[] = [
  {
    id: 'en-hi',
    label: 'English + हिन्दी',
    languages: ['en', 'hi'],
    hint: 'Clean bilingual invitation in English & Hindi',
  },
  {
    id: 'en-ur',
    label: 'English + اردو',
    languages: ['en', 'ur'],
    hint: 'Classic bilingual format in English & Urdu',
  },
  {
    id: 'all-3',
    label: 'All 3 (EN + HI + UR)',
    languages: ['en', 'hi', 'ur'],
    hint: 'Guests can toggle smoothly between English, Hindi & Urdu',
  },
  {
    id: 'en-only',
    label: 'English Only',
    languages: ['en'],
    hint: 'Single clean international English invitation',
  },
];

export const LEGACY_THEME_FALLBACK: Record<string, ThemeKey> = {
  'amethyst-night': 'ruby-darbar',
  'taj-moonlight': 'sapphire',
  'saffron-haveli': 'heritage',
  'jade-pavilion': 'emerald',
  'lavender-orchard': 'blush',
};

export function resolveThemeKey(raw?: string): ThemeKey {
  const key = (raw || '').toLowerCase();
  if (key in THEMES) return key as ThemeKey;
  if (key in LEGACY_THEME_FALLBACK) return LEGACY_THEME_FALLBACK[key];
  return 'emerald';
}

export const THEMES: Record<ThemeKey, ThemeMeta> = {
  // === 10 ROYAL & NIKAH THEMES ===
  emerald: {
    key: 'emerald',
    name: 'Royal Emerald',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'sage-ribbon-lace',
    openingLabel: 'Sage Lace Ribbon Folio',
    openingSummary:
      'Sage green lace doors tied with a satin ribbon & botanical wax seal untie & fold outward.',
    programmeStyle: 'timeline',
    programmeLabel: 'Royal Timeline',
    artwork: '/assets/aistudio/emerald_b724d3fd.webp',
    palette: {
      page: '#1d2a1a',
      ink: '#f4efdc',
      head: '#e8cf93',
      linen: '#d3c3aa',
      btn: '#4d6a47',
      wall: '#3a4b35',
      accent: '#b6975c',
      foilA: '#d6dcc5',
      foilB: '#5d6648',
      t1: '#e9a6b6',
      t2: '#e8c26c',
      t3: '#b9a3e3',
      t4: '#a6d394',
    },
  },
  blush: {
    key: 'blush',
    name: 'Rose Gold Blush',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'blush-palace-arch',
    openingLabel: 'Blush Palace Arch Doors',
    openingSummary:
      'Carved blush-pink & gold Mughal arched doors glide slowly apart with chandelier glow.',
    programmeStyle: 'carousel',
    programmeLabel: 'Slide Cards',
    artwork: '/assets/aistudio/blush_9f6d0dff.webp',
    palette: {
      page: '#2e1a24',
      ink: '#f8ecef',
      head: '#f2cfb0',
      linen: '#efe0d6',
      btn: '#9a6171',
      wall: '#6e3b4c',
      accent: '#c99499',
      foilA: '#f7dcd3',
      foilB: '#b07886',
      t1: '#f5eee0',
      t2: '#f4b79c',
      t3: '#c4a4ea',
      t4: '#e7c47a',
    },
  },
  sapphire: {
    key: 'sapphire',
    name: 'Royal Sapphire',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'laser-gate',
    openingLabel: 'Laser-Cut Gate & Zoom',
    openingSummary:
      'Ornate sapphire filigree double gates swing open & zoom inside the palace.',
    programmeStyle: 'arch-chart',
    programmeLabel: 'Arch Charts',
    artwork: '/src/assets/images/sapphire_palace_arch_1797651882303.jpg',
    gatePreview: '/assets/aistudio/image_31b8daa8.png',
    palette: {
      page: '#121b2e',
      ink: '#f2f4fa',
      head: '#ebd093',
      linen: '#d2dae8',
      btn: '#28457a',
      wall: '#182540',
      accent: '#c5a45d',
      foilA: '#d9e3f5',
      foilB: '#2f4b82',
      t1: '#9dc0f5',
      t2: '#ebd093',
      t3: '#c0b2f0',
      t4: '#95d9c3',
    },
  },
  heritage: {
    key: 'heritage',
    name: 'Royal Heritage',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'linen-monogram-plaque',
    openingLabel: 'Sage Linen Pocket Doors',
    openingSummary:
      'Textured linen split doors with a dynamic monogram plaque slide horizontally apart.',
    programmeStyle: 'booklet',
    programmeLabel: 'Flip Book',
    artwork: '/assets/aistudio/heritage_d1e65f2d.webp',
    palette: {
      page: '#2c1510',
      ink: '#f7ead6',
      head: '#f0cf8a',
      linen: '#e6d2bd',
      btn: '#7a3b2e',
      wall: '#5a1e18',
      accent: '#c59247',
      foilA: '#f0dcb0',
      foilB: '#8a4b34',
      t1: '#e8a3a0',
      t2: '#f0c66c',
      t3: '#9fb3e8',
      t4: '#efdcb9',
    },
  },
  grace: {
    key: 'grace',
    name: 'Royal Grace',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'french-glass-arch',
    openingLabel: 'Parisian French Glass Doors',
    openingSummary:
      'White & gilded wrought-iron frosted glass double doors swing open into warm light.',
    programmeStyle: 'carousel',
    programmeLabel: 'Slide Cards',
    artwork: '/assets/aistudio/grace_b1276ecc.webp',
    palette: {
      page: '#1b2a1c',
      ink: '#f2f1e4',
      head: '#e6d59a',
      linen: '#e8e3d1',
      btn: '#5d7a5a',
      wall: '#586958',
      accent: '#b39d69',
      foilA: '#e6efd9',
      foilB: '#7f9877',
      t1: '#f0c3cf',
      t2: '#ebcd84',
      t3: '#c8b6e8',
      t4: '#abd0a2',
    },
  },
  'obsidian-gold': {
    key: 'obsidian-gold',
    name: 'Obsidian 24K Gold',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'palace-ivory-doors',
    openingLabel: 'Grand Ivory Palace Doors',
    openingSummary:
      'Carved ivory-gold floral palace doors with silk drapes & lanterns swing wide open.',
    programmeStyle: 'arch-chart',
    programmeLabel: 'Arch Charts',
    artwork: '/src/assets/images/obsidian_gold_palace_1797657959097.jpg',
    palette: {
      page: '#121318',
      ink: '#f6f2e9',
      head: '#f0cf80',
      linen: '#dcd6c8',
      btn: '#8f6f29',
      wall: '#1c1e26',
      accent: '#cfa84e',
      foilA: '#f5e4b8',
      foilB: '#7a5f22',
      t1: '#e6c67c',
      t2: '#d9b56c',
      t3: '#a8b7d4',
      t4: '#d6c394',
    },
  },
  'mughal-ivory': {
    key: 'mughal-ivory',
    name: 'Mughal Ivory Pearl',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'envelope',
    openingLabel: 'Pearl Wax Envelope',
    openingSummary:
      'Ivory pearl wax-sealed envelope featuring couple names unfolds smoothly.',
    programmeStyle: 'booklet',
    programmeLabel: 'Flip Book',
    artwork: '/assets/aistudio/grace_b1276ecc.webp',
    artFilter: 'sepia(0.22) brightness(0.96) contrast(1.04)',
    palette: {
      page: '#272219',
      ink: '#faf6eb',
      head: '#ebd08f',
      linen: '#efe9da',
      btn: '#7d6840',
      wall: '#52442c',
      accent: '#bfa05e',
      foilA: '#f5ecd4',
      foilB: '#7a6740',
      t1: '#ebd2a0',
      t2: '#e8b9a0',
      t3: '#b8c4db',
      t4: '#c6d6b0',
    },
  },
  'ruby-darbar': {
    key: 'ruby-darbar',
    name: 'Ruby Velvet Darbar',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'auditorium',
    openingLabel: 'Darbar Stage Curtains',
    openingSummary:
      'Deep ruby stage drapes part from the center revealing the Mughal darbar.',
    programmeStyle: 'carousel',
    programmeLabel: 'Slide Cards',
    artwork: '/assets/aistudio/heritage_d1e65f2d.webp',
    artFilter: 'hue-rotate(-14deg) saturate(1.18)',
    palette: {
      page: '#2a0f17',
      ink: '#fbeff2',
      head: '#f2cb85',
      linen: '#edd7dc',
      btn: '#8b1f3b',
      wall: '#521122',
      accent: '#cfa052',
      foilA: '#f5d7dc',
      foilB: '#7d1e37',
      t1: '#f09db5',
      t2: '#f2cb85',
      t3: '#c29fe0',
      t4: '#e8b498',
    },
  },
  'nizami-teal': {
    key: 'nizami-teal',
    name: 'Nizami Peacock Teal',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'emerald-diamond-fold',
    openingLabel: 'Emerald Diamond Gatefold',
    openingSummary:
      'Four diamond-cut pearl & emerald flaps unfold outward when the wax seal opens.',
    programmeStyle: 'arch-chart',
    programmeLabel: 'Arch Charts',
    artwork: '/src/assets/images/sapphire_palace_arch_1797651882303.jpg',
    artFilter: 'hue-rotate(-28deg) saturate(1.12)',
    palette: {
      page: '#0f2326',
      ink: '#edf7f6',
      head: '#ebd08a',
      linen: '#d2e5e4',
      btn: '#1f6468',
      wall: '#133d40',
      accent: '#c7a454',
      foilA: '#d4eceb',
      foilB: '#1d5e62',
      t1: '#86d6d2',
      t2: '#ebd08a',
      t3: '#9cbbe8',
      t4: '#a0ddb8',
    },
  },
  'champagne-silk': {
    key: 'champagne-silk',
    name: 'Champagne Silk',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'blush-scallop-bow',
    openingLabel: 'Blush Scallop Bow Doors',
    openingSummary:
      'Curved scalloped cream floral panels & burgundy satin bow unfold gracefully.',
    programmeStyle: 'timeline',
    programmeLabel: 'Royal Timeline',
    artwork: '/assets/aistudio/blush_9f6d0dff.webp',
    artFilter: 'hue-rotate(24deg) sepia(0.18) brightness(1.02)',
    palette: {
      page: '#29201c',
      ink: '#fbf4ee',
      head: '#f0cfa3',
      linen: '#f2e5d8',
      btn: '#8e6650',
      wall: '#573d31',
      accent: '#c9a176',
      foilA: '#f7e5d2',
      foilB: '#8a624b',
      t1: '#f0c6b1',
      t2: '#f0cfa3',
      t3: '#cbb6dc',
      t4: '#d4cfa0',
    },
  },
  'ivory-daisy-nikah': {
    key: 'ivory-daisy-nikah',
    name: 'Ivory Daisy Nikah',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'french-glass-arch',
    openingLabel: 'French Glass Arch Doors',
    openingSummary:
      'Frosted gold-scroll French double doors swing gently open onto glowing florals.',
    programmeStyle: 'timeline',
    programmeLabel: 'Royal Timeline',
    artwork: '/src/assets/images/ivory_daisy_nikah_1797711714280.jpg',
    palette: {
      page: '#2a241a',
      ink: '#fcf8ee',
      head: '#ebd08f',
      linen: '#f0eadb',
      btn: '#8a7241',
      wall: '#4d412c',
      accent: '#c7a762',
      foilA: '#f8f0da',
      foilB: '#856c3a',
      t1: '#f0d8a8',
      t2: '#d5e0b8',
      t3: '#f2e0be',
      t4: '#b8cfb8',
    },
  },
  'rose-gazebo-nikah': {
    key: 'rose-gazebo-nikah',
    name: 'Rose Gazebo Nikah',
    tradition: 'nikah',
    categoryLabel: 'Royal Palace',
    openingStyle: 'heart-join',
    openingLabel: 'Rose Heart Join & Zoom',
    openingSummary:
      'Romantic twin heart halves unite & zoom onto the rose-draped marble Nikah gazebo.',
    programmeStyle: 'carousel',
    programmeLabel: 'Slide Cards',
    artwork: '/src/assets/images/rose_gazebo_nikah_1797711713116.jpg',
    palette: {
      page: '#2c161b',
      ink: '#fcf2f3',
      head: '#f2cfa3',
      linen: '#f2e3e5',
      btn: '#8b2939',
      wall: '#541923',
      accent: '#cc919a',
      foilA: '#fae3e6',
      foilB: '#8a2d3d',
      t1: '#f4b0bc',
      t2: '#f2cfa3',
      t3: '#c8d6be',
      t4: '#e8b6a0',
    },
  },

  // === 12 HINDU / NON-MUSLIM MANDIR & CULTURAL THEMES ===
  'kashi-mandir': {
    key: 'kashi-mandir',
    name: 'Kashi Ghat Mandir',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'auditorium',
    openingLabel: 'Mandir Darshan Curtains',
    openingSummary:
      'Saffron & crimson temple stage curtains part to reveal the Kashi Ganga Mandir.',
    programmeStyle: 'booklet',
    programmeLabel: 'Flip Book',
    artwork: '/src/assets/images/kashi_mandir_arch_1797657957360.jpg',
    palette: {
      page: '#2e160d',
      ink: '#fcf0df',
      head: '#f5cb75',
      linen: '#f2dfca',
      btn: '#b5461f',
      wall: '#6e2212',
      accent: '#d99938',
      foilA: '#fae3b4',
      foilB: '#a8471f',
      t1: '#f5a962',
      t2: '#f5cf73',
      t3: '#e89074',
      t4: '#f0c686',
    },
  },
  'udaipur-mandap': {
    key: 'udaipur-mandap',
    name: 'Udaipur Mandap',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'palace-ivory-doors',
    openingLabel: 'Ivory Floral Palace Doors',
    openingSummary:
      'Grand carved ivory-gold palace doors with floral garlands & lanterns swing open.',
    programmeStyle: 'arch-chart',
    programmeLabel: 'Arch Charts',
    artwork: '/src/assets/images/udaipur_mandap_arch_1797657957890.jpg',
    palette: {
      page: '#2a1816',
      ink: '#fbf1e4',
      head: '#f2c97c',
      linen: '#f2e4d5',
      btn: '#9c362e',
      wall: '#5e211c',
      accent: '#d19843',
      foilA: '#fae4be',
      foilB: '#993e2e',
      t1: '#f4a288',
      t2: '#f5ce7c',
      t3: '#d1a8e2',
      t4: '#f0b880',
    },
  },
  'south-gopuram': {
    key: 'south-gopuram',
    name: 'South Gopuram Temple',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'envelope',
    openingLabel: 'Sacred Temple Envelope',
    openingSummary:
      'Gold-sealed Patrika envelope opens to reveal the Dravidian Gopuram temple.',
    programmeStyle: 'carousel',
    programmeLabel: 'Slide Cards',
    artwork: '/src/assets/images/south_gopuram_temple_1797657958029.jpg',
    palette: {
      page: '#1f2314',
      ink: '#faf3e1',
      head: '#f0c96e',
      linen: '#eae0c8',
      btn: '#8a5219',
      wall: '#4d3113',
      accent: '#cf9e3e',
      foilA: '#f7e5b7',
      foilB: '#7a521b',
      t1: '#a8cf7a',
      t2: '#f0c96e',
      t3: '#e8a87c',
      t4: '#d9c779',
    },
  },
  'vrindavan-mandir': {
    key: 'vrindavan-mandir',
    name: 'Vrindavan Mandir',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'heart-join',
    openingLabel: 'Lotus Heart Join & Zoom',
    openingSummary:
      'Twin heart halves join & zoom into the Vrindavan lotus courtyard shrine.',
    programmeStyle: 'booklet',
    programmeLabel: 'Flip Book',
    artwork: '/src/assets/images/vrindavan_mandir_arch_1797657958332.jpg',
    palette: {
      page: '#12272c',
      ink: '#f5f4e9',
      head: '#f2ce7c',
      linen: '#dfebe8',
      btn: '#1f6c70',
      wall: '#16454a',
      accent: '#cfa34e',
      foilA: '#dff2ef',
      foilB: '#256c70',
      t1: '#f0a6ba',
      t2: '#f5cf78',
      t3: '#88d1cf',
      t4: '#b8dc99',
    },
  },
  'tirupati-shrine': {
    key: 'tirupati-shrine',
    name: 'Tirupati Sanctum',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'ribbon-gate',
    openingLabel: 'Sanctum Ribbon Gate',
    openingSummary:
      'Pull the golden toran ribbon down to unveil the diya-lit Ganesha sanctum.',
    programmeStyle: 'arch-chart',
    programmeLabel: 'Arch Charts',
    artwork: '/src/assets/images/tirupati_shrine_arch_1797657958671.jpg',
    palette: {
      page: '#29150e',
      ink: '#fcf0df',
      head: '#f7c865',
      linen: '#f3e1c9',
      btn: '#a33b1c',
      wall: '#5c2112',
      accent: '#d99e32',
      foilA: '#fde3aa',
      foilB: '#9e471a',
      t1: '#f59f7a',
      t2: '#f7cc6a',
      t3: '#e5b37c',
      t4: '#f0c878',
    },
  },
  'jaipur-surya': {
    key: 'jaipur-surya',
    name: 'Jaipur Surya Palace',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'blush-palace-arch',
    openingLabel: 'Blush Palace Arch Doors',
    openingSummary:
      'Rose-gold carved palace double doors glide apart revealing warm golden light.',
    programmeStyle: 'carousel',
    programmeLabel: 'Slide Cards',
    artwork: '/src/assets/images/jaipur_surya_palace_1797659354661.jpg',
    palette: {
      page: '#2b141a',
      ink: '#fcf2e8',
      head: '#f5cb75',
      linen: '#f2ded4',
      btn: '#a63a47',
      wall: '#611d27',
      accent: '#d99e42',
      foilA: '#fbe5be',
      foilB: '#993a42',
      t1: '#f29ea8',
      t2: '#f5cb75',
      t3: '#f2b885',
      t4: '#d9cf8a',
    },
  },
  'himalayan-shiva': {
    key: 'himalayan-shiva',
    name: 'Himalayan Shiva Mandir',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'linen-monogram-plaque',
    openingLabel: 'Linen Monogram Sliding Doors',
    openingSummary:
      'Textured sage linen sliding pocket doors reveal the serene mountain shrine.',
    programmeStyle: 'booklet',
    programmeLabel: 'Flip Book',
    artwork: '/src/assets/images/himalayan_shiva_mandir_1797659355613.jpg',
    palette: {
      page: '#1b1d2b',
      ink: '#f5f2eb',
      head: '#f0ca75',
      linen: '#e5e2d8',
      btn: '#4c577d',
      wall: '#2b324a',
      accent: '#cfa04c',
      foilA: '#f5e4bc',
      foilB: '#4c577d',
      t1: '#a6b7e8',
      t2: '#f0ca75',
      t3: '#e8aa82',
      t4: '#a8cfb8',
    },
  },
  'amrit-sarovar': {
    key: 'amrit-sarovar',
    name: 'Amrit Sarovar Pavilion',
    tradition: 'hindu',
    categoryLabel: 'Anand Karaj · Heritage',
    openingStyle: 'emerald-diamond-fold',
    openingLabel: 'Emerald Diamond Gatefold',
    openingSummary:
      'Four jeweled diamond-cut envelope flaps unfold to reveal the golden dome.',
    programmeStyle: 'arch-chart',
    programmeLabel: 'Arch Charts',
    artwork: '/src/assets/images/amrit_sarovar_pavilion_1797659355442.jpg',
    palette: {
      page: '#162436',
      ink: '#faf6eb',
      head: '#f5cf6e',
      linen: '#ece4d0',
      btn: '#b8761c',
      wall: '#263f5e',
      accent: '#dba43b',
      foilA: '#fae5b4',
      foilB: '#a66d1b',
      t1: '#f5cf6e',
      t2: '#9dc4eb',
      t3: '#f0b282',
      t4: '#b4dbb8',
    },
  },
  'peshwa-mandap': {
    key: 'peshwa-mandap',
    name: 'Peshwa Wada Mandap',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'sage-ribbon-lace',
    openingLabel: 'Lace Ribbon Folio Doors',
    openingSummary:
      'Embossed floral lace double doors untie their satin ribbon & fold wide open.',
    programmeStyle: 'timeline',
    programmeLabel: 'Royal Timeline',
    artwork: '/src/assets/images/peshwa_wada_mandap_1797659356873.jpg',
    palette: {
      page: '#2c1218',
      ink: '#fbf2e6',
      head: '#f2ca70',
      linen: '#efe1cf',
      btn: '#8f2438',
      wall: '#571522',
      accent: '#cfa03c',
      foilA: '#fae4b4',
      foilB: '#852235',
      t1: '#f09ba8',
      t2: '#f2ca70',
      t3: '#b8cf88',
      t4: '#e8b67c',
    },
  },
  'bengali-alpana': {
    key: 'bengali-alpana',
    name: 'Shantiniketan Alpana',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'blush-scallop-bow',
    openingLabel: 'Scalloped Floral Bow Doors',
    openingSummary:
      'Wavy scalloped botanical panels untie their burgundy bow to open.',
    programmeStyle: 'carousel',
    programmeLabel: 'Slide Cards',
    artwork: '/src/assets/images/shantiniketan_alpana_mandap_1797659357598.jpg',
    palette: {
      page: '#2b120e',
      ink: '#fcf3e8',
      head: '#f5cc72',
      linen: '#f2e2d4',
      btn: '#ad2e24',
      wall: '#691b14',
      accent: '#d99e42',
      foilA: '#fbe4b8',
      foilB: '#9e2b22',
      t1: '#f29e8e',
      t2: '#f5cc72',
      t3: '#e8c48e',
      t4: '#bad496',
    },
  },
  'crimson-udaipur-scroll': {
    key: 'crimson-udaipur-scroll',
    name: 'Royal Udaipur Scroll',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'crimson-rose-leather',
    openingLabel: 'Crimson Rose Leather Doors',
    openingSummary:
      'Deep burgundy embossed rose-leather double doors unseal & glide smoothly apart.',
    programmeStyle: 'booklet',
    programmeLabel: 'Flip Book',
    artwork: '/src/assets/images/crimson_udaipur_scroll_1797711715990.jpg',
    palette: {
      page: '#2b1315',
      ink: '#fcf1e6',
      head: '#f5cb75',
      linen: '#f2e0d6',
      btn: '#9e2632',
      wall: '#5c181f',
      accent: '#d69c40',
      foilA: '#fce4b8',
      foilB: '#962c34',
      t1: '#f49ca4',
      t2: '#f5cb75',
      t3: '#7dc2c2',
      t4: '#f0b880',
    },
  },
  'garden-lake-mandap': {
    key: 'garden-lake-mandap',
    name: 'Sunrise Lake Mandap',
    tradition: 'hindu',
    categoryLabel: 'Heritage Mandap',
    openingStyle: 'french-glass-arch',
    openingLabel: 'French Glass Garden Doors',
    openingSummary:
      'Arched frosted-glass double doors swing open onto the sunrise lake mandap.',
    programmeStyle: 'carousel',
    programmeLabel: 'Slide Cards',
    artwork: '/src/assets/images/garden_lake_mandap_1797711714907.jpg',
    palette: {
      page: '#12282d',
      ink: '#fcf5ec',
      head: '#f7cf86',
      linen: '#e4eeec',
      btn: '#b8426f',
      wall: '#18424a',
      accent: '#e09a78',
      foilA: '#fde9d2',
      foilB: '#256b73',
      t1: '#f5a6be',
      t2: '#f7cf86',
      t3: '#88d6d6',
      t4: '#c0df9e',
    },
  },
};

export const THEME_LIST: ThemeMeta[] = [
  // 12 Royal & Nikah
  THEMES.emerald,
  THEMES.blush,
  THEMES.sapphire,
  THEMES.heritage,
  THEMES.grace,
  THEMES['obsidian-gold'],
  THEMES['mughal-ivory'],
  THEMES['ruby-darbar'],
  THEMES['nizami-teal'],
  THEMES['champagne-silk'],
  THEMES['ivory-daisy-nikah'],
  THEMES['rose-gazebo-nikah'],
  // 12 Hindu / Non-Muslim Mandir & Cultural
  THEMES['kashi-mandir'],
  THEMES['udaipur-mandap'],
  THEMES['south-gopuram'],
  THEMES['vrindavan-mandir'],
  THEMES['tirupati-shrine'],
  THEMES['jaipur-surya'],
  THEMES['himalayan-shiva'],
  THEMES['amrit-sarovar'],
  THEMES['peshwa-mandap'],
  THEMES['bengali-alpana'],
  THEMES['crimson-udaipur-scroll'],
  THEMES['garden-lake-mandap'],
];

export function getThemeDesignNumber(themeKey: string): number {
  const resolved = resolveThemeKey(themeKey);
  const idx = THEME_LIST.findIndex((t) => t.key === resolved);
  return idx >= 0 ? idx + 1 : 1;
}

export function formatDesignLabel(themeKey: string): string {
  const resolved = resolveThemeKey(themeKey);
  const idx = THEME_LIST.findIndex((t) => t.key === resolved);
  const meta = idx >= 0 ? THEME_LIST[idx] : THEME_LIST[0];
  const num = idx >= 0 ? idx + 1 : 1;
  return `#${num} — ${meta.name} (${meta.categoryLabel})`;
}

export const NIKAH_DEFAULT_EVENTS: WeddingEvent[] = [
  {
    name: 'Dholki & Mayoon',
    name_ur: 'ڈھولکی و مایوں',
    name_hi: 'ढोलकी एवं मायूं',
    date: '2027-02-13',
    time: '16:30',
    subtitle: 'Ubtan, yellow blooms & evening folk melodies',
    ritual: 'haldi',
  },
  {
    name: 'Rasm-e-Heena / Mehendi',
    name_ur: 'رسمِ حنا و مہندی',
    name_hi: 'रस्म-ए-हिना / मेहंदी',
    date: '2027-02-14',
    time: '18:30',
    subtitle: 'Henna artistry, floral swing & festive treats',
    ritual: 'mehendi',
  },
  {
    name: 'Nikah Ceremony',
    name_ur: 'تقریبِ نکاح',
    name_hi: 'पवित्र निकाह समारोह',
    date: '2027-02-15',
    time: '19:00',
    subtitle: 'Sacred vows & dua beneath the royal palace arch',
    ritual: 'nikah',
  },
  {
    name: 'Walima & Grand Reception',
    name_ur: 'دعوتِ ولیمہ و استقبالیہ',
    name_hi: 'वलीमा एवं प्रीतिभोज',
    date: '2027-02-16',
    time: '19:30',
    subtitle: 'Royal banquet dinner celebrating the newlyweds',
    ritual: 'walima',
  },
];

export const HINDU_DEFAULT_EVENTS: WeddingEvent[] = [
  {
    name: 'Haldi Ubtan',
    name_ur: 'ہلدی کی رسم',
    name_hi: 'हल्दी एवं उबटन',
    date: '2027-02-13',
    time: '10:30',
    subtitle: 'Sacred turmeric blessings, marigold showers & dholak',
    ritual: 'haldi',
  },
  {
    name: 'Mehendi Rasam',
    name_ur: 'مہندی کی تقریب',
    name_hi: 'मेहंदी रस्म',
    date: '2027-02-13',
    time: '16:30',
    subtitle: 'Bridal henna courtyard, bangles & afternoon high tea',
    ritual: 'mehendi',
  },
  {
    name: 'Sangeet Sandhya',
    name_ur: 'سنگیت کی شام',
    name_hi: 'संगीत संध्या',
    date: '2027-02-14',
    time: '19:00',
    subtitle: 'Musical evening, family dances & cultural gala',
    ritual: 'sangeet',
  },
  {
    name: 'Baraat, Varmala & Pheras',
    name_ur: 'بارات اور شبھ ویواہ',
    name_hi: 'बारात, वरमाला एवं सप्तपदी फेरे',
    date: '2027-02-15',
    time: '19:30',
    subtitle: 'Royal procession, garland exchange & seven sacred vows',
    ritual: 'vivah',
  },
  {
    name: 'Ashirwad Reception',
    name_ur: 'آشیرواد استقبالیہ',
    name_hi: 'आशीर्वाद प्रीतिभोज',
    date: '2027-02-16',
    time: '20:00',
    subtitle: 'Warm blessings & grand traditional feast',
    ritual: 'reception',
  },
];

export const DEMO_INVITE: InviteData = {
  theme: 'emerald',
  tradition: 'nikah',
  programmeStyle: 'timeline',
  languages: ['en', 'ur'],
  bride: 'Ayesha',
  groom: 'Ahmed',
  bride_of: 'Daughter of Mr. & Mrs. Rahman',
  bride_tag: 'MBBS, MD',
  groom_of: 'Son of Mr. & Mrs. Ali',
  groom_tag: 'B.E., M.S.',
  date: '2027-02-15',
  time: '19:00',
  venue: 'The Royal Palace',
  address: 'Mumbai, Maharashtra',
  maps: '',
  host: 'Together with our families',
  message:
    'With grateful hearts, we request the honour of your presence as we begin a beautiful new chapter.',
  whatsapp: '',
  music: DEFAULT_SONG_URL,
  photo: '',
  dress_women: '',
  dress_men: '',
  transport: 'Shuttle service from the city centre, pick-up at 6:30 PM',
  accommodation:
    'Special rates at a hotel close to the venue. Please mention the wedding when booking.',
  gifts:
    'Your love, blessings and presence are the greatest gifts we could ask for.',
  bride_ur: 'عائشہ',
  groom_ur: 'احمد',
  bride_of_ur: 'بنت جناب رحمٰن صاحب',
  bride_tag_ur: 'ایم بی بی ایس، ایم ڈی',
  groom_of_ur: 'ابن جناب علی صاحب',
  groom_tag_ur: 'بی ای، ایم ایس',
  host_ur: 'اہلِ خانہ کی جانب سے',
  venue_ur: 'دی رائل پیلس',
  address_ur: 'ممبئی، مہاراشٹر',
  message_ur:
    'محبت اور دعاؤں کے ساتھ، ہم آپ کو اپنی نئی زندگی کے آغاز کی خوشی میں شرکت کی دعوت دیتے ہیں۔',
  dress_women_ur: '',
  dress_men_ur: '',
  transport_ur: 'سٹی سینٹر سے شٹل سروس، شام ۶:۳۰ بجے',
  accommodation_ur: 'ویڈنگ ہال کے قریب ایک ہوٹل میں خصوصی رعایتی نرخ',
  gifts_ur:
    'آپ کی محبت، دعائیں اور موجودگی ہمارے لیے سب سے بڑا تحفہ ہے',
  bride_hi: 'आयशा',
  groom_hi: 'अहमद',
  bride_of_hi: 'सुपुत्री श्री एवं श्रीमती रहमान',
  bride_tag_hi: 'एमबीबीएस, एमडी',
  groom_of_hi: 'सुपुत्र श्री एवं श्रीमती अली',
  groom_tag_hi: 'बी.ई., एम.एस.',
  host_hi: 'समस्त परिवार की ओर से',
  venue_hi: 'द रॉयल पैलेस',
  address_hi: 'मुंबई, महाराष्ट्र',
  message_hi:
    'सप्रेम निमंत्रण! इस पावन अवसर पर आपके स्नेह एवं आशीर्वाद की कामना के साथ पधारने का आग्रह करते हैं।',
  dress_women_hi: '',
  dress_men_hi: '',
  transport_hi: 'शहर केंद्र से शाम 6:30 बजे शटल सेवा उपलब्ध है',
  accommodation_hi: 'समारोह स्थल के निकट अतिथि आवास उपलब्ध है',
  gifts_hi: 'आपका स्नेह, दुआएँ एवं उपस्थिति ही हमारा सबसे बड़ा उपहार है',
  events: NIKAH_DEFAULT_EVENTS,
};

export const HINDU_DEMO_INVITE: InviteData = {
  theme: 'kashi-mandir',
  tradition: 'hindu',
  programmeStyle: 'booklet',
  languages: ['en', 'hi'],
  bride: 'Ananya',
  groom: 'Aarav',
  bride_of: 'Daughter of Smt. Meera & Shri Rajesh Sharma',
  bride_tag: 'B.Arch, Interior Designer',
  groom_of: 'Son of Smt. Kavita & Shri Vikram Verma',
  groom_tag: 'M.Tech, Lead Architect',
  date: '2027-02-15',
  time: '19:30',
  venue: 'Dashashwamedh Heritage Mandap',
  address: 'Varanasi, Uttar Pradesh',
  maps: '',
  host: 'With blessings of Sharma & Verma Families',
  message:
    'Namaste! With the divine blessings of elders and the almighty, we joyfully invite you to grace the auspicious Shubh Vivah ceremony.',
  whatsapp: '',
  music: DEFAULT_SONG_URL,
  photo: '',
  dress_women: '',
  dress_men: '',
  transport: 'Complimentary shuttle service from Varanasi Cantt & airport',
  accommodation:
    'Guest suites reserved near the temple courtyard. Kindly mention Sharma-Verma Vivah.',
  gifts:
    'Your warm presence, blessings, and good wishes are our most cherished gifts.',
  bride_ur: 'اننیا',
  groom_ur: 'آرو',
  bride_of_ur: 'دختر شری راجیش شرما و میرا دیوی',
  bride_tag_ur: 'بی آرک، انٹیریئر ڈیزائنر',
  groom_of_ur: 'فرزند شری وکرم ورما و کویتا دیوی',
  groom_tag_ur: 'ایم ٹیک، لیڈ آرکیٹیکٹ',
  host_ur: 'شرما اور ورما خاندانوں کی جانب سے',
  venue_ur: 'دشاشومیدھ ہیریٹیج منڈپ',
  address_ur: 'وارانسی، اتر پردیش',
  message_ur:
    'نمسکار! بزرگوں کی دعاؤں کے ساتھ ہم آپ کو شبھ ویواہ کی تقریب میں شرکت کی پُرخلوص دعوت دیتے ہیں۔',
  dress_women_ur: '',
  dress_men_ur: '',
  transport_ur: 'اسٹیشن اور ایئرپورٹ سے شٹل سروس موجود ہے',
  accommodation_ur: 'مندر کے قریب مہمان خانوں کا خصوصی انتظام ہے',
  gifts_ur: 'آپ کی موجودگی اور دعائیں ہمارے لیے سب سے قیمتی تحفہ ہیں',
  bride_hi: 'अनन्या',
  groom_hi: 'आरव',
  bride_of_hi: 'श्रीमती मीरा एवं श्री राजेश शर्मा की सुपुत्री',
  bride_tag_hi: 'बी.आर्क, इंटीरियर डिज़ाइनर',
  groom_of_hi: 'श्रीमती कविता एवं श्री विक्रम वर्मा के सुपुत्र',
  groom_tag_hi: 'एम.टेक, लीड आर्किटेक्ट',
  host_hi: 'शर्मा एवं वर्मा परिवार के स्नेहिल आमंत्रण सहित',
  venue_hi: 'दशाश्वमेध हेरिटेज मंडप',
  address_hi: 'वाराणसी, उत्तर प्रदेश',
  message_hi:
    'नमस्ते! बड़ों के आशीर्वाद एवं ईश्वर की कृपा से, हम आपको इस पावन शुभ विवाह समारोह में सपरिवार पधारने का स्नेहपूर्ण निमंत्रण देते हैं।',
  dress_women_hi: '',
  dress_men_hi: '',
  transport_hi: 'रेलवे स्टेशन व एयरपोर्ट से विशेष वाहन व्यवस्था उपलब्ध है',
  accommodation_hi: 'मंदिर प्रांगण के समीप अतिथि कक्ष आरक्षित हैं',
  gifts_hi: 'आपका स्नेह, आशीर्वाद और उपस्थिति ही हमारे लिए सबसे बड़ा उपहार है',
  events: HINDU_DEFAULT_EVENTS,
};

export function getThemeDemoInvite(themeKey: ThemeKey): InviteData {
  const meta = THEMES[themeKey] || THEMES.emerald;
  const themeSongUrl = getDefaultSongForTheme(meta.key).url;
  if (meta.tradition === 'nikah') {
    return {
      ...DEMO_INVITE,
      theme: meta.key,
      tradition: 'nikah',
      programmeStyle: meta.programmeStyle,
      music: themeSongUrl,
    };
  }

  if (meta.key === 'amrit-sarovar') {
    return {
      ...HINDU_DEMO_INVITE,
      theme: meta.key,
      tradition: 'hindu',
      programmeStyle: meta.programmeStyle,
      music: themeSongUrl,
      bride: 'Simran',
      groom: 'Harpreet',
      bride_hi: 'सिमरन',
      groom_hi: 'हरप्रीत',
      venue: 'Amrit Sarovar Darbar Pavilion',
      venue_hi: 'अमृत सरोवर दरबार मंडप',
      address: 'Amritsar, Punjab',
      address_hi: 'अमृतसर, पंजाब',
      events: [
        {
          name: 'Maiyan & Chooda',
          name_hi: 'माइयां एवं चूड़ा रस्म',
          name_ur: 'مائیاں و چوڑا',
          date: '2027-02-13',
          time: '11:00',
          subtitle: 'Sacred turmeric blessing & red bridal bangles',
          ritual: 'haldi',
        },
        {
          name: 'Mehendi & Jaggo',
          name_hi: 'मेहंदी एवं जाग्गो रात',
          name_ur: 'مہندی و جاگو',
          date: '2027-02-14',
          time: '18:30',
          subtitle: 'Traditional songs, dhol beats & illuminated kalash procession',
          ritual: 'sangeet',
        },
        {
          name: 'Milni & Anand Karaj',
          name_hi: 'मिलनी एवं आनंद कारज',
          name_ur: 'ملنی و آنند کارج',
          date: '2027-02-15',
          time: '10:30',
          subtitle: 'Morning hymns & four sacred Laavan vows',
          ritual: 'anand',
        },
        {
          name: 'Grand Reception',
          name_hi: 'भव्य प्रीतिभोज',
          name_ur: 'استقبالیہ',
          date: '2027-02-16',
          time: '19:30',
          subtitle: 'Celebratory dinner with family & friends',
          ritual: 'reception',
        },
      ],
    };
  }

  if (meta.key === 'south-gopuram' || meta.key === 'tirupati-shrine') {
    return {
      ...HINDU_DEMO_INVITE,
      theme: meta.key,
      tradition: 'hindu',
      programmeStyle: meta.programmeStyle,
      music: themeSongUrl,
      venue:
        meta.key === 'south-gopuram'
          ? 'Meenakshi Gopuram Mandapam'
          : 'Tirumala Sri Venkateswara Sanctum',
      venue_hi:
        meta.key === 'south-gopuram'
          ? 'मीनाक्षी गोपुरम मंडपम'
          : 'तिरुमला श्री वेंकटेश्वर मंडपम',
      address:
        meta.key === 'south-gopuram'
          ? 'Madurai, Tamil Nadu'
          : 'Tirupati, Andhra Pradesh',
      address_hi:
        meta.key === 'south-gopuram'
          ? 'मदुरै, तमिलनाडु'
          : 'तिरुपति, आंध्र प्रदेश',
      events: [
        {
          name: 'Pellikuturu & Haldi',
          name_hi: 'हल्दी एवं मंगल स्नान',
          name_ur: 'ہلدی تقریب',
          date: '2027-02-13',
          time: '09:30',
          subtitle: 'Auspicious turmeric ceremony & Nadaswaram melodies',
          ritual: 'haldi',
        },
        {
          name: 'Mehendi & Nalangu',
          name_hi: 'मेहंदी एवं नलंगु',
          name_ur: 'مہندی و نلنگو',
          date: '2027-02-14',
          time: '16:30',
          subtitle: 'Floral courtyard games, henna & silk sarees',
          ritual: 'mehendi',
        },
        {
          name: 'Kashi Yatra & Muhurtham',
          name_hi: 'काशी यात्रा एवं शुभ मुहूर्त',
          name_ur: 'کاشی یاترا و مہورت',
          date: '2027-02-15',
          time: '08:45',
          subtitle: 'Sacred Mangalsutra tying beneath temple bells',
          ritual: 'vivah',
        },
        {
          name: 'Sadhya & Reception',
          name_hi: 'साध्य महाभोज एवं आशीर्वाद',
          name_ur: 'سادھیا و استقبالیہ',
          date: '2027-02-15',
          time: '19:00',
          subtitle: 'Traditional banana-leaf feast & evening blessings',
          ritual: 'reception',
        },
      ],
    };
  }

  return {
    ...HINDU_DEMO_INVITE,
    theme: meta.key,
    tradition: 'hindu',
    programmeStyle: meta.programmeStyle,
    music: themeSongUrl,
  };
}

export interface EventCategoryMeta {
  key: EventCategory;
  label: string;
  shortDesc: string;
  defaultTradition: TraditionType;
  defaultTheme: ThemeKey;
  primaryLabel: string;
  secondaryLabel: string;
  venueLabel: string;
  supportsOwnBgHint: string;
}

export const EVENT_CATEGORIES: EventCategoryMeta[] = [
  {
    key: 'wedding-nikah',
    label: 'Royal Palace Wedding',
    shortDesc: 'Walima, Mehendi, Dholki & palace arch invitations',
    defaultTradition: 'nikah',
    defaultTheme: 'emerald',
    primaryLabel: "Bride's Name",
    secondaryLabel: "Groom's Name",
    venueLabel: 'Celebration Venue',
    supportsOwnBgHint: 'Keep royal palace art or upload couple photo',
  },
  {
    key: 'wedding-hindu',
    label: 'Heritage Mandap Wedding',
    shortDesc: 'Haldi, Sangeet, Pheras & grand mandap invitations',
    defaultTradition: 'hindu',
    defaultTheme: 'kashi-mandir',
    primaryLabel: "Bride's Name",
    secondaryLabel: "Groom's Name",
    venueLabel: 'Mandap / Venue',
    supportsOwnBgHint: 'Keep mandap artwork or upload couple photo',
  },
  {
    key: 'muslim-festival',
    label: 'Eid & Festive Gatherings',
    shortDesc: 'Eid-ul-Fitr, Eid-ul-Adha, Iftar & lantern-night feasts',
    defaultTradition: 'nikah',
    defaultTheme: 'sapphire',
    primaryLabel: 'Festival / Greeting Title',
    secondaryLabel: 'Warm Sub-Heading / Year',
    venueLabel: 'Gathering Venue / Home',
    supportsOwnBgHint: 'Upload lantern, home or family greeting photo',
  },
  {
    key: 'hindu-festival',
    label: 'Diwali & Cultural Festivals',
    shortDesc: 'Diwali, Holi, Navratri, Puja & festive evenings',
    defaultTradition: 'hindu',
    defaultTheme: 'jaipur-surya',
    primaryLabel: 'Festival Name',
    secondaryLabel: 'Greeting / Year',
    venueLabel: 'Celebration Venue / Courtyard',
    supportsOwnBgHint: 'Upload festive lights or celebration photo',
  },
  {
    key: 'dawat',
    label: 'Dawat & Dinner Party',
    shortDesc: 'Family dawat, house dinner, meetup & grand feasts',
    defaultTradition: 'nikah',
    defaultTheme: 'obsidian-gold',
    primaryLabel: 'Dawat / Event Title',
    secondaryLabel: 'Special Occasion',
    venueLabel: 'Venue / Residence',
    supportsOwnBgHint: 'Upload venue or dinner table photo',
  },
  {
    key: 'baby-born',
    label: 'New Baby Born',
    shortDesc: 'Baby arrival, naming ceremony, Aqiqah & family welcome',
    defaultTradition: 'nikah',
    defaultTheme: 'blush',
    primaryLabel: "Baby's Name",
    secondaryLabel: 'Welcoming Title',
    venueLabel: 'Celebration Venue / Home',
    supportsOwnBgHint: 'Upload baby or cradle photo as full background',
  },
  {
    key: 'house-opening',
    label: 'House Opening / Warming',
    shortDesc: 'New home opening with your real house photo in background',
    defaultTradition: 'hindu',
    defaultTheme: 'garden-lake-mandap',
    primaryLabel: 'New Home / Villa Name',
    secondaryLabel: 'Ceremony Title',
    venueLabel: 'New House Address Title',
    supportsOwnBgHint: 'Upload your real house photo as background',
  },
  {
    key: 'blood-donation',
    label: 'Blood Donation Camp',
    shortDesc: 'Community drives, college camps & health awareness events',
    defaultTradition: 'hindu',
    defaultTheme: 'crimson-udaipur-scroll',
    primaryLabel: 'Camp Title',
    secondaryLabel: 'Organized By / Cause',
    venueLabel: 'Hospital / Camp Venue',
    supportsOwnBgHint: 'Upload camp banner or venue photo',
  },
  {
    key: 'shop-opening',
    label: 'Shop Opening / Grand Launch',
    shortDesc: 'Dukan inauguration, showroom launch, ribbon-cutting & business opening invites',
    defaultTradition: 'nikah',
    defaultTheme: 'obsidian-gold',
    primaryLabel: 'Shop / Brand Name',
    secondaryLabel: 'Opening Tagline (e.g., Grand Inauguration)',
    venueLabel: 'Showroom / Shop Address',
    supportsOwnBgHint: 'Upload your real shop, showroom or ribbon-cutting photo',
  },
  {
    key: 'celebration',
    label: 'Birthday & Anniversary',
    shortDesc: 'Kids & milestone birthdays, Roka/Engagement & silver/golden anniversaries',
    defaultTradition: 'nikah',
    defaultTheme: 'rose-gazebo-nikah',
    primaryLabel: 'Honoree Name(s)',
    secondaryLabel: 'Milestone (e.g. 25th Anniversary)',
    venueLabel: 'Party Venue',
    supportsOwnBgHint: 'Upload celebration photo for full background',
  },
];

export function getCategoryMeta(cat?: EventCategory): EventCategoryMeta {
  return (
    EVENT_CATEGORIES.find((c) => c.key === cat) || EVENT_CATEGORIES[0]
  );
}

export function getCategorySampleInvite(
  category: EventCategory,
  preferredTheme?: ThemeKey,
): InviteData {
  const meta = getCategoryMeta(category);
  const theme = preferredTheme ? resolveThemeKey(preferredTheme) : meta.defaultTheme;
  const themeSong = getDefaultSongForTheme(theme).url;
  const base =
    meta.defaultTradition === 'hindu' ? HINDU_DEMO_INVITE : DEMO_INVITE;

  if (category === 'wedding-nikah' || category === 'wedding-hindu') {
    return {
      ...getThemeDemoInvite(theme),
      eventCategory: category,
      backgroundMode: 'demo',
      customBackgroundUrl: '',
      musicMode: 'demo',
      musicLabel: getDefaultSongForTheme(theme).label,
    };
  }

  const samples: Record<
    Exclude<EventCategory, 'wedding-nikah' | 'wedding-hindu'>,
    Partial<InviteData>
  > = {
    'muslim-festival': {
      bride: 'Eid Mubarak',
      groom: '2027 Celebration',
      bride_of: 'Warm greetings & prayers of peace',
      groom_of: 'Join our family Eid Milan gathering',
      host: 'Shaikh Family & Friends',
      venue: 'Al-Noor Courtyard Hall',
      address: 'Mumbai, Maharashtra',
      message:
        'Taqabbal Allahu Minna wa Minkum! Join us with family for festive prayers, sweet sheer khurma, and warm togetherness.',
      events: [
        {
          name: 'Eid Morning Prayers',
          name_ur: 'نمازِ عید',
          name_hi: 'ईद की नमाज़',
          date: '2027-03-10',
          time: '08:00',
          subtitle: 'Special congregation prayer & dua',
          ritual: 'nikah',
        },
        {
          name: 'Sheer Khurma & Eid Milan',
          name_ur: 'عید ملن و دعوت',
          name_hi: 'ईद मिलन दावत',
          date: '2027-03-10',
          time: '19:00',
          subtitle: 'Festive sweets, tea & family dinner',
          ritual: 'walima',
        },
      ],
    },
    'hindu-festival': {
      bride: 'Shubh Deepawali',
      groom: 'Festival of Lights',
      bride_of: 'May wealth, health & joy illuminate your home',
      groom_of: 'Warm festive gathering & Lakshmi Puja',
      host: 'Sharma & Family',
      venue: 'Shanti Residency Courtyard',
      address: 'Jaipur, Rajasthan',
      message:
        'With glowing diyas, rangoli colors, and heartfelt prayers, we warmly invite you and your family to celebrate the festival with us.',
      events: [
        {
          name: 'Lakshmi Puja & Aarti',
          name_ur: 'پوجا و آرتی',
          name_hi: 'लक्ष्मी पूजा एवं आरती',
          date: '2027-10-29',
          time: '18:30',
          subtitle: 'Traditional evening puja & prasad',
          ritual: 'vivah',
        },
        {
          name: 'Festive Dinner & Sweets',
          name_ur: 'دعوتِ طعام',
          name_hi: 'प्रीतिभोज एवं मिठाई',
          date: '2027-10-29',
          time: '20:00',
          subtitle: 'Sparklers, family feast & warm greetings',
          ritual: 'reception',
        },
      ],
    },
    dawat: {
      bride: 'Royal Family Dawat',
      groom: 'Dinner Gathering',
      bride_of: 'An evening of food, laughter & memories',
      groom_of: 'Kindly grace us with your presence',
      host: 'Hosted by Maaz & Family',
      venue: 'Pearl Heritage Lawn',
      address: 'Pune, Maharashtra',
      message:
        'We are hosting a warm dinner dawat for close family and dear friends. Your presence will make the evening truly memorable.',
      events: [
        {
          name: 'Welcome Tea & Starters',
          name_ur: 'استقبالیہ',
          name_hi: 'स्वागत चाय एवं नाश्ता',
          date: '2027-02-20',
          time: '19:00',
          subtitle: 'Warm conversations & evening bites',
          ritual: 'generic',
        },
        {
          name: 'Grand Dawat Dinner',
          name_ur: 'دعوتِ خاص',
          name_hi: 'विशेष दावत रात्रिभोज',
          date: '2027-02-20',
          time: '20:30',
          subtitle: 'Traditional royal feast & desserts',
          ritual: 'walima',
        },
      ],
    },
    'baby-born': {
      bride: 'Little Ayaan',
      groom: 'Welcome Baby Boy',
      bride_of: 'Blessed bundle of joy',
      groom_of: 'Aqiqah & Naming Ceremony',
      host: 'Proud Parents & Grandparents',
      venue: 'Rose Garden Banquet',
      address: 'Hyderabad, Telangana',
      message:
        'Our hearts are full of gratitude! Join us to shower blessings and prayers on our newborn baby at the naming & celebration dinner.',
      events: [
        {
          name: 'Blessings & Naming',
          name_ur: 'نام رکھنے کی تقریب',
          name_hi: 'नामकरण संस्कार',
          date: '2027-03-05',
          time: '17:00',
          subtitle: 'Prayers, cradle ceremony & family photos',
          ritual: 'generic',
        },
        {
          name: 'Celebration Dinner',
          name_ur: 'دعوتِ عقیقہ',
          name_hi: 'प्रीतिभोज',
          date: '2027-03-05',
          time: '19:30',
          subtitle: 'Dinner & sweet boxes for all guests',
          ritual: 'reception',
        },
      ],
    },
    'house-opening': {
      bride: 'Jannat Villa',
      groom: 'House Opening Ceremony',
      bride_of: 'Stepping into our dream home',
      groom_of: 'New Beginning & Blessings',
      host: 'Invited warmly by the Family',
      venue: 'Plot 14, Green Park Residency',
      address: 'Nagpur, Maharashtra',
      message:
        'By the grace of God and love of elders, we are opening our new home. Please join us with your family to bless our new beginning.',
      events: [
        {
          name: 'Ribbon Cutting & Prayer',
          name_ur: 'افتتاح و دعا',
          name_hi: 'गृह प्रवेश एवं पूजा',
          date: '2027-02-28',
          time: '10:30',
          subtitle: 'Home tour, blessing prayers & kalash welcome',
          ritual: 'vivah',
        },
        {
          name: 'Housewarming Feast',
          name_ur: 'دعوتِ طعام',
          name_hi: 'मंगल भोज',
          date: '2027-02-28',
          time: '13:00',
          subtitle: 'Warm lunch with relatives, neighbors & friends',
          ritual: 'reception',
        },
      ],
    },
    'blood-donation': {
      bride: 'Blood Donation Camp',
      groom: 'Donate Blood, Save Lives',
      bride_of: 'One pint of blood can save three lives',
      groom_of: 'Free Health Checkup & Certificates',
      host: 'Youth Welfare Foundation',
      venue: 'City Community Hall',
      address: 'Station Road, Main Center',
      message:
        'Be a real-life hero! Join our voluntary blood donation camp. Refreshments, doctor screening, and official donor certificates provided.',
      events: [
        {
          name: 'Donor Registration',
          name_ur: 'رجسٹریشن',
          name_hi: 'रक्तदाता पंजीकरण',
          date: '2027-03-14',
          time: '09:00',
          subtitle: 'Quick screening & health checkup by doctors',
          ritual: 'generic',
        },
        {
          name: 'Donation Drive & Refreshments',
          name_ur: 'خون کا عطیہ مہم',
          name_hi: 'रक्तदान एवं प्रमाणपत्र वितरण',
          date: '2027-03-14',
          time: '10:00',
          subtitle: 'Juice, snacks & appreciation certificate',
          ritual: 'generic',
        },
      ],
    },
    'shop-opening': {
      bride: 'Royal Gold & Silks',
      groom: 'Grand Shop Opening',
      bride_of: 'A New Chapter of Trust & Excellence',
      groom_of: 'Ribbon Cutting & High Tea Celebration',
      host: 'Warmly Invited by Owners & Family',
      venue: 'Main Bazaar, Corner Showroom',
      address: 'Near City Square, Ground Floor Plaza',
      message:
        'With immense joy and gratitude, we warmly invite you and your family to grace the grand opening of our new showroom with your blessings and presence.',
      parkingInfo: 'Dedicated valet & street parking beside the plaza',
      events: [
        {
          name: 'Ribbon Cutting & Inauguration',
          name_ur: 'افتتاحی تقریب',
          name_hi: 'फीता काटना एवं शुभ उद्घाटन',
          date: '2027-01-24',
          time: '11:00',
          subtitle: 'Prayer, welcome & grand launch ceremony',
          ritual: 'generic',
        },
        {
          name: 'Refreshments & First Preview',
          name_ur: 'چائے و ضیافت',
          name_hi: 'स्वल्पाहार एवं भव्य दर्शन',
          date: '2027-01-24',
          time: '12:00',
          subtitle: 'Exclusive launch-day showcase & sweets',
          ritual: 'reception',
        },
      ],
    },
    celebration: {
      bride: 'Zoya & Family',
      groom: '25th Silver Anniversary',
      bride_of: 'Celebrating 25 joyful years together',
      groom_of: 'Cake, Music & Family Dinner',
      host: 'Hosted with love by Children & Relatives',
      venue: 'The Grand Terrace Lounge',
      address: 'Mumbai, Maharashtra',
      message:
        'Come raise a toast and celebrate this special milestone with music, memories, laughter, and delicious dinner.',
      events: [
        {
          name: 'Cake Cutting & Tribute',
          name_ur: 'کیک کٹنگ',
          name_hi: 'केक कटिंग एवं समारोह',
          date: '2027-04-02',
          time: '19:30',
          subtitle: 'Memory slideshow & family blessings',
          ritual: 'sangeet',
        },
        {
          name: 'Celebration Dinner',
          name_ur: 'دعوت',
          name_hi: 'विशेष रात्रिभोज',
          date: '2027-04-02',
          time: '20:30',
          subtitle: 'Live music & banquet feast',
          ritual: 'reception',
        },
      ],
    },
  };

  return {
    ...base,
    theme,
    tradition: meta.defaultTradition,
    greetingStyle: 'universal',
    eventCategory: category,
    backgroundMode: 'demo',
    customBackgroundUrl: '',
    music: themeSong,
    musicMode: 'demo',
    musicLabel: getDefaultSongForTheme(theme).label,
    ...samples[category],
  };
}

export interface CategoryDemoCard {
  id: string;
  category: Exclude<EventCategory, 'wedding-nikah' | 'wedding-hindu'>;
  title: string;
  subtitle: string;
  theme: ThemeKey;
  artwork: string;
  sampleOverride?: Partial<InviteData>;
}

export const CATEGORY_DEMO_PAIRS: Record<
  Exclude<EventCategory, 'wedding-nikah' | 'wedding-hindu'>,
  CategoryDemoCard[]
> = {
  'blood-donation': [
    {
      id: 'blood-ruby-drive',
      category: 'blood-donation',
      title: 'Lifeline Blood Drive',
      subtitle: 'Crimson Ribbon · Community Camp',
      theme: 'crimson-udaipur-scroll',
      artwork: '/src/assets/images/blood_donation_camp_1797739492525.jpg',
      sampleOverride: {
        bride: 'Blood Donation Camp',
        groom: 'Donate Blood, Save Lives',
        host: 'Youth Welfare Foundation',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'blood-ivory-deco',
      category: 'blood-donation',
      title: 'Ivory Art-Deco Drop',
      subtitle: 'Minimalist Wreath · Hospital Drive',
      theme: 'ivory-daisy-nikah',
      artwork: '/src/assets/images/blood_camp_ivory_1797756995815.jpg',
      sampleOverride: {
        bride: 'Voluntary Blood Drive',
        groom: 'Be a Real-Life Hero',
        host: 'City Red Care Volunteers',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'blood-teal-heart',
      category: 'blood-donation',
      title: 'Emerald Heart Drive',
      subtitle: 'Teal & Ruby · College Seva Camp',
      theme: 'nizami-teal',
      artwork: '/src/assets/images/blood_camp_teal_1797756995995.jpg',
      sampleOverride: {
        bride: 'Mega Blood Camp',
        groom: 'One Gift Saves Three Lives',
        host: 'College Youth & Medics',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'blood-burgundy-pulse',
      category: 'blood-donation',
      title: 'Burgundy Pulse Drive',
      subtitle: 'Gold Heartbeat · Charity Camp',
      theme: 'ruby-darbar',
      artwork: '/src/assets/images/blood_camp_gold_1797757033163.jpg',
      sampleOverride: {
        bride: 'Life Saver Camp',
        groom: 'Free Screening & Refreshments',
        host: 'City Care Foundation',
        greetingStyle: 'universal',
      },
    },
  ],
  'house-opening': [
    {
      id: 'house-villa-glow',
      category: 'house-opening',
      title: 'Modern Villa Opening',
      subtitle: 'Evening Lights · Own Home BG',
      theme: 'obsidian-gold',
      artwork: '/src/assets/images/house_opening_villa_1797739495289.jpg',
      sampleOverride: {
        bride: 'Jannat Villa',
        groom: 'Grand House Opening',
        host: 'Warmly Invited by Family',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'house-golden-keys',
      category: 'house-opening',
      title: 'Golden Keys & Jasmine',
      subtitle: 'Silk Ribbon · New Door Entry',
      theme: 'emerald',
      artwork: '/src/assets/images/house_opening_keys_1797756996738.jpg',
      sampleOverride: {
        bride: 'Our New Home',
        groom: 'Key Handover & Dinner',
        host: 'With Love & Blessings',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'house-courtyard-lamps',
      category: 'house-opening',
      title: 'Courtyard Lamp Entry',
      subtitle: 'Marigold Arch · Blessing Ceremony',
      theme: 'heritage',
      artwork: '/src/assets/images/house_opening_courtyard_1797757035164.jpg',
      sampleOverride: {
        bride: 'Aashiyana Home',
        groom: 'New Home Blessing Ceremony',
        host: 'Together with Elders & Family',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'house-grand-estate',
      category: 'house-opening',
      title: 'Grand Arch Estate',
      subtitle: 'Chandelier Glow · Evening Tour',
      theme: 'champagne-silk',
      artwork: '/src/assets/images/obsidian_gold_palace_1797657959097.jpg',
      sampleOverride: {
        bride: 'The Manor Residence',
        groom: 'Housewarming Reception',
        host: 'Kindly Join Us With Family',
        greetingStyle: 'universal',
      },
    },
  ],
  'baby-born': [
    {
      id: 'baby-golden-cradle',
      category: 'baby-born',
      title: 'Starlit Newborn Welcome',
      subtitle: 'Cute Baby · Clouds, Moon & Stars',
      theme: 'champagne-silk',
      artwork: '/src/assets/images/holo_baby_newborn_pastel_1797955091110.jpg',
      sampleOverride: {
        bride: 'Little Ayaan',
        groom: 'Welcome Our Bundle of Joy',
        host: 'Proud Parents & Grandparents',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'baby-moon-sky',
      category: 'baby-born',
      title: 'Crescent Moon Sky',
      subtitle: 'Navy & Stars · Newborn Joy',
      theme: 'sapphire',
      artwork: '/src/assets/images/baby_born_pastel_1797756997134.jpg',
      sampleOverride: {
        bride: 'Baby Zayd',
        groom: 'A Little Star Has Arrived',
        host: 'Blessed Parents & Family',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'baby-blush-wreath',
      category: 'baby-born',
      title: 'Blush Ribbon Wreath',
      subtitle: 'Soft Clouds · Baby Blessing',
      theme: 'blush',
      artwork: '/src/assets/images/baby_born_blush_1797757034486.jpg',
      sampleOverride: {
        bride: 'Baby Anaya',
        groom: 'Naming & Blessing Evening',
        host: 'With Love & Blessings',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'baby-rose-arrival',
      category: 'baby-born',
      title: 'Rose Petal Arrival',
      subtitle: 'Floral Frame · Family Dinner',
      theme: 'grace',
      artwork: '/assets/aistudio/blush_9f6d0dff.webp',
      sampleOverride: {
        bride: 'Baby Aira',
        groom: 'Welcome Celebration',
        host: 'Join Us to Bless Our Baby',
        greetingStyle: 'universal',
      },
    },
  ],
  'muslim-festival': [
    {
      id: 'eid-crescent-night',
      category: 'muslim-festival',
      title: 'Crescent Lantern Night',
      subtitle: 'Midnight Gold · Eid Milan',
      theme: 'sapphire',
      artwork: '/src/assets/images/eid_crescent_lanterns_1797739495841.jpg',
      sampleOverride: {
        bride: 'Eid Mubarak',
        groom: '2027 Festive Gathering',
        greetingStyle: 'arabic',
      },
    },
    {
      id: 'eid-emerald-fanous',
      category: 'muslim-festival',
      title: 'Emerald Fanous Glow',
      subtitle: 'Velvet Arch · Family Gathering',
      theme: 'emerald',
      artwork: '/src/assets/images/eid_emerald_lantern_1797757034390.jpg',
      sampleOverride: {
        bride: 'Festive Evening',
        groom: 'Prayers & Sheer Khurma',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'eid-sapphire-iftar',
      category: 'muslim-festival',
      title: 'Sapphire Lantern Iftar',
      subtitle: 'Candlelit Hall · Dinner Feast',
      theme: 'nizami-teal',
      artwork: '/src/assets/images/dawat_gold_gala_1797756998547.jpg',
      sampleOverride: {
        bride: 'Iftar & Milan Dinner',
        groom: 'Together in Gratitude',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'eid-royal-archway',
      category: 'muslim-festival',
      title: 'Royal Courtyard Arch',
      subtitle: 'Moonlight Pool · Night Gala',
      theme: 'obsidian-gold',
      artwork: '/src/assets/images/sapphire_palace_arch_1797651882303.jpg',
      sampleOverride: {
        bride: 'Chand Raat & Eid',
        groom: 'Warm Wishes & Feast',
        greetingStyle: 'universal',
      },
    },
  ],
  'hindu-festival': [
    {
      id: 'diwali-diya-glow',
      category: 'hindu-festival',
      title: 'Golden Diya Celebration',
      subtitle: 'Lantern Glow · Festival of Lights',
      theme: 'tirupati-shrine',
      artwork: '/src/assets/images/festive_diya_lights_1797739493874.jpg',
      sampleOverride: {
        bride: 'Shubh Deepawali',
        groom: 'Festival of Lights',
        greetingStyle: 'sanskrit',
      },
    },
    {
      id: 'diwali-indigo-mandala',
      category: 'hindu-festival',
      title: 'Indigo Mandala Diyas',
      subtitle: 'Marigold Glow · Night Celebration',
      theme: 'jaipur-surya',
      artwork: '/src/assets/images/diwali_rangoli_night_1797757036478.jpg',
      sampleOverride: {
        bride: 'Festival Gathering',
        groom: 'Lights, Sweets & Joy',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'diwali-marigold-entry',
      category: 'hindu-festival',
      title: 'Marigold Lamp Entry',
      subtitle: 'Brass Diyas · Family Welcome',
      theme: 'heritage',
      artwork: '/src/assets/images/house_opening_courtyard_1797757035164.jpg',
      sampleOverride: {
        bride: 'Festive Evening',
        groom: 'Warmth, Music & Mithai',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'diwali-palace-gala',
      category: 'hindu-festival',
      title: 'Surya Palace Gala',
      subtitle: 'Courtyard Lights · Cultural Eve',
      theme: 'udaipur-mandap',
      artwork: '/src/assets/images/jaipur_surya_palace_1797659354661.jpg',
      sampleOverride: {
        bride: 'Royal Cultural Night',
        groom: 'Celebrate Together',
        greetingStyle: 'universal',
      },
    },
  ],
  dawat: [
    {
      id: 'dawat-royal-table',
      category: 'dawat',
      title: 'Candlelit Royal Dawat',
      subtitle: 'Grand Table · Evening Feast',
      theme: 'heritage',
      artwork: '/src/assets/images/royal_dawat_feast_1797739495817.jpg',
      sampleOverride: {
        bride: 'Royal Family Dawat',
        groom: 'An Evening of Feast & Warmth',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'dawat-sapphire-banquet',
      category: 'dawat',
      title: 'Sapphire Banquet Hall',
      subtitle: 'Brass Lanterns · Grand Dinner',
      theme: 'sapphire',
      artwork: '/src/assets/images/dawat_gold_gala_1797756998547.jpg',
      sampleOverride: {
        bride: 'Grand Dinner Night',
        groom: 'Fine Feast & Conversations',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'dawat-emerald-lantern',
      category: 'dawat',
      title: 'Emerald Lantern Feast',
      subtitle: 'Velvet Arch · Family Meetup',
      theme: 'emerald',
      artwork: '/src/assets/images/eid_emerald_lantern_1797757034390.jpg',
      sampleOverride: {
        bride: 'Evening Get-Together',
        groom: 'Food, Laughter & Warmth',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'dawat-obsidian-onyx',
      category: 'dawat',
      title: '24K Gold Dinner Gala',
      subtitle: 'Chandelier Arch · Friends Dinner',
      theme: 'obsidian-gold',
      artwork: '/src/assets/images/obsidian_gold_palace_1797657959097.jpg',
      sampleOverride: {
        bride: 'Golden Dinner Gala',
        groom: 'Celebrate Together',
        greetingStyle: 'universal',
      },
    },
  ],
  celebration: [
    {
      id: 'bday-emerald-gala',
      category: 'celebration',
      title: 'Champagne Balloons & Cake',
      subtitle: 'Holographic Pearl · Birthday Gala',
      theme: 'champagne-silk',
      artwork: '/src/assets/images/holo_birthday_balloons_cake_1797955091671.jpg',
      sampleOverride: {
        bride: 'Aarav Turns 30',
        groom: 'Birthday Dinner & Music',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'bday-plum-velvet',
      category: 'celebration',
      title: 'Plum Rose Soirée',
      subtitle: 'Rose Gold · Milestone Party',
      theme: 'ruby-darbar',
      artwork: '/src/assets/images/birthday_rose_velvet_1797757035459.jpg',
      sampleOverride: {
        bride: 'Zoya & Family',
        groom: '25th Silver Anniversary',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'bday-champagne-blush',
      category: 'celebration',
      title: 'Champagne Blush Party',
      subtitle: 'Floral Arch · Surprise Eve',
      theme: 'blush',
      artwork: '/src/assets/images/baby_born_blush_1797757034486.jpg',
      sampleOverride: {
        bride: 'Milestone Evening',
        groom: 'Cake, Music & Memories',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'bday-emerald-seal',
      category: 'celebration',
      title: 'Royal Wax Seal Gala',
      subtitle: 'Envelope Seal · Anniversary',
      theme: 'mughal-ivory',
      artwork: '/assets/aistudio/emerald_b724d3fd.webp',
      sampleOverride: {
        bride: 'Golden Celebration',
        groom: 'Join Us for an Unforgettable Night',
        greetingStyle: 'universal',
      },
    },
  ],
  'shop-opening': [
    {
      id: 'shop-grand-ribbon',
      category: 'shop-opening',
      title: 'Grand Ribbon Inauguration',
      subtitle: 'Gold Storefront · Dukan Opening',
      theme: 'obsidian-gold',
      artwork: '/src/assets/images/shop_opening_grand_ribbon_1798315769373.jpg',
      sampleOverride: {
        bride: 'Royal Gold & Silks',
        groom: 'Grand Opening Invitation',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'shop-sapphire-showroom',
      category: 'shop-opening',
      title: 'Sapphire Showroom Launch',
      subtitle: 'Crystal Arch · Business Launch',
      theme: 'sapphire',
      artwork: '/src/assets/images/shop_opening_luxury_boutique_1798315769832.jpg',
      sampleOverride: {
        bride: 'Sk Luxe Studio',
        groom: 'Grand Launch Evening',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'shop-emerald-boutique',
      category: 'shop-opening',
      title: 'Heritage Boutique Opening',
      subtitle: 'Floral Arch · Store Launch',
      theme: 'emerald',
      artwork: '/src/assets/images/dawat_gold_gala_1797756998547.jpg',
      sampleOverride: {
        bride: 'Noor Heritage Store',
        groom: 'Inauguration & High Tea',
        greetingStyle: 'universal',
      },
    },
    {
      id: 'shop-champagne-cafe',
      category: 'shop-opening',
      title: 'Champagne Café / Office Opening',
      subtitle: 'Warm Lights · Ribbon Cutting',
      theme: 'champagne-silk',
      artwork: '/src/assets/images/house_opening_villa_1797739498945.jpg',
      sampleOverride: {
        bride: 'Velvet Cup Café',
        groom: 'New Branch Opening',
        greetingStyle: 'universal',
      },
    },
  ],
};

export function buildCategoryDemoInvite(card: CategoryDemoCard): InviteData {
  const base = getCategorySampleInvite(card.category, card.theme);
  return {
    ...base,
    ...card.sampleOverride,
    theme: card.theme,
    eventCategory: card.category,
    backgroundMode: 'custom',
    customBackgroundUrl: card.artwork,
    music: getDefaultSongForTheme(card.theme).url,
    musicMode: 'demo',
    musicLabel: getDefaultSongForTheme(card.theme).label,
  };
}
