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

function drawHotelLogoCrest(doc: jsPDF, cx: number, cy: number): void {
  // Outer warm gold ring
  doc.setFillColor(208, 168, 86);
  doc.circle(cx, cy, 9.5, 'F');

  // Inner deep teal medallion
  doc.setFillColor(11, 71, 59);
  doc.circle(cx, cy, 8.2, 'F');

  // Thin crisp white inner ring
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.35);
  doc.circle(cx, cy, 7.2, 'S');

  // Three tiny crown dots above the roof
  doc.setFillColor(232, 198, 122);
  doc.circle(cx - 2.4, cy - 4.1, 0.48, 'F');
  doc.circle(cx, cy - 4.8, 0.6, 'F');
  doc.circle(cx + 2.4, cy - 4.1, 0.48, 'F');

  // Architectural pediment / roof triangle
  doc.setFillColor(255, 255, 255);
  doc.triangle(cx - 4.6, cy - 1.1, cx + 4.6, cy - 1.1, cx, cy - 3.6, 'F');

  // Building base + pillars
  doc.setFillColor(255, 255, 255);
  doc.rect(cx - 3.8, cy - 0.8, 7.6, 4.6, 'F');

  // Arched hotel entrance cutout in teal
  doc.setFillColor(11, 71, 59);
  doc.rect(cx - 1.0, cy + 1.1, 2.0, 2.7, 'F');
  doc.circle(cx, cy + 1.1, 1.0, 'F');

  // Window accents
  doc.rect(cx - 2.9, cy + 0.1, 1.1, 1.2, 'F');
  doc.rect(cx + 1.8, cy + 0.1, 1.1, 1.2, 'F');

  // Base plinth line
  doc.setFillColor(208, 168, 86);
  doc.rect(cx - 4.6, cy + 3.9, 9.2, 0.7, 'F');
}

