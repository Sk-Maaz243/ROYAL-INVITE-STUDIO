import type { GreetingStyle, InviteData, WeddingEvent } from './invite';

export type Scene3DPresetId =
  | 'grand-courtyard-arch'
  | 'crescent-starlight-pavilion'
  | 'pearl-marble-terrace'
  | 'lantern-garden-sanctuary'
  | 'royal-emerald-darbar'
  | 'carved-sandstone-spire'
  | 'lotus-pillar-mandap'
  | 'heritage-palace-gateway'
  | 'sacred-riverfront-courtyard'
  | 'crystal-garden-estate';

export type Scene3DArchFamily = 'courtyard-dome' | 'palace-spire';

export type WeddingTraditionChoice = 'muslim' | 'hindu' | 'other';

export type VenuePhotoLabel =
  | 'couple'
  | 'baby'
  | 'birthday'
  | 'home'
  | 'entrance'
  | 'mandap'
  | 'masjid'
  | 'temple'
  | 'hall'
  | 'stage'
  | 'garden';

export interface VenuePhotoRef {
  id: string;
  label: VenuePhotoLabel;
  url: string;
  name?: string;
}

export interface AIPhotoAnalysis {
  buildingStructure: string;
  entranceDesign: string;
  dominantColors: string[];
  decorationStyle: string;
  lightingMood: string;
  surroundingEnvironment: string;
  sceneRecommendation: string;
  analyzedAt: string;
}

export interface Cinematic3DPreset {
  id: Scene3DPresetId;
  number: number;
  title: string;
  subtitle: string;
  archFamily: Scene3DArchFamily;
  // 5 Muslim ('courtyard') + 5 Hindu/Non-Muslim ('heritage')
  sampleStyle: 'courtyard' | 'heritage';
  palette: {
    skyTop: string;
    skyHorizon: string;
    fog: string;
    stone: string;
    stoneDark: string;
    accent: string;
    metal: string;
    door: string;
    glow: string;
    flora: string;
  };
  sampleCouple: {
    bride: string;
    groom: string;
    brideParents: string;
    groomParents: string;
    date: string;
    time: string;
    venue: string;
    address: string;
    secondVenue: string;
    secondAddress: string;
    secondDate: string;
    secondTime: string;
    story: string;
    welcomeTitle: string;
    message: string;
    familyMessage: string;
    closingMessage: string;
    events: WeddingEvent[];
  };
}

export const VENUE_PHOTO_LABELS: { key: VenuePhotoLabel; label: string }[] = [
  { key: 'couple', label: 'Couple / Portrait' },
  { key: 'baby', label: 'Newborn / Baby' },
  { key: 'birthday', label: 'Birthday Portrait' },
  { key: 'home', label: 'Home / Residence' },
  { key: 'entrance', label: 'Event Entrance' },
  { key: 'hall', label: 'Banquet / Hall' },
  { key: 'stage', label: 'Stage' },
  { key: 'garden', label: 'Garden / Lawn' },
  { key: 'mandap', label: 'Mandap' },
  { key: 'masjid', label: 'Masjid' },
  { key: 'temple', label: 'Temple' },
];

