export type ManualReservationStatus = 'Confirmed' | 'Pending' | 'Cancelled';

export interface ManualReservation {
  bookingId: string;
  bookingDate: string; // YYYY-MM-DD
  status: ManualReservationStatus;
  isDemo: boolean;

  // Customer Details
  customerName: string;
  mobileNumber: string;
  whatsappNumber: string;
  email: string;

  // Hotel Details
  hotelName: string;
  hotelAddress: string;
  city: string;
  state: string;
  hotelContact: string;

  // Room Details
  roomCategory: string;
  roomNumber: string;
  numberOfRooms: number;
  adults: number;
  children: number;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  totalNights: number;

  // Payment Details
  pricePerNight: number;
  totalRoomAmount: number;
  extraCharges: number;
  discount: number;
  totalBookingAmount: number;
  advancePaid: number;
  balanceDue: number;

  // Additional Information
  specialRequests: string;
  bookingNotes: string;
}

export interface ManualReservationFormState {
  customerName: string;
  mobileNumber: string;
  whatsappNumber: string;
  sameAsMobile: boolean;
  email: string;

  hotelName: string;
  hotelAddress: string;
  city: string;
  state: string;
  hotelContact: string;

  roomCategory: string;
  roomNumber: string;
  numberOfRooms: number;
  adults: number;
  children: number;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  totalNights: number;

  pricePerNight: number;
  totalRoomAmount: number;
  extraCharges: number;
  discount: number;
  totalBookingAmount: number;
  advancePaid: number;
  balanceDue: number;

  specialRequests: string;
  bookingNotes: string;
}