export function createVoucherPdfDoc(reservation: ManualReservation): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const frameMargin = 10;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2; // 178mm

  // Outer official certificate / booking slip border
  doc.setDrawColor(214, 211, 209);
  doc.setLineWidth(0.4);
  doc.rect(
    frameMargin,
    frameMargin,
    pageWidth - frameMargin * 2,
    pageHeight - frameMargin * 2,
    'S'
  );

  // Top Official Hotel Header Band (Deep Heritage Teal #0F5C4D)
  doc.setFillColor(15, 92, 77);
  doc.rect(frameMargin, frameMargin, pageWidth - frameMargin * 2, 34, 'F');

  // Gold accent line under header
  doc.setFillColor(208, 168, 86);
  doc.rect(frameMargin, frameMargin + 34, pageWidth - frameMargin * 2, 1.1, 'F');

  // Official Hotel Logo Emblem
  drawHotelLogoCrest(doc, margin + 9.5, frameMargin + 17);

  // Hotel Name & Address beside Logo
  const headerTextX = margin + 23;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  const hotelTitle = doc.splitTextToSize(
    (reservation.hotelName || 'HOTEL RESERVATION DESK').toUpperCase(),
    95
  );
  doc.text(hotelTitle[0] || 'HOTEL RESERVATION DESK', headerTextX, frameMargin + 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(220, 242, 236);
  const fullAddr = [reservation.hotelAddress, reservation.city, reservation.state]
    .filter(Boolean)
    .join(', ');
  const addrHeaderLines = doc.splitTextToSize(fullAddr || 'Registered Hotel Property', 95);
  doc.text(addrHeaderLines.slice(0, 2), headerTextX, frameMargin + 17.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(242, 219, 165);
  doc.text(
    `Tel: ${reservation.hotelContact || WHATSAPP_RESERVATION_DISPLAY}`,
    headerTextX,
    frameMargin + 28.5
  );

  // Right Header: Official Slip Title + Status Badge
  const rightEdge = pageWidth - margin;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(242, 219, 165);
  doc.text('OFFICIAL HOTEL BOOKING SLIP', rightEdge, frameMargin + 10.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(220, 242, 236);
  doc.text('RESERVATION CONFIRMATION VOUCHER', rightEdge, frameMargin + 15.2, {
    align: 'right',
  });

  const statusUpper = reservation.status.toUpperCase();
  if (reservation.status === 'Confirmed') {
    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(16, 185, 129);
    doc.setTextColor(4, 120, 87);
  } else if (reservation.status === 'Pending') {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(245, 158, 11);
    doc.setTextColor(180, 83, 9);
  } else {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(239, 68, 68);
    doc.setTextColor(185, 28, 28);
  }
  doc.setLineWidth(0.35);
  doc.roundedRect(rightEdge - 36, frameMargin + 19.5, 36, 9, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(statusUpper, rightEdge - 18, frameMargin + 25.3, { align: 'center' });

  // Reference Metadata Strip (4 columns)
  let y = frameMargin + 40;
  doc.setFillColor(248, 247, 244);
  doc.setDrawColor(214, 211, 209);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentWidth, 17, 1.5, 1.5, 'FD');

  const paymentStatusLabel =
    reservation.balanceDue <= 0
      ? 'Fully Paid'
      : reservation.advancePaid > 0
      ? 'Advance Paid'
      : 'Pay at Check-in';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 113, 108);
  doc.text('BOOKING REFERENCE ID', margin + 4.5, y + 5.8);
  doc.text('BOOKING DATE', margin + 56, y + 5.8);
  doc.text('BOOKING STATUS', margin + 102, y + 5.8);
  doc.text('PAYMENT STATUS', margin + 142, y + 5.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(28, 25, 23);
  doc.text(reservation.bookingId, margin + 4.5, y + 12.5);
  doc.text(formatReadableDate(reservation.bookingDate), margin + 56, y + 12.5);

  if (reservation.status === 'Confirmed') {
    doc.setTextColor(4, 120, 87);
  } else if (reservation.status === 'Pending') {
    doc.setTextColor(180, 83, 9);
  } else {
    doc.setTextColor(185, 28, 28);
  }
  doc.text(reservation.status, margin + 102, y + 12.5);

  doc.setTextColor(15, 92, 77);
  doc.text(paymentStatusLabel, margin + 142, y + 12.5);

  // Two-Column Official Guest & Stay Boxes
  y += 22;
  const colGap = 6;
  const colWidth = (contentWidth - colGap) / 2;
  const boxHeight = 51;

  // Left Box: Guest Details
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(214, 211, 209);
  doc.roundedRect(margin, y, colWidth, boxHeight, 1.5, 1.5, 'FD');
  doc.setFillColor(246, 245, 242);
  doc.rect(margin, y, colWidth, 8, 'F');
  doc.line(margin, y + 8, margin + colWidth, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(15, 92, 77);
  doc.text('GUEST INFORMATION', margin + 4.5, y + 5.4);

  const guestRows: Array<[string, string]> = [
    ['Guest Name', reservation.customerName || '—'],
    ['Mobile No.', reservation.mobileNumber || '—'],
    ['WhatsApp No.', reservation.whatsappNumber || reservation.mobileNumber || '—'],
    ['Email Address', reservation.email || 'Not provided'],
  ];

  let gy = y + 15.5;
  for (const [label, value] of guestRows) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 113, 108);
    doc.text(label, margin + 4.5, gy);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(28, 25, 23);
    const wrapped = doc.splitTextToSize(value, colWidth - 34);
    doc.text(wrapped[0] || '—', margin + 30, gy);
    gy += 9;
  }

  // Right Box: Accommodation & Stay Details
  const rightX = margin + colWidth + colGap;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(214, 211, 209);
  doc.roundedRect(rightX, y, colWidth, boxHeight, 1.5, 1.5, 'FD');
  doc.setFillColor(246, 245, 242);
  doc.rect(rightX, y, colWidth, 8, 'F');
  doc.line(rightX, y + 8, rightX + colWidth, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(15, 92, 77);
  doc.text('ACCOMMODATION & STAY DETAILS', rightX + 4.5, y + 5.4);

  const stayRows: Array<[string, string]> = [
    ['Room Type', reservation.roomCategory || '—'],
    ['Room No.', reservation.roomNumber || 'Assigned at Check-in'],
    [
      'Check-in',
      `${formatReadableDate(reservation.checkInDate)} · ${formatTime12h(reservation.checkInTime)}`,
    ],
    [
      'Check-out',
      `${formatReadableDate(reservation.checkOutDate)} · ${formatTime12h(reservation.checkOutTime)}`,
    ],
    [
      'Occupancy',
      `${reservation.totalNights} Night(s) · ${reservation.numberOfRooms} Room(s) · ${reservation.adults}A, ${reservation.children}C`,
    ],
  ];

  let sy = y + 14.5;
  for (const [label, value] of stayRows) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 113, 108);
    doc.text(label, rightX + 4.5, sy);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(28, 25, 23);
    const wrapped = doc.splitTextToSize(value, colWidth - 31);
    doc.text(wrapped[0] || '—', rightX + 27, sy);
    sy += 7.6;
  }

  // Tariff & Payment Breakdown Table
  y += boxHeight + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 92, 77);
  doc.text('TARIFF & PAYMENT SUMMARY', margin, y + 3.5);

  y += 6;
  doc.setFillColor(15, 92, 77);
  doc.setDrawColor(15, 92, 77);
  doc.rect(margin, y, contentWidth, 8.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('PARTICULARS', margin + 4.5, y + 5.6);
  doc.text('AMOUNT (INR)', rightEdge - 4.5, y + 5.6, { align: 'right' });

  const paymentLines: Array<{
    label: string;
    value: string;
    bold?: boolean;
    highlight?: 'teal' | 'amber';
  }> = [
    {
      label: `Room Tariff (${formatPdfCurrency(reservation.pricePerNight)} x ${reservation.totalNights} Night(s) x ${reservation.numberOfRooms} Room(s))`,
      value: formatPdfCurrency(reservation.totalRoomAmount),
    },
    {
      label: 'Extra Charges / Add-ons',
      value: formatPdfCurrency(reservation.extraCharges),
    },
    {
      label: 'Discount / Concession',
      value:
        reservation.discount > 0
          ? `- ${formatPdfCurrency(reservation.discount)}`
          : formatPdfCurrency(0),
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
      label: 'Balance Due at Check-in',
      value: formatPdfCurrency(reservation.balanceDue),
      bold: true,
      highlight: 'amber',
    },
  ];

  y += 8.5;
  for (const row of paymentLines) {
    const isBalance = row.highlight === 'amber';
    if (isBalance) {
      doc.setFillColor(255, 251, 235);
    } else if (row.bold) {
      doc.setFillColor(248, 247, 244);
    } else {
      doc.setFillColor(255, 255, 255);
    }
    doc.setDrawColor(225, 223, 220);
    doc.rect(margin, y, contentWidth, 8.2, 'FD');

    doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(28, 25, 23);
    doc.text(row.label, margin + 4.5, y + 5.5);

    if (row.highlight === 'teal') {
      doc.setTextColor(15, 92, 77);
    } else if (row.highlight === 'amber') {
      doc.setTextColor(180, 83, 9);
    } else {
      doc.setTextColor(28, 25, 23);
    }
    doc.text(row.value, rightEdge - 4.5, y + 5.5, { align: 'right' });
    y += 8.2;
  }

  // Special Requests (if provided)
  if (reservation.specialRequests && reservation.specialRequests.trim().toLowerCase() !== 'none') {
    y += 6;
    doc.setFillColor(250, 250, 249);
    doc.setDrawColor(225, 223, 220);
    const reqLines = doc.splitTextToSize(reservation.specialRequests.trim(), contentWidth - 9);
    const shownReqLines = reqLines.slice(0, 2);
    const reqBoxH = 9 + shownReqLines.length * 4;
    doc.roundedRect(margin, y, contentWidth, reqBoxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 92, 77);
    doc.text('SPECIAL GUEST REQUESTS', margin + 4.5, y + 5.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(68, 64, 60);
    doc.text(shownReqLines, margin + 4.5, y + 10);
    y += reqBoxH;
  }

  // Important Booking Terms & Hotel Check-in Policy
  y += 7;
  doc.setDrawColor(214, 211, 209);
  doc.line(margin, y, rightEdge, y);
  y += 5.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(28, 25, 23);
  doc.text('IMPORTANT HOTEL TERMS & CHECK-IN POLICIES', margin, y);
  y += 4.8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.9);
  doc.setTextColor(87, 83, 78);
  for (let i = 0; i < BOOKING_VOUCHER_TERMS.length; i++) {
    const lines = doc.splitTextToSize(`${i + 1}. ${BOOKING_VOUCHER_TERMS[i]}`, contentWidth);
    doc.text(lines, margin, y);
    y += lines.length * 3.8 + 1.1;
  }

  // Official Footer — Computer-Generated Booking Slip Notice (No Sample Label)
  const footerTop = pageHeight - frameMargin - 17;
  doc.setFillColor(246, 245, 242);
  doc.setDrawColor(214, 211, 209);
  doc.rect(frameMargin, footerTop, pageWidth - frameMargin * 2, 17, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(28, 25, 23);
  doc.text(
    'This is a computer-generated booking slip. No signature or stamp required.',
    pageWidth / 2,
    footerTop + 6.5,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 113, 108);
  doc.text(
    `Reservation Desk: ${reservation.hotelContact || WHATSAPP_RESERVATION_DISPLAY}  |  Booking ID: ${reservation.bookingId}  |  Issued: ${formatReadableDate(reservation.bookingDate)}`,
    pageWidth / 2,
    footerTop + 12.2,
    { align: 'center' }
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
