import { jsPDF } from 'jspdf';
import {
  BOOKING_VOUCHER_TERMS,
  formatCurrencyINR,
  formatReadableDate,
  formatTime12h,
} from '../data/demoReservations';
import { WHATSAPP_RESERVATION_DISPLAY, WHATSAPP_RESERVATION_NUMBER } from '../data/rooms';
import { ManualReservation } from '../types/reservation';

function formatPdfCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `INR ${safe.toLocaleString('en-IN')}`;
}

function sanitizeFileSlug(text: string): string {
  return (text || 'Guest')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
}

export function getVoucherFilename(reservation: ManualReservation): string {
  const nameSlug = sanitizeFileSlug(reservation.customerName);
  return `${reservation.bookingId}-${nameSlug || 'Guest'}-Voucher.pdf`;
}

export function createVoucherPdfDoc(reservation: ManualReservation): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 16;
  const contentWidth = pageWidth - margin * 2; // 178mm
  let y = 0;

  // Top Header Band (Deep Heritage Teal #0F5C4D)
  doc.setFillColor(15, 92, 77);
  doc.rect(0, 0, pageWidth, 36, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('HOTEL BOOKING CONFIRMATION VOUCHER', margin, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(214, 240, 234);
  doc.text(reservation.hotelName || 'Hotel Reservation Desk', margin, 22);

  const locationLine = [reservation.city, reservation.state].filter(Boolean).join(', ');
  if (locationLine) {
    doc.text(locationLine, margin, 27.5);
  }

  // Status Pill on Header Right
  const statusUpper = reservation.status.toUpperCase();
  if (reservation.status === 'Confirmed') {
    doc.setFillColor(236, 253, 245);
    doc.setTextColor(4, 120, 87);
  } else if (reservation.status === 'Pending') {
    doc.setFillColor(255, 251, 235);
    doc.setTextColor(180, 83, 9);
  } else {
    doc.setFillColor(254, 242, 242);
    doc.setTextColor(185, 28, 28);
  }
  doc.roundedRect(pageWidth - margin - 34, 11, 34, 9, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(statusUpper, pageWidth - margin - 17, 17, { align: 'center' });

  // Booking ID & Date Metadata Strip
  y = 43;
  doc.setFillColor(246, 245, 242);
  doc.setDrawColor(214, 211, 209);
  doc.roundedRect(margin, y, contentWidth, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text('BOOKING ID', margin + 5, y + 6);
  doc.text('BOOKING DATE', margin + 70, y + 6);
  doc.text('BOOKING STATUS', margin + 128, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text(reservation.bookingId, margin + 5, y + 13);
  doc.text(formatReadableDate(reservation.bookingDate), margin + 70, y + 13);

  if (reservation.status === 'Confirmed') {
    doc.setTextColor(4, 120, 87);
  } else if (reservation.status === 'Pending') {
    doc.setTextColor(180, 83, 9);
  } else {
    doc.setTextColor(185, 28, 28);
  }
  doc.text(reservation.status, margin + 128, y + 13);

  // Hotel Property Block
  y += 24;
  doc.setDrawColor(231, 229, 228);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 92, 77);
  doc.text('HOTEL & PROPERTY DETAILS', margin + 5, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text(reservation.hotelName || '—', margin + 5, y + 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(68, 64, 60);
  const fullAddr = [reservation.hotelAddress, reservation.city, reservation.state]
    .filter(Boolean)
    .join(', ');
  const addrLines = doc.splitTextToSize(fullAddr || '—', 112);
  doc.text(addrLines.slice(0, 2), margin + 5, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text('HOTEL CONTACT', margin + 125, y + 12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(28, 25, 23);
  doc.text(reservation.hotelContact || WHATSAPP_RESERVATION_DISPLAY, margin + 125, y + 18);

  // Two-Column Grid: Customer Details (Left) & Room/Stay Details (Right)
  y += 30;
  const colGap = 6;
  const colWidth = (contentWidth - colGap) / 2;

  // Left Box: Customer Details
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(231, 229, 228);
  doc.roundedRect(margin, y, colWidth, 48, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 92, 77);
  doc.text('GUEST DETAILS', margin + 5, y + 6.5);

  const guestRows: Array<[string, string]> = [
    ['Guest Name', reservation.customerName || '—'],
    ['Mobile Number', reservation.mobileNumber || '—'],
    ['WhatsApp', reservation.whatsappNumber || reservation.mobileNumber || '—'],
    ['Email', reservation.email || 'Not provided'],
  ];

  let gy = y + 13.5;
  for (const [label, value] of guestRows) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 113, 108);
    doc.text(label, margin + 5, gy);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(28, 25, 23);
    const wrapped = doc.splitTextToSize(value, colWidth - 34);
    doc.text(wrapped[0] || '—', margin + 30, gy);
    gy += 8.5;
  }

  // Right Box: Stay & Room Details
  const rightX = margin + colWidth + colGap;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(231, 229, 228);
  doc.roundedRect(rightX, y, colWidth, 48, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 92, 77);
  doc.text('STAY & ROOM DETAILS', rightX + 5, y + 6.5);

  const stayRows: Array<[string, string]> = [
    ['Room Category', reservation.roomCategory || '—'],
    ['Room Number', reservation.roomNumber || 'Assigned at Check-in'],
    [
      'Check-in',
      `${formatReadableDate(reservation.checkInDate)} · ${formatTime12h(reservation.checkInTime)}`,
    ],
    [
      'Check-out',
      `${formatReadableDate(reservation.checkOutDate)} · ${formatTime12h(reservation.checkOutTime)}`,
    ],
    [
      'Stay / Guests',
      `${reservation.totalNights} Night(s) · ${reservation.numberOfRooms} Room(s) · ${reservation.adults}A, ${reservation.children}C`,
    ],
  ];

  let sy = y + 13;
  for (const [label, value] of stayRows) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 113, 108);
    doc.text(label, rightX + 5, sy);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(28, 25, 23);
    const wrapped = doc.splitTextToSize(value, colWidth - 33);
    doc.text(wrapped[0] || '—', rightX + 29, sy);
    sy += 7.2;
  }

  // Payment Summary Table
  y += 54;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 92, 77);
  doc.text('PAYMENT & TARIFF SUMMARY', margin, y + 4);

  y += 7;
  doc.setFillColor(246, 245, 242);
  doc.setDrawColor(214, 211, 209);
  doc.rect(margin, y, contentWidth, 8, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(87, 83, 78);
  doc.text('DESCRIPTION', margin + 4, y + 5.5);
  doc.text('AMOUNT', pageWidth - margin - 4, y + 5.5, { align: 'right' });

  const paymentLines: Array<{ label: string; value: string; bold?: boolean; highlight?: 'teal' | 'amber' }> = [
    {
      label: `Room Tariff (${formatPdfCurrency(reservation.pricePerNight)} x ${reservation.totalNights} Night(s) x ${reservation.numberOfRooms} Room(s))`,
      value: formatPdfCurrency(reservation.totalRoomAmount),
    },
    {
      label: 'Extra Charges',
      value: formatPdfCurrency(reservation.extraCharges),
    },
    {
      label: 'Discount',
      value: reservation.discount > 0 ? `- ${formatPdfCurrency(reservation.discount)}` : formatPdfCurrency(0),
    },
    {
      label: 'Total Booking Amount',
      value: formatPdfCurrency(reservation.totalBookingAmount),
      bold: true,
    },
    {
      label: 'Advance Payment Received',
      value: formatPdfCurrency(reservation.advancePaid),
      bold: true,
      highlight: 'teal',
    },
    {
      label: 'Balance Due at Property / Check-in',
      value: formatPdfCurrency(reservation.balanceDue),
      bold: true,
      highlight: 'amber',
    },
  ];

  y += 8;
  for (const row of paymentLines) {
    const isBalance = row.highlight === 'amber';
    if (isBalance) {
      doc.setFillColor(255, 251, 235);
    } else if (row.bold) {
      doc.setFillColor(250, 250, 249);
    } else {
      doc.setFillColor(255, 255, 255);
    }
    doc.setDrawColor(231, 229, 228);
    doc.rect(margin, y, contentWidth, 8, 'FD');

    doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(28, 25, 23);
    doc.text(row.label, margin + 4, y + 5.4);

    if (row.highlight === 'teal') {
      doc.setTextColor(15, 92, 77);
    } else if (row.highlight === 'amber') {
      doc.setTextColor(180, 83, 9);
    } else {
      doc.setTextColor(28, 25, 23);
    }
    doc.text(row.value, pageWidth - margin - 4, y + 5.4, { align: 'right' });
    y += 8;
  }

  // Special Requests (if any)
  if (reservation.specialRequests && reservation.specialRequests.trim().toLowerCase() !== 'none') {
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 92, 77);
    doc.text('SPECIAL REQUESTS', margin, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(68, 64, 60);
    const reqLines = doc.splitTextToSize(reservation.specialRequests.trim(), contentWidth);
    doc.text(reqLines.slice(0, 3), margin, y);
    y += Math.min(reqLines.length, 3) * 4.2 + 2;
  }

  // Important Booking Terms
  y += 6;
  doc.setDrawColor(214, 211, 209);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(28, 25, 23);
  doc.text('IMPORTANT BOOKING TERMS & POLICIES', margin, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(87, 83, 78);
  for (let i = 0; i < BOOKING_VOUCHER_TERMS.length; i++) {
    const lines = doc.splitTextToSize(`${i + 1}. ${BOOKING_VOUCHER_TERMS[i]}`, contentWidth);
    doc.text(lines, margin, y);
    y += lines.length * 4 + 1.2;
  }

  // Footer
  const footerY = 282;
  doc.setDrawColor(231, 229, 228);
  doc.line(margin, footerY - 6, pageWidth - margin, footerY - 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text(
    `Reservation Desk Support: ${reservation.hotelContact || WHATSAPP_RESERVATION_DISPLAY} | Generated on ${formatReadableDate(reservation.bookingDate)}`,
    margin,
    footerY
  );
  doc.text(
    reservation.isDemo ? 'SAMPLE PREVIEW VOUCHER' : 'OFFICIAL RESERVATION VOUCHER',
    pageWidth - margin,
    footerY,
    { align: 'right' }
  );

  return doc;
}

export function downloadVoucherPdf(reservation: ManualReservation): string {
  const doc = createVoucherPdfDoc(reservation);
  const filename = getVoucherFilename(reservation);
  doc.save(filename);
  return filename;
}

export function getVoucherPdfFile(reservation: ManualReservation): File {
  const doc = createVoucherPdfDoc(reservation);
  const blob = doc.output('blob');
  return new File([blob], getVoucherFilename(reservation), {
    type: 'application/pdf',
  });
}

export function normalizeWhatsAppDigits(rawPhone: string): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return WHATSAPP_RESERVATION_NUMBER;
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith('0') && digits.length === 11) return `91${digits.slice(1)}`;
  return digits;
}

export function buildVoucherWhatsAppMessage(reservation: ManualReservation): string {
  const location = [reservation.city, reservation.state].filter(Boolean).join(', ');
  const lines = [
    `*HOTEL BOOKING ${reservation.status.toUpperCase()} VOUCHER*`,
    `Booking ID: *${reservation.bookingId}*`,
    `Booking Date: ${formatReadableDate(reservation.bookingDate)}`,
    `Status: *${reservation.status}*`,
    '',
    `*Hotel:* ${reservation.hotelName}`,
    `Address: ${reservation.hotelAddress}${location ? `, ${location}` : ''}`,
    `Contact: ${reservation.hotelContact || WHATSAPP_RESERVATION_DISPLAY}`,
    '',
    `*Guest:* ${reservation.customerName}`,
    `Mobile: ${reservation.mobileNumber}`,
    '',
    '*Stay & Room Details:*',
    `• Room Category: ${reservation.roomCategory}`,
    `• Room Number: ${reservation.roomNumber || 'Assigned at Check-in'}`,
    `• Check-in: ${formatReadableDate(reservation.checkInDate)} (${formatTime12h(reservation.checkInTime)})`,
    `• Check-out: ${formatReadableDate(reservation.checkOutDate)} (${formatTime12h(reservation.checkOutTime)})`,
    `• Duration & Guests: ${reservation.totalNights} Night(s), ${reservation.numberOfRooms} Room(s), ${reservation.adults} Adult(s), ${reservation.children} Child(ren)`,
    '',
    '*Payment Summary:*',
    `• Total Booking Amount: ${formatCurrencyINR(reservation.totalBookingAmount)}`,
    `• Advance Paid: ${formatCurrencyINR(reservation.advancePaid)}`,
    `• *Balance Due: ${formatCurrencyINR(reservation.balanceDue)}*`,
    '',
    'Your Hotel Booking Voucher PDF has been generated. Please keep this confirmation handy for check-in.',
  ];
  return lines.join('\n');
}

export function buildVoucherWhatsAppUrl(reservation: ManualReservation): string {
  const targetDigits = normalizeWhatsAppDigits(
    reservation.whatsappNumber || reservation.mobileNumber
  );
  const text = encodeURIComponent(buildVoucherWhatsAppMessage(reservation));
  return `https://wa.me/${targetDigits}?text=${text}`;
}
