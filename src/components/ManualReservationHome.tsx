import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Hotel,
  IndianRupee,
  MessageCircle,
  Minus,
  Plus,
  PlusCircle,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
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

type MobileTab = 'book' | 'voucher' | 'recent' | 'rooms';
type FormStep = 'guest' | 'hotel' | 'room' | 'payment';

interface FormErrors {
  customerName?: string;
  mobileNumber?: string;
  hotelName?: string;
  roomCategory?: string;
  checkInDate?: string;
  checkOutDate?: string;
}

const FORM_STEPS: { id: FormStep; label: string; shortLabel: string }[] = [
  { id: 'guest', label: 'Guest', shortLabel: 'Guest' },
  { id: 'hotel', label: 'Hotel', shortLabel: 'Hotel' },
  { id: 'room', label: 'Room & Stay', shortLabel: 'Room' },
  { id: 'payment', label: 'Payment', shortLabel: 'Pay' },
];

const inputBaseClass =
  'w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-stone-50/70 lg:bg-white border border-stone-200 text-[15px] lg:text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-[#0F5C4D] transition-colors';

const labelBaseClass = 'block text-xs font-semibold text-stone-700 mb-1.5';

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

function getStatusClasses(status: ManualReservationStatus): string {
  if (status === 'Confirmed') {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (status === 'Pending') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  return 'bg-red-50 text-red-800 border-red-200';
}

interface StepperControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (nextValue: number) => void;
}

