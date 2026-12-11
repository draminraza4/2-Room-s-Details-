import { useState } from 'react';
import { BookingModal } from './components/BookingModal';
import { RoomCard } from './components/RoomCard';
import { ROOM_CATEGORIES } from './data/rooms';
import { RoomCategory } from './types/booking';

export default function App() {
  const [selectedRoom, setSelectedRoom] = useState<RoomCategory | null>(null);

  return (
    <main className="min-h-screen bg-[#F6F5F2] py-5 px-4 sm:py-8 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
        {ROOM_CATEGORIES.map((room) => (
          <RoomCard key={room.code} room={room} onBookNow={setSelectedRoom} />
        ))}
      </div>

      <BookingModal
        selectedRoom={selectedRoom}
        onClose={() => setSelectedRoom(null)}
      />
    </main>
  );
}
