import { ManualReservation, ManualReservationFormState } from '../types/reservation';
import { BRANCHES } from './branches';
import { WHATSAPP_RESERVATION_DISPLAY } from './rooms';

export interface HotelPreset {
  id: string;
  label: string;
  hotelName: string;
  hotelAddress: string;
  city: string;
  state: string;
  hotelContact: string;
}

export const HOTEL_PRESETS: HotelPreset[] = [
  {
    id: 'b1',
    label: 'B1 — Heritage Courtyard Retreat',
    hotelName: 'Green Valley Heritage Retreat (B1)',
    hotelAddress: 'Plot 14, Ridge Courtyard Road, Near Pine View Circle',
    city: 'Lonavala',
    state: 'Maharashtra',
    hotelContact: WHATSAPP_RESERVATION_DISPLAY,
  },
  {
    id: 'b2',
    label: 'B2 — Scenic Valley Resort',
    hotelName: 'Green Valley Scenic Resort (B2)',
    hotelAddress: 'Survey 88, Lakeside Valley View Lane, Old Khandala Road',
    city: 'Khandala',
    state: 'Maharashtra',
    hotelContact: WHATSAPP_RESERVATION_DISPLAY,
  },
];

export interface RoomCategoryPreset {
  label: string;
  branchTag: string;
  suggestedPrice: number;
}

export const ROOM_CATEGORY_PRESETS: RoomCategoryPreset[] = [
  ...BRANCHES.b1.rooms.map((r) => ({
    label: `${r.code} – ${r.name}`,
    branchTag: 'B1',
    suggestedPrice: r.basePrice,
  })),
  ...BRANCHES.b2.rooms.map((r) => ({
    label: `${r.code} – ${r.name}`,
    branchTag: 'B2',
    suggestedPrice: r.basePrice,
  })),
];