function StepperControl({ id, label, value, min, max, onChange }: StepperControlProps) {
  return (
    <div>
      <label htmlFor={id} className={labelBaseClass}>
        {label}
      </label>
      <div className="flex items-center justify-between h-[46px] rounded-xl border border-stone-200 bg-stone-50/70 lg:bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`Decrease ${label}`}
          className="h-full w-11 min-w-[44px] flex items-center justify-center text-stone-700 hover:bg-stone-100 active:bg-stone-200 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (!Number.isNaN(parsed)) {
              onChange(Math.min(max, Math.max(min, parsed)));
            }
          }}
          className="w-full min-w-0 text-center bg-transparent font-mono text-sm font-bold text-stone-900 tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`Increase ${label}`}
          className="h-full w-11 min-w-[44px] flex items-center justify-center text-stone-700 hover:bg-stone-100 active:bg-stone-200 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function ManualReservationHome() {
  // In-memory state only — no booking data is saved to any server or browser storage.
  const [bookings, setBookings] = useState<ManualReservation[]>(() => createDemoReservations());
  const [form, setForm] = useState<ManualReservationFormState>(() => createInitialFormState());
  const [errors, setErrors] = useState<FormErrors>({});
  const [selectedBookingId, setSelectedBookingId] = useState<string>(
    () => createDemoReservations()[0].bookingId
  );
  const [previewDraftMode, setPreviewDraftMode] = useState(false);
  const [justConfirmedId, setJustConfirmedId] = useState<string | null>(null);

  // Mobile-app navigation state
  const [mobileTab, setMobileTab] = useState<MobileTab>('book');
  const [mobileStep, setMobileStep] = useState<FormStep>('guest');

  const formRef = useRef<HTMLFormElement | null>(null);
  const customerNameRef = useRef<HTMLInputElement | null>(null);
  const voucherRef = useRef<HTMLDivElement | null>(null);

  const todayIso = useMemo(() => getTodayIsoDate(), []);

  // Show only the latest 3 bookings
  const latestBookings = useMemo(() => bookings.slice(0, 3), [bookings]);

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
    return (
      bookings.find((b) => b.bookingId === selectedBookingId) || bookings[0] || draftReservation
    );
  }, [bookings, selectedBookingId, draftReservation]);

  const activeVoucher = previewDraftMode ? draftReservation : selectedBooking;
  const activeStepIndex = FORM_STEPS.findIndex((s) => s.id === mobileStep);

  const stepHasError = (step: FormStep): boolean => {
    if (step === 'guest') return Boolean(errors.customerName || errors.mobileNumber);
    if (step === 'hotel') return Boolean(errors.hotelName);
    if (step === 'room')
      return Boolean(errors.roomCategory || errors.checkInDate || errors.checkOutDate);
    return false;
  };

  const handleOpenBranchUrl = (target: BranchId) => {
    window.location.assign(getBranchDirectUrl(target));
  };

  const scrollToTopSmooth = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBookingTab = () => {
    setMobileTab('book');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => customerNameRef.current?.focus(), 200);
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
    raw: string | number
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
    setMobileStep('guest');
  };

  const handleOpenVoucherFor = (bookingId: string) => {
    setSelectedBookingId(bookingId);
    setPreviewDraftMode(false);
    setMobileTab('voucher');
    if (window.innerWidth < 1024) {
      scrollToTopSmooth();
    } else {
      voucherRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handlePreviewDraftVoucher = () => {
    setPreviewDraftMode(true);
    setMobileTab('voucher');
    if (window.innerWidth < 1024) {
      scrollToTopSmooth();
    } else {
      voucherRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleStepNext = () => {
    if (activeStepIndex < FORM_STEPS.length - 1) {
      setMobileStep(FORM_STEPS[activeStepIndex + 1].id);
      scrollToTopSmooth();
    }
  };

  const handleStepBack = () => {
    if (activeStepIndex > 0) {
      setMobileStep(FORM_STEPS[activeStepIndex - 1].id);
      scrollToTopSmooth();
    }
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
      setMobileTab('book');
      if (nextErrors.customerName || nextErrors.mobileNumber) {
        setMobileStep('guest');
      } else if (nextErrors.hotelName) {
        setMobileStep('hotel');
      } else {
        setMobileStep('room');
      }
      if (window.innerWidth < 1024) {
        scrollToTopSmooth();
      }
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
    setMobileTab('voucher');

    window.setTimeout(() => {
      if (window.innerWidth < 1024) {
        scrollToTopSmooth();
      } else {
        voucherRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 80);
  };

  const mobileTabHeading =
    mobileTab === 'book'
      ? 'New Reservation'
      : mobileTab === 'voucher'
      ? 'Booking Voucher'
      : mobileTab === 'recent'
      ? 'Recent Bookings'
      : 'Room Catalogues';

  return (
    <div className="min-h-screen bg-[#F6F5F2] text-stone-900 pb-24 lg:pb-12">
      {/* MOBILE APP HEADER (Non-sticky to preserve mobile sticky viewport budget) */}
      <header className="no-print lg:hidden bg-[#0F5C4D] text-white rounded-b-[28px] px-4 pt-5 pb-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-teal-100/90">
              Reservation Desk
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white truncate">
              {mobileTabHeading}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mobileTab === 'book' && (
              <button
                type="button"
                onClick={handleResetForm}
                aria-label="Reset booking form"
                className="min-h-[44px] min-w-[44px] rounded-2xl bg-white/12 hover:bg-white/20 active:scale-[0.96] flex items-center justify-center text-white transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            {mobileTab !== 'rooms' && (
              <button
                type="button"
                onClick={() => setMobileTab('rooms')}
                className="min-h-[44px] px-3.5 rounded-2xl bg-white/12 hover:bg-white/20 active:scale-[0.96] text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer"
              >
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>B1/B2</span>
              </button>
            )}
          </div>
        </div>

        {/* Live App Balance Strip when creating a booking */}
        {mobileTab === 'book' && (
          <div className="mt-4 pt-3.5 border-t border-white/15 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-teal-100/85">
                Total {formatCurrencyINR(form.totalBookingAmount)} · {form.totalNights}N ·{' '}
                {form.numberOfRooms} Rm
              </div>
              <div className="text-xs font-medium text-white/95 mt-0.5">
                Balance Due at Check-in
              </div>
            </div>
            <div className="font-mono text-xl font-bold text-white tabular-nums">
              {formatCurrencyINR(form.balanceDue)}
            </div>
          </div>
        )}

        {mobileTab === 'voucher' && (
          <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-xs text-teal-100">
            <span className="font-mono tabular-nums truncate">{activeVoucher.bookingId}</span>
            <span>{activeVoucher.status}</span>
          </div>
        )}

        {mobileTab === 'recent' && (
          <div className="mt-3 pt-3 border-t border-white/15 text-xs text-teal-100">
            Latest {latestBookings.length} bookings in current session
          </div>
        )}

        {mobileTab === 'rooms' && (
          <div className="mt-3 pt-3 border-t border-white/15 text-xs text-teal-100">
            Open existing B1 or B2 room cards & WhatsApp booking
          </div>
        )}
      </header>

      {/* DESKTOP TOP BAR CONTRACT (3 zones, single row, exact clean structure) */}
      <header className="no-print hidden lg:block bg-white border-b border-stone-200">
        <div className="max-w-[1440px] mx-auto px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="./"
            className="font-display text-lg font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0"
          >
            Reservation Desk
          </a>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 text-sm font-medium text-stone-600"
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

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={openBookingTab}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
            >
              New Booking
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 lg:pt-8 space-y-5 lg:space-y-8">
        {/* DESKTOP INTRO STRIP */}
        <section className="no-print hidden lg:flex items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span>Manual Hotel Reservation & Confirmation System</span>
              <span aria-hidden="true">·</span>
              <span>Instant PDF Slip</span>
              <span aria-hidden="true">·</span>
              <span>No Data Saved</span>
            </div>
            <h1 className="font-display text-3xl font-bold text-stone-900 tracking-tight mt-1 text-balance">
              Manual Booking Desk & Confirmation Vouchers
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenBranchUrl('b1')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Open B1 Room Cards</span>
              <ExternalLink className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleOpenBranchUrl('b2')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Open B2 Room Cards</span>
              <ExternalLink className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* CONFIRMATION BANNER */}
        {justConfirmedId && (
          <div
            role="status"
            className="no-print bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <div className="text-sm font-bold text-emerald-950">
                  Booking Confirmed — <span className="font-mono">{justConfirmedId}</span>
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Official voucher slip is ready to download, print, or share on WhatsApp.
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
                className="min-h-[44px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setJustConfirmedId(null)}
                aria-label="Dismiss confirmation notice"
                className="min-h-[44px] min-w-[44px] lg:min-h-[40px] lg:min-w-[40px] rounded-xl text-emerald-800 hover:bg-emerald-100 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* MAIN WORKSPACE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT: MANUAL BOOKING FORM (Mobile Tab: 'book' | Desktop: always visible) */}
          <section
            id="new-booking-section"
            aria-labelledby="new-booking-heading"
            className={`no-print lg:col-span-7 space-y-4 ${
              mobileTab === 'book' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* MOBILE STEP NAVIGATION BAR */}
            <div
              role="tablist"
              aria-label="Booking form steps"
              className="lg:hidden grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white border border-stone-200"
            >
              {FORM_STEPS.map((step, idx) => {
                const isActive = mobileStep === step.id;
                const hasErr = stepHasError(step.id);
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setMobileStep(step.id)}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap flex flex-col items-center justify-center cursor-pointer ${
                      isActive
                        ? 'bg-[#0F5C4D] text-white shadow-sm'
                        : hasErr
                        ? 'bg-red-50 text-red-700'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <span className="leading-none">
                      {idx + 1}. {step.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="bg-white rounded-3xl lg:rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-6">
              {/* Desktop Card Heading */}
              <div className="hidden lg:flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200">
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

                <button
                  type="button"
                  onClick={handleResetForm}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-600 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              <form ref={formRef} onSubmit={handleConfirmBooking} noValidate className="space-y-6">
                {/* STEP 1: CUSTOMER DETAILS */}
                <div
                  className={`space-y-4 ${
                    mobileStep === 'guest' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                      <User className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
                      <h3>Customer Details</h3>
                    </div>
                    <span className="lg:hidden text-[11px] font-medium text-stone-400">
                      Step 1 of 4
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="customer-name" className={labelBaseClass}>
                        Customer Full Name <span className="text-red-600">*</span>
                      </label>
                      <input
                        ref={customerNameRef}
                        id="customer-name"
                        type="text"
                        autoComplete="name"
                        value={form.customerName}
                        onChange={(e) => {
                          setForm((p) => ({ ...p, customerName: e.target.value }));
                          setErrors((p) => ({ ...p, customerName: undefined }));
                        }}
                        placeholder="e.g. Aarav Kulkarni"
                        className={inputBaseClass}
                      />
                      {errors.customerName && (
                        <p className="text-xs text-red-600 mt-1">{errors.customerName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="customer-mobile" className={labelBaseClass}>
                        Mobile Number <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="customer-mobile"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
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
                        <p className="text-xs text-red-600 mt-1">{errors.mobileNumber}</p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="customer-whatsapp"
                          className="text-xs font-semibold text-stone-700"
                        >
                          WhatsApp Number
                        </label>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={form.sameAsMobile}
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              sameAsMobile: !p.sameAsMobile,
                              whatsappNumber: !p.sameAsMobile ? p.mobileNumber : p.whatsappNumber,
                            }))
                          }
                          className="inline-flex items-center gap-2 text-[11px] font-medium text-stone-600 cursor-pointer"
                        >
                          <span>Same as mobile</span>
                          <span
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                              form.sameAsMobile ? 'bg-[#0F5C4D]' : 'bg-stone-300'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                                form.sameAsMobile ? 'translate-x-4.5' : 'translate-x-1'
                              }`}
                            />
                          </span>
                        </button>
                      </div>
                      <input
                        id="customer-whatsapp"
                        type="tel"
                        inputMode="tel"
                        disabled={form.sameAsMobile}
                        value={form.sameAsMobile ? form.mobileNumber : form.whatsappNumber}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                        }
                        placeholder="WhatsApp number for voucher"
                        className={`${inputBaseClass} font-mono tabular-nums disabled:bg-stone-100 disabled:text-stone-500`}
                      />
                    </div>

                    <div>
                      <label htmlFor="customer-email" className={labelBaseClass}>
                        Email Address
                      </label>
                      <input
                        id="customer-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder="guest@example.com"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>
                </div>

                {/* STEP 2: HOTEL DETAILS */}
                <div
                  className={`space-y-4 lg:pt-5 lg:border-t lg:border-stone-200 ${
                    mobileStep === 'hotel' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                      <Building2 className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
                      <h3>Hotel Details</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100">
                      {HOTEL_PRESETS.map((preset) => {
                        const active = form.hotelName === preset.hotelName;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleApplyHotelPreset(preset.id)}
                            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-[#0F5C4D] text-white shadow-sm'
                                : 'text-stone-700 hover:text-stone-900'
                            }`}
                          >
                            {preset.id.toUpperCase()} Property
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        <p className="text-xs text-red-600 mt-1">{errors.hotelName}</p>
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
                        inputMode="tel"
                        value={form.hotelContact}
                        onChange={(e) => setForm((p) => ({ ...p, hotelContact: e.target.value }))}
                        placeholder="+91 8757307968"
                        className={`${inputBaseClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>
                </div>

                {/* STEP 3: ROOM & STAY DETAILS */}
                <div
                  className={`space-y-4 lg:pt-5 lg:border-t lg:border-stone-200 ${
                    mobileStep === 'room' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                      <Hotel className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
                      <h3>Room & Stay Details</h3>
                    </div>
                    <span className="lg:hidden text-[11px] font-medium text-stone-400">
                      Step 3 of 4
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                          <option
                            key={`${preset.branchTag}-${preset.label}`}
                            value={preset.label}
                          >
                            [{preset.branchTag}] {preset.label} (
                            {formatCurrencyINR(preset.suggestedPrice)})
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
                        <p className="text-xs text-red-600 mt-1">{errors.roomCategory}</p>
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
                      <StepperControl
                        id="num-rooms"
                        label="Rooms"
                        value={form.numberOfRooms}
                        min={1}
                        max={25}
                        onChange={(val) => handleNumericFieldChange('numberOfRooms', val)}
                      />
                      <StepperControl
                        id="num-adults"
                        label="Adults"
                        value={form.adults}
                        min={1}
                        max={50}
                        onChange={(val) => handleNumericFieldChange('adults', val)}
                      />
                      <StepperControl
                        id="num-children"
                        label="Children"
                        value={form.children}
                        min={0}
                        max={30}
                        onChange={(val) => handleNumericFieldChange('children', val)}
                      />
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
                        <p className="text-xs text-red-600 mt-1">{errors.checkInDate}</p>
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
                        <p className="text-xs text-red-600 mt-1">{errors.checkOutDate}</p>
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
                          onChange={(e) =>
                            setForm((p) => ({ ...p, checkOutTime: e.target.value }))
                          }
                          className={`${inputBaseClass} font-mono tabular-nums`}
                        />
                      </div>
                      <StepperControl
                        id="total-nights"
                        label="Nights"
                        value={form.totalNights}
                        min={1}
                        max={90}
                        onChange={(val) => handleNumericFieldChange('totalNights', val)}
                      />
                    </div>
                  </div>
                </div>

                {/* STEP 4: PAYMENT & NOTES */}
                <div
                  className={`space-y-5 lg:pt-5 lg:border-t lg:border-stone-200 ${
                    mobileStep === 'payment' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                        <IndianRupee className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
                        <h3>Payment Details</h3>
                      </div>
                      <span className="lg:hidden text-[11px] font-medium text-stone-400">
                        Step 4 of 4
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label htmlFor="price-per-night" className={labelBaseClass}>
                          Price / Night (₹)
                        </label>
                        <input
                          id="price-per-night"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          value={form.pricePerNight}
                          onChange={(e) =>
                            handleNumericFieldChange('pricePerNight', e.target.value)
                          }
                          className={`${inputBaseClass} font-mono tabular-nums`}
                        />
                      </div>

                      <div>
                        <label htmlFor="total-room-amount" className={labelBaseClass}>
                          Room Amount (₹)
                        </label>
                        <input
                          id="total-room-amount"
                          type="number"
                          inputMode="numeric"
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
                          inputMode="numeric"
                          min={0}
                          value={form.extraCharges}
                          onChange={(e) =>
                            handleNumericFieldChange('extraCharges', e.target.value)
                          }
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
                          inputMode="numeric"
                          min={0}
                          value={form.discount}
                          onChange={(e) => handleNumericFieldChange('discount', e.target.value)}
                          className={`${inputBaseClass} font-mono tabular-nums`}
                        />
                      </div>

                      <div>
                        <label htmlFor="total-booking-amount" className={labelBaseClass}>
                          Total Amount (₹)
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
                          Advance Paid (₹)
                        </label>
                        <input
                          id="advance-paid"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          value={form.advancePaid}
                          onChange={(e) =>
                            handleNumericFieldChange('advancePaid', e.target.value)
                          }
                          className={`${inputBaseClass} font-mono tabular-nums border-teal-300`}
                        />
                      </div>
                    </div>

                    {/* Auto-calculated Balance Due Summary */}
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/75 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-amber-950">
                          Balance Due (Auto-calculated)
                        </div>
                        <div className="text-[11px] text-amber-800 mt-0.5 tabular-nums">
                          {formatCurrencyINR(form.totalBookingAmount)} −{' '}
                          {formatCurrencyINR(form.advancePaid)}
                        </div>
                      </div>
                      <div className="font-mono text-xl font-bold text-amber-900 tabular-nums">
                        {formatCurrencyINR(form.balanceDue)}
                      </div>
                    </div>
                  </div>

                  {/* Additional Notes */}
                  <div className="pt-4 border-t border-stone-200 space-y-3">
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
                          onChange={(e) =>
                            setForm((p) => ({ ...p, specialRequests: e.target.value }))
                          }
                          placeholder="Early check-in, extra bed, dietary notes…"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50/70 lg:bg-white border border-stone-200 text-[15px] lg:text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-[#0F5C4D]"
                        />
                      </div>

                      <div>
                        <label htmlFor="booking-notes" className={labelBaseClass}>
                          Booking Notes
                        </label>
                        <textarea
                          id="booking-notes"
                          rows={2}
                          value={form.bookingNotes}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, bookingNotes: e.target.value }))
                          }
                          placeholder="Payment reference, front-desk notes…"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50/70 lg:bg-white border border-stone-200 text-[15px] lg:text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-[#0F5C4D]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* MOBILE WIZARD ACTION BAR */}
                <div className="lg:hidden pt-3 border-t border-stone-200 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    {activeStepIndex > 0 && (
                      <button
                        type="button"
                        onClick={handleStepBack}
                        className="min-h-[48px] px-4 rounded-xl border border-stone-200 bg-white text-stone-800 text-sm font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                        <span>Back</span>
                      </button>
                    )}

                    {activeStepIndex < FORM_STEPS.length - 1 ? (
                      <button
                        type="button"
                        onClick={handleStepNext}
                        className="flex-1 min-h-[48px] px-5 rounded-xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <span>Next: {FORM_STEPS[activeStepIndex + 1].label}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        className="flex-1 min-h-[50px] px-5 rounded-xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white text-sm font-semibold shadow-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>Confirm Booking</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handlePreviewDraftVoucher}
                    className="w-full min-h-[44px] rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>Preview Draft Voucher</span>
                  </button>
                </div>

                {/* DESKTOP SUBMIT BAR */}
                <div className="hidden lg:flex pt-4 border-t border-stone-200 items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handlePreviewDraftVoucher}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-800 text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>Preview Form in Voucher</span>
                  </button>

                  <button
                    type="submit"
                    className="min-h-[48px] px-7 py-2.5 rounded-xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white text-sm font-semibold shadow-sm inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Confirm Booking</span>
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* RIGHT: VOUCHER PREVIEW (Mobile Tab: 'voucher' | Desktop: sticky | Always visible on print) */}
          <div
            ref={voucherRef}
            className={`lg:col-span-5 lg:sticky lg:top-6 space-y-3 print:block ${
              mobileTab === 'voucher' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="no-print grid grid-cols-2 gap-1.5 bg-white rounded-2xl lg:rounded-xl border border-stone-200 p-1.5">
              <button
                type="button"
                onClick={() => setPreviewDraftMode(false)}
                className={`min-h-[44px] lg:min-h-[38px] px-3 py-1.5 rounded-xl lg:rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                  !previewDraftMode
                    ? 'bg-[#0F5C4D] text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Confirmed Voucher
              </button>
              <button
                type="button"
                onClick={() => setPreviewDraftMode(true)}
                className={`min-h-[44px] lg:min-h-[38px] px-3 py-1.5 rounded-xl lg:rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                  previewDraftMode
                    ? 'bg-[#0F5C4D] text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Live Draft Preview
              </button>
            </div>

            <VoucherPreview reservation={activeVoucher} isDraftPreview={previewDraftMode} />
          </div>
        </div>

        {/* RECENT BOOKINGS (LATEST 3) (Mobile Tab: 'recent' | Desktop: always visible) */}
        <section
          id="booking-history-section"
          aria-labelledby="booking-history-heading"
          className={`no-print lg:bg-white lg:rounded-2xl lg:border lg:border-stone-200 lg:p-6 space-y-4 ${
            mobileTab === 'recent' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="hidden lg:flex items-center justify-between gap-2 pb-4 border-b border-stone-200">
            <div>
              <h2
                id="booking-history-heading"
                className="font-display text-xl font-bold text-stone-900 tracking-tight"
              >
                Recent Bookings (Latest 3)
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Showing the 3 most recent bookings.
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
                          className={`inline-block px-2 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap ${getStatusClasses(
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
                            onClick={() => handleOpenVoucherFor(booking.bookingId)}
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

          {/* Mobile App Cards (Latest 3) */}
          <div className="lg:hidden space-y-3">
            {latestBookings.map((booking) => (
              <article
                key={booking.bookingId}
                className="rounded-3xl border border-stone-200 bg-white p-4 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-medium text-stone-500 tabular-nums">
                      {booking.bookingId} · {formatReadableDate(booking.bookingDate)}
                    </div>
                    <h3 className="font-display text-lg font-bold text-stone-900 mt-0.5 truncate">
                      {booking.customerName}
                    </h3>
                    <div className="text-xs text-stone-500 font-mono tabular-nums mt-0.5">
                      {booking.mobileNumber}
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 ${getStatusClasses(
                      booking.status
                    )}`}
                  >
                    {booking.status}
                  </span>
                </div>

                <div className="text-xs text-stone-700 space-y-1 border-t border-stone-100 pt-3">
                  <div className="font-semibold text-stone-900 truncate">{booking.hotelName}</div>
                  <div className="text-stone-600">
                    {booking.roomCategory} · Room {booking.roomNumber || '—'}
                  </div>
                  <div className="flex items-center gap-1.5 text-stone-500 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {formatReadableDate(booking.checkInDate)} →{' '}
                      {formatReadableDate(booking.checkOutDate)} · {booking.totalNights}N
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-stone-100">
                  <div>
                    <div className="text-[11px] text-stone-500">Total</div>
                    <div className="font-mono text-sm font-bold text-stone-900 tabular-nums">
                      {formatCurrencyINR(booking.totalBookingAmount)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-stone-500">Advance</div>
                    <div className="font-mono text-sm font-semibold text-teal-800 tabular-nums">
                      {formatCurrencyINR(booking.advancePaid)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-stone-500">Balance</div>
                    <div className="font-mono text-sm font-bold text-amber-800 tabular-nums">
                      {formatCurrencyINR(booking.balanceDue)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleOpenVoucherFor(booking.bookingId)}
                    className="min-h-[46px] px-3 rounded-xl border border-stone-200 bg-white active:scale-[0.98] text-stone-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>View Voucher</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadVoucherPdf(booking)}
                    className="min-h-[46px] px-3 rounded-xl bg-[#0F5C4D] active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download PDF</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* MOBILE APP ROOM CATALOGUES TAB (Direct links to untouched /b1/ and /b2/) */}
        <section
          aria-label="Room catalogues"
          className={`no-print space-y-3 ${mobileTab === 'rooms' ? 'block lg:hidden' : 'hidden'}`}
        >
          <button
            type="button"
            onClick={() => handleOpenBranchUrl('b1')}
            className="w-full text-left rounded-3xl border border-stone-200 bg-white p-5 flex items-center justify-between gap-4 active:scale-[0.99] transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-[#0F5C4D] flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-stone-500">Branch B1 · /b1/</div>
                <div className="font-display text-lg font-bold text-stone-900 truncate">
                  B1 Room Cards
                </div>
                <div className="text-xs text-stone-500 mt-0.5 truncate">
                  Browse tariffs, photos & WhatsApp booking
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-stone-400 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => handleOpenBranchUrl('b2')}
            className="w-full text-left rounded-3xl border border-stone-200 bg-white p-5 flex items-center justify-between gap-4 active:scale-[0.99] transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-[#0F5C4D] flex items-center justify-center shrink-0">
                <Hotel className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-stone-500">Branch B2 · /b2/</div>
                <div className="font-display text-lg font-bold text-stone-900 truncate">
                  B2 Room Cards
                </div>
                <div className="text-xs text-stone-500 mt-0.5 truncate">
                  Browse tariffs, photos & WhatsApp booking
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-stone-400 shrink-0" aria-hidden="true" />
          </button>

          <div className="rounded-3xl border border-stone-200 bg-white p-5 space-y-3">
            <div className="flex items-start gap-3">
              <MessageCircle className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-stone-900">
                  Reservation WhatsApp Contact
                </div>
                <div className="font-mono text-sm font-bold text-stone-800 tabular-nums mt-0.5">
                  {WHATSAPP_RESERVATION_DISPLAY}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-3 border-t border-stone-100">
              <ShieldCheck className="w-5 h-5 text-[#0F5C4D] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-stone-600 leading-relaxed">
                No booking details entered on this home page are saved to any server, database, or
                browser storage. Data stays only in memory while this page is open.
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* MOBILE FIXED BOTTOM TAB BAR (Single sticky surface, <= 15% viewport height) */}
      <nav
        aria-label="App navigation"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {(
            [
              { id: 'book', label: 'Book', icon: PlusCircle },
              { id: 'voucher', label: 'Voucher', icon: ReceiptText },
              { id: 'recent', label: 'Recent', icon: Clock },
              { id: 'rooms', label: 'Rooms', icon: Building2 },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = mobileTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setMobileTab(id);
                  scrollToTopSmooth();
                }}
                className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[#0F5C4D]' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <span
                  className={`px-3.5 py-1 rounded-full transition-colors ${
                    active ? 'bg-teal-50' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                </span>
                <span className={`text-[10px] tracking-tight ${active ? 'font-bold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
