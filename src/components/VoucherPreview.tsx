import { useState } from 'react';
import { Check, Download, MessageCircle, Printer, Share2 } from 'lucide-react';
import {
  BOOKING_VOUCHER_TERMS,
  formatCurrencyINR,
  formatReadableDate,
  formatTime12h,
} from '../data/demoReservations';
import { WHATSAPP_RESERVATION_DISPLAY } from '../data/rooms';
import { ManualReservation, ManualReservationStatus } from '../types/reservation';
import {
  buildVoucherWhatsAppMessage,
  buildVoucherWhatsAppUrl,
  downloadVoucherPdf,
  getVoucherPdfFile,
} from '../utils/voucherPdf';

interface VoucherPreviewProps {
  reservation: ManualReservation;
  isDraftPreview?: boolean;
}

function getStatusClasses(status: ManualReservationStatus): string {
  if (status === 'Confirmed') {
    return 'text-emerald-800 bg-emerald-50 border-emerald-200';
  }
  if (status === 'Pending') {
    return 'text-amber-800 bg-amber-50 border-amber-200';
  }
  return 'text-red-800 bg-red-50 border-red-200';
}

export function VoucherPreview({ reservation, isDraftPreview = false }: VoucherPreviewProps) {
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setActionFeedback(msg);
    window.setTimeout(() => {
      setActionFeedback((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleDownloadPdf = () => {
    const filename = downloadVoucherPdf(reservation);
    showFeedback(`Downloaded ${filename}`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSendWhatsApp = async () => {
    const file = getVoucherPdfFile(reservation);
    const message = buildVoucherWhatsAppMessage(reservation);
    const whatsappUrl = buildVoucherWhatsAppUrl(reservation);

    // On mobile browsers supporting file sharing, share the actual PDF directly
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: `Booking Voucher ${reservation.bookingId}`,
          text: message,
          files: [file],
        });
        showFeedback('Voucher PDF shared.');
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
      }
    }

    // Standard desktop/browser flow: download PDF and open customer WhatsApp chat
    const filename = downloadVoucherPdf(reservation);
    const anchor = document.createElement('a');
    anchor.href = whatsappUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    showFeedback(`Saved ${filename}. Attach the downloaded PDF in the opened WhatsApp chat.`);
  };

  const fullAddress = [reservation.hotelAddress, reservation.city, reservation.state]
    .filter(Boolean)
    .join(', ');

  return (
    <section
      id="voucher-preview-section"
      aria-labelledby="voucher-preview-heading"
      className="space-y-3"
    >
      {/* Controls Header (Hidden on Print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="voucher-preview-heading"
            className="font-display text-lg font-bold text-stone-900 tracking-tight"
          >
            Booking Confirmation Voucher Preview
          </h2>
          <p className="text-xs text-stone-500">
            {isDraftPreview
              ? 'Live draft preview · Confirm booking to generate an official Booking ID'
              : reservation.isDemo
              ? 'Sample preview voucher · Not a live reservation'
              : 'Ready to download, print, or send on WhatsApp'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download PDF</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white hover:bg-stone-100 active:scale-[0.98] text-stone-800 border border-stone-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>WhatsApp PDF</span>
          </button>
        </div>
      </div>

      {actionFeedback && (
        <div
          role="status"
          className="no-print flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/90 px-3.5 py-2.5 text-xs font-medium text-teal-900"
        >
          <Check className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Printable Hotel Voucher Sheet */}
      <div
        id="printable-voucher"
        className="bg-white rounded-2xl border border-stone-200 shadow-[0_8px_28px_rgba(28,25,23,0.05)] overflow-hidden"
      >
        {/* Top Heritage Teal Voucher Banner */}
        <div className="bg-[#0F5C4D] text-white px-5 py-4 sm:px-6 sm:py-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-teal-100/90 tracking-wide">
              Hotel Booking Confirmation Voucher
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-white tracking-tight mt-0.5 truncate">
              {reservation.hotelName || 'Hotel Property Name'}
            </h3>
            <p className="text-xs text-teal-100/90 mt-0.5">
              {fullAddress || 'Property Address'}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap ${getStatusClasses(
                reservation.status
              )}`}
            >
              {reservation.status}
            </span>
            <span className="text-[11px] text-teal-100/90 font-mono tabular-nums">
              {reservation.isDemo ? 'Sample Preview' : 'Voucher Copy'}
            </span>
          </div>
        </div>

        {/* Voucher Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Booking ID & Date Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pb-4 border-b border-stone-200">
            <div>
              <div className="text-[11px] font-medium text-stone-500">Booking ID</div>
              <div className="font-mono text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
                {reservation.bookingId}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-medium text-stone-500">Booking Date</div>
              <div className="text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
                {formatReadableDate(reservation.bookingDate)}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-[11px] font-medium text-stone-500">Hotel Contact</div>
              <div className="text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
                {reservation.hotelContact || WHATSAPP_RESERVATION_DISPLAY}
              </div>
            </div>
          </div>

          {/* Guest & Stay Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pb-4 border-b border-stone-200">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0F5C4D]">Guest Information</div>
              <dl className="space-y-1.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Customer Name</dt>
                  <dd className="font-semibold text-stone-900 text-right">
                    {reservation.customerName || '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Mobile Number</dt>
                  <dd className="font-mono font-semibold text-stone-900 tabular-nums text-right">
                    {reservation.mobileNumber || '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">WhatsApp Number</dt>
                  <dd className="font-mono font-medium text-stone-800 tabular-nums text-right">
                    {reservation.whatsappNumber || reservation.mobileNumber || '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Email</dt>
                  <dd className="font-medium text-stone-800 text-right truncate max-w-[190px]">
                    {reservation.email || '—'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0F5C4D]">Room & Stay Schedule</div>
              <dl className="space-y-1.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Room Category</dt>
                  <dd className="font-semibold text-stone-900 text-right">
                    {reservation.roomCategory || '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Room Number</dt>
                  <dd className="font-mono font-semibold text-stone-900 text-right">
                    {reservation.roomNumber || 'Assigned on arrival'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Check-in</dt>
                  <dd className="font-semibold text-stone-900 tabular-nums text-right">
                    {formatReadableDate(reservation.checkInDate)} · {formatTime12h(reservation.checkInTime)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Check-out</dt>
                  <dd className="font-semibold text-stone-900 tabular-nums text-right">
                    {formatReadableDate(reservation.checkOutDate)} · {formatTime12h(reservation.checkOutTime)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Nights / Rooms / Guests</dt>
                  <dd className="font-semibold text-stone-900 tabular-nums text-right">
                    {reservation.totalNights} Night(s) · {reservation.numberOfRooms} Rm · {reservation.adults}A, {reservation.children}C
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Payment Summary Table */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#0F5C4D]">Payment Summary</div>
            <div className="rounded-xl border border-stone-200 overflow-hidden text-xs">
              <div className="flex items-center justify-between px-3.5 py-2 bg-stone-50 border-b border-stone-200 text-stone-600 font-medium">
                <span>
                  Room Tariff ({formatCurrencyINR(reservation.pricePerNight)} × {reservation.totalNights}N ×{' '}
                  {reservation.numberOfRooms}R)
                </span>
                <span className="font-mono font-semibold text-stone-900 tabular-nums">
                  {formatCurrencyINR(reservation.totalRoomAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-stone-100 text-stone-600">
                <span>Extra Charges</span>
                <span className="font-mono font-medium text-stone-900 tabular-nums">
                  {formatCurrencyINR(reservation.extraCharges)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-stone-200 text-stone-600">
                <span>Discount</span>
                <span className="font-mono font-medium text-stone-900 tabular-nums">
                  {reservation.discount > 0 ? `- ${formatCurrencyINR(reservation.discount)}` : formatCurrencyINR(0)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-stone-50 border-b border-stone-200 font-semibold text-stone-900">
                <span>Total Booking Amount</span>
                <span className="font-mono text-sm font-bold tabular-nums">
                  {formatCurrencyINR(reservation.totalBookingAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-stone-200 text-teal-900">
                <span className="font-medium">Advance Paid</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatCurrencyINR(reservation.advancePaid)}
                </span>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-amber-50/70 text-amber-900 font-semibold">
                <span>Balance Due at Check-in</span>
                <span className="font-mono text-sm font-bold tabular-nums">
                  {formatCurrencyINR(reservation.balanceDue)}
                </span>
              </div>
            </div>
          </div>

          {/* Special Requests */}
          {reservation.specialRequests && reservation.specialRequests.trim() !== '' && (
            <div className="text-xs border-t border-stone-200 pt-3">
              <span className="font-semibold text-stone-700">Special Requests: </span>
              <span className="text-stone-600">{reservation.specialRequests}</span>
            </div>
          )}

          {/* Important Booking Terms */}
          <div className="border-t border-stone-200 pt-3.5 space-y-1.5">
            <div className="text-xs font-semibold text-stone-900">Important Booking Terms</div>
            <ol className="space-y-1 text-[11px] text-stone-600 list-decimal pl-4 leading-relaxed">
              {BOOKING_VOUCHER_TERMS.map((term) => (
                <li key={term}>{term}</li>
              ))}
            </ol>
          </div>

          {/* Footer Note + Secondary WhatsApp Share Prompt */}
          <div className="no-print border-t border-stone-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
            <span>
              Desk Support: {WHATSAPP_RESERVATION_DISPLAY} · Direct PDF voucher ready
            </span>
            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="inline-flex items-center gap-1 text-teal-800 hover:text-teal-950 font-semibold cursor-pointer"
            >
              <Share2 className="w-3 h-3" aria-hidden="true" />
              <span>Download PDF & Share to WhatsApp</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
