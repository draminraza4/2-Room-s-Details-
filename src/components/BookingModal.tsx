import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BRANCHES } from '../data/branches';
import {
  BOOKING_WARNING_TEXT,
  calculateNights,
  calculatePriceBreakdown,
  formatINR,
  generateEphemeralReferenceId,
  getMealPlanOptionsForRoom,
  getRoomByCode,
} from '../data/rooms';
import {
  BookingSubmissionPayload,
  BranchConfig,
  ExtraOptionId,
  RoomCategory,
  RoomCode,
} from '../types/booking';
import { buildCustomerBookingMessage, buildCustomerWhatsAppUrl } from '../utils/whatsapp';
import { UpiAppsGrid } from './UpiAppsGrid';

interface BookingModalProps {
  branch?: BranchConfig;
  selectedRoom: RoomCategory | null;
  onClose: () => void;
}

interface FormErrors {
  guestName?: string;
  mobileNumber?: string;
  whatsappNumber?: string;
  email?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: string;
  paymentMethod?: string;
}

function toLocalDateInputValue(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function BookingModal({
  branch = BRANCHES.b1,
  selectedRoom,
  onClose,
}: BookingModalProps) {
  const todayStr = useMemo(() => toLocalDateInputValue(0), []);
  const tomorrowStr = useMemo(() => toLocalDateInputValue(1), []);

  const [roomCode, setRoomCode] = useState<RoomCode>(branch.rooms[0]?.code || 'RM-01');
  const [guestName, setGuestName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [checkIn, setCheckIn] = useState(todayStr);
  const [checkOut, setCheckOut] = useState(tomorrowStr);
  const [numberOfRooms, setNumberOfRooms] = useState(1);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [mealPlanId, setMealPlanId] = useState('');
  const [extraQuantities, setExtraQuantities] = useState<Record<ExtraOptionId, number>>({
    extra_bed: 0,
    early_checkin: 0,
    late_checkout: 0,
    pickup_drop: 0,
    bonfire_dinner: 0,
  });
  const [specialRequests, setSpecialRequests] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | ''>('UPI');
  const [errors, setErrors] = useState<FormErrors>({});
  const [step, setStep] = useState<'form' | 'whatsapp'>('form');
  const [submittedPayload, setSubmittedPayload] = useState<BookingSubmissionPayload | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const activeRoom = useMemo(
    () => getRoomByCode(roomCode, branch.rooms),
    [roomCode, branch.rooms]
  );
  const mealOptions = useMemo(() => getMealPlanOptionsForRoom(activeRoom), [activeRoom]);
  const activeMeal = useMemo(
    () => mealOptions.find((m) => m.id === mealPlanId) || mealOptions[0],
    [mealOptions, mealPlanId]
  );

  // Sync modal state whenever a room card opens the popup
  useEffect(() => {
    if (!selectedRoom) return;
    setRoomCode(selectedRoom.code);
    const defaultMeals = getMealPlanOptionsForRoom(selectedRoom);
    setMealPlanId(defaultMeals[0].id);
    setNumberOfRooms(1);
    setAdults(Math.min(2, selectedRoom.maxGuests));
    setChildren(0);
    setExtraQuantities({
      extra_bed: 0,
      early_checkin: 0,
      late_checkout: 0,
      pickup_drop: 0,
      bonfire_dinner: 0,
    });
    setErrors({});
    setStep('form');
    setSubmittedPayload(null);
    setCopiedMessage(false);
  }, [selectedRoom]);

  // Reset meal plan to room default when room category changes inside form
  const handleRoomCategoryChange = (nextCode: RoomCode) => {
    setRoomCode(nextCode);
    const nextRoom = getRoomByCode(nextCode, branch.rooms);
    const nextMeals = getMealPlanOptionsForRoom(nextRoom);
    setMealPlanId(nextMeals[0].id);
    const maxAllowed = nextRoom.maxGuests * numberOfRooms + extraQuantities.extra_bed;
    if (adults + children > maxAllowed) {
      setAdults(Math.min(adults, maxAllowed));
      setChildren(Math.max(0, Math.min(children, maxAllowed - Math.min(adults, maxAllowed))));
    }
  };

  // Sync WhatsApp number if "Same as Mobile" is enabled
  useEffect(() => {
    if (sameAsMobile) {
      setWhatsappNumber(mobileNumber);
    }
  }, [sameAsMobile, mobileNumber]);

  // Lock background scroll and allow Escape key to close
  useEffect(() => {
    if (!selectedRoom) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedRoom, onClose]);

  const nights = useMemo(() => calculateNights(checkIn, checkOut), [checkIn, checkOut]);

  const priceBreakdown = useMemo(
    () =>
      calculatePriceBreakdown({
        room: activeRoom,
        nights: nights > 0 ? nights : 1,
        rooms: numberOfRooms,
        mealExtraPerNightPerRoom: activeMeal.extraPerNightPerRoom,
        extraQuantities,
        extraOptions: branch.extraOptions,
      }),
    [activeRoom, nights, numberOfRooms, activeMeal, extraQuantities, branch.extraOptions]
  );

  const maxGuestCapacity = activeRoom.maxGuests * numberOfRooms + extraQuantities.extra_bed;
  const totalGuests = adults + children;

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};
    const effectiveWa = sameAsMobile ? mobileNumber : whatsappNumber;

    if (guestName.trim().length < 2) {
      nextErrors.guestName = 'Please enter the guest full name (at least 2 characters).';
    }
    if (!/^[+\d\s()-]{8,18}$/.test(mobileNumber.trim())) {
      nextErrors.mobileNumber = 'Please enter a valid 10-digit mobile number.';
    }
    if (!/^[+\d\s()-]{8,18}$/.test(effectiveWa.trim())) {
      nextErrors.whatsappNumber = 'Please enter a valid WhatsApp number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!checkIn || checkIn < todayStr) {
      nextErrors.checkIn = 'Check-in date cannot be in the past.';
    }
    if (!checkOut || nights < 1) {
      nextErrors.checkOut = 'Check-out date must be at least 1 night after check-in.';
    }
    if (adults < 1) {
      nextErrors.guests = 'At least 1 adult guest is required.';
    } else if (totalGuests > maxGuestCapacity) {
      nextErrors.guests = `Total guests (${totalGuests}) exceeds capacity (${maxGuestCapacity}) for ${numberOfRooms} × ${activeRoom.name}. Increase rooms or adjust guest count.`;
    }
    if (paymentMethod !== 'UPI') {
      nextErrors.paymentMethod = 'Please select UPI Payment to continue.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmitBookingRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const effectiveWa = (sameAsMobile ? mobileNumber : whatsappNumber).trim();
    const payload: BookingSubmissionPayload = {
      referenceId: generateEphemeralReferenceId(activeRoom.code, branch.id),
      branchId: branch.id,
      branchLabel: branch.label,
      guestName: guestName.trim(),
      mobileNumber: mobileNumber.trim(),
      whatsappNumber: effectiveWa,
      email: email.trim(),
      checkIn,
      checkOut,
      nights,
      roomCode: activeRoom.code,
      roomName: activeRoom.name,
      numberOfRooms,
      adults,
      children,
      mealPlan: activeMeal.label,
      extraOptions: priceBreakdown.selectedExtras,
      specialRequests: specialRequests.trim(),
      paymentMethod: 'UPI',
      priceBreakdown,
    };

    setSubmittedPayload(payload);
    setStep('whatsapp');
  };

  const handleCopyMessage = async () => {
    if (!submittedPayload) return;
    try {
      await navigator.clipboard.writeText(buildCustomerBookingMessage(submittedPayload));
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2500);
    } catch {
      // Clipboard fallback ignored if blocked by browser permissions
    }
  };

  const whatsappUrl = useMemo(
    () =>
      submittedPayload
        ? buildCustomerWhatsAppUrl(submittedPayload, branch.whatsappNumber)
        : '',
    [submittedPayload, branch.whatsappNumber]
  );

  return (
    <AnimatePresence>
      {selectedRoom && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-stone-950/55 backdrop-blur-xs"
          />

          {/* Modal / Mobile Bottom Sheet Container */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full sm:max-w-2xl bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl border border-stone-200 flex flex-col max-h-[92dvh] overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-stone-300" aria-hidden="true" />
            </div>

            {/* Sticky Modal Header */}
            <div className="px-5 sm:px-7 py-3.5 sm:py-4 border-b border-stone-200 flex items-center justify-between gap-3 shrink-0 bg-white">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-stone-500">
                  <span className="font-mono font-semibold text-teal-800">{activeRoom.code}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">
                    {step === 'form' ? 'Booking Request Form' : 'Final Step — Send via WhatsApp'}
                  </span>
                </div>
                <h2
                  id="booking-modal-title"
                  className="font-display text-lg sm:text-xl font-bold text-stone-900 truncate"
                >
                  {activeRoom.code} – {activeRoom.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close booking popup"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-5 sm:px-7 py-5 space-y-6">
              {step === 'form' ? (
                <form id="booking-request-form" onSubmit={handleSubmitBookingRequest} noValidate className="space-y-6">
                  {/* Section 1: Room Category & Dates */}
                  <section className="space-y-4">
                    <h3 className="font-display text-sm font-semibold text-stone-900 uppercase tracking-wider">
                      Stay & Room Selection
                    </h3>

                    <div>
                      <label htmlFor="room-category" className="block text-xs font-semibold text-stone-700 mb-1.5">
                        Room Category *
                      </label>
                      <select
                        id="room-category"
                        value={roomCode}
                        onChange={(e) => handleRoomCategoryChange(e.target.value as RoomCode)}
                        className="w-full min-h-[46px] px-3.5 rounded-xl border border-stone-300 bg-white text-sm font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                      >
                        {branch.rooms.map((room) => (
                          <option key={room.code} value={room.code}>
                            {room.code} – {room.name} ({formatINR(room.basePrice)}{' '}
                            {room.priceLabelSuffix || '+ Tax / Night'} ·{' '}
                            {room.capacityLabel || `Max ${room.maxGuests} Guests`})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label htmlFor="check-in" className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Check-in Date *
                        </label>
                        <div className="relative">
                          <input
                            id="check-in"
                            type="date"
                            min={todayStr}
                            value={checkIn}
                            onChange={(e) => {
                              const nextIn = e.target.value;
                              setCheckIn(nextIn);
                              if (nextIn && checkOut <= nextIn) {
                                const d = new Date(`${nextIn}T00:00:00`);
                                d.setDate(d.getDate() + 1);
                                const y = d.getFullYear();
                                const m = String(d.getMonth() + 1).padStart(2, '0');
                                const day = String(d.getDate()).padStart(2, '0');
                                setCheckOut(`${y}-${m}-${day}`);
                              }
                            }}
                            className={`w-full min-h-[46px] px-3 rounded-xl border text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                              errors.checkIn ? 'border-red-500' : 'border-stone-300'
                            }`}
                          />
                        </div>
                        {errors.checkIn && <p className="text-xs text-red-600 mt-1">{errors.checkIn}</p>}
                      </div>

                      <div>
                        <label htmlFor="check-out" className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Check-out Date *
                        </label>
                        <input
                          id="check-out"
                          type="date"
                          min={checkIn || todayStr}
                          value={checkOut}
                          onChange={(e) => setCheckOut(e.target.value)}
                          className={`w-full min-h-[46px] px-3 rounded-xl border text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                            errors.checkOut ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.checkOut && <p className="text-xs text-red-600 mt-1">{errors.checkOut}</p>}
                      </div>

                      <div>
                        <span className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Number of Nights
                        </span>
                        <div className="min-h-[46px] px-3.5 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between text-sm font-semibold text-stone-900 tabular-nums">
                          <span className="flex items-center gap-1.5 text-stone-600 font-medium">
                            <Calendar className="w-4 h-4 text-teal-800" aria-hidden="true" />
                            Nights
                          </span>
                          <span>{nights > 0 ? `${nights} Night${nights > 1 ? 's' : ''}` : '—'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Rooms, Adults & Children Steppers */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="border border-stone-200 rounded-xl p-3 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-stone-800">Rooms</div>
                          <div className="text-[11px] text-stone-500">Max {activeRoom.maxGuests}/room</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setNumberOfRooms((n) => Math.max(1, n - 1))}
                            aria-label="Decrease rooms"
                            className="w-9 h-9 rounded-lg border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold tabular-nums">
                            {numberOfRooms}
                          </span>
                          <button
                            type="button"
                            onClick={() => setNumberOfRooms((n) => Math.min(10, n + 1))}
                            aria-label="Increase rooms"
                            className="w-9 h-9 rounded-lg border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="border border-stone-200 rounded-xl p-3 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-stone-800">Adults</div>
                          <div className="text-[11px] text-stone-500">Age 13+</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAdults((a) => Math.max(1, a - 1))}
                            aria-label="Decrease adults"
                            className="w-9 h-9 rounded-lg border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold tabular-nums">{adults}</span>
                          <button
                            type="button"
                            onClick={() => setAdults((a) => Math.min(maxGuestCapacity, a + 1))}
                            aria-label="Increase adults"
                            className="w-9 h-9 rounded-lg border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="border border-stone-200 rounded-xl p-3 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-stone-800">Children</div>
                          <div className="text-[11px] text-stone-500">Age 0–12</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setChildren((c) => Math.max(0, c - 1))}
                            aria-label="Decrease children"
                            className="w-9 h-9 rounded-lg border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold tabular-nums">
                            {children}
                          </span>
                          <button
                            type="button"
                            onClick={() => setChildren((c) => Math.min(maxGuestCapacity, c + 1))}
                            aria-label="Increase children"
                            className="w-9 h-9 rounded-lg border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-stone-600 px-1">
                      <span className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-teal-800" aria-hidden="true" />
                        Occupancy: <strong className="tabular-nums">{totalGuests}</strong> of{' '}
                        <strong className="tabular-nums">{maxGuestCapacity}</strong> max guests
                      </span>
                      {nights >= 3 && (
                        <span className="font-semibold text-teal-800">10% Long-Stay Discount Active</span>
                      )}
                    </div>
                    {errors.guests && <p className="text-xs text-red-600">{errors.guests}</p>}

                    {/* Meal Plan Selector */}
                    <div>
                      <label htmlFor="meal-plan" className="block text-xs font-semibold text-stone-700 mb-1.5">
                        Selected Meal Plan *
                      </label>
                      <select
                        id="meal-plan"
                        value={activeMeal.id}
                        onChange={(e) => setMealPlanId(e.target.value)}
                        className="w-full min-h-[46px] px-3.5 rounded-xl border border-stone-300 bg-white text-sm font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        {mealOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11.5px] text-stone-500 mt-1">{activeMeal.description}</p>
                    </div>

                    {/* Extra Options (Available for All 6 Room Categories) */}
                    <div className="pt-2 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-700">
                          Extra Options (Optional)
                        </span>
                        <span className="text-[11px] text-stone-500">
                          Available for {activeRoom.code}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {branch.extraOptions.map((opt) => {
                          const qty = extraQuantities[opt.id] || 0;
                          if (opt.id === 'extra_bed') {
                            return (
                              <div
                                key={opt.id}
                                className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition ${
                                  qty > 0
                                    ? 'border-teal-800 bg-teal-50/40'
                                    : 'border-stone-200 bg-white'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-semibold text-stone-900">
                                      {opt.label}
                                    </span>
                                    <span className="text-[11px] font-semibold text-teal-800 tabular-nums">
                                      {opt.unitLabel}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                                    {opt.description}
                                  </p>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExtraQuantities((prev) => {
                                        const nextBed = Math.max(0, prev.extra_bed - 1);
                                        return { ...prev, extra_bed: nextBed };
                                      })
                                    }
                                    aria-label="Decrease extra bed"
                                    className="w-9 h-9 rounded-lg border border-stone-300 bg-white flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="w-5 text-center text-sm font-semibold tabular-nums">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExtraQuantities((prev) => ({
                                        ...prev,
                                        extra_bed: Math.min(
                                          numberOfRooms * branch.extraBedMaxPerRoom,
                                          prev.extra_bed + 1
                                        ),
                                      }))
                                    }
                                    aria-label="Increase extra bed"
                                    className="w-9 h-9 rounded-lg border border-stone-300 bg-white flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          const checked = qty > 0;
                          return (
                            <label
                              key={opt.id}
                              className={`rounded-xl border p-3 flex items-start gap-3 cursor-pointer transition ${
                                checked
                                  ? 'border-teal-800 bg-teal-50/40'
                                  : 'border-stone-200 bg-white hover:border-stone-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setExtraQuantities((prev) => ({
                                    ...prev,
                                    [opt.id]: e.target.checked ? 1 : 0,
                                  }))
                                }
                                className="mt-0.5 rounded border-stone-300 text-teal-800 focus:ring-teal-700"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-stone-900">
                                    {opt.label}
                                  </span>
                                  <span className="text-[11px] font-semibold text-teal-800 tabular-nums shrink-0">
                                    {opt.unitLabel}
                                  </span>
                                </div>
                                <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                                  {opt.description}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Guest Contact Details */}
                  <section className="space-y-4 pt-4 border-t border-stone-200">
                    <h3 className="font-display text-sm font-semibold text-stone-900 uppercase tracking-wider">
                      Guest Details
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="sm:col-span-2">
                        <label htmlFor="guest-name" className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Full Name *
                        </label>
                        <input
                          id="guest-name"
                          type="text"
                          placeholder="e.g. Aarav Sharma"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                            errors.guestName ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.guestName && <p className="text-xs text-red-600 mt-1">{errors.guestName}</p>}
                      </div>

                      <div>
                        <label htmlFor="mobile-number" className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Mobile Number *
                        </label>
                        <input
                          id="mobile-number"
                          type="tel"
                          placeholder="+91 98XXXXXXXX"
                          value={mobileNumber}
                          onChange={(e) => setMobileNumber(e.target.value)}
                          className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                            errors.mobileNumber ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.mobileNumber && (
                          <p className="text-xs text-red-600 mt-1">{errors.mobileNumber}</p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="whatsapp-number" className="text-xs font-semibold text-stone-700">
                            WhatsApp Number *
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-[11.5px] text-teal-800 font-medium cursor-pointer">
                            <input
                              type="checkbox"
                              checked={sameAsMobile}
                              onChange={(e) => setSameAsMobile(e.target.checked)}
                              className="rounded border-stone-300 text-teal-800 focus:ring-teal-700"
                            />
                            Same as mobile
                          </label>
                        </div>
                        <input
                          id="whatsapp-number"
                          type="tel"
                          placeholder="+91 98XXXXXXXX"
                          disabled={sameAsMobile}
                          value={sameAsMobile ? mobileNumber : whatsappNumber}
                          onChange={(e) => setWhatsappNumber(e.target.value)}
                          className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700 disabled:bg-stone-50 disabled:text-stone-500 ${
                            errors.whatsappNumber ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.whatsappNumber && (
                          <p className="text-xs text-red-600 mt-1">{errors.whatsappNumber}</p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="email-address" className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Email Address *
                        </label>
                        <input
                          id="email-address"
                          type="email"
                          placeholder="name@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                            errors.email ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                      </div>

                      <div className="sm:col-span-2">
                        <label htmlFor="special-requests" className="block text-xs font-semibold text-stone-700 mb-1.5">
                          Special Requests (Optional)
                        </label>
                        <textarea
                          id="special-requests"
                          rows={2}
                          maxLength={400}
                          placeholder="Early check-in preference, dietary notes, extra pillow, etc."
                          value={specialRequests}
                          onChange={(e) => setSpecialRequests(e.target.value)}
                          className="w-full p-3.5 rounded-xl border border-stone-300 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700 resize-none"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Complete Booking Price Summary */}
                  <section className="pt-4 border-t border-stone-200">
                    <h3 className="font-display text-sm font-semibold text-stone-900 uppercase tracking-wider mb-3">
                      Booking Summary & Price Breakdown
                    </h3>
                    <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-2.5 text-sm">
                      <div className="flex justify-between gap-2 text-stone-600">
                        <span>Selected Room</span>
                        <span className="font-semibold text-stone-900 text-right">
                          {activeRoom.code} – {activeRoom.name}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 text-stone-600">
                        <span>Room Price × Nights × Rooms</span>
                        <span className="tabular-nums font-medium text-stone-900">
                          {formatINR(priceBreakdown.roomRate)} × {priceBreakdown.nights} × {priceBreakdown.rooms} ={' '}
                          {formatINR(priceBreakdown.roomTotal)}
                        </span>
                      </div>
                      {priceBreakdown.mealUpgradeTotal > 0 && (
                        <div className="flex justify-between gap-2 text-stone-600">
                          <span>Meal Plan Upgrade</span>
                          <span className="tabular-nums font-medium text-stone-900">
                            {formatINR(priceBreakdown.mealUpgradeTotal)}
                          </span>
                        </div>
                      )}
                      {priceBreakdown.selectedExtras.map((extra) => (
                        <div key={extra.id} className="flex justify-between gap-2 text-stone-600">
                          <span>
                            {extra.label}
                            {extra.quantity > 1 ? ` × ${extra.quantity}` : ''}
                          </span>
                          <span className="tabular-nums font-medium text-stone-900">
                            {formatINR(extra.totalAmount)}
                          </span>
                        </div>
                      ))}
                      {priceBreakdown.discountAmount > 0 && (
                        <div className="flex justify-between gap-2 text-teal-800 font-medium">
                          <span>{priceBreakdown.discountLabel}</span>
                          <span className="tabular-nums">-{formatINR(priceBreakdown.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2 text-stone-600">
                        <span>{priceBreakdown.taxLabel}</span>
                        <span className="tabular-nums font-medium text-stone-900">
                          {formatINR(priceBreakdown.taxAmount)}
                        </span>
                      </div>
                      <div className="pt-2.5 border-t border-stone-200 flex items-baseline justify-between gap-2">
                        <span className="font-display font-bold text-stone-900 text-base">
                          Final Total Payable Amount
                        </span>
                        <span className="font-display font-bold text-teal-900 text-xl tabular-nums">
                          {formatINR(priceBreakdown.finalTotal)}
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* Section 4: Payment Method Selection */}
                  <section className="pt-4 border-t border-stone-200 space-y-3">
                    <h3 className="font-display text-sm font-semibold text-stone-900 uppercase tracking-wider">
                      Payment Method
                    </h3>

                    <label
                      className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${
                        paymentMethod === 'UPI'
                          ? 'border-teal-800 bg-teal-50/40'
                          : 'border-stone-300 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="UPI"
                        checked={paymentMethod === 'UPI'}
                        onChange={() => setPaymentMethod('UPI')}
                        className="mt-1 text-teal-800 focus:ring-teal-700"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 font-semibold text-sm text-stone-900">
                          <Smartphone className="w-4 h-4 text-teal-800" aria-hidden="true" />
                          <span>UPI Payment</span>
                        </div>
                        <UpiAppsGrid />
                      </div>
                    </label>
                    {errors.paymentMethod && (
                      <p className="text-xs text-red-600">{errors.paymentMethod}</p>
                    )}

                    {/* Important Booking Warning */}
                    <div
                      role="alert"
                      className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 flex items-start gap-2.5 text-amber-950"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-xs font-medium leading-relaxed">{BOOKING_WARNING_TEXT}</p>
                    </div>
                  </section>
                </form>
              ) : (
                /* Step 2: Final Warning & Click-to-Chat WhatsApp Submission */
                submittedPayload && (
                  <div className="space-y-5">
                    <div
                      role="alert"
                      className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-amber-950"
                    >
                      <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-1">
                        <div className="text-xs font-bold uppercase tracking-wider text-amber-900">
                          Final Booking Notice
                        </div>
                        <p className="text-sm font-semibold leading-relaxed">{BOOKING_WARNING_TEXT}</p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
                        <span className="text-xs font-medium text-stone-500">Request Summary</span>
                        <span className="font-mono text-xs font-semibold text-teal-800">
                          {submittedPayload.referenceId}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                        <div>
                          <span className="text-stone-500 block">Guest Name</span>
                          <span className="font-semibold text-stone-900">{submittedPayload.guestName}</span>
                        </div>
                        <div>
                          <span className="text-stone-500 block">Room Category</span>
                          <span className="font-semibold text-stone-900">
                            {submittedPayload.roomCode} – {submittedPayload.roomName}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 block">Check-in / Check-out</span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {submittedPayload.checkIn} → {submittedPayload.checkOut} ({submittedPayload.nights}N)
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 block">Rooms & Guests</span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {submittedPayload.numberOfRooms} Room(s) · {submittedPayload.adults}A,{' '}
                            {submittedPayload.children}C
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 block">Meal Plan</span>
                          <span className="font-semibold text-stone-900">{submittedPayload.mealPlan}</span>
                        </div>
                        <div>
                          <span className="text-stone-500 block">Total Payable (incl. Taxes)</span>
                          <span className="font-bold text-teal-900 text-sm tabular-nums">
                            {formatINR(submittedPayload.priceBreakdown.finalTotal)}
                          </span>
                        </div>
                        {submittedPayload.extraOptions.length > 0 && (
                          <div className="col-span-2">
                            <span className="text-stone-500 block">Selected Extra Options</span>
                            <span className="font-semibold text-stone-900">
                              {submittedPayload.extraOptions
                                .map((e) => `${e.label}${e.quantity > 1 ? ` × ${e.quantity}` : ''}`)
                                .join(' · ')}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-stone-200 p-4 space-y-2.5 text-xs text-stone-600">
                      <div className="font-semibold text-stone-900 text-sm flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-teal-800" aria-hidden="true" />
                        <span>Next Steps via WhatsApp ({branch.whatsappDisplay})</span>
                      </div>
                      <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                        <li>Click the button below to open WhatsApp with your complete booking details pre-filled.</li>
                        <li>Press <strong>SEND</strong> in WhatsApp to deliver your request.</li>
                        <li>Reservation verifies availability and sends its official UPI ID / QR code.</li>
                        <li>After advance payment verification, you receive your official booking confirmation slip.</li>
                      </ol>
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Sticky Modal Footer */}
            <div className="px-5 sm:px-7 py-4 border-t border-stone-200 bg-white shrink-0">
              {step === 'form' ? (
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-stone-500">Total Payable</div>
                    <div className="font-display text-lg sm:text-xl font-bold text-stone-900 tabular-nums">
                      {formatINR(priceBreakdown.finalTotal)}
                    </div>
                  </div>
                  <button
                    type="submit"
                    form="booking-request-form"
                    className="min-h-[48px] px-5 sm:px-7 rounded-2xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white font-semibold text-sm tracking-wide shadow-sm transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                  >
                    SUBMIT BOOKING REQUEST
                  </button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="min-h-[46px] px-4 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="min-h-[46px] px-4 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedMessage ? (
                      <>
                        <Check className="w-4 h-4 text-teal-800" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy Details
                      </>
                    )}
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[48px] px-5 rounded-2xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white font-semibold text-sm tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap"
                  >
                    <span>CONTINUE TO WHATSAPP</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
