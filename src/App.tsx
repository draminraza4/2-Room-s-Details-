import { useEffect, useState } from 'react';
import { BookingModal } from './components/BookingModal';
import { ManualReservationHome } from './components/ManualReservationHome';
import { RoomCard } from './components/RoomCard';
import { BRANCHES, detectBranchRoute } from './data/branches';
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

  // "/" = Manual Hotel Reservation & Booking Confirmation Home Page
  if (!route.isDirectUrl) {
    return <ManualReservationHome />;
  }

  // "/b1/" and "/b2/" = Existing Room Cards & Booking Modal (unchanged)
  const activeBranch = BRANCHES[route.branchId];

  return (
    <main className="min-h-screen bg-[#F6F5F2] py-5 px-4 sm:py-8 sm:px-6 lg:px-8">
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

