import * as React from 'react';
import { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, Timestamp, deleteDoc, doc } from 'firebase/firestore';
import { format, addDays, startOfDay, endOfDay, eachHourOfInterval, isSameHour, isPast, isToday } from 'date-fns';
import { Calendar as CalendarIcon, Clock, Users, X, Check, Loader2, Sparkles, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatTime } from '../lib/utils';
import { Booking } from '../types';

const SLOTS = eachHourOfInterval({
  start: new Date(0, 0, 0, 5, 0), // 5 AM
  end: new Date(0, 0, 0, 22, 0)   // 10 PM
});

export default function GroundCalendar() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<Date | null>(null);
  const [sport, setSport] = useState('Cricket');

  useEffect(() => {
    const start = startOfDay(selectedDate);
    const end = endOfDay(selectedDate);

    const q = query(
      collection(db, 'bookings'),
      where('startTime', '>=', start),
      where('startTime', '<=', end)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      setBookings(data);
      setLoading(false);
    });

    return unsubscribe;
  }, [selectedDate]);

  const handleBookSlot = async (slot: Date) => {
    if (isPast(slot) && !isToday(slot)) return;
    
    // Check if double booked
    const isOccupied = bookings.some(b => isSameHour(b.startTime.toDate(), slot));
    if (isOccupied) return;

    setSelectedSlot(slot);
    setIsBookingModalOpen(true);
  };

  const confirmBooking = async () => {
    if (!selectedSlot || !auth.currentUser) return;

    try {
      await addDoc(collection(db, 'bookings'), {
        groundId: 'main-ground', // For now, single ground
        teamId: 'unknown',
        startTime: Timestamp.fromDate(selectedSlot),
        endTime: Timestamp.fromDate(new Date(selectedSlot.getTime() + 60 * 60 * 1000)),
        bookedBy: auth.currentUser.uid,
        userName: auth.currentUser.displayName,
        sport,
        createdAt: serverTimestamp()
      });
      setIsBookingModalOpen(false);
    } catch (err) {
      console.error(err);
      alert("Booking failed. Check your permissions.");
    }
  };

  const cancelBooking = async (id: string) => {
    if (!confirm("Cancel this booking?")) return;
    await deleteDoc(doc(db, 'bookings', id));
  };

  return (
    <div className="space-y-6">
      {/* Date Picker */}
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-none">
        {[...Array(7)].map((_, i) => {
          const date = addDays(new Date(), i);
          const active = format(date, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
          return (
            <button
              key={i}
              onClick={() => setSelectedDate(date)}
              className={cn(
                "flex flex-col items-center min-w-[72px] py-4 border-2 transition-all transform -skew-x-6",
                active ? "bg-orange-500 border-white text-black shadow-xl" : "bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-600"
              )}
            >
              <div className="transform skew-x-6 flex flex-col items-center">
                <p className="text-[10px] font-black uppercase italic leading-none">{format(date, 'EEE')}</p>
                <p className="text-3xl font-black italic tracking-tighter mt-1">{format(date, 'd')}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Grid Schedule */}
      <div className="bg-zinc-900 border-t-8 border-orange-500 overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-zinc-800 flex justify-between items-end bg-zinc-900/50">
          <div>
            <h3 className="text-4xl font-black uppercase italic leading-none">Schedule</h3>
            <p className="text-xs text-zinc-500 font-mono mt-1 uppercase">Main Sports Complex - Village</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black text-orange-500 uppercase italic">Slots Open</p>
            <p className="text-xl font-black italic uppercase">{format(selectedDate, 'MMM d')}</p>
          </div>
        </div>

        <div className="divide-y divide-zinc-800">
          {SLOTS.map((slot, i) => {
            const booking = bookings.find(b => isSameHour(b.startTime.toDate(), slot));
            const past = isPast(slot) && !isToday(slot);
            const isMyBooking = booking?.bookedBy === auth.currentUser?.uid;

            return (
              <div 
                key={i} 
                className={cn(
                  "flex items-stretch gap-6 p-1 min-h-[96px] transition-colors",
                  past ? "opacity-30 grayscale" : "hover:bg-zinc-800/30"
                )}
              >
                <div className="w-20 pl-4 py-4 flex flex-col justify-center border-r border-zinc-800">
                  <span className="text-xl font-black italic tracking-tighter text-zinc-400">{format(slot, 'HH:mm')}</span>
                  <span className="text-[9px] text-zinc-600 font-mono uppercase font-bold italic">{format(slot, 'a')}</span>
                </div>

                <div className="flex-1 py-2 pr-4 flex items-center">
                  {booking ? (
                    <motion.div 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={cn(
                        "w-full h-full p-4 transform transition-all",
                        isMyBooking ? "bg-orange-500 text-black shadow-lg border-2 border-white -skew-y-1" : "bg-zinc-800 border-l-4 border-zinc-400"
                      )}
                    >
                      <div className="flex justify-between items-start h-full">
                        <div>
                          <p className="text-[10px] font-mono font-bold uppercase opacity-60 leading-none mb-1">Booked by {booking.userName || 'Local Team'}</p>
                          <p className="text-lg font-black uppercase italic leading-tight">{booking.sport}</p>
                        </div>
                        {isMyBooking && !past && (
                          <button onClick={() => cancelBooking(booking.id)} className="p-1 hover:bg-black/20 rounded transition-colors">
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ) : (
                    !past && (
                      <button 
                        onClick={() => handleBookSlot(slot)}
                        className="w-full h-full flex items-center justify-center gap-2 text-xs font-black uppercase italic text-zinc-700 hover:text-orange-500 hover:border-orange-500 border border-dashed border-zinc-800 transition-all rounded"
                      >
                        <Plus className="w-4 h-4" />
                        Available Slot
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Booking Modal */}
      <AnimatePresence>
        {isBookingModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsBookingModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative w-full max-w-md bg-zinc-900 rounded-t-[32px] p-8 border-t border-zinc-800 shadow-2xl"
            >
              <div className="w-12 h-1.5 bg-zinc-800 rounded-full mx-auto mb-8" />
              
              <div className="mb-6">
                <span className="text-orange-500 font-bold uppercase tracking-widest text-xs">New Reservation</span>
                <h2 className="text-3xl font-black italic uppercase tracking-tighter">Choose Your Game</h2>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-8">
                {['Cricket', 'Volleyball', 'Football', 'Kabaddi'].map(s => (
                  <button
                    key={s}
                    onClick={() => setSport(s)}
                    className={cn(
                      "py-4 rounded-2xl border-2 transition-all font-bold uppercase tracking-tight",
                      sport === s ? "border-orange-500 bg-orange-500/10 text-orange-500" : "border-zinc-800 text-zinc-500 hover:bg-zinc-800"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between mb-8 p-4 bg-zinc-800 rounded-2xl">
                <div className="flex items-center gap-3">
                  <div className="bg-orange-500 p-2 rounded-lg">
                    <Clock className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 uppercase font-black">Time Slot</div>
                    <div className="font-black text-lg">{selectedSlot ? formatTime(selectedSlot) : ''}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-zinc-500 uppercase font-black">Date</div>
                  <div className="font-black text-lg">{format(selectedDate, 'MMM d')}</div>
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => setIsBookingModalOpen(false)}
                  className="flex-1 py-4 rounded-2xl bg-zinc-800 font-bold hover:bg-zinc-700 transition-colors uppercase tracking-widest text-xs"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmBooking}
                  className="flex-1 py-4 rounded-2xl bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors uppercase tracking-widest text-xs shadow-lg shadow-orange-950"
                >
                  Confirm Slot
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
