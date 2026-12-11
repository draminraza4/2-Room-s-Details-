import { BranchConfig, BranchId, ExtraOptionConfig, RoomCategory } from '../types/booking';
import {
  EXTRA_OPTIONS,
  ROOM_CATEGORIES,
  WHATSAPP_RESERVATION_DISPLAY,
  WHATSAPP_RESERVATION_NUMBER,
} from './rooms';

export const BRANCH_2_EXTRA_OPTIONS: ExtraOptionConfig[] = [
  {
    id: 'extra_bed',
    label: 'Extra Bed Charges (+1 Guest)',
    description: 'Extra bed / mattress per person per night (+1 guest capacity per bed)',
    price: 1000,
    pricingType: 'per_night',
    unitLabel: '+₹1,000 / person / night',
  },
  ...EXTRA_OPTIONS.filter((opt) => opt.id !== 'extra_bed'),
];

export const BRANCH_2_ROOMS: RoomCategory[] = [
  {
    code: 'RM-1',
    name: 'Non-AC Room',
    basePrice: 1800,
    maxGuests: 2,
    capacityLabel: 'Capacity: 2 Guests',
    priceLabelSuffix: '/ Night',
    includesTax: true,
    includedMealPlan: 'Room Only',
    roomSizeSqFt: 240,
    bedConfig: '1 Queen Bed',
    viewType: 'Courtyard View',
    facilities: [
      { label: 'Capacity: 2 Guests', icon: 'guests' },
      { label: 'Non-AC Room', icon: 'fan' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
      { label: 'Extra Bed: ₹1,000/Night', icon: 'beds' },
    ],
    slides: [
      {
        id: 'b2-rm1-photo',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0001_4b3cee1e.jpg',
        alt: 'RM-1 Non-AC Room with twin beds, windows, and seating chairs',
        caption: 'Non-AC Room (2 Guests)',
      },
      {
        id: 'b2-rm1-specs',
        type: 'specs',
        alt: 'RM-1 Non-AC Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-2',
    name: 'AC Deluxe Room',
    basePrice: 2500,
    maxGuests: 2,
    capacityLabel: 'Capacity: 1–2 Guests',
    priceLabelSuffix: '/ Night',
    includesTax: true,
    includedMealPlan: 'Room Only',
    roomSizeSqFt: 290,
    bedConfig: '1 King Bed',
    viewType: 'Scenic Window',
    facilities: [
      { label: 'Air Conditioned (AC)', icon: 'ac' },
      { label: 'Capacity: 1–2 Guests', icon: 'guests' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'Fan', icon: 'fan' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
    ],
    slides: [
      {
        id: 'b2-rm2-photo-1',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0002_d6b9e64f.jpg',
        alt: 'RM-2 AC Deluxe Room spacious bedroom with seating chair, dressing unit, and curtains',
        caption: 'AC Deluxe Room (1–2 Guests)',
      },
      {
        id: 'b2-rm2-photo-2',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0003_a6708cfa.jpg',
        alt: 'RM-2 AC Deluxe Room dark wood double bed with warm bedside wall lights',
        caption: 'Bedroom View',
      },
      {
        id: 'b2-rm2-specs',
        type: 'specs',
        alt: 'RM-2 AC Deluxe Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-3',
    name: 'AC Double Room',
    basePrice: 3200,
    maxGuests: 3,
    capacityLabel: 'Capacity: 2–3 Guests',
    priceLabelSuffix: '/ Night',
    includesTax: true,
    includedMealPlan: 'Room Only',
    roomSizeSqFt: 350,
    bedConfig: '1 King Bed + Seating',
    viewType: 'Garden & Valley View',
    facilities: [
      { label: 'Air Conditioned (AC)', icon: 'ac' },
      { label: 'Capacity: 2–3 Guests', icon: 'guests' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'Fan', icon: 'fan' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
    ],
    slides: [
      {
        id: 'b2-rm3-photo-1',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0013_c46cc53a.jpg',
        alt: 'RM-3 AC Double Room with king bed, split AC, sofa seating, and dining area',
        caption: 'AC Double Room (2–3 Guests)',
      },
      {
        id: 'b2-rm3-photo-2',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0014_6aaa296b.jpg',
        alt: 'RM-3 AC Double Room attached modern tiled bathroom',
        caption: 'Attached Bathroom',
      },
      {
        id: 'b2-rm3-specs',
        type: 'specs',
        alt: 'RM-3 AC Double Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-4',
    name: 'AC Family Room',
    basePrice: 5500,
    maxGuests: 5,
    capacityLabel: 'Capacity: 2–5 Guests',
    priceLabelSuffix: '/ Night',
    includesTax: true,
    includedMealPlan: 'Room Only',
    roomSizeSqFt: 480,
    bedConfig: '2 Comfortable Beds',
    viewType: 'Spacious Family Layout',
    facilities: [
      { label: 'Air Conditioned (AC)', icon: 'ac' },
      { label: '2 Comfortable Beds', icon: 'beds' },
      { label: 'Capacity: 2–5 Guests', icon: 'guests' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
    ],
    slides: [
      {
        id: 'b2-rm4-photo-1',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0004_f97842ba.jpg',
        alt: 'RM-4 AC Family Room with 2 comfortable beds, split AC, and window view',
        caption: 'AC Family Room (2–5 Guests)',
      },
      {
        id: 'b2-rm4-photo-2',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0006_0b45c808.jpg',
        alt: 'RM-4 AC Family Room 2 comfortable beds with side tables',
        caption: '2 Comfortable Beds',
      },
      {
        id: 'b2-rm4-photo-3',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0014_6aaa296b.jpg',
        alt: 'RM-4 AC Family Room attached modern tiled bathroom',
        caption: 'Attached Bathroom',
      },
      {
        id: 'b2-rm4-specs',
        type: 'specs',
        alt: 'RM-4 AC Family Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-5',
    name: 'AC Suite Room',
    basePrice: 7000,
    maxGuests: 6,
    capacityLabel: 'Capacity: 3–6 Guests',
    priceLabelSuffix: '+ Tax / Night',
    includesTax: false,
    includedMealPlan: 'Room Only',
    roomSizeSqFt: 650,
    bedConfig: '2 King-Size Beds',
    viewType: 'Suite Lounge & Balcony',
    facilities: [
      { label: 'Air Conditioned (AC)', icon: 'ac' },
      { label: '2 King-Size Beds', icon: 'kingbeds' },
      { label: 'Capacity: 3–6 Guests', icon: 'guests' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
    ],
    slides: [
      {
        id: 'b2-rm5-photo-1',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0009_8062bdb5.jpg',
        alt: 'RM-5 AC Suite Room with 2 king-size beds, wardrobe, dressing table, and split AC',
        caption: 'AC Suite Room (3–6 Guests)',
      },
      {
        id: 'b2-rm5-photo-2',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0008_76ee0827.jpg',
        alt: 'RM-5 AC Suite Room 2 king-size beds and seating area',
        caption: '2 King-Size Beds',
      },
      {
        id: 'b2-rm5-photo-3',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0007_c0a5f18e.jpg',
        alt: 'RM-5 AC Suite Room living lounge with sofa set, TV, and dining space',
        caption: 'Suite Living Lounge & TV',
      },
      {
        id: 'b2-rm5-specs',
        type: 'specs',
        alt: 'RM-5 AC Suite Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-6',
    name: 'AC Suite Loft Room',
    basePrice: 11500,
    maxGuests: 8,
    capacityLabel: 'Capacity: 4–8 Guests',
    priceLabelSuffix: '+ Tax / Night',
    includesTax: false,
    includedMealPlan: 'Room Only',
    roomSizeSqFt: 980,
    bedConfig: '4 King-Size Beds',
    viewType: 'Premium Loft Suite',
    facilities: [
      { label: 'Air Conditioned (AC)', icon: 'ac' },
      { label: '4 King-Size Beds', icon: 'kingbeds' },
      { label: 'Capacity: 4–8 Guests', icon: 'guests' },
      { label: 'Premium Category', icon: 'premium' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
    ],
    slides: [
      {
        id: 'b2-rm6-photo-1',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0010_b4de0d92.jpg',
        alt: 'RM-6 AC Suite Loft Room with 4 king-size beds, wooden sofa lounge, and split AC',
        caption: 'AC Suite Loft (4–8 Guests)',
      },
      {
        id: 'b2-rm6-photo-2',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0011_92c641c0.jpg',
        alt: 'RM-6 AC Suite Loft Room 4 king-size beds with Smart TV and dressing area',
        caption: '4 King-Size Beds & TV',
      },
      {
        id: 'b2-rm6-photo-3',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0012_3329154c.jpg',
        alt: 'RM-6 AC Suite Loft Room sofa lounge, coffee table, and dining area',
        caption: 'Loft Lounge & Dining',
      },
      {
        id: 'b2-rm6-photo-4',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0005_02dbaf00.jpg',
        alt: 'RM-6 AC Suite Loft Room attached bathroom vanity and shower area',
        caption: 'Bathroom Vanity & Shower',
      },
      {
        id: 'b2-rm6-photo-5',
        type: 'photo',
        imageSrc: './assets/aistudio/IMG-20260726-WA0014_6aaa296b.jpg',
        alt: 'RM-6 AC Suite Loft Room modern tiled attached bathroom',
        caption: 'Attached Bathroom',
      },
      {
        id: 'b2-rm6-specs',
        type: 'specs',
        alt: 'RM-6 AC Suite Loft Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
];

export const BRANCHES: Record<BranchId, BranchConfig> = {
  b1: {
    id: 'b1',
    label: 'B1',
    slug: 'b1',
    rooms: ROOM_CATEGORIES,
    extraOptions: EXTRA_OPTIONS,
    extraBedMaxPerRoom: 1,
    whatsappNumber: WHATSAPP_RESERVATION_NUMBER,
    whatsappDisplay: WHATSAPP_RESERVATION_DISPLAY,
  },
  b2: {
    id: 'b2',
    label: 'B2',
    slug: 'b2',
    rooms: BRANCH_2_ROOMS,
    extraOptions: BRANCH_2_EXTRA_OPTIONS,
    extraBedMaxPerRoom: 3,
    whatsappNumber: WHATSAPP_RESERVATION_NUMBER,
    whatsappDisplay: WHATSAPP_RESERVATION_DISPLAY,
  },
};

function parseBranchToken(raw: string | null | undefined): BranchId | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (normalized === 'b2' || normalized === '2' || normalized === 'branch-2' || normalized === 'branch2') {
    return 'b2';
  }
  if (normalized === 'b1' || normalized === '1' || normalized === 'branch-1' || normalized === 'branch1') {
    return 'b1';
  }
  return null;
}

export function detectBranchRoute(): { branchId: BranchId; isDirectUrl: boolean } {
  if (typeof window === 'undefined') {
    return { branchId: 'b1', isDirectUrl: false };
  }

  // 1. Query param (?b=b1, ?b=b2, ?branch=1, ?branch=2)
  const searchParams = new URLSearchParams(window.location.search);
  const fromQuery = parseBranchToken(searchParams.get('b') ?? searchParams.get('branch'));
  if (fromQuery) return { branchId: fromQuery, isDirectUrl: true };

  // 2. Hash route (#/b1, #/b2, #b1, #b2)
  const hashClean = window.location.hash.replace(/^#\/?/, '');
  const fromHash = parseBranchToken(hashClean);
  if (fromHash) return { branchId: fromHash, isDirectUrl: true };

  // 3. Pathname segment (/b1/, /b2/, /repo/b1/, /repo/b2/)
  const segments = window.location.pathname.split('/').filter(Boolean);
  const lastSegment = segments[segments.length - 1];
  const fromPath = parseBranchToken(lastSegment);
  if (fromPath) return { branchId: fromPath, isDirectUrl: true };

  // 4. Static HTML meta tag injected in dist/b1/index.html & dist/b2/index.html
  if (typeof document !== 'undefined') {
    const metaBranch = document
      .querySelector('meta[name="default-branch"]')
      ?.getAttribute('content');
    const fromMeta = parseBranchToken(metaBranch);
    if (fromMeta) return { branchId: fromMeta, isDirectUrl: true };
  }

  // Default main URL (/) shows B1 with selection buttons
  return { branchId: 'b1', isDirectUrl: false };
}

export function detectBranchFromLocation(): BranchId {
  return detectBranchRoute().branchId;
}

export function getBranchDirectUrl(target: BranchId): string {
  if (typeof window === 'undefined') {
    return `/${target}/`;
  }
  let basePath = window.location.pathname || '/';
  basePath = basePath.replace(/\/index\.html$/i, '/');
  basePath = basePath.replace(/\/(?:b[12]|branch-?[12])\/?$/i, '/');
  if (!basePath.endsWith('/')) {
    basePath = `${basePath}/`;
  }
  return `${basePath}${target}/`;
}

export function resolveAssetUrl(src: string): string {
  if (!src) return src;
  if (/^(https?:|data:|blob:)/i.test(src)) {
    return src;
  }
  const cleanSrc = src.replace(/^\.\//, '').replace(/^\//, '');

  if (typeof document !== 'undefined') {
    const appRoot = document.querySelector('meta[name="app-root"]')?.getAttribute('content');
    if (appRoot === '..') {
      return `../${cleanSrc}`;
    }
  }

  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname.toLowerCase();
    if (/\/(?:b[12]|branch-?[12])\/$/.test(pathname)) {
      return `../${cleanSrc}`;
    }
  }

  return `./${cleanSrc}`;
}
