import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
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
  });
  const [specialRequests, setSpecialRequests] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | ''>('UPI');
  const [errors, setErrors] = useState<FormErrors>({});
  const [step, setStep] = useState<'form' | 'whatsapp'>('form');
  const [submittedPayload, setSubmittedPayload] = useState<BookingSubmissionPayload | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'room' | 'meal' | null>(null);

  const selectorGroupRef = useRef<HTMLDivElement>(null);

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
    });
    setErrors({});
    setStep('form');
    setSubmittedPayload(null);
    setCopiedMessage(false);
    setOpenDropdown(null);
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
    setOpenDropdown(null);
  };

  // Sync WhatsApp number if "Same as Mobile" is enabled
  useEffect(() => {
    if (sameAsMobile) {
      setWhatsappNumber(mobileNumber);
    }
  }, [sameAsMobile, mobileNumber]);

  // Close custom dropdown when clicking outside
  useEffect(() => {
    if (!openDropdown) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (selectorGroupRef.current?.contains(target)) return;
      setOpenDropdown(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [openDropdown]);

  // Lock background scroll and allow Escape key to close dropdown or modal
  useEffect(() => {
    if (!selectedRoom) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openDropdown) {
          setOpenDropdown(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedRoom, onClose, openDropdown]);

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
            <div className="px-4 sm:px-7 py-3 sm:py-4 border-b border-stone-200 shrink-0 bg-white space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-stone-600 min-w-0">
                  <span className="font-mono font-semibold text-[#0F5C4D]">{activeRoom.code}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">
                    {step === 'form' ? 'Booking Request Form' : 'Final Step — Send via WhatsApp'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close booking popup"
                  className="w-8 h-8 sm:w-9 sm:h-9 -mr-1 rounded-full flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <h2
                  id="booking-modal-title"
                  className="font-display text-base sm:text-xl font-bold text-stone-900 truncate min-w-0"
                >
                  {activeRoom.code} – {activeRoom.name}
                </h2>

                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-red-600 shrink-0 animate-pulse">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-85" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600" />
                  </span>
                  <span>Live Room Reservation</span>
                </span>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-4 sm:px-6 py-3.5 sm:py-4 space-y-4">
              {step === 'form' ? (
                <form id="booking-request-form" onSubmit={handleSubmitBookingRequest} noValidate className="space-y-4">
                  {/* Section 1: Room Category & Dates */}
                  <section className="space-y-2.5 sm:space-y-3">
                    <h3 className="font-display text-[11px] font-bold text-[#0F5C4D] uppercase tracking-wider">
                      Stay & Room Selection
                    </h3>

                    {/* Compact 2-Column Room Category & Meal Plan */}
                    <div ref={selectorGroupRef} className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="room-category" className="block text-[11px] font-semibold text-stone-800 mb-1">
                            Room Category *
                          </label>
                          <button
                            id="room-category"
                            type="button"
                            aria-haspopup="listbox"
                            aria-expanded={openDropdown === 'room'}
                            onClick={() => setOpenDropdown((prev) => (prev === 'room' ? null : 'room'))}
                            className={`w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border bg-white text-left flex items-center justify-between gap-1.5 transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                              openDropdown === 'room' ? 'border-teal-800 ring-2 ring-teal-700/20' : 'border-stone-300'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-stone-900 truncate">
                                {activeRoom.code} · {activeRoom.name}
                              </div>
                              <div className="text-[10px] font-medium text-[#0F5C4D] tabular-nums truncate">
                                {formatINR(activeRoom.basePrice)} {activeRoom.priceLabelSuffix || '+ Tax'}
                              </div>
                            </div>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-stone-600 shrink-0 transition-transform duration-150 ${
                                openDropdown === 'room' ? 'rotate-180 text-[#0F5C4D]' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        <div>
                          <label htmlFor="meal-plan" className="block text-[11px] font-semibold text-stone-800 mb-1">
                            Meal Plan *
                          </label>
                          <button
                            id="meal-plan"
                            type="button"
                            aria-haspopup="listbox"
                            aria-expanded={openDropdown === 'meal'}
                            onClick={() => setOpenDropdown((prev) => (prev === 'meal' ? null : 'meal'))}
                            className={`w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border bg-white text-left flex items-center justify-between gap-1.5 transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                              openDropdown === 'meal' ? 'border-teal-800 ring-2 ring-teal-700/20' : 'border-stone-300'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-stone-900 truncate">
                                {activeMeal.label}
                              </div>
                              <div className="text-[10px] text-stone-600 truncate">
                                {activeMeal.description}
                              </div>
                            </div>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-stone-600 shrink-0 transition-transform duration-150 ${
                                openDropdown === 'meal' ? 'rotate-180 text-[#0F5C4D]' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>

                      {openDropdown === 'room' && (
                        <div
                          role="listbox"
                          aria-label="Room Category"
                          className="rounded-2xl border border-stone-200 bg-stone-50/80 p-1.5 space-y-1 max-h-56 overflow-y-auto shadow-inner"
                        >
                          {branch.rooms.map((room) => {
                            const isSelected = room.code === activeRoom.code;
                            return (
                              <button
                                key={room.code}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => handleRoomCategoryChange(room.code)}
                                className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2.5 transition cursor-pointer ${
                                  isSelected
                                    ? 'bg-white border border-teal-800/40 shadow-2xs'
                                    : 'hover:bg-white/80 border border-transparent'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-stone-900 truncate">
                                    {room.code} – {room.name}
                                  </div>
                                  <div className="text-[10.5px] text-stone-600 tabular-nums truncate">
                                    {formatINR(room.basePrice)} {room.priceLabelSuffix || '+ Tax / Night'} ·{' '}
                                    {room.capacityLabel || `Max ${room.maxGuests} Guests`}
                                  </div>
                                </div>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-[#0F5C4D] shrink-0" aria-hidden="true" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {openDropdown === 'meal' && (
                        <div
                          role="listbox"
                          aria-label="Selected Meal Plan"
                          className="rounded-2xl border border-stone-200 bg-stone-50/80 p-1.5 space-y-1 max-h-52 overflow-y-auto shadow-inner"
                        >
                          {mealOptions.map((option) => {
                            const isSelected = option.id === activeMeal.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                  setMealPlanId(option.id);
                                  setOpenDropdown(null);
                                }}
                                className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2.5 transition cursor-pointer ${
                                  isSelected
                                    ? 'bg-white border border-teal-800/40 shadow-2xs'
                                    : 'hover:bg-white/80 border border-transparent'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-stone-900 truncate">
                                    {option.label}
                                  </div>
                                  <div className="text-[10.5px] text-stone-600 leading-snug">
                                    {option.description}
                                  </div>
                                </div>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-[#0F5C4D] shrink-0" aria-hidden="true" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Compact 2-Column Check-in & Check-out Dates */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="check-in" className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Check-in Date *
                        </label>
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
                          className={`w-full min-h-[38px] sm:min-h-[42px] px-2.5 rounded-xl border text-xs sm:text-[13px] font-medium text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                            errors.checkIn ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.checkIn && <p className="text-[10.5px] text-red-600 mt-0.5">{errors.checkIn}</p>}
                      </div>

                      <div>
                        <label htmlFor="check-out" className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Check-out Date *
                        </label>
                        <input
                          id="check-out"
                          type="date"
                          min={checkIn || todayStr}
                          value={checkOut}
                          onChange={(e) => setCheckOut(e.target.value)}
                          className={`w-full min-h-[38px] sm:min-h-[42px] px-2.5 rounded-xl border text-xs sm:text-[13px] font-medium text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                            errors.checkOut ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.checkOut && <p className="text-[10.5px] text-red-600 mt-0.5">{errors.checkOut}</p>}
                      </div>
                    </div>

                    {/* Compact 2-Column Nights, Rooms, Adults & Children */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="min-h-[40px] border border-stone-200 bg-stone-50 rounded-xl px-2.5 py-1.5 flex items-center justify-between">
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-stone-700">
                          <Calendar className="w-3.5 h-3.5 text-[#0F5C4D]" aria-hidden="true" />
                          Nights
                        </span>
                        <span className="text-xs font-bold text-[#0F5C4D] tabular-nums">
                          {nights > 0 ? `${nights} Night${nights > 1 ? 's' : ''}` : '—'}
                        </span>
                      </div>

                      <div className="min-h-[40px] border border-stone-200 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-stone-800 leading-tight">Rooms</div>
                          <div className="text-[9.5px] text-stone-600 leading-tight">Max {activeRoom.maxGuests}/rm</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setNumberOfRooms((n) => Math.max(1, n - 1))}
                            aria-label="Decrease rooms"
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-4 text-center text-xs font-semibold text-stone-900 tabular-nums">
                            {numberOfRooms}
                          </span>
                          <button
                            type="button"
                            onClick={() => setNumberOfRooms((n) => Math.min(10, n + 1))}
                            aria-label="Increase rooms"
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="min-h-[40px] border border-stone-200 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-stone-800 leading-tight">Adults</div>
                          <div className="text-[9.5px] text-stone-600 leading-tight">13+ yrs</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setAdults((a) => Math.max(1, a - 1))}
                            aria-label="Decrease adults"
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-4 text-center text-xs font-semibold text-stone-900 tabular-nums">{adults}</span>
                          <button
                            type="button"
                            onClick={() => setAdults((a) => Math.min(maxGuestCapacity, a + 1))}
                            aria-label="Increase adults"
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="min-h-[40px] border border-stone-200 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-1">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-stone-800 leading-tight">Children</div>
                          <div className="text-[9.5px] text-stone-600 leading-tight">0–12 yrs</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setChildren((c) => Math.max(0, c - 1))}
                            aria-label="Decrease children"
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-4 text-center text-xs font-semibold text-stone-900 tabular-nums">
                            {children}
                          </span>
                          <button
                            type="button"
                            onClick={() => setChildren((c) => Math.min(maxGuestCapacity, c + 1))}
                            aria-label="Increase children"
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md border border-stone-300 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-700 px-0.5">
                      <span className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#0F5C4D]" aria-hidden="true" />
                        Occupancy: <strong className="tabular-nums text-[#0F5C4D]">{totalGuests}</strong> of{' '}
                        <strong className="tabular-nums text-stone-900">{maxGuestCapacity}</strong> max guests
                      </span>
                      {nights >= 3 && (
                        <span className="font-semibold text-[#0F5C4D]">10% Long-Stay Discount Active</span>
                      )}
                    </div>
                    {errors.guests && <p className="text-[11px] text-red-600">{errors.guests}</p>}

                    {/* Extra Bed Option */}
                    <div className="pt-0.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-stone-800">
                          Extra Options (Optional)
                        </span>
                        <span className="text-[10.5px] font-medium text-[#0F5C4D]">
                          Available for {activeRoom.code}
                        </span>
                      </div>

                      {branch.extraOptions.map((opt) => {
                        const qty = extraQuantities[opt.id] || 0;
                        return (
                          <div
                            key={opt.id}
                            className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2.5 transition ${
                              qty > 0
                                ? 'border-teal-800 bg-teal-50/40'
                                : 'border-stone-200 bg-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[11.5px] sm:text-xs font-semibold text-stone-900">
                                  {opt.label}
                                </span>
                                <span className="text-[10.5px] font-semibold text-[#0F5C4D] tabular-nums">
                                  {opt.unitLabel}
                                </span>
                              </div>
                              <p className="text-[10.5px] text-stone-600 leading-snug">
                                {opt.description}
                              </p>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setExtraQuantities((prev) => {
                                    const nextBed = Math.max(0, prev.extra_bed - 1);
                                    return { ...prev, extra_bed: nextBed };
                                  })
                                }
                                aria-label="Decrease extra bed"
                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-stone-300 bg-white flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-4 text-center text-xs font-semibold tabular-nums">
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
                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-stone-300 bg-white flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Section 2: Guest Contact Details (Compact 2-Column Grid) */}
                  <section className="space-y-2.5 pt-3 border-t border-stone-200">
                    <h3 className="font-display text-[11px] font-bold text-[#0F5C4D] uppercase tracking-wider">
                      Guest Details
                    </h3>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="guest-name" className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Full Name *
                        </label>
                        <input
                          id="guest-name"
                          type="text"
                          placeholder="e.g. Aarav Sharma"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          className={`w-full min-h-[38px] sm:min-h-[42px] px-2.5 rounded-xl border text-xs sm:text-[13px] font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                            errors.guestName ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.guestName && <p className="text-[10.5px] text-red-600 mt-0.5">{errors.guestName}</p>}
                      </div>

                      <div>
                        <label htmlFor="email-address" className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Email Address *
                        </label>
                        <input
                          id="email-address"
                          type="email"
                          placeholder="name@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={`w-full min-h-[38px] sm:min-h-[42px] px-2.5 rounded-xl border text-xs sm:text-[13px] font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                            errors.email ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.email && <p className="text-[10.5px] text-red-600 mt-0.5">{errors.email}</p>}
                      </div>

                      <div>
                        <label htmlFor="mobile-number" className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Mobile Number *
                        </label>
                        <input
                          id="mobile-number"
                          type="tel"
                          placeholder="+91 98XXXXXXXX"
                          value={mobileNumber}
                          onChange={(e) => setMobileNumber(e.target.value)}
                          className={`w-full min-h-[38px] sm:min-h-[42px] px-2.5 rounded-xl border text-xs sm:text-[13px] font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                            errors.mobileNumber ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.mobileNumber && (
                          <p className="text-[10.5px] text-red-600 mt-0.5">{errors.mobileNumber}</p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <label htmlFor="whatsapp-number" className="text-[11px] font-semibold text-stone-800 truncate">
                            WhatsApp *
                          </label>
                          <label className="inline-flex items-center gap-1 text-[10px] text-[#0F5C4D] font-semibold cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={sameAsMobile}
                              onChange={(e) => setSameAsMobile(e.target.checked)}
                              className="w-3 h-3 rounded border-stone-300 text-teal-800 focus:ring-teal-700"
                            />
                            Same
                          </label>
                        </div>
                        <input
                          id="whatsapp-number"
                          type="tel"
                          placeholder="+91 98XXXXXXXX"
                          disabled={sameAsMobile}
                          value={sameAsMobile ? mobileNumber : whatsappNumber}
                          onChange={(e) => setWhatsappNumber(e.target.value)}
                          className={`w-full min-h-[38px] sm:min-h-[42px] px-2.5 rounded-xl border text-xs sm:text-[13px] font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700 disabled:bg-stone-50 disabled:text-stone-600 ${
                            errors.whatsappNumber ? 'border-red-500' : 'border-stone-300'
                          }`}
                        />
                        {errors.whatsappNumber && (
                          <p className="text-[10.5px] text-red-600 mt-0.5">{errors.whatsappNumber}</p>
                        )}
                      </div>

                      <div className="col-span-2">
                        <label htmlFor="special-requests" className="block text-[11px] font-semibold text-stone-800 mb-1">
                          Special Requests (Optional)
                        </label>
                        <input
                          id="special-requests"
                          type="text"
                          maxLength={400}
                          placeholder="Early check-in preference, dietary notes, extra pillow, etc."
                          value={specialRequests}
                          onChange={(e) => setSpecialRequests(e.target.value)}
                          className="w-full min-h-[38px] sm:min-h-[42px] px-2.5 rounded-xl border border-stone-300 text-xs sm:text-[13px] font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-700"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Complete Booking Price Summary */}
                  <section className="pt-3 border-t border-stone-200">
                    <h3 className="font-display text-[11px] font-bold text-[#0F5C4D] uppercase tracking-wider mb-2">
                      Booking Summary & Price Breakdown
                    </h3>
                    <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3 sm:p-3.5 space-y-1.5 text-[11.5px] sm:text-xs">
                      <div className="flex justify-between gap-2 text-stone-700">
                        <span>Selected Room</span>
                        <span className="font-semibold text-stone-900 text-right">
                          {activeRoom.code} – {activeRoom.name}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 text-stone-700">
                        <span>Room Price × Nights × Rooms</span>
                        <span className="tabular-nums font-semibold text-stone-900 text-right">
                          {formatINR(priceBreakdown.roomRate)} × {priceBreakdown.nights} × {priceBreakdown.rooms} ={' '}
                          {formatINR(priceBreakdown.roomTotal)}
                        </span>
                      </div>
                      {priceBreakdown.mealUpgradeTotal > 0 && (
                        <div className="flex justify-between gap-2 text-stone-700">
                          <span>Meal Plan Upgrade</span>
                          <span className="tabular-nums font-semibold text-stone-900">
                            {formatINR(priceBreakdown.mealUpgradeTotal)}
                          </span>
                        </div>
                      )}
                      {priceBreakdown.selectedExtras.map((extra) => (
                        <div key={extra.id} className="flex justify-between gap-2 text-stone-700">
                          <span>
                            {extra.label}
                            {extra.quantity > 1 ? ` × ${extra.quantity}` : ''}
                          </span>
                          <span className="tabular-nums font-semibold text-stone-900">
                            {formatINR(extra.totalAmount)}
                          </span>
                        </div>
                      ))}
                      {priceBreakdown.discountAmount > 0 && (
                        <div className="flex justify-between gap-2 text-[#0F5C4D] font-semibold">
                          <span>{priceBreakdown.discountLabel}</span>
                          <span className="tabular-nums">-{formatINR(priceBreakdown.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2 text-stone-700">
                        <span>{priceBreakdown.taxLabel}</span>
                        <span className="tabular-nums font-semibold text-stone-900">
                          {formatINR(priceBreakdown.taxAmount)}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-stone-200 flex items-baseline justify-between gap-2">
                        <span className="font-display font-bold text-stone-900 text-xs sm:text-sm">
                          Final Total Payable Amount
                        </span>
                        <span className="font-display font-bold text-[#0F5C4D] text-base sm:text-lg tabular-nums">
                          {formatINR(priceBreakdown.finalTotal)}
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* Section 4: Payment Method Selection */}
                  <section className="pt-3 border-t border-stone-200 space-y-2.5">
                    <h3 className="font-display text-[11px] font-bold text-[#0F5C4D] uppercase tracking-wider">
                      Payment Method
                    </h3>

                    <label
                      className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer transition ${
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
                        className="mt-0.5 text-teal-800 focus:ring-teal-700"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-1.5 font-semibold text-xs sm:text-[13px] text-stone-900">
                          <Smartphone className="w-3.5 h-3.5 text-[#0F5C4D]" aria-hidden="true" />
                          <span>UPI Payment</span>
                        </div>
                        <UpiAppsGrid />
                      </div>
                    </label>
                    {errors.paymentMethod && (
                      <p className="text-[11px] text-red-600">{errors.paymentMethod}</p>
                    )}

                    {/* Important Booking Notice */}
                    <div
                      role="alert"
                      className="rounded-2xl border border-amber-200/90 border-l-[3.5px] border-l-amber-500 bg-gradient-to-br from-amber-50/90 via-amber-50/50 to-white p-3 shadow-2xs"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-amber-100/90 border border-amber-200/80 flex items-center justify-center shrink-0 mt-0.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <div className="font-display text-[11.5px] font-bold text-amber-950 tracking-tight">
                            Important Booking Notice
                          </div>
                          <p className="text-[11px] font-medium text-amber-900/90 leading-relaxed">
                            {BOOKING_WARNING_TEXT}
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>
                </form>
              ) : (
                /* Step 2: Final Notice & Click-to-Chat WhatsApp Submission */
                submittedPayload && (
                  <div className="space-y-5">
                    <div
                      role="alert"
                      className="rounded-2xl border border-amber-200/90 border-l-[3.5px] border-l-amber-500 bg-gradient-to-br from-amber-50/90 via-amber-50/50 to-white p-4 shadow-2xs"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-xl bg-amber-100/90 border border-amber-200/80 flex items-center justify-center shrink-0 mt-0.5">
                          <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden="true" />
                        </div>
                        <div className="space-y-1 min-w-0">
                          <div className="font-display text-xs font-bold text-amber-950 tracking-tight">
                            Important Booking Notice
                          </div>
                          <p className="text-[13px] font-medium text-amber-900/90 leading-relaxed">
                            {BOOKING_WARNING_TEXT}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
                        <span className="text-xs font-semibold text-[#0F5C4D]">Request Summary</span>
                        <span className="font-mono text-xs font-semibold text-[#0F5C4D]">
                          {submittedPayload.referenceId}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                        <div>
                          <span className="text-stone-600 block">Guest Name</span>
                          <span className="font-semibold text-stone-900">{submittedPayload.guestName}</span>
                        </div>
                        <div>
                          <span className="text-stone-600 block">Room Category</span>
                          <span className="font-semibold text-stone-900">
                            {submittedPayload.roomCode} – {submittedPayload.roomName}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-600 block">Check-in / Check-out</span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {submittedPayload.checkIn} → {submittedPayload.checkOut} ({submittedPayload.nights}N)
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-600 block">Rooms & Guests</span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {submittedPayload.numberOfRooms} Room(s) · {submittedPayload.adults}A,{' '}
                            {submittedPayload.children}C
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-600 block">Meal Plan</span>
                          <span className="font-semibold text-stone-900">{submittedPayload.mealPlan}</span>
                        </div>
                        <div>
                          <span className="text-stone-600 block">Total Payable (incl. Taxes)</span>
                          <span className="font-bold text-[#0F5C4D] text-sm tabular-nums">
                            {formatINR(submittedPayload.priceBreakdown.finalTotal)}
                          </span>
                        </div>
                        {submittedPayload.extraOptions.length > 0 && (
                          <div className="col-span-2">
                            <span className="text-stone-600 block">Selected Extra Options</span>
                            <span className="font-semibold text-stone-900">
                              {submittedPayload.extraOptions
                                .map((e) => `${e.label}${e.quantity > 1 ? ` × ${e.quantity}` : ''}`)
                                .join(' · ')}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-stone-200 p-4 space-y-2.5 text-xs text-stone-700">
                      <div className="font-semibold text-stone-900 text-sm flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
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
            <div className="px-4 sm:px-7 py-3 sm:py-4 border-t border-stone-200 bg-white shrink-0">
              {step === 'form' ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10.5px] sm:text-[11px] font-medium text-stone-600">Total Payable</div>
                    <div className="font-display text-base sm:text-xl font-bold text-[#0F5C4D] tabular-nums">
                      {formatINR(priceBreakdown.finalTotal)}
                    </div>
                  </div>
                  <button
                    type="submit"
                    form="booking-request-form"
                    className="min-h-[44px] sm:min-h-[48px] px-4 sm:px-6 rounded-xl sm:rounded-2xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white font-semibold text-xs sm:text-sm tracking-wide shadow-sm transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                  >
                    Submit Booking Request
                  </button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
                  <div className="grid grid-cols-2 sm:flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStep('form')}
                      className="min-h-[42px] sm:min-h-[46px] px-3.5 sm:px-4 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyMessage}
                      className="min-h-[42px] sm:min-h-[46px] px-3.5 sm:px-4 rounded-xl border border-stone-300 text-stone-700 hover:bg-stone-50 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedMessage ? (
                        <>
                          <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-800" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          Copy Details
                        </>
                      )}
                    </button>
                  </div>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] sm:min-h-[48px] px-4 sm:px-5 rounded-xl sm:rounded-2xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white font-semibold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap"
                  >
                    <span>Continue to WhatsApp</span>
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