export const CINEMATIC_3D_PRESETS: Cinematic3DPreset[] = [
  // ==================== 5 MUSLIM / NIKAH & WALIMA DESIGNS ====================

  // 01 — Royal Garden Swing (Ivory Gold Rose Palace)
  {
    id: 'grand-courtyard-arch',
    number: 1,
    title: 'Royal Garden Swing',
    subtitle: 'Golden-hour rose pergola swing · unrolling parchment scroll · Mughal Nikah · starry Walima',
    archFamily: 'courtyard-dome',
    sampleStyle: 'courtyard',
    palette: {
      skyTop: '#2c2419',
      skyHorizon: '#e8d7bd',
      fog: '#f5ece0',
      stone: '#fdf9f2',
      stoneDark: '#362716',
      accent: '#d9aa56',
      metal: '#f4d99b',
      door: '#8a6c40',
      glow: '#fff2cf',
      flora: '#f2c8cc',
    },
    sampleCouple: {
      bride: 'Niyamat',
      groom: 'Moyeez',
      brideParents: 'Mrs. & Mr. Israr Rana',
      groomParents: 'Mrs. & Mr. Aas Mohammad',
      date: '2026-12-29',
      time: '08:00 PM',
      venue: 'Jaleelpur Farm House',
      address: 'Jaleelpur Main Road',
      secondVenue: 'Jaleelpur Farm House',
      secondAddress: 'Jaleelpur Starry Lawn',
      secondDate: '2026-12-30',
      secondTime: '08:00 PM',
      story:
        'A golden-hour rose pergola swing, unrolling antique parchment scroll, scalloped Mughal courtyard archways, starry candle-lit Walima aisle, and warm lantern finale.',
      welcomeTitle: 'And We created you in pairs',
      message:
        'Mrs. & Late Mr. Fariduddin cordially invite you to the blessed Mehfil-e-Nikah & Starry Walima celebration.',
      familyMessage: 'The Khan Family',
      closingMessage: 'Some moments are beautiful. The ones shared with you become unforgettable.',
      events: [
        { name: 'Mehfil-e-Nikah', date: '29 Dec 2026', time: '08:00 PM', subtitle: 'Jaleelpur Farm House', ritual: 'nikah' },
        { name: 'Walima', date: '30 Dec 2026', time: '08:00 PM', subtitle: 'Jaleelpur Farm House', ritual: 'walima' },
      ],
    },
  },

  // 02 — Crimson Velvet Rose Gate (door_crimson_rose)
  {
    id: 'crescent-starlight-pavilion',
    number: 2,
    title: 'Crimson Velvet Rose Gate',
    subtitle: 'Carved crimson rose double doors · antique gold handles · royal jali parda',
    archFamily: 'courtyard-dome',
    sampleStyle: 'courtyard',
    palette: {
      skyTop: '#1c050a',
      skyHorizon: '#591021',
      fog: '#2f0912',
      stone: '#fbf4ea',
      stoneDark: '#360a14',
      accent: '#e8bd6a',
      metal: '#f8da94',
      door: '#5c0e20',
      glow: '#ffd69a',
      flora: '#c93850',
    },
    sampleCouple: {
      bride: 'Fatima',
      groom: 'Samir',
      brideParents: 'Mrs. & Mr. Imtiaz Khan',
      groomParents: 'Mrs. & Mr. Rashid Qureshi',
      date: '2026-12-28',
      time: '07:00 PM',
      venue: 'Het Paleis Nikah Courtyard',
      address: 'Connaught Place, New Delhi',
      secondVenue: 'The Velvet Walima Ballroom',
      secondAddress: 'Diplomatic Enclave, New Delhi',
      secondDate: '2026-12-29',
      secondTime: '08:30 PM',
      story:
        'Deep crimson carved rose doors part into soft golden lantern light and a radiant family Nikah gathering.',
      welcomeTitle: 'With the Blessings of Allah',
      message:
        'Sealed in crimson velvet and antique gold — join us as we begin our forever story with prayers and joy.',
      familyMessage:
        'With warmest regards and duas from both proud families.',
      closingMessage: 'Your presence and heartfelt duas mean the world to us. Ameen.',
      events: [
        { name: 'Nikah Ceremony', date: '28 Dec 2026', time: '07:00 PM', subtitle: 'Het Paleis Nikah Courtyard', ritual: 'nikah' },
        { name: 'Dawat-e-Walima', date: '29 Dec 2026', time: '08:30 PM', subtitle: 'The Velvet Walima Ballroom', ritual: 'walima' },
      ],
    },
  },

  // 03 — Emerald Mughal Darbar (door_emerald_gold)
  {
    id: 'pearl-marble-terrace',
    number: 3,
    title: 'Emerald Mughal Darbar',
    subtitle: 'Emerald carved Mughal doors · jasmine arch · hanging brass lanterns · parda light',
    archFamily: 'courtyard-dome',
    sampleStyle: 'courtyard',
    palette: {
      skyTop: '#07241e',
      skyHorizon: '#235e4f',
      fog: '#12382f',
      stone: '#f7f5ee',
      stoneDark: '#0a2620',
      accent: '#e9c46a',
      metal: '#f8e09e',
      door: '#144d3e',
      glow: '#ffe29c',
      flora: '#f7f3e8',
    },
    sampleCouple: {
      bride: 'Ayesha',
      groom: 'Ayaan',
      brideParents: 'Mrs. & Mr. Abdul Kareem',
      groomParents: 'Mrs. & Mr. Farooq Ahmed',
      date: '2026-12-17',
      time: '06:30 PM',
      venue: 'Al-Noor Emerald Courtyard',
      address: 'Jubilee Hills, Hyderabad',
      secondVenue: 'Emerald Dome Walima Lawn',
      secondAddress: 'Banjara Hills Road, Hyderabad',
      secondDate: '2026-12-18',
      secondTime: '08:00 PM',
      story:
        'Emerald doors crowned with jasmine swing wide to reveal warm lantern light, a royal decree scroll, and sacred Nikah prayers.',
      welcomeTitle: 'Mehfil-e-Nikah',
      message:
        'Mrs. & Mr. Farooq Ahmed warmly invite you to join our blessed Nikah and moonlit Walima celebration.',
      familyMessage: 'The Ahmed & Kareem Families',
      closingMessage: 'May Allah fill this union with sakinah, mawaddah, and rahmah. Ameen.',
      events: [
        { name: 'Mehfil-e-Nikah', date: '17 Dec 2026', time: '06:30 PM', subtitle: 'Al-Noor Emerald Courtyard', ritual: 'nikah' },
        { name: 'Dawat-e-Walima', date: '18 Dec 2026', time: '08:00 PM', subtitle: 'Emerald Dome Walima Lawn', ritual: 'walima' },
      ],
    },
  },

  // 04 — Blush Scallop Palace (door_blush_palace)
  {
    id: 'lantern-garden-sanctuary',
    number: 4,
    title: 'Blush Scallop Palace',
    subtitle: 'Dusty rose carved Mughal doors · brass filigree · soft blush glass overlays',
    archFamily: 'courtyard-dome',
    sampleStyle: 'courtyard',
    palette: {
      skyTop: '#3e1f27',
      skyHorizon: '#c98892',
      fog: '#ebd0d3',
      stone: '#fff8f6',
      stoneDark: '#47212a',
      accent: '#e8b97c',
      metal: '#f8d7a4',
      door: '#b56e78',
      glow: '#ffe4cf',
      flora: '#efb4bc',
    },
    sampleCouple: {
      bride: 'Zoya',
      groom: 'Armaan',
      brideParents: 'Mrs. & Mr. Nadeem Shaikh',
      groomParents: 'Mrs. & Mr. Salman Mirza',
      date: '2027-02-14',
      time: '05:30 PM',
      venue: 'Rosewood Palace Courtyard',
      address: 'Koregaon Park, Pune',
      secondVenue: 'Blush Garden Walima Hall',
      secondAddress: 'Kalyani Nagar, Pune',
      secondDate: '2027-02-15',
      secondTime: '08:00 PM',
      story:
        'Dusty rose scalloped palace doors open smoothly into warm golden sunbeams and blossoming love.',
      welcomeTitle: 'Nikah Mubarak',
      message:
        'Surrounded by warm blush light and loving prayers, we joyfully invite you to celebrate our union.',
      familyMessage:
        'With heartfelt blessings from both parents and cherished family.',
      closingMessage: 'Thank you for bringing warmth and duas to our happiest day. Ameen.',
      events: [
        { name: 'Nikah Ceremony', date: '14 Feb 2027', time: '05:30 PM', subtitle: 'Rosewood Palace Courtyard', ritual: 'nikah' },
        { name: 'Walima Reception', date: '15 Feb 2027', time: '08:00 PM', subtitle: 'Blush Garden Walima Hall', ritual: 'walima' },
      ],
    },
  },

  // 05 — Sapphire Crystal Palace (door_sapphire_crystal)
  {
    id: 'royal-emerald-darbar',
    number: 5,
    title: 'Sapphire Crystal Palace',
    subtitle: 'Midnight sapphire filigree doors · glowing glass insets · holographic depth',
    archFamily: 'courtyard-dome',
    sampleStyle: 'courtyard',
    palette: {
      skyTop: '#04102c',
      skyHorizon: '#16387e',
      fog: '#0a1f4c',
      stone: '#eef5ff',
      stoneDark: '#061436',
      accent: '#f0ca72',
      metal: '#8ad4ff',
      door: '#0b2561',
      glow: '#ffdca0',
      flora: '#93c5fd',
    },
    sampleCouple: {
      bride: 'Inaya',
      groom: 'Kabir',
      brideParents: 'Mrs. & Mr. Azhar Ansari',
      groomParents: 'Mrs. & Mr. Faisal Siddiqui',
      date: '2027-05-08',
      time: '07:30 PM',
      venue: 'Sapphire Dome Nikah Hall',
      address: 'Mehrauli, New Delhi',
      secondVenue: 'Crystal Starlight Walima',
      secondAddress: 'Vasant Kunj Lawn, New Delhi',
      secondDate: '2027-05-09',
      secondTime: '08:30 PM',
      story:
        'Midnight sapphire palace doors gleam with silver-gold filigree before gliding open into radiant light.',
      welcomeTitle: 'With the Grace of Allah',
      message:
        'Step through shimmering sapphire glass doors into an evening of sacred vows, duas, and celebration.',
      familyMessage:
        'Both families warmly invite you to bless this luminous union.',
      closingMessage: 'Your prayers illuminate our brightest new chapter together. Ameen.',
      events: [
        { name: 'Nikah Mubarak', date: '08 May 2027', time: '07:30 PM', subtitle: 'Sapphire Dome Nikah Hall', ritual: 'nikah' },
        { name: 'Dawat-e-Walima', date: '09 May 2027', time: '08:30 PM', subtitle: 'Crystal Starlight Walima', ritual: 'walima' },
      ],
    },
  },

  // ==================== 5 HINDU / NON-MUSLIM (VIVAH & RECEPTION) DESIGNS ====================

  // 06 — French Champagne Glass (door_french_glass)
  {
    id: 'carved-sandstone-spire',
    number: 6,
    title: 'French Champagne Glass',
    subtitle: 'Cream-gold frosted glass doors · sunlit marble · glowing jasmine veil',
    archFamily: 'palace-spire',
    sampleStyle: 'heritage',
    palette: {
      skyTop: '#33291e',
      skyHorizon: '#e5d3b3',
      fog: '#f4ecde',
      stone: '#fdfaf4',
      stoneDark: '#362a1a',
      accent: '#d6a449',
      metal: '#f4d996',
      door: '#8c6d3e',
      glow: '#fff4d4',
      flora: '#f2dfd0',
    },
    sampleCouple: {
      bride: 'Ananya',
      groom: 'Aarav',
      brideParents: 'Smt. Meera & Shri Rajesh Sharma',
      groomParents: 'Smt. Kavita & Shri Vikram Verma',
      date: '2027-01-22',
      time: '06:30 PM',
      venue: 'Ivory Heritage Mandap',
      address: 'Civil Lines, Jaipur',
      secondVenue: 'The Champagne Reception Hall',
      secondAddress: 'Rambagh Avenue, Jaipur',
      secondDate: '2027-01-23',
      secondTime: '08:00 PM',
      story:
        'Frosted champagne French doors glow with sunlit warmth and open into our sacred floral Vivah mandap.',
      welcomeTitle: 'Shubh Vivah',
      message:
        'With the divine blessings of elders and almighty, we joyfully invite you to celebrate our auspicious Vivah.',
      familyMessage:
        'With warm blessings and heartfelt welcome from Sharma & Verma families.',
      closingMessage: 'Your gracious presence and blessings make our sacred union complete.',
      events: [
        { name: 'Shubh Vivah & Pheras', date: '22 Jan 2027', time: '06:30 PM', subtitle: 'Ivory Heritage Mandap', ritual: 'vivah' },
        { name: 'Grand Reception', date: '23 Jan 2027', time: '08:00 PM', subtitle: 'The Champagne Reception Hall', ritual: 'reception' },
      ],
    },
  },

  // 07 — Jaipur Terracotta Mandap (door_terracotta_mandap)
  {
    id: 'lotus-pillar-mandap',
    number: 7,
    title: 'Jaipur Terracotta Mandap',
    subtitle: 'Carved sandstone double doors · marigold garlands · brass bells & diyas',
    archFamily: 'palace-spire',
    sampleStyle: 'heritage',
    palette: {
      skyTop: '#2e160d',
      skyHorizon: '#a85732',
      fog: '#4f2616',
      stone: '#fcf3e6',
      stoneDark: '#36170b',
      accent: '#f2b14a',
      metal: '#ffd884',
      door: '#8c3f20',
      glow: '#ffd686',
      flora: '#f59e0b',
    },
    sampleCouple: {
      bride: 'Diya',
      groom: 'Rohan',
      brideParents: 'Smt. Sunita & Shri Mahesh Joshi',
      groomParents: 'Smt.Rekha & Shri Sanjay Kulkarni',
      date: '2027-02-19',
      time: '06:00 PM',
      venue: 'Surya Sandstone Mandap',
      address: 'Fateh Sagar Road, Udaipur',
      secondVenue: 'Lakefront Royal Reception',
      secondAddress: 'Pichola Promenade, Udaipur',
      secondDate: '2027-02-20',
      secondTime: '08:00 PM',
      story:
        'Carved Jaipur sandstone doors crowned with fresh marigolds open toward glowing temple bells and sacred fire.',
      welcomeTitle: 'Mangal Vivah',
      message:
        'Come seek blessings with both families beneath marigold arches and glowing brass diyas on our wedding evening.',
      familyMessage:
        'Joshi & Kulkarni families warmly await your auspicious presence.',
      closingMessage: 'With gratitude, love, and eternal blessings from both families.',
      events: [
        { name: 'Baraat & Pheras', date: '19 Feb 2027', time: '06:00 PM', subtitle: 'Surya Sandstone Mandap', ritual: 'vivah' },
        { name: 'Wedding Reception', date: '20 Feb 2027', time: '08:00 PM', subtitle: 'Lakefront Royal Reception', ritual: 'reception' },
      ],
    },
  },

  // 08 — Royal Plum Lotus Gate (door_plum_lotus)
  {
    id: 'heritage-palace-gateway',
    number: 8,
    title: 'Royal Plum Lotus Gate',
    subtitle: 'Deep plum carved doors · golden lotus medallions · rose garland arch',
    archFamily: 'palace-spire',
    sampleStyle: 'heritage',
    palette: {
      skyTop: '#240b18',
      skyHorizon: '#63213e',
      fog: '#381022',
      stone: '#fbf4ee',
      stoneDark: '#2b0918',
      accent: '#f2c872',
      metal: '#fae09e',
      door: '#4f1830',
      glow: '#ffda98',
      flora: '#e59ea8',
    },
    sampleCouple: {
      bride: 'Meera',
      groom: 'Siddharth',
      brideParents: 'Smt. Anita & Shri Deepak Nair',
      groomParents: 'Smt. Priya & Shri Arvind Mehta',
      date: '2027-03-24',
      time: '07:00 PM',
      venue: 'Padma Royal Lotus Hall',
      address: 'Malabar Hill, Mumbai',
      secondVenue: 'Imperial Chandelier Reception',
      secondAddress: 'Colaba Heritage Club, Mumbai',
      secondDate: '2027-03-25',
      secondTime: '08:30 PM',
      story:
        'Plum carved doors adorned with golden lotus medallions swing open into chandeliers and joyous family celebration.',
      welcomeTitle: 'Auspicious Union',
      message:
        'Two souls united beneath glowing lotus light and the loving blessings of parents and cherished elders.',
      familyMessage:
        'Nair & Mehta families cordially request the honour of your presence.',
      closingMessage: 'Thank you for filling our wedding memories with warmth and joy.',
      events: [
        { name: 'Varmala & Vivah', date: '24 Mar 2027', time: '07:00 PM', subtitle: 'Padma Royal Lotus Hall', ritual: 'vivah' },
        { name: 'Grand Reception', date: '25 Mar 2027', time: '08:30 PM', subtitle: 'Imperial Chandelier Reception', ritual: 'reception' },
      ],
    },
  },

  // 09 — Peacock Teal Heritage (door_teal_peacock)
  {
    id: 'sacred-riverfront-courtyard',
    number: 9,
    title: 'Peacock Teal Heritage',
    subtitle: 'Peacock teal carved doors · antique gold inlay · ivory silk drapes',
    archFamily: 'palace-spire',
    sampleStyle: 'heritage',
    palette: {
      skyTop: '#062028',
      skyHorizon: '#16525f',
      fog: '#0c333c',
      stone: '#f4f8f9',
      stoneDark: '#072229',
      accent: '#f2cc76',
      metal: '#fae09e',
      door: '#144c57',
      glow: '#ffe29c',
      flora: '#e8b4c0',
    },
    sampleCouple: {
      bride: 'Kavya',
      groom: 'Aditya',
      brideParents: 'Smt. Lakshmi & Shri Mohan Rao',
      groomParents: 'Smt. Geeta & Shri Suresh Iyer',
      date: '2027-04-12',
      time: '06:30 PM',
      venue: 'Mayura Heritage Pavilion',
      address: 'Indiranagar, Bengaluru',
      secondVenue: 'Lotus Pool Garden Reception',
      secondAddress: 'Whitefield Estate, Bengaluru',
      secondDate: '2027-04-13',
      secondTime: '08:00 PM',
      story:
        'Peacock teal palace doors inlaid with antique gold open onto serene lotus waters and golden twilight light.',
      welcomeTitle: 'Subha Muhurtham',
      message:
        'Join both joyful families beneath silk-draped arches to celebrate sacred vows and timeless companionship.',
      familyMessage:
        'Rao & Iyer families look forward to welcoming you with love.',
      closingMessage: 'Your warm presence and heartfelt blessings are our dearest gift.',
      events: [
        { name: 'Muhurtham & Vivah', date: '12 Apr 2027', time: '06:30 PM', subtitle: 'Mayura Heritage Pavilion', ritual: 'vivah' },
        { name: 'Evening Reception', date: '13 Apr 2027', time: '08:00 PM', subtitle: 'Lotus Pool Garden Reception', ritual: 'reception' },
      ],
    },
  },

  // 10 — Ivory Ribbon French Couture (door_ivory_bow)
  {
    id: 'crystal-garden-estate',
    number: 10,
    title: 'Ivory Ribbon Couture',
    subtitle: 'Ivory paneled double doors · satin black bow · white rose arch & marble',
    archFamily: 'palace-spire',
    sampleStyle: 'heritage',
    palette: {
      skyTop: '#23201c',
      skyHorizon: '#dfd3c3',
      fog: '#f2ebe2',
      stone: '#fcfaf7',
      stoneDark: '#1e1b18',
      accent: '#cfa45a',
      metal: '#f0d8a2',
      door: '#363029',
      glow: '#fff2d6',
      flora: '#ebd2cf',
    },
    sampleCouple: {
      bride: 'Ishita',
      groom: 'Vikram',
      brideParents: 'Smt. Neha & Shri Anil Kapoor',
      groomParents: 'Smt. Vandana & Shri Harish Malhotra',
      date: '2027-06-12',
      time: '06:30 PM',
      venue: 'Chhatarpur White Rose Estate',
      address: 'Chhatarpur Farms, New Delhi',
      secondVenue: 'Grand Couture Reception Lawn',
      secondAddress: 'Sultanpur Pavilion, New Delhi',
      secondDate: '2027-06-13',
      secondTime: '08:30 PM',
      story:
        'A sculpted black satin ribbon unties on ivory French doors, revealing a sunlit world of roses and eternal love.',
      welcomeTitle: 'A Celebration of Love',
      message:
        'With blessings of our elders, we warmly invite you to share in our wedding ceremony and grand reception.',
      familyMessage:
        'Kapoor & Malhotra families eagerly await your loving presence.',
      closingMessage: 'With endless warmth, love, and gratitude for celebrating with us.',
      events: [
        { name: 'Vivah Ceremony', date: '12 Jun 2027', time: '06:30 PM', subtitle: 'Chhatarpur White Rose Estate', ritual: 'vivah' },
        { name: 'Grand Reception', date: '13 Jun 2027', time: '08:30 PM', subtitle: 'Grand Couture Reception Lawn', ritual: 'reception' },
      ],
    },
  },
];

