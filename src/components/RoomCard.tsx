import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Home } from 'lucide-react';
import { resolveAssetUrl } from '../data/branches';
import { formatINR } from '../data/rooms';
import { RoomCategory } from '../types/booking';
import { FacilityIcon } from './FacilityIcon';

interface RoomCardProps {
  room: RoomCategory;
  onBookNow: (room: RoomCategory) => void;
}

export function RoomCard({ room, onBookNow }: RoomCardProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const totalSlides = room.slides.length;
  const activeSlide = room.slides[slideIndex];

  const handlePrev = () => {
    setSlideIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNext = () => {
    setSlideIndex((prev) => (prev + 1) % totalSlides);
  };

  return (
    <article className="bg-white rounded-[26px] border border-stone-200/90 shadow-[0_8px_28px_rgba(28,25,23,0.05)] p-3.5 flex flex-col justify-between transition-shadow duration-200 hover:shadow-[0_14px_36px_rgba(28,25,23,0.08)]">
      <div>
        {/* Large Photo Gallery */}
        <div
          className="relative aspect-[4/3] w-full rounded-[16px] overflow-hidden bg-stone-100 select-none group"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const delta = endX - touchStartX.current;
            if (Math.abs(delta) > 36) {
              if (delta < 0) handleNext();
              else handlePrev();
            }
            touchStartX.current = null;
          }}
        >
          {activeSlide.type === 'specs' ? (
            <div className="w-full h-full bg-gradient-to-br from-stone-900 via-stone-800 to-teal-950 text-white p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-stone-300 font-mono">
                <span>{room.code} SPECIFICATIONS</span>
                <span>{room.roomSizeSqFt} SQ. FT.</span>
              </div>
              <div className="grid grid-cols-2 gap-3 my-auto">
                <div className="border-t border-white/15 pt-2">
                  <div className="text-[11px] text-stone-400">Bed Configuration</div>
                  <div className="text-sm font-semibold text-white mt-0.5">{room.bedConfig}</div>
                </div>
                <div className="border-t border-white/15 pt-2">
                  <div className="text-[11px] text-stone-400">Room Outlook</div>
                  <div className="text-sm font-semibold text-white mt-0.5">{room.viewType}</div>
                </div>
                <div className="border-t border-white/15 pt-2">
                  <div className="text-[11px] text-stone-400">Included Meal Plan</div>
                  <div className="text-sm font-semibold text-white mt-0.5">{room.includedMealPlan}</div>
                </div>
                <div className="border-t border-white/15 pt-2">
                  <div className="text-[11px] text-stone-400">Guest Capacity</div>
                  <div className="text-sm font-semibold text-white mt-0.5">
                    {room.capacityLabel ? room.capacityLabel.replace('Capacity: ', '') : `Max ${room.maxGuests} Guests`}
                  </div>
                </div>
              </div>
              <div className="text-[11px] text-stone-300">
                Swipe or tap arrows to view room details
              </div>
            </div>
          ) : activeSlide.type === 'detail' ? (
            <div className="w-full h-full bg-gradient-to-br from-[#0F5C4D] via-[#0B473B] to-stone-900 text-white p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-teal-100/90 font-mono">
                <span>{room.code}</span>
                <span>{room.capacityLabel || `Max ${room.maxGuests} Guests`}</span>
              </div>
              <div className="my-auto space-y-2">
                <div className="font-display text-2xl font-bold tracking-tight text-white">
                  {room.name}
                </div>
                <div className="text-xs text-teal-100/90">
                  {room.bedConfig} · {room.viewType}
                </div>
              </div>
              <div className="flex items-baseline justify-between border-t border-white/15 pt-2.5">
                <span className="font-display text-xl font-bold tabular-nums text-white">
                  {formatINR(room.basePrice)}
                </span>
                <span className="text-[11px] text-teal-100/90">
                  {room.priceLabelSuffix || '+ Tax / Night'}
                </span>
              </div>
            </div>
          ) : imageErrors[activeSlide.id] || !activeSlide.imageSrc ? (
            <div className="w-full h-full bg-gradient-to-br from-stone-200 to-stone-300 flex flex-col items-center justify-center p-4 text-stone-600">
              <Home className="w-9 h-9 mb-2 text-teal-800" aria-hidden="true" />
              <span className="font-display font-semibold text-sm text-stone-800">
                {room.code} – {room.name}
              </span>
            </div>
          ) : (
            <img
              src={resolveAssetUrl(activeSlide.imageSrc)}
              alt={activeSlide.alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() =>
                setImageErrors((prev) => ({
                  ...prev,
                  [activeSlide.id]: true,
                }))
              }
              className={`w-full h-full object-cover transition-transform duration-300 ${
                activeSlide.imageTransformClass || ''
              }`}
            />
          )}

          {/* Subtle bottom contrast scrim for caption & dot indicators */}
          {activeSlide.type === 'photo' && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/25 to-transparent"
              aria-hidden="true"
            />
          )}

          {/* Left / Right Image Navigation Buttons (44x44px touch targets) */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label={`Previous photo for ${room.name}`}
            className="absolute left-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            <span className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-stone-900 shadow-md flex items-center justify-center transition-transform active:scale-95">
              <ChevronLeft className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label={`Next photo for ${room.name}`}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            <span className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-stone-900 shadow-md flex items-center justify-center transition-transform active:scale-95">
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>

          {/* Slide Caption & Dot Indicators */}
          <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <span className="text-[11px] font-medium text-white/95 truncate drop-shadow-sm">
              {activeSlide.caption}
            </span>
            <div className="flex items-center gap-1.5 pointer-events-auto">
              {room.slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`View slide ${idx + 1} of ${totalSlides}`}
                  className="p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-200 ${
                      idx === slideIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Room Code & Title */}
        <div className="px-1 pt-3.5">
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span className="font-mono font-semibold text-teal-800 tracking-wide">{room.code}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{room.viewType}</span>
          </div>
          <h2 className="font-display text-[20px] font-bold text-stone-900 tracking-tight mt-0.5">
            {room.code} – {room.name}
          </h2>

          {/* All Facilities with Individual Icons and Labels */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 mt-3.5">
            {room.facilities.map((facility) => (
              <div key={facility.label} className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-stone-100 text-teal-800 flex items-center justify-center shrink-0">
                  <FacilityIcon icon={facility.icon} className="w-3.5 h-3.5" />
                </span>
                <span className="text-[12.5px] font-medium text-stone-700 leading-tight">
                  {facility.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pricing & BOOK NOW Footer */}
      <div className="px-1 mt-4 pt-3.5 border-t border-stone-200/80 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-1">
            <span className="font-display text-[22px] font-bold text-stone-900 tabular-nums tracking-tight">
              {formatINR(room.basePrice)}
            </span>
          </div>
          <div className="text-[11.5px] font-medium text-stone-500 leading-tight">
            {room.priceLabelSuffix || '+ Tax / Night'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onBookNow(room)}
          className="min-h-[48px] px-6 rounded-2xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white font-semibold text-sm tracking-wide shadow-sm shadow-teal-950/15 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
        >
          BOOK NOW
        </button>
      </div>
    </article>
  );
}
