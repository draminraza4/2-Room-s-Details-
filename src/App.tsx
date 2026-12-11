import { useEffect, useState } from 'react';
import { BookingModal } from './components/BookingModal';
import { RoomCard } from './components/RoomCard';
import { BRANCHES, detectBranchRoute, getBranchDirectUrl } from './data/branches';
import { BranchId, RoomCategory } from './types/booking';

export default function App() {
  const [route, setRoute] = useState<{ branchId: BranchId; isDirectUrl: boolean }>(() =>
    detectBranchRoute()
  );
  const [selectedRoom, setSelectedRoom] = useState<RoomCategory | null>(null);

  useEffect(() => {
    const syncBranch = () => {
      setRoute(detectBranchRoute());
      setSelectedRoom(null);
    };

    window.addEventListener('popstate', syncBranch);
    window.addEventListener('hashchange', syncBranch);
    return () => {
      window.removeEventListener('popstate', syncBranch);
      window.removeEventListener('hashchange', syncBranch);
    };
  }, []);

  const activeBranch = BRANCHES[route.branchId];

  const handleOpenBranchUrl = (target: BranchId) => {
    window.location.assign(getBranchDirectUrl(target));
  };

  return (
    <main className="min-h-screen bg-[#F6F5F2] py-5 px-4 sm:py-8 sm:px-6 lg:px-8">
      {!route.isDirectUrl && (
        <div className="max-w-7xl mx-auto mb-5 sm:mb-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleOpenBranchUrl('b1')}
            aria-pressed={true}
            className="min-h-[44px] px-6 rounded-2xl bg-[#0F5C4D] hover:bg-[#0B473B] active:scale-[0.98] text-white font-semibold text-sm tracking-wide shadow-sm shadow-teal-950/15 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          >
            B1
          </button>
          <button
            type="button"
            onClick={() => handleOpenBranchUrl('b2')}
            aria-pressed={false}
            className="min-h-[44px] px-6 rounded-2xl bg-white hover:bg-stone-100 active:scale-[0.98] text-stone-700 border border-stone-200/90 font-semibold text-sm tracking-wide shadow-[0_4px_14px_rgba(28,25,23,0.04)] transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          >
            B2
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
        {activeBranch.rooms.map((room) => (
          <RoomCard key={`${activeBranch.id}-${room.code}`} room={room} onBookNow={setSelectedRoom} />
        ))}
      </div>

      <BookingModal
        branch={activeBranch}
        selectedRoom={selectedRoom}
        onClose={() => setSelectedRoom(null)}
      />
    </main>
  );
}
