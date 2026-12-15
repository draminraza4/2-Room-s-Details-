import { useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Hotel,
  IndianRupee,
  RotateCcw,
  User,
  X,
} from 'lucide-react';
import {
  calculateNights,
  createDemoReservations,
  createInitialFormState,
  formatCurrencyINR,
  formatReadableDate,
  generateUniqueBookingId,
  getTodayIsoDate,
  HOTEL_PRESETS,
  ROOM_CATEGORY_PRESETS,
} from '../data/demoReservations';
import { getBranchDirectUrl } from '../data/branches';
import { WHATSAPP_RESERVATION_DISPLAY } from '../data/rooms';
import { BranchId } from '../types/booking';
import {
  ManualReservation,
  ManualReservationFormState,
  ManualReservationStatus,
} from '../types/reservation';
import { downloadVoucherPdf } from '../utils/voucherPdf';
import { VoucherPreview } from './VoucherPreview';

interface FormErrors {
  customerName?: string;
  mobileNumber?: string;
  hotelName?: string;
  roomCategory?: string;
  checkInDate?: string;
  checkOutDate?: string;
}

const inputBaseClass =
  'w-full min-h-[42px] px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-[#0F5C4D] transition-colors';

const labelBaseClass = 'block text-xs font-semibold text-stone-700 mb-1';

function recalculateAmounts(
  next: ManualReservationFormState,
  overrideTotalRoomAmount?: number
): ManualReservationFormState {
  const nights = Math.max(1, Number(next.totalNights) || 1);
  const rooms = Math.max(1, Number(next.numberOfRooms) || 1);
  const price = Math.max(0, Number(next.pricePerNight) || 0);
  const totalRoomAmount =
    overrideTotalRoomAmount !== undefined
      ? Math.max(0, overrideTotalRoomAmount)
      : Math.round(price * nights * rooms);
  const extraCharges = Math.max(0, Number(next.extraCharges) || 0);
  const discount = Math.max(0, Number(next.discount) || 0);
  const totalBookingAmount = Math.max(0, totalRoomAmount + extraCharges - discount);
  const advancePaid = Math.max(0, Number(next.advancePaid) || 0);
  const balanceDue = Math.max(0, totalBookingAmount - advancePaid);

  return {
    ...next,
    totalNights: nights,
    numberOfRooms: rooms,
    pricePerNight: price,
    totalRoomAmount,
    extraCharges,
    discount,
    totalBookingAmount,
    advancePaid,
    balanceDue,
  };
}