export const BOOKING_VOUCHER_TERMS: string[] = [
  'Standard check-in time is 12:00 PM and check-out time is 11:00 AM unless explicitly noted above.',
  'All adult guests must present a valid government-issued photo ID (Aadhaar, Passport, or Driving License) at check-in.',
  'Remaining balance due must be settled prior to or upon arrival at the hotel reception desk.',
  'Early check-in and late check-out are subject to room availability and applicable property charges.',
  'Cancellations or date modifications requested less than 48 hours before check-in may incur retention charges.',
];

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIsoDate(baseIso: string, daysToAdd: number): string {
  const parts = baseIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return getTodayIsoDate();
  }
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  date.setDate(date.getDate() + daysToAdd);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateNights(checkInDate: string, checkOutDate: string): number {
  if (!checkInDate || !checkOutDate) return 1;
  const start = new Date(`${checkInDate}T00:00:00`);
  const end = new Date(`${checkOutDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 1;
}

export function formatReadableDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime12h(time24: string): string {
  if (!time24) return '—';
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatCurrencyINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function generateUniqueBookingId(existingIds: string[]): string {
  const existingSet = new Set(existingIds.map((id) => id.toUpperCase()));
  const todayCompact = getTodayIsoDate().replace(/-/g, '').slice(2); // YYMMDD
  for (let attempt = 0; attempt < 25; attempt++) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const candidate = `RES-${todayCompact}-${rand}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `RES-${todayCompact}-${Date.now().toString().slice(-5)}`;
}

export function createInitialFormState(): ManualReservationFormState {
  const today = getTodayIsoDate();
  const checkOut = addDaysIsoDate(today, 2);
  const preset = HOTEL_PRESETS[0];
  const pricePerNight = 4500;
  const numberOfRooms = 1;
  const totalNights = 2;
  const totalRoomAmount = pricePerNight * totalNights * numberOfRooms;

  return {
    customerName: '',
    mobileNumber: '',
    whatsappNumber: '',
    sameAsMobile: true,
    email: '',

    hotelName: preset.hotelName,
    hotelAddress: preset.hotelAddress,
    city: preset.city,
    state: preset.state,
    hotelContact: preset.hotelContact,

    roomCategory: 'RM-01 – Non A/c Room',
    roomNumber: '101',
    numberOfRooms,
    adults: 2,
    children: 0,
    checkInDate: today,
    checkInTime: '12:00',
    checkOutDate: checkOut,
    checkOutTime: '11:00',
    totalNights,

    pricePerNight,
    totalRoomAmount,
    extraCharges: 0,
    discount: 0,
    totalBookingAmount: totalRoomAmount,
    advancePaid: 0,
    balanceDue: totalRoomAmount,

    specialRequests: '',
    bookingNotes: '',
  };
}

export function createDemoReservations(): ManualReservation[] {
  const today = getTodayIsoDate();
  const yesterday = addDaysIsoDate(today, -1);
  const twoDaysAgo = addDaysIsoDate(today, -2);
  const threeDaysAgo = addDaysIsoDate(today, -3);

  return [
    {
      bookingId: 'DEMO-2612-1042',
      bookingDate: today,
      status: 'Confirmed',
      isDemo: true,
      customerName: 'Aarav Kulkarni',
      mobileNumber: '9820451120',
      whatsappNumber: '9820451120',
      email: 'aarav.kulkarni@example.com',
      hotelName: HOTEL_PRESETS[0].hotelName,
      hotelAddress: HOTEL_PRESETS[0].hotelAddress,
      city: HOTEL_PRESETS[0].city,
      state: HOTEL_PRESETS[0].state,
      hotelContact: HOTEL_PRESETS[0].hotelContact,
      roomCategory: 'RM-05 – Suite Room',
      roomNumber: '302',
      numberOfRooms: 1,
      adults: 2,
      children: 1,
      checkInDate: addDaysIsoDate(today, 2),
      checkInTime: '12:00',
      checkOutDate: addDaysIsoDate(today, 4),
      checkOutTime: '11:00',
      totalNights: 2,
      pricePerNight: 12000,
      totalRoomAmount: 24000,
      extraCharges: 1500,
      discount: 1000,
      totalBookingAmount: 24500,
      advancePaid: 10000,
      balanceDue: 14500,
      specialRequests: 'Early check-in request around 11:00 AM if suite is ready.',
      bookingNotes: 'Demo preview entry — UPI advance verified at front desk.',
    },
    {
      bookingId: 'DEMO-2612-1038',
      bookingDate: yesterday,
      status: 'Pending',
      isDemo: true,
      customerName: 'Priya Deshmukh',
      mobileNumber: '9811742089',
      whatsappNumber: '9811742089',
      email: 'priya.deshmukh@example.com',
      hotelName: HOTEL_PRESETS[1].hotelName,
      hotelAddress: HOTEL_PRESETS[1].hotelAddress,
      city: HOTEL_PRESETS[1].city,
      state: HOTEL_PRESETS[1].state,
      hotelContact: HOTEL_PRESETS[1].hotelContact,
      roomCategory: 'RM-2 – AC Deluxe Room',
      roomNumber: '204',
      numberOfRooms: 2,
      adults: 4,
      children: 0,
      checkInDate: addDaysIsoDate(today, 5),
      checkInTime: '13:00',
      checkOutDate: addDaysIsoDate(today, 7),
      checkOutTime: '11:00',
      totalNights: 2,
      pricePerNight: 2500,
      totalRoomAmount: 10000,
      extraCharges: 0,
      discount: 500,
      totalBookingAmount: 9500,
      advancePaid: 2000,
      balanceDue: 7500,
      specialRequests: 'Adjacent rooms on upper floor preferred.',
      bookingNotes: 'Demo preview entry — awaiting final advance confirmation.',
    },
    {
      bookingId: 'DEMO-2612-1029',
      bookingDate: twoDaysAgo,
      status: 'Confirmed',
      isDemo: true,
      customerName: 'Rohan Malhotra',
      mobileNumber: '9910328871',
      whatsappNumber: '9910328871',
      email: 'rohan.m@example.com',
      hotelName: HOTEL_PRESETS[0].hotelName,
      hotelAddress: HOTEL_PRESETS[0].hotelAddress,
      city: HOTEL_PRESETS[0].city,
      state: HOTEL_PRESETS[0].state,
      hotelContact: HOTEL_PRESETS[0].hotelContact,
      roomCategory: 'RM-04 – Family Room',
      roomNumber: '201',
      numberOfRooms: 1,
      adults: 3,
      children: 1,
      checkInDate: addDaysIsoDate(today, 1),
      checkInTime: '12:00',
      checkOutDate: addDaysIsoDate(today, 4),
      checkOutTime: '11:00',
      totalNights: 3,
      pricePerNight: 9500,
      totalRoomAmount: 28500,
      extraCharges: 2000,
      discount: 1500,
      totalBookingAmount: 29000,
      advancePaid: 29000,
      balanceDue: 0,
      specialRequests: 'Extra mattress for child.',
      bookingNotes: 'Demo preview entry — full amount settled.',
    },
    {
      bookingId: 'DEMO-2612-1015',
      bookingDate: threeDaysAgo,
      status: 'Cancelled',
      isDemo: true,
      customerName: 'Neha Verma',
      mobileNumber: '9765014492',
      whatsappNumber: '9765014492',
      email: 'neha.verma@example.com',
      hotelName: HOTEL_PRESETS[1].hotelName,
      hotelAddress: HOTEL_PRESETS[1].hotelAddress,
      city: HOTEL_PRESETS[1].city,
      state: HOTEL_PRESETS[1].state,
      hotelContact: HOTEL_PRESETS[1].hotelContact,
      roomCategory: 'RM-1 – Non-AC Room',
      roomNumber: '105',
      numberOfRooms: 1,
      adults: 2,
      children: 0,
      checkInDate: addDaysIsoDate(today, 3),
      checkInTime: '12:00',
      checkOutDate: addDaysIsoDate(today, 5),
      checkOutTime: '11:00',
      totalNights: 2,
      pricePerNight: 1800,
      totalRoomAmount: 3600,
      extraCharges: 0,
      discount: 0,
      totalBookingAmount: 3600,
      advancePaid: 0,
      balanceDue: 3600,
      specialRequests: 'None',
      bookingNotes: 'Demo preview entry — cancelled by guest due to travel change.',
    },
  ];
}