export function getCinematic3DPreset(id?: string): Cinematic3DPreset {
  return (
    CINEMATIC_3D_PRESETS.find((p) => p.id === id) || CINEMATIC_3D_PRESETS[0]
  );
}

export function getDefaultEventsForTradition(choice: WeddingTraditionChoice): WeddingEvent[] {
  if (choice === 'muslim') {
    return [
      { name: 'Nikah Ceremony', date: '', time: '6:30 PM', subtitle: 'Main Sanctuary', ritual: 'nikah' },
      { name: 'Dawat-e-Walima', date: '', time: '8:00 PM', subtitle: 'Garden Courtyard', ritual: 'walima' },
    ];
  }
  if (choice === 'hindu') {
    return [
      { name: 'Shubh Vivah & Pheras', date: '', time: '6:30 PM', subtitle: 'Royal Mandap', ritual: 'vivah' },
      { name: 'Grand Reception', date: '', time: '8:00 PM', subtitle: 'Banquet Hall', ritual: 'reception' },
    ];
  }
  return [
    { name: 'Wedding Ceremony', date: '', time: '6:00 PM', subtitle: 'Main Pavilion', ritual: 'generic' },
    { name: 'Reception Celebration', date: '', time: '8:00 PM', subtitle: 'Grand Hall', ritual: 'reception' },
  ];
}

