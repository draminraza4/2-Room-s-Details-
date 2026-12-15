import { formatINR, WHATSAPP_RESERVATION_NUMBER } from '../data/rooms';
import { BookingSubmissionPayload } from '../types/booking';

export function buildCustomerBookingMessage(booking: BookingSubmissionPayload): string {
  const pb = booking.priceBreakdown;
  const reservationBranchTag = booking.branchId === 'b2' ? 'RR. B2' : 'RR. B1';
  const lines: string[] = [
    '*NEW ROOM BOOKING REQUEST*',
    `*${reservationBranchTag}*`,
    `Request Reference: *${booking.referenceId}*`,
    'Status: *NOT CONFIRMED (Pending Payment Verification)*',
    '',
    '*Customer Details:*',
    `• Full Name: ${booking.guestName}`,
    `• Mobile Number: ${booking.mobileNumber}`,
    `• WhatsApp Number: ${booking.whatsappNumber}`,
    `• Email Address: ${booking.email}`,
    '',
    '*Stay & Room Details:*',
    `• Room Category: ${booking.roomCode} – ${booking.roomName}`,
    `• Check-in Date: ${booking.checkIn}`,
    `• Check-out Date: ${booking.checkOut}`,
    `• Number of Nights: ${booking.nights}`,
    `• Number of Rooms: ${booking.numberOfRooms}`,
    `• Guests: ${booking.adults} Adult(s), ${booking.children} Child(ren)`,
    `• Meal Plan: ${booking.mealPlan}`,
    `• Extra Options: ${
      booking.extraOptions.length > 0
        ? booking.extraOptions
            .map((e) => `${e.label}${e.quantity > 1 ? ` × ${e.quantity}` : ''}`)
            .join(', ')
        : 'None'
    }`,
    `• Special Requests: ${booking.specialRequests ? booking.specialRequests : 'None'}`,
    '',
    '*Price Breakdown:*',
    `• Room Tariff: ${formatINR(pb.roomRate)} × ${pb.nights} night(s) × ${pb.rooms} room(s) = ${formatINR(pb.roomTotal)}`,
  ];

  if (pb.mealUpgradeTotal > 0) {
    lines.push(`• Meal Plan Upgrade: ${formatINR(pb.mealUpgradeTotal)}`);
  }
  if (pb.extraOptionsTotal > 0) {
    for (const extra of pb.selectedExtras) {
      lines.push(
        `• Extra (${extra.label}${extra.quantity > 1 ? ` × ${extra.quantity}` : ''}): ${formatINR(extra.totalAmount)}`
      );
    }
  }
  if (pb.discountAmount > 0) {
    lines.push(`• ${pb.discountLabel}: -${formatINR(pb.discountAmount)}`);
  }
  lines.push(
    `• ${pb.taxLabel}: ${formatINR(pb.taxAmount)}`,
    `• *Final Total Payable Amount: ${formatINR(pb.finalTotal)}*`,
    '',
    `Selected Payment Method: *${booking.paymentMethod}*`,
    '',
    'Please share your official UPI ID / QR code so I can complete the advance payment and confirm my booking.'
  );

  return lines.join('\n');
}

export function buildCustomerWhatsAppUrl(
  booking: BookingSubmissionPayload,
  targetNumber: string = WHATSAPP_RESERVATION_NUMBER
): string {
  const text = encodeURIComponent(buildCustomerBookingMessage(booking));
  return `https://wa.me/${targetNumber}?text=${text}`;
}