function getStatusPillStyle(status: ManualReservationStatus): string {
  if (status === 'Confirmed') {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (status === 'Pending') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  return 'bg-red-50 text-red-800 border-red-200';
}

export function ManualReservationHome() {
  const [bookings, setBookings] = useState<ManualReservation[]>(() => createDemoReservations());
  const [form, setForm] = useState<ManualReservationFormState>(() => createInitialFormState());
  const [errors, setErrors] = useState<FormErrors>({});
  const [selectedBookingId, setSelectedBookingId] = useState<string>(
    () => createDemoReservations()[0].bookingId
  );
  const [previewDraftMode, setPreviewDraftMode] = useState(false);
  const [justConfirmedId, setJustConfirmedId] = useState<string | null>(null);

  const formRef = useRef<HTMLFormElement | null>(null);
  const customerNameRef = useRef<HTMLInputElement | null>(null);
  const voucherRef = useRef<HTMLDivElement | null>(null);

  const todayIso = useMemo(() => getTodayIsoDate(), []);

  // Show only the latest 3 bookings
  const latestBookings = useMemo(() => bookings.slice(0, 3), [bookings]);

  // Active Voucher Preview (either live draft or selected saved booking)
  const draftReservation: ManualReservation = useMemo(
    () => ({
      bookingId: 'DRAFT-PREVIEW',
      bookingDate: todayIso,
      status: 'Confirmed',
      isDemo: false,
      customerName: form.customerName.trim() || 'Guest Name Preview',
      mobileNumber: form.mobileNumber.trim() || '—',
      whatsappNumber:
        (form.sameAsMobile ? form.mobileNumber : form.whatsappNumber).trim() || '—',
      email: form.email.trim(),
      hotelName: form.hotelName.trim() || 'Hotel Name Preview',
      hotelAddress: form.hotelAddress.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      hotelContact: form.hotelContact.trim() || WHATSAPP_RESERVATION_DISPLAY,
      roomCategory: form.roomCategory.trim() || 'Room Category',
      roomNumber: form.roomNumber.trim(),
      numberOfRooms: form.numberOfRooms,
      adults: form.adults,
      children: form.children,
      checkInDate: form.checkInDate,
      checkInTime: form.checkInTime,
      checkOutDate: form.checkOutDate,
      checkOutTime: form.checkOutTime,
      totalNights: form.totalNights,
      pricePerNight: form.pricePerNight,
      totalRoomAmount: form.totalRoomAmount,
      extraCharges: form.extraCharges,
      discount: form.discount,
      totalBookingAmount: form.totalBookingAmount,
      advancePaid: form.advancePaid,
      balanceDue: form.balanceDue,
      specialRequests: form.specialRequests.trim(),
      bookingNotes: form.bookingNotes.trim(),
    }),
    [form, todayIso]
  );

  const selectedBooking = useMemo(() => {
    return bookings.find((b) => b.bookingId === selectedBookingId) || bookings[0] || draftReservation;
  }, [bookings, selectedBookingId, draftReservation]);

  const activeVoucher = previewDraftMode ? draftReservation : selectedBooking;

  const handleOpenBranchUrl = (target: BranchId) => {
    window.location.assign(getBranchDirectUrl(target));
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => customerNameRef.current?.focus(), 250);
  };

  const handleApplyHotelPreset = (presetId: string) => {
    const preset = HOTEL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setForm((prev) => ({
      ...prev,
      hotelName: preset.hotelName,
      hotelAddress: preset.hotelAddress,
      city: preset.city,
      state: preset.state,
      hotelContact: preset.hotelContact,
    }));
    setErrors((prev) => ({ ...prev, hotelName: undefined }));
  };

  const handleApplyRoomCategoryPreset = (label: string) => {
    const preset = ROOM_CATEGORY_PRESETS.find((r) => r.label === label);
    setForm((prev) =>
      recalculateAmounts({
        ...prev,
        roomCategory: label,
        pricePerNight: preset ? preset.suggestedPrice : prev.pricePerNight,
      })
    );
    setErrors((prev) => ({ ...prev, roomCategory: undefined }));
  };

  const handleDateChange = (field: 'checkInDate' | 'checkOutDate', value: string) => {
    setForm((prev) => {
      const updated = { ...prev, [field]: value };
      const nights = calculateNights(updated.checkInDate, updated.checkOutDate);
      return recalculateAmounts({ ...updated, totalNights: nights });
    });
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleNumericFieldChange = (
    field:
      | 'numberOfRooms'
      | 'adults'
      | 'children'
      | 'totalNights'
      | 'pricePerNight'
      | 'extraCharges'
      | 'discount'
      | 'advancePaid',
    raw: string
  ) => {
    const num = raw === '' ? 0 : Number(raw);
    if (Number.isNaN(num)) return;
    setForm((prev) => recalculateAmounts({ ...prev, [field]: num }));
  };

  const handleTotalRoomAmountChange = (raw: string) => {
    const num = raw === '' ? 0 : Number(raw);
    if (Number.isNaN(num)) return;
    setForm((prev) => recalculateAmounts(prev, num));
  };

  const handleResetForm = () => {
    setForm(createInitialFormState());
    setErrors({});
    setJustConfirmedId(null);
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    if (!form.customerName.trim()) {
      nextErrors.customerName = 'Customer full name is required.';
    }
    const mobileDigits = form.mobileNumber.replace(/\D/g, '');
    if (mobileDigits.length < 10) {
      nextErrors.mobileNumber = 'Enter a valid 10+ digit mobile number.';
    }
    if (!form.hotelName.trim()) {
      nextErrors.hotelName = 'Hotel name is required.';
    }
    if (!form.roomCategory.trim()) {
      nextErrors.roomCategory = 'Room category is required.';
    }
    if (!form.checkInDate) {
      nextErrors.checkInDate = 'Select check-in date.';
    }
    if (!form.checkOutDate || form.checkOutDate <= form.checkInDate) {
      nextErrors.checkOutDate = 'Check-out date must be after check-in date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const bookingId = generateUniqueBookingId(bookings.map((b) => b.bookingId));
    const effectiveWhatsApp = (
      form.sameAsMobile ? form.mobileNumber : form.whatsappNumber || form.mobileNumber
    ).trim();

    const newReservation: ManualReservation = {
      bookingId,
      bookingDate: getTodayIsoDate(),
      status: 'Confirmed',
      isDemo: false,
      customerName: form.customerName.trim(),
      mobileNumber: form.mobileNumber.trim(),
      whatsappNumber: effectiveWhatsApp,
      email: form.email.trim(),
      hotelName: form.hotelName.trim(),
      hotelAddress: form.hotelAddress.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      hotelContact: form.hotelContact.trim() || WHATSAPP_RESERVATION_DISPLAY,
      roomCategory: form.roomCategory.trim(),
      roomNumber: form.roomNumber.trim() || 'Assigned on Check-in',
      numberOfRooms: form.numberOfRooms,
      adults: form.adults,
      children: form.children,
      checkInDate: form.checkInDate,
      checkInTime: form.checkInTime,
      checkOutDate: form.checkOutDate,
      checkOutTime: form.checkOutTime,
      totalNights: form.totalNights,
      pricePerNight: form.pricePerNight,
      totalRoomAmount: form.totalRoomAmount,
      extraCharges: form.extraCharges,
      discount: form.discount,
      totalBookingAmount: form.totalBookingAmount,
      advancePaid: form.advancePaid,
      balanceDue: form.balanceDue,
      specialRequests: form.specialRequests.trim(),
      bookingNotes: form.bookingNotes.trim(),
    };

    setBookings((prev) => [newReservation, ...prev]);
    setSelectedBookingId(bookingId);
    setPreviewDraftMode(false);
    setJustConfirmedId(bookingId);
    setErrors({});

    window.setTimeout(() => {
      voucherRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  };

  return (
    <div className="min-h-screen bg-[#F6F5F2] text-stone-900">
      {/* Top Bar Contract (3 zones, single row, non-sticky for clean mobile budget) */}
      <header className="no-print bg-white border-b border-stone-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="./"
            className="font-display text-lg font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0"
          >
            Reservation Desk
          </a>

          {/* Zone 2: Clean Single-line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
          >
            <a
              href="#new-booking-section"
              className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
            >
              New Booking
            </a>
            <a
              href="#voucher-preview-section"
              className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
            >
              Voucher Preview
            </a>
            <a
              href="#booking-history-section"
              className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
            >
              Latest Bookings
            </a>
            <button
              type="button"
              onClick={() => handleOpenBranchUrl('b1')}
              className="inline-flex items-center gap-1 hover:text-[#0F5C4D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>B1 Rooms</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleOpenBranchUrl('b2')}
              className="inline-flex items-center gap-1 hover:text-[#0F5C4D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>B2 Rooms</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={scrollToForm}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              New Booking
            </button>
          </div>
        </div>

        {/* Mobile Quick Route Strip (for /b1/ and /b2/ + section jumps on small screens) */}
        <div className="md:hidden border-t border-stone-100 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => handleOpenBranchUrl('b1')}
            className="min-h-[36px] px-3 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            B1 Room Cards
          </button>
          <button
            type="button"
            onClick={() => handleOpenBranchUrl('b2')}
            className="min-h-[36px] px-3 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            B2 Room Cards
          </button>
          <a
            href="#voucher-preview-section"
            className="min-h-[36px] px-3 rounded-lg border border-stone-200 text-stone-700 text-xs font-medium inline-flex items-center whitespace-nowrap shrink-0"
          >
            Voucher
          </a>
          <a
            href="#booking-history-section"
            className="min-h-[36px] px-3 rounded-lg border border-stone-200 text-stone-700 text-xs font-medium inline-flex items-center whitespace-nowrap shrink-0"
          >
            Latest 3 ({latestBookings.length})
          </a>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* Page Heading + Branch Quick Access Strip */}
        <section className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
              <span>Manual Hotel Reservation & Confirmation System</span>
              <span aria-hidden="true">·</span>
              <span>Instant PDF Voucher</span>
              <span aria-hidden="true">·</span>
              <span>UI Preview Mode (Local Session)</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight mt-1 text-balance">
              Manual Booking Desk & Confirmation Vouchers
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenBranchUrl('b1')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Open B1 Room Cards</span>
              <ExternalLink className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleOpenBranchUrl('b2')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Open B2 Room Cards</span>
              <ExternalLink className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Confirmation Banner when a new booking is confirmed */}
        {justConfirmedId && (
          <div
            role="status"
            className="no-print bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-sm font-bold text-emerald-950">
                  Booking Confirmed — ID: <span className="font-mono">{justConfirmedId}</span>
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Confirmation voucher and PDF are ready in the Voucher Preview panel and added to
                  Booking History.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const found = bookings.find((b) => b.bookingId === justConfirmedId);
                  if (found) downloadVoucherPdf(found);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Voucher PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setJustConfirmedId(null)}
                aria-label="Dismiss confirmation notice"
                className="min-h-[40px] min-w-[40px] rounded-xl text-emerald-800 hover:bg-emerald-100 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* 2 & 3. Main Two-Column Workspace: Manual New Booking Form (Left) + Voucher Preview (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Manual Booking Entry Form */}
          <section
            id="new-booking-section"
            aria-labelledby="new-booking-heading"
            className="no-print lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200">
              <div>
                <h2
                  id="new-booking-heading"
                  className="font-display text-xl font-bold text-stone-900 tracking-tight"
                >
                  New Manual Booking Entry
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Enter guest, hotel, room, and payment details to generate a confirmed voucher.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-600 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <form ref={formRef} onSubmit={handleConfirmBooking} noValidate className="space-y-6">
              {/* Section A: Customer Details */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <User className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
                  <h3>Customer Details</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="customer-name" className={labelBaseClass}>
                      Customer Full Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      ref={customerNameRef}
                      id="customer-name"
                      type="text"
                      value={form.customerName}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, customerName: e.target.value }));
                        setErrors((p) => ({ ...p, customerName: undefined }));
                      }}
                      placeholder="e.g. Aarav Kulkarni"
                      className={inputBaseClass}
                    />
                    {errors.customerName && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.customerName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="customer-email" className={labelBaseClass}>
                      Email Address
                    </label>
                    <input
                      id="customer-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="guest@example.com"
                      className={inputBaseClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="customer-mobile" className={labelBaseClass}>
                      Mobile Number <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="customer-mobile"
                      type="tel"
                      value={form.mobileNumber}
                      onChange={(e) => {
                        const val = e.target.value;
                        setForm((p) => ({
                          ...p,
                          mobileNumber: val,
                          whatsappNumber: p.sameAsMobile ? val : p.whatsappNumber,
                        }));
                        setErrors((p) => ({ ...p, mobileNumber: undefined }));
                      }}
                      placeholder="10-digit mobile number"
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                    {errors.mobileNumber && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.mobileNumber}</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="customer-whatsapp" className="text-xs font-semibold text-stone-700">
                        WhatsApp Number
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-stone-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.sameAsMobile}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              sameAsMobile: e.target.checked,
                              whatsappNumber: e.target.checked ? p.mobileNumber : p.whatsappNumber,
                            }))
                          }
                          className="accent-[#0F5C4D]"
                        />
                        <span>Same as Mobile</span>
                      </label>
                    </div>
                    <input
                      id="customer-whatsapp"
                      type="tel"
                      disabled={form.sameAsMobile}
                      value={form.sameAsMobile ? form.mobileNumber : form.whatsappNumber}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                      }
                      placeholder="WhatsApp number for voucher"
                      className={`${inputBaseClass} font-mono tabular-nums disabled:bg-stone-50 disabled:text-stone-500`}
                    />
                  </div>
                </div>
              </div>

              {/* Section B: Hotel Details */}
              <div className="pt-5 border-t border-stone-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                    <Building2 className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
                    <h3>Hotel Details</h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {HOTEL_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyHotelPreset(preset.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          form.hotelName === preset.hotelName
                            ? 'bg-[#0F5C4D] text-white border-[#0F5C4D]'
                            : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        Preset {preset.id.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label htmlFor="hotel-name" className={labelBaseClass}>
                      Hotel Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="hotel-name"
                      type="text"
                      value={form.hotelName}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, hotelName: e.target.value }));
                        setErrors((p) => ({ ...p, hotelName: undefined }));
                      }}
                      placeholder="Enter hotel / property name"
                      className={inputBaseClass}
                    />
                    {errors.hotelName && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.hotelName}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="hotel-address" className={labelBaseClass}>
                      Complete Hotel Address
                    </label>
                    <input
                      id="hotel-address"
                      type="text"
                      value={form.hotelAddress}
                      onChange={(e) => setForm((p) => ({ ...p, hotelAddress: e.target.value }))}
                      placeholder="Street, landmark, area"
                      className={inputBaseClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="hotel-city" className={labelBaseClass}>
                      City
                    </label>
                    <input
                      id="hotel-city"
                      type="text"
                      value={form.city}
                      onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                      placeholder="City"
                      className={inputBaseClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="hotel-state" className={labelBaseClass}>
                      State
                    </label>
                    <input
                      id="hotel-state"
                      type="text"
                      value={form.state}
                      onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                      placeholder="State"
                      className={inputBaseClass}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="hotel-contact" className={labelBaseClass}>
                      Hotel Contact Number
                    </label>
                    <input
                      id="hotel-contact"
                      type="tel"
                      value={form.hotelContact}
                      onChange={(e) => setForm((p) => ({ ...p, hotelContact: e.target.value }))}
                      placeholder="+91 8757307968"
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                  </div>
                </div>
              </div>

              {/* Section C: Room Details */}
              <div className="pt-5 border-t border-stone-200 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <Hotel className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
                  <h3>Room & Stay Details</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="room-category-preset" className={labelBaseClass}>
                      Quick Select B1/B2 Category
                    </label>
                    <select
                      id="room-category-preset"
                      value={
                        ROOM_CATEGORY_PRESETS.some((r) => r.label === form.roomCategory)
                          ? form.roomCategory
                          : ''
                      }
                      onChange={(e) => {
                        if (e.target.value) handleApplyRoomCategoryPreset(e.target.value);
                      }}
                      className={inputBaseClass}
                    >
                      <option value="">Custom or pick B1/B2 room…</option>
                      {ROOM_CATEGORY_PRESETS.map((preset) => (
                        <option key={`${preset.branchTag}-${preset.label}`} value={preset.label}>
                          [{preset.branchTag}] {preset.label} ({formatCurrencyINR(preset.suggestedPrice)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="room-category-input" className={labelBaseClass}>
                      Room Category <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="room-category-input"
                      type="text"
                      value={form.roomCategory}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, roomCategory: e.target.value }));
                        setErrors((p) => ({ ...p, roomCategory: undefined }));
                      }}
                      placeholder="e.g. Deluxe AC Room / Suite"
                      className={inputBaseClass}
                    />
                    {errors.roomCategory && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.roomCategory}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="room-number" className={labelBaseClass}>
                      Room Number
                    </label>
                    <input
                      id="room-number"
                      type="text"
                      value={form.roomNumber}
                      onChange={(e) => setForm((p) => ({ ...p, roomNumber: e.target.value }))}
                      placeholder="e.g. 101, 204"
                      className={`${inputBaseClass} font-mono`}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="num-rooms" className={labelBaseClass}>
                        Rooms
                      </label>
                      <input
                        id="num-rooms"
                        type="number"
                        min={1}
                        max={25}
                        value={form.numberOfRooms}
                        onChange={(e) => handleNumericFieldChange('numberOfRooms', e.target.value)}
                        className={`${inputBaseClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="num-adults" className={labelBaseClass}>
                        Adults
                      </label>
                      <input
                        id="num-adults"
                        type="number"
                        min={1}
                        max={50}
                        value={form.adults}
                        onChange={(e) => handleNumericFieldChange('adults', e.target.value)}
                        className={`${inputBaseClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="num-children" className={labelBaseClass}>
                        Children
                      </label>
                      <input
                        id="num-children"
                        type="number"
                        min={0}
                        max={30}
                        value={form.children}
                        onChange={(e) => handleNumericFieldChange('children', e.target.value)}
                        className={`${inputBaseClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="checkin-date" className={labelBaseClass}>
                      Check-in Date <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="checkin-date"
                      type="date"
                      value={form.checkInDate}
                      onChange={(e) => handleDateChange('checkInDate', e.target.value)}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                    {errors.checkInDate && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.checkInDate}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="checkin-time" className={labelBaseClass}>
                      Check-in Time
                    </label>
                    <input
                      id="checkin-time"
                      type="time"
                      value={form.checkInTime}
                      onChange={(e) => setForm((p) => ({ ...p, checkInTime: e.target.value }))}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                  </div>

                  <div>
                    <label htmlFor="checkout-date" className={labelBaseClass}>
                      Check-out Date <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="checkout-date"
                      type="date"
                      min={form.checkInDate}
                      value={form.checkOutDate}
                      onChange={(e) => handleDateChange('checkOutDate', e.target.value)}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                    {errors.checkOutDate && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.checkOutDate}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="checkout-time" className={labelBaseClass}>
                        Check-out Time
                      </label>
                      <input
                        id="checkout-time"
                        type="time"
                        value={form.checkOutTime}
                        onChange={(e) => setForm((p) => ({ ...p, checkOutTime: e.target.value }))}
                        className={`${inputBaseClass} font-mono tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="total-nights" className={labelBaseClass}>
                        Total Nights
                      </label>
                      <input
                        id="total-nights"
                        type="number"
                        min={1}
                        max={90}
                        value={form.totalNights}
                        onChange={(e) => handleNumericFieldChange('totalNights', e.target.value)}
                        className={`${inputBaseClass} font-mono tabular-nums bg-stone-50 font-semibold`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section D: Payment Details */}
              <div className="pt-5 border-t border-stone-200 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <IndianRupee className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
                  <h3>Payment Details</h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label htmlFor="price-per-night" className={labelBaseClass}>
                      Room Price / Night (₹)
                    </label>
                    <input
                      id="price-per-night"
                      type="number"
                      min={0}
                      value={form.pricePerNight}
                      onChange={(e) => handleNumericFieldChange('pricePerNight', e.target.value)}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                  </div>

                  <div>
                    <label htmlFor="total-room-amount" className={labelBaseClass}>
                      Total Room Amount (₹)
                    </label>
                    <input
                      id="total-room-amount"
                      type="number"
                      min={0}
                      value={form.totalRoomAmount}
                      onChange={(e) => handleTotalRoomAmountChange(e.target.value)}
                      className={`${inputBaseClass} font-mono tabular-nums bg-stone-50`}
                    />
                  </div>

                  <div>
                    <label htmlFor="extra-charges" className={labelBaseClass}>
                      Extra Charges (₹)
                    </label>
                    <input
                      id="extra-charges"
                      type="number"
                      min={0}
                      value={form.extraCharges}
                      onChange={(e) => handleNumericFieldChange('extraCharges', e.target.value)}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                  </div>

                  <div>
                    <label htmlFor="discount-amount" className={labelBaseClass}>
                      Discount (₹)
                    </label>
                    <input
                      id="discount-amount"
                      type="number"
                      min={0}
                      value={form.discount}
                      onChange={(e) => handleNumericFieldChange('discount', e.target.value)}
                      className={`${inputBaseClass} font-mono tabular-nums`}
                    />
                  </div>

                  <div>
                    <label htmlFor="total-booking-amount" className={labelBaseClass}>
                      Total Booking Amount (₹)
                    </label>
                    <input
                      id="total-booking-amount"
                      type="text"
                      readOnly
                      value={formatCurrencyINR(form.totalBookingAmount)}
                      className={`${inputBaseClass} font-mono tabular-nums bg-stone-50 font-bold text-stone-900`}
                    />
                  </div>

                  <div>
                    <label htmlFor="advance-paid" className={labelBaseClass}>
                      Advance Received (₹)
                    </label>
                    <input
                      id="advance-paid"
                      type="number"
                      min={0}
                      value={form.advancePaid}
                      onChange={(e) => handleNumericFieldChange('advancePaid', e.target.value)}
                      className={`${inputBaseClass} font-mono tabular-nums border-teal-300`}
                    />
                  </div>
                </div>

                {/* Highlighted Balance Due Auto-Calculation */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-amber-950">
                      Balance Due (Auto-calculated: Total Booking Amount − Advance Received)
                    </div>
                    <div className="text-[11px] text-amber-800 mt-0.5 tabular-nums">
                      {formatCurrencyINR(form.totalBookingAmount)} − {formatCurrencyINR(form.advancePaid)}
                    </div>
                  </div>
                  <div className="font-mono text-xl font-bold text-amber-900 tabular-nums">
                    {formatCurrencyINR(form.balanceDue)}
                  </div>
                </div>
              </div>

              {/* Section E: Additional Information */}
              <div className="pt-5 border-t border-stone-200 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  <FileText className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
                  <h3>Additional Information</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="special-requests" className={labelBaseClass}>
                      Special Requests
                    </label>
                    <textarea
                      id="special-requests"
                      rows={2}
                      value={form.specialRequests}
                      onChange={(e) => setForm((p) => ({ ...p, specialRequests: e.target.value }))}
                      placeholder="Early check-in, extra bed, dietary notes…"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-[#0F5C4D]"
                    />
                  </div>

                  <div>
                    <label htmlFor="booking-notes" className={labelBaseClass}>
                      Booking Notes (Internal Desk)
                    </label>
                    <textarea
                      id="booking-notes"
                      rows={2}
                      value={form.bookingNotes}
                      onChange={(e) => setForm((p) => ({ ...p, bookingNotes: e.target.value }))}
                      placeholder="Payment reference, front-desk notes…"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-[#0F5C4D]"
                    />
                  </div>
                </div>
              </div>

              {/* Form Submit Bar */}
              <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewDraftMode(true);
                    voucherRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>Preview Form in Voucher</span>
                </button>

                <button
                  type="submit"
                  className="min-h-[48px] px-7 py-2.5 rounded-xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white text-sm font-semibold shadow-sm shadow-teal-950/15 inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Confirm Booking</span>
                </button>
              </div>
            </form>
          </section>

          {/* Right Column: Confirmation Voucher Preview & PDF Design */}
          <div ref={voucherRef} className="lg:col-span-5 lg:sticky lg:top-6 space-y-3">
            {/* Switch between Confirmed/Selected Voucher vs Live Form Draft */}
            <div className="no-print flex items-center justify-between gap-2 bg-white rounded-xl border border-stone-200 p-1.5">
              <button
                type="button"
                onClick={() => setPreviewDraftMode(false)}
                className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  !previewDraftMode
                    ? 'bg-[#0F5C4D] text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Selected / Confirmed Voucher
              </button>
              <button
                type="button"
                onClick={() => setPreviewDraftMode(true)}
                className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  previewDraftMode
                    ? 'bg-[#0F5C4D] text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Live Form Draft Preview
              </button>
            </div>

            <VoucherPreview reservation={activeVoucher} isDraftPreview={previewDraftMode} />
          </div>
        </div>

        {/* Latest 3 Bookings History Section */}
        <section
          id="booking-history-section"
          aria-labelledby="booking-history-heading"
          className="no-print bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-200">
            <div>
              <h2
                id="booking-history-heading"
                className="font-display text-xl font-bold text-stone-900 tracking-tight"
              >
                Recent Bookings (Latest 3)
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Showing only the 3 most recent bookings. Demo entries are labeled Demo.
              </p>
            </div>
          </div>

          {/* Desktop Table (Latest 3) */}
          <div className="hidden lg:block overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-[11px] font-semibold text-stone-600">
                  <th className="py-3 px-3.5">Booking ID & Date</th>
                  <th className="py-3 px-3.5">Customer & Contact</th>
                  <th className="py-3 px-3.5">Hotel & Room</th>
                  <th className="py-3 px-3.5">Check-in / Out</th>
                  <th className="py-3 px-3.5 text-right">Total</th>
                  <th className="py-3 px-3.5 text-right">Advance</th>
                  <th className="py-3 px-3.5 text-right">Balance Due</th>
                  <th className="py-3 px-3.5">Status</th>
                  <th className="py-3 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {latestBookings.map((booking) => {
                  const isSelected =
                    !previewDraftMode && booking.bookingId === selectedBooking.bookingId;
                  return (
                    <tr
                      key={booking.bookingId}
                      className={`transition-colors ${
                        isSelected ? 'bg-teal-50/40' : 'hover:bg-stone-50/80'
                      }`}
                    >
                      <td className="py-3 px-3.5 align-top">
                        <div className="font-mono font-semibold text-stone-900 tabular-nums">
                          {booking.bookingId}
                        </div>
                        <div className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                          {formatReadableDate(booking.bookingDate)}
                          {booking.isDemo ? ' · Demo' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 align-top">
                        <div className="font-semibold text-stone-900">{booking.customerName}</div>
                        <div className="text-[11px] text-stone-500 font-mono tabular-nums mt-0.5">
                          {booking.mobileNumber}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 align-top max-w-[220px]">
                        <div className="font-medium text-stone-900 truncate">
                          {booking.hotelName}
                        </div>
                        <div className="text-[11px] text-stone-500 truncate mt-0.5">
                          {booking.roomCategory} · Rm {booking.roomNumber || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 align-top whitespace-nowrap">
                        <div className="text-stone-900 font-medium tabular-nums">
                          {formatReadableDate(booking.checkInDate)} →{' '}
                          {formatReadableDate(booking.checkOutDate)}
                        </div>
                        <div className="text-[11px] text-stone-500 tabular-nums mt-0.5">
                          {booking.totalNights}N · {booking.numberOfRooms} Rm · {booking.adults}A,{' '}
                          {booking.children}C
                        </div>
                      </td>
                      <td className="py-3 px-3.5 align-top text-right font-mono font-semibold text-stone-900 tabular-nums whitespace-nowrap">
                        {formatCurrencyINR(booking.totalBookingAmount)}
                      </td>
                      <td className="py-3 px-3.5 align-top text-right font-mono font-medium text-teal-800 tabular-nums whitespace-nowrap">
                        {formatCurrencyINR(booking.advancePaid)}
                      </td>
                      <td className="py-3 px-3.5 align-top text-right font-mono font-semibold text-amber-800 tabular-nums whitespace-nowrap">
                        {formatCurrencyINR(booking.balanceDue)}
                      </td>
                      <td className="py-3 px-3.5 align-top">
                        <span
                          className={`inline-block px-2 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap ${getStatusPillStyle(
                            booking.status
                          )}`}
                        >
                          {booking.status}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBookingId(booking.bookingId);
                              setPreviewDraftMode(false);
                              voucherRef.current?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'nearest',
                              });
                            }}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadVoucherPdf(booking)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0F5C4D] hover:bg-[#0B473B] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (Latest 3) */}
          <div className="lg:hidden space-y-3">
            {latestBookings.map((booking) => (
              <article
                key={booking.bookingId}
                className="rounded-2xl border border-stone-200 p-4 space-y-3 bg-white"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs font-semibold text-stone-900 tabular-nums">
                      {booking.bookingId}
                      {booking.isDemo ? ' · Demo' : ''}
                    </div>
                    <h3 className="font-display text-base font-bold text-stone-900 mt-0.5">
                      {booking.customerName}
                    </h3>
                    <div className="text-xs text-stone-500 font-mono tabular-nums">
                      {booking.mobileNumber} · {formatReadableDate(booking.bookingDate)}
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 ${getStatusPillStyle(
                      booking.status
                    )}`}
                  >
                    {booking.status}
                  </span>
                </div>

                <div className="text-xs text-stone-700 space-y-0.5 border-t border-stone-100 pt-2.5">
                  <div className="font-semibold text-stone-900">{booking.hotelName}</div>
                  <div>
                    {booking.roomCategory} · Room {booking.roomNumber || '—'}
                  </div>
                  <div className="text-stone-500 tabular-nums">
                    {formatReadableDate(booking.checkInDate)} →{' '}
                    {formatReadableDate(booking.checkOutDate)} ({booking.totalNights}N)
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 text-xs">
                  <div>
                    <div className="text-[11px] text-stone-500">Total</div>
                    <div className="font-mono font-bold text-stone-900 tabular-nums">
                      {formatCurrencyINR(booking.totalBookingAmount)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-stone-500">Advance</div>
                    <div className="font-mono font-semibold text-teal-800 tabular-nums">
                      {formatCurrencyINR(booking.advancePaid)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-stone-500">Balance</div>
                    <div className="font-mono font-bold text-amber-800 tabular-nums">
                      {formatCurrencyINR(booking.balanceDue)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBookingId(booking.bookingId);
                      setPreviewDraftMode(false);
                      voucherRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-stone-200 bg-white text-stone-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View Voucher</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadVoucherPdf(booking)}
                    className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-[#0F5C4D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Download PDF Again</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
