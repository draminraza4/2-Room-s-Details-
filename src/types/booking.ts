export type BranchId = 'b1' | 'b2';

export type RoomCode = string;

export type FacilityIconKey =
  | 'ac'
  | 'breakfast'
  | 'meals_two'
  | 'meals_all'
  | 'wifi'
  | 'fan'
  | 'tv'
  | 'bathroom'
  | 'guests'
  | 'window'
  | 'scenic'
  | 'valley'
  | 'mountain'
  | 'beds'
  | 'cottage'
  | 'balcony'
  | 'pool'
  | 'bathtub'
  | 'hotwater'
  | 'kingbeds'
  | 'premium';

export interface RoomFacility {
  label: string;
  icon: FacilityIconKey;
}

export interface GallerySlide {
  id: string;
  type: 'photo' | 'detail' | 'specs';
  imageSrc?: string;
  alt: string;
  caption?: string;
  imageTransformClass?: string;
}

export interface RoomCategory {
  code: RoomCode;
  name: string;
  basePrice: number;
  maxGuests: number;
  capacityLabel?: string;
  priceLabelSuffix?: string;
  includesTax?: boolean;
  includedMealPlan: string;
  roomSizeSqFt: number;
  bedConfig: string;
  viewType: string;
  facilities: RoomFacility[];
  slides: GallerySlide[];
}

export interface MealPlanOption {
  id: string;
  label: string;
  extraPerNightPerRoom: number;
  description: string;
}

export type ExtraOptionId =
  | 'extra_bed'
  | 'early_checkin'
  | 'late_checkout'
  | 'pickup_drop'
  | 'bonfire_dinner';

export interface ExtraOptionConfig {
  id: ExtraOptionId;
  label: string;
  description: string;
  price: number;
  pricingType: 'per_night' | 'per_room' | 'per_stay';
  unitLabel: string;
}

export interface BranchConfig {
  id: BranchId;
  label: string;
  slug: string;
  rooms: RoomCategory[];
  extraOptions: ExtraOptionConfig[];
  extraBedMaxPerRoom: number;
  whatsappNumber: string;
  whatsappDisplay: string;
}

export interface SelectedExtraSummary {
  id: ExtraOptionId;
  label: string;
  quantity: number;
  totalAmount: number;
}

export interface PriceBreakdown {
  roomRate: number;
  nights: number;
  rooms: number;
  roomTotal: number;
  mealUpgradeTotal: number;
  extraOptionsTotal: number;
  selectedExtras: SelectedExtraSummary[];
  subtotal: number;
  discountRate: number;
  discountLabel: string;
  discountAmount: number;
  taxableAmount: number;
  taxRate: number;
  taxLabel: string;
  taxAmount: number;
  finalTotal: number;
}

export interface BookingSubmissionPayload {
  referenceId: string;
  branchId: BranchId;
  branchLabel: string;
  guestName: string;
  mobileNumber: string;
  whatsappNumber: string;
  email: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  roomCode: RoomCode;
  roomName: string;
  numberOfRooms: number;
  adults: number;
  children: number;
  mealPlan: string;
  extraOptions: SelectedExtraSummary[];
  specialRequests: string;
  paymentMethod: 'UPI';
  priceBreakdown: PriceBreakdown;
}