export function build3DDemoInvite(presetId: Scene3DPresetId): InviteData {
  const preset = getCinematic3DPreset(presetId);
  const greetingStyle: GreetingStyle = 'universal';
  const s = preset.sampleCouple;
  const isMuslim = preset.sampleStyle === 'courtyard';
  return {
    theme: isMuslim ? 'emerald' : 'obsidian-gold',
    tradition: isMuslim ? 'nikah' : 'hindu',
    eventCategory: isMuslim ? 'wedding-nikah' : 'wedding-hindu',
    greetingStyle,
    backgroundMode: 'demo',
    musicMode: 'demo',
    programmeStyle: 'timeline',
    languages: ['en'],
    bride: s.bride,
    groom: s.groom,
    bride_of: s.brideParents,
    bride_tag: '',
    groom_of: s.groomParents,
    groom_tag: '',
    date: s.date,
    time: s.time,
    venue: s.venue,
    address: s.address,
    maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.venue} ${s.address}`)}`,
    host: `${s.brideParents} & ${s.groomParents}`,
    message: s.message,
    whatsapp: '',
    music: '',
    photo: '',
    dress_women: '',
    dress_men: '',
    transport: '',
    accommodation: '',
    gifts: '',
    bride_ur: '',
    groom_ur: '',
    bride_of_ur: '',
    bride_tag_ur: '',
    groom_of_ur: '',
    groom_tag_ur: '',
    host_ur: '',
    venue_ur: '',
    address_ur: '',
    message_ur: '',
    dress_women_ur: '',
    dress_men_ur: '',
    transport_ur: '',
    accommodation_ur: '',
    gifts_ur: '',
    events: s.events,
    is3D: true,
    weddingTraditionChoice: isMuslim ? 'muslim' : 'hindu',
    scene3DPreset: preset.id,
    welcomeTitle: s.welcomeTitle,
    weddingStory: s.story,
    familyMessage: s.familyMessage,
    closingMessage: s.closingMessage,
    venuePhotos: [],
  };
}
