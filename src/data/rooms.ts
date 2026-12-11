import {
  ExtraOptionConfig,
  ExtraOptionId,
  MealPlanOption,
  PriceBreakdown,
  RoomCategory,
  RoomCode,
  SelectedExtraSummary,
} from '../types/booking';

export const WHATSAPP_RESERVATION_NUMBER = '919762896575';
export const WHATSAPP_RESERVATION_DISPLAY = '+91 9762896575';

export const BOOKING_WARNING_TEXT =
  'IMPORTANT: Booking is NOT CONFIRMED without advance payment. Booking will only be confirmed after payment verification by Reservation.';

export const ROOM_CATEGORIES: RoomCategory[] = [
  {
    code: 'RM-01',
    name: 'Non A/c Room',
    basePrice: 4500,
    maxGuests: 2,
    includedMealPlan: 'Breakfast Included',
    roomSizeSqFt: 280,
    bedConfig: '1 Queen Bed',
    viewType: 'Garden Courtyard',
    facilities: [
      { label: 'Breakfast Included', icon: 'breakfast' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'Fan', icon: 'fan' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
      { label: 'Maximum 2 Guests', icon: 'guests' },
    ],
    slides: [
      {
        id: 'rm01-main',
        type: 'photo',
        imageSrc: './assets/aistudio/nonac-2_16682762.jpg',
        alt: 'RM-01 Non A/c Room (2 Pax) bedroom with wooden paneling and crisp white linens',
        caption: 'Room Interior (2 Pax)',
        imageTransformClass: 'object-[50%_62%]',
      },
      {
        id: 'rm01-alt',
        type: 'photo',
        imageSrc: './assets/aistudio/nonac-1_e8a1d290.jpg',
        alt: 'RM-01 Non A/c Room double bed with warm wall lamps and wood headboard',
        caption: 'Bedroom View',
        imageTransformClass: 'object-[50%_58%]',
      },
      {
        id: 'rm01-bath',
        type: 'photo',
        imageSrc: './assets/aistudio/nonac-3_e8265850.jpg',
        alt: 'RM-01 Non A/c Room attached tiled bathroom',
        caption: 'Attached Bathroom',
        imageTransformClass: 'object-[50%_70%]',
      },
      {
        id: 'rm01-specs',
        type: 'specs',
        alt: 'RM-01 Non A/c Room layout and stay specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-02',
    name: 'A/c Deluxe Room',
    basePrice: 7000,
    maxGuests: 2,
    includedMealPlan: 'Breakfast Included',
    roomSizeSqFt: 340,
    bedConfig: '1 King Bed',
    viewType: 'Scenic Hill View',
    facilities: [
      { label: 'Breakfast Included', icon: 'breakfast' },
      { label: 'Window', icon: 'window' },
      { label: 'Scenic View', icon: 'scenic' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'Fan', icon: 'fan' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
      { label: 'Maximum 2 Guests', icon: 'guests' },
    ],
    slides: [
      {
        id: 'rm02-main',
        type: 'photo',
        imageSrc: './assets/aistudio/deluxe-1_e1292c21.jpg',
        alt: 'RM-02 A/c Deluxe Room spacious interior with king bed, split AC, fan, and Smart TV',
        caption: 'Deluxe Bedroom & AC',
      },
      {
        id: 'rm02-window',
        type: 'photo',
        imageSrc: './assets/aistudio/deluxe-2_a88a4509.jpg',
        alt: 'RM-02 A/c Deluxe Room bed, window curtains, and lounge seating',
        caption: 'Bed & Window Seating',
      },
      {
        id: 'rm02-lounge',
        type: 'photo',
        imageSrc: './assets/aistudio/deluxe-3_a823bdbb.jpg',
        alt: 'RM-02 A/c Deluxe Room sofa lounge, dining set, and Smart TV console',
        caption: 'Lounge & TV Area',
      },
      {
        id: 'rm02-specs',
        type: 'specs',
        alt: 'RM-02 A/c Deluxe Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-03',
    name: 'A/c Double Room',
    basePrice: 8500,
    maxGuests: 3,
    includedMealPlan: 'Breakfast + Lunch',
    roomSizeSqFt: 410,
    bedConfig: '1 King Bed + Lounge',
    viewType: 'Panoramic Valley View',
    facilities: [
      { label: 'Breakfast + Lunch', icon: 'meals_two' },
      { label: 'Valley View', icon: 'valley' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'Fan', icon: 'fan' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
      { label: 'Maximum 3 Guests', icon: 'guests' },
    ],
    slides: [
      {
        id: 'rm03-main',
        type: 'photo',
        imageSrc: './assets/aistudio/double-1_48bd0358.jpg',
        alt: 'RM-03 A/c Double Room overlooking scenic valley with king bed, AC, and fan',
        caption: 'Valley View Double Room',
      },
      {
        id: 'rm03-alt',
        type: 'photo',
        imageSrc: './assets/aistudio/double-2_ece5c6d7.jpg',
        alt: 'RM-03 A/c Double Room wide interior with work table and panoramic window',
        caption: 'Lounge & Window Outlook',
      },
      {
        id: 'rm03-specs',
        type: 'specs',
        alt: 'RM-03 A/c Double Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-04',
    name: 'A/c Family Room',
    basePrice: 10000,
    maxGuests: 4,
    includedMealPlan: 'Breakfast + Lunch',
    roomSizeSqFt: 520,
    bedConfig: '2 Comfortable Beds',
    viewType: 'Mountain Peak View',
    facilities: [
      { label: 'Breakfast + Lunch', icon: 'meals_two' },
      { label: 'Mountain View', icon: 'mountain' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'Fan', icon: 'fan' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
      { label: '2 Comfortable Beds', icon: 'beds' },
      { label: 'Maximum 4 Guests', icon: 'guests' },
    ],
    slides: [
      {
        id: 'rm04-main',
        type: 'photo',
        imageSrc: './assets/aistudio/family-3_8ef9da3f.jpg',
        alt: 'RM-04 A/c Family Room wide interior with 2 comfortable beds, sofa seating, and fan',
        caption: '2 Comfortable Beds & Lounge',
      },
      {
        id: 'rm04-beds',
        type: 'photo',
        imageSrc: './assets/aistudio/family-2_22283b4d.jpg',
        alt: 'RM-04 A/c Family Room double and single beds with tufted headboards and window',
        caption: 'Family Bedroom View',
      },
      {
        id: 'rm04-window',
        type: 'photo',
        imageSrc: './assets/aistudio/family-1_896c4b72.jpg',
        alt: 'RM-04 A/c Family Room panoramic twin windows with mountain view seating',
        caption: 'Mountain View & Seating',
      },
      {
        id: 'rm04-specs',
        type: 'specs',
        alt: 'RM-04 A/c Family Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-05',
    name: 'A/c Suite Room',
    basePrice: 15000,
    maxGuests: 3,
    includedMealPlan: 'Breakfast + Lunch + Dinner',
    roomSizeSqFt: 680,
    bedConfig: '1 King Bed + Lounge',
    viewType: 'Private Forest Balcony',
    facilities: [
      { label: 'Private Cottage', icon: 'cottage' },
      { label: 'Balcony View', icon: 'balcony' },
      { label: 'Breakfast + Lunch + Dinner', icon: 'meals_all' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'Fan', icon: 'fan' },
      { label: 'LED / Smart TV', icon: 'tv' },
      { label: 'Attached Bathroom', icon: 'bathroom' },
      { label: 'Maximum 3 Guests', icon: 'guests' },
    ],
    slides: [
      {
        id: 'rm05-main',
        type: 'photo',
        imageSrc: './assets/aistudio/suite-1_8ebb85b8.jpg',
        alt: 'RM-05 A/c Suite Room private wooden cottage opening to forest balcony deck',
        caption: 'Private Cottage & Balcony',
      },
      {
        id: 'rm05-bedroom',
        type: 'photo',
        imageSrc: './assets/aistudio/suite-2_f122d2b1.jpg',
        alt: 'RM-05 A/c Suite Room warm timber bedroom with king bed and bedside lamps',
        caption: 'Timber Cottage Bedroom',
      },
      {
        id: 'rm05-lounge',
        type: 'photo',
        imageSrc: './assets/aistudio/suite-3_37eb15f3.jpg',
        alt: 'RM-05 A/c Suite Room seating lounge with split AC and Smart TV',
        caption: 'Lounge, AC & Smart TV',
      },
      {
        id: 'rm05-specs',
        type: 'specs',
        alt: 'RM-05 A/c Suite Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
  {
    code: 'RM-06',
    name: 'A/c Suite Loft Room',
    basePrice: 20000,
    maxGuests: 4,
    includedMealPlan: 'Breakfast + Lunch + Dinner',
    roomSizeSqFt: 1150,
    bedConfig: '2 King-Size Beds',
    viewType: 'Private Swimming Pool & Horizon',
    facilities: [
      { label: 'Premium Private Cottage', icon: 'cottage' },
      { label: 'Private Swimming Pool', icon: 'pool' },
      { label: 'Breakfast + Lunch + Dinner', icon: 'meals_all' },
      { label: 'Free Wi-Fi', icon: 'wifi' },
      { label: 'Fan', icon: 'fan' },
      { label: 'Bathtub', icon: 'bathtub' },
      { label: 'Hot Water', icon: 'hotwater' },
      { label: '2 King-Size Beds', icon: 'kingbeds' },
      { label: 'Premium Category', icon: 'premium' },
    ],
    slides: [
      {
        id: 'rm06-main',
        type: 'photo',
        imageSrc: './assets/aistudio/loft-1_e77961ba.jpg',
        alt: 'RM-06 A/c Suite Loft Room vaulted timber bedroom with king bed, daybed, and lounge',
        caption: 'Premium Suite Loft',
      },
      {
        id: 'rm06-suite2',
        type: 'photo',
        imageSrc: './assets/aistudio/loft-2_9a4cb238.jpg',
        alt: 'RM-06 A/c Suite Loft Room second king bed suite with wooden floors and TV lounge',
        caption: '2 King-Size Beds & Lounge',
      },
      {
        id: 'rm06-bath',
        type: 'photo',
        imageSrc: './assets/aistudio/loft-4_ac096204.jpg',
        alt: 'RM-06 A/c Suite Loft open-air luxury bathroom with soaking bathtub and outdoor rain shower',
        caption: 'Bathtub & Outdoor Shower',
      },
      {
        id: 'rm06-bar',
        type: 'photo',
        imageSrc: './assets/aistudio/loft-5_f047702b.jpg',
        alt: 'RM-06 A/c Suite Loft refreshment bar, copper pendant lamps, and courtyard entry',
        caption: 'Refreshment Bar & Entry',
      },
      {
        id: 'rm06-specs',
        type: 'specs',
        alt: 'RM-06 A/c Suite Loft Room specifications',
        caption: 'Room Specifications',
      },
    ],
  },
];

export function getRoomByCode(
  code: RoomCode,
  rooms: RoomCategory[] = ROOM_CATEGORIES
): RoomCategory {
  return rooms.find((r) => r.code === code) || rooms[0];
}

export function getMealPlanOptionsForRoom(room: RoomCategory): MealPlanOption[] {
  if (room.includedMealPlan === 'Breakfast + Lunch + Dinner') {
    return [
      {
        id: 'all_meals_included',
        label: 'Breakfast + Lunch + Dinner (Included)',
        extraPerNightPerRoom: 0,
        description: 'All three freshly prepared meals included in your stay tariff.',
      },
    ];
  }
  if (room.includedMealPlan === 'Breakfast + Lunch') {
    return [
      {
        id: 'breakfast_lunch_included',
        label: 'Breakfast + Lunch (Included)',
        extraPerNightPerRoom: 0,
        description: 'Daily breakfast and lunch included in your stay tariff.',
      },
      {
        id: 'upgrade_all_meals',
        label: 'Breakfast + Lunch + Dinner (+₹1,200/night/room)',
        extraPerNightPerRoom: 1200,
        description: 'Upgrade to include evening dinner service.',
      },
    ];
  }
  if (room.includedMealPlan === 'Room Only') {
    return [
      {
        id: 'room_only',
        label: 'Room Only (Standard Stay)',
        extraPerNightPerRoom: 0,
        description: 'Accommodation tariff without meals.',
      },
      {
        id: 'upgrade_breakfast',
        label: 'Add Breakfast (+₹400/night/room)',
        extraPerNightPerRoom: 400,
        description: 'Add daily morning breakfast for your stay.',
      },
      {
        id: 'upgrade_breakfast_lunch',
        label: 'Breakfast + Lunch (+₹900/night/room)',
        extraPerNightPerRoom: 900,
        description: 'Add daily breakfast and lunch service.',
      },
      {
        id: 'upgrade_all_meals',
        label: 'Breakfast + Lunch + Dinner (+₹1,400/night/room)',
        extraPerNightPerRoom: 1400,
        description: 'Upgrade to full board with breakfast, lunch, and dinner.',
      },
    ];
  }
  return [
    {
      id: 'breakfast_included',
      label: 'Breakfast Included (Included)',
      extraPerNightPerRoom: 0,
      description: 'Daily morning breakfast included in your stay tariff.',
    },
    {
      id: 'upgrade_breakfast_lunch',
      label: 'Breakfast + Lunch (+₹900/night/room)',
      extraPerNightPerRoom: 900,
      description: 'Add daily lunch service.',
    },
    {
      id: 'upgrade_all_meals',
      label: 'Breakfast + Lunch + Dinner (+₹1,800/night/room)',
      extraPerNightPerRoom: 1800,
      description: 'Upgrade to full board with breakfast, lunch, and dinner.',
    },
  ];
}

export const EXTRA_OPTIONS: ExtraOptionConfig[] = [
  {
    id: 'extra_bed',
    label: 'Extra Bed / Mattress (+1 Guest)',
    description: 'Comfortable extra mattress with fresh linens & pillow (+1 guest capacity per bed)',
    price: 1200,
    pricingType: 'per_night',
    unitLabel: '+₹1,200 / night',
  },
  {
    id: 'early_checkin',
    label: 'Early Check-in (10:00 AM)',
    description: 'Priority room readiness from 10:00 AM (subject to availability)',
    price: 800,
    pricingType: 'per_room',
    unitLabel: '+₹800 / room',
  },
  {
    id: 'late_checkout',
    label: 'Late Check-out (3:00 PM)',
    description: 'Extended check-out relaxation up to 3:00 PM',
    price: 800,
    pricingType: 'per_room',
    unitLabel: '+₹800 / room',
  },
  {
    id: 'pickup_drop',
    label: 'Station / Airport Pickup & Drop',
    description: 'Private cab transfer on arrival and departure',
    price: 1500,
    pricingType: 'per_stay',
    unitLabel: '+₹1,500 / stay',
  },
  {
    id: 'bonfire_dinner',
    label: 'Private Bonfire & Candlelight Setup',
    description: 'Evening private bonfire setup with warm seating',
    price: 1800,
    pricingType: 'per_stay',
    unitLabel: '+₹1,800 / stay',
  },
];

export function calculateNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diffMs = end.getTime() - start.getTime();
  const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return nights > 0 ? nights : 0;
}

export function calculatePriceBreakdown(params: {
  room: RoomCategory;
  nights: number;
  rooms: number;
  mealExtraPerNightPerRoom: number;
  extraQuantities?: Partial<Record<ExtraOptionId, number>>;
  extraOptions?: ExtraOptionConfig[];
}): PriceBreakdown {
  const safeNights = Math.max(1, params.nights);
  const safeRooms = Math.max(1, params.rooms);
  const roomRate = params.room.basePrice;
  const roomTotal = roomRate * safeNights * safeRooms;
  const mealUpgradeTotal = params.mealExtraPerNightPerRoom * safeNights * safeRooms;

  const activeExtraOptions = params.extraOptions || EXTRA_OPTIONS;
  const selectedExtras: SelectedExtraSummary[] = [];
  let extraOptionsTotal = 0;

  for (const opt of activeExtraOptions) {
    const qty = params.extraQuantities?.[opt.id] || 0;
    if (qty > 0) {
      let totalAmount = 0;
      if (opt.pricingType === 'per_night') {
        totalAmount = opt.price * qty * safeNights;
      } else if (opt.pricingType === 'per_room') {
        totalAmount = opt.price * safeRooms;
      } else {
        totalAmount = opt.price;
      }
      extraOptionsTotal += totalAmount;
      selectedExtras.push({
        id: opt.id,
        label: opt.label,
        quantity: qty,
        totalAmount,
      });
    }
  }

  const subtotal = roomTotal + mealUpgradeTotal + extraOptionsTotal;

  // Automatic Long-Stay Discount (10% off for 3+ nights)
  const discountRate = safeNights >= 3 ? 0.1 : 0;
  const discountLabel = safeNights >= 3 ? 'Long-Stay Discount (10% for 3+ nights)' : 'Discount';
  const discountAmount = Math.round(subtotal * discountRate);
  const taxableAmount = Math.max(0, subtotal - discountAmount);

  // If room tariff already includes tax, taxAmount is 0; otherwise 12% up to ₹7,500/night, 18% above ₹7,500/night
  const taxRate = params.room.includesTax ? 0 : roomRate > 7500 ? 0.18 : 0.12;
  const taxLabel = params.room.includesTax
    ? 'Taxes (Included)'
    : roomRate > 7500
      ? 'Applicable Taxes (18% GST)'
      : 'Applicable Taxes (12% GST)';
  const taxAmount = Math.round(taxableAmount * taxRate);
  const finalTotal = taxableAmount + taxAmount;

  return {
    roomRate,
    nights: safeNights,
    rooms: safeRooms,
    roomTotal,
    mealUpgradeTotal,
    extraOptionsTotal,
    selectedExtras,
    subtotal,
    discountRate,
    discountLabel,
    discountAmount,
    taxableAmount,
    taxRate,
    taxLabel,
    taxAmount,
    finalTotal,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generateEphemeralReferenceId(
  roomCode: RoomCode,
  branchId?: string
): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const prefix = branchId ? `${branchId.toUpperCase()}-` : '';
  return `REQ-${prefix}${roomCode.replace(/-/g, '')}-${randomDigits}`;
}
