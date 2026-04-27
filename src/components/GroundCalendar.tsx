import * as React from 'react';
import { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, Timestamp, deleteDoc, doc } from 'firebase/firestore';
import { format, addDays, startOfDay, endOfDay, eachHourOfInterval, isSameHour, isPast, isToday } from 'date-fns';
import { Calendar as CalendarIcon, Clock, Users, X, Check, Loader2, Sparkles, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatTime } from '../lib/utils';
import { Booking } from '../types';

const SLOTS = eachHourOfInterval({
  start: new Date(0, 0, 0, 6, 0),
  end: new Date(0, 0, 0, 22, 0)
});

export default function GroundCalendar() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<Date | null>(null);
  const [duration, setDuration] = useState(2);
  const [sport, setSport] = useState('Cricket');
  const [teamName, setTeamName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userTeam, setUserTeam] = useState<any>(null);

  useEffect(() => {
    if (auth.currentUser) {
      const q = query(collection(db, 'teams'), where('captainId', '==', auth.currentUser.uid));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const teamData = snapshot.docs[0].data();
          setUserTeam({ id: snapshot.docs[0].id, ...teamData });
          setTeamName(teamData.name);
        }
      });
      return unsubscribe;
    }
  }, []);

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
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'bookings');
    });

    return unsubscribe;
  }, [selectedDate]);

  const handleBookSlot = async (slotId: Date) => {
    const slot = new Date(selectedDate);
    slot.setHours(slotId.getHours(), 0, 0, 0);

    if (isPast(slot) && !isToday(slot)) return;
    
    // Check if double booked
    const isOccupied = bookings.some(b => {
      const bStart = b.startTime.toDate().getTime();
      const bEnd = b.endTime.toDate().getTime();
      const sStart = slot.getTime();
      return sStart >= bStart && sStart < bEnd;
    });

    if (isOccupied) {
      alert("This slot is already taken.");
      return;
    }

    setSelectedSlot(slot);
    setTeamName(userTeam?.name || '');
    setDuration(2);
    setIsBookingModalOpen(true);
  };

  const confirmBooking = async () => {
    if (!selectedSlot || !auth.currentUser || !teamName.trim()) return;

    // Check overlaps for entire duration
    const slotStart = selectedSlot.getTime();
    const slotEnd = slotStart + duration * 60 * 60 * 1000;

    const hasOverlap = bookings.some(b => {
      const bStart = b.startTime.toDate().getTime();
      const bEnd = b.endTime.toDate().getTime();
      return slotStart < bEnd && slotEnd > bStart;
    });

    if (hasOverlap) {
      alert("Selected duration overlaps with an existing booking.");
      return;
    }

    setIsSubmitting(true);
    const path = 'bookings';
    try {
      await addDoc(collection(db, path), {
        groundId: 'main-ground', 
        startTime: Timestamp.fromDate(selectedSlot),
        endTime: Timestamp.fromDate(new Date(slotEnd)),
        bookedBy: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'Unknown User',
        teamName: teamName.trim(),
        sport,
        createdAt: serverTimestamp()
      });
      setIsBookingModalOpen(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelBooking = async (id: string) => {
    if (!confirm("Cancel this booking?")) return;
    const path = `bookings/${id}`;
    try {
      await deleteDoc(doc(db, 'bookings', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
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
            <p className="text-xs text-zinc-500 font-mono mt-1 uppercase">Main Sports Complex - Variable Blocks</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black text-orange-500 uppercase italic">Slots Open</p>
            <p className="text-xl font-black italic uppercase">{format(selectedDate, 'MMM d')}</p>
          </div>
        </div>

        <div className="divide-y divide-zinc-800">
          {SLOTS.map((slotId, i) => {
            const slot = new Date(selectedDate);
            slot.setHours(slotId.getHours(), 0, 0, 0);
            const slotTime = slot.getTime();
            
            // A slot is "occupied" if the current hourly marker falls within a booking's range
            const booking = bookings.find(b => {
              const bStart = b.startTime.toDate().getTime();
              const bEnd = b.endTime.toDate().getTime();
              return slotTime >= bStart && slotTime < bEnd;
            });
            
            const isStartOfBooking = booking && isSameHour(booking.startTime.toDate(), slot);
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
                <div className="w-24 pl-4 py-4 flex flex-col justify-center border-r border-zinc-800 shrink-0">
                  <span className="text-xl font-black italic tracking-tighter text-zinc-400">{format(slot, 'HH:mm')}</span>
                </div>

                <div className="flex-1 py-1 pr-4 flex items-center">
                  {booking ? (
                    <motion.div 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={cn(
                        "w-full h-full p-4 transform transition-all relative overflow-hidden flex flex-col justify-center",
                        isMyBooking ? "bg-orange-500 text-black shadow-lg border-2 border-white -skew-y-1" : "bg-zinc-800 border-l-4 border-zinc-400",
                        !isStartOfBooking ? "border-t-2 border-dashed border-black/10" : ""
                      )}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          {isStartOfBooking ? (
                            <>
                              <p className="text-[10px] font-mono font-black uppercase leading-none mb-1 text-black bg-white px-1.5 py-0.5 inline-block">
                                {(booking as any).teamName || booking.userName || 'Local Team'}
                              </p>
                              <h4 className="text-xl font-black uppercase italic leading-tight">{booking.sport}</h4>
                              <p className="text-[9px] font-bold opacity-60 uppercase mt-1 flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {format(booking.startTime.toDate(), 'HH:mm')} - {format(booking.endTime.toDate(), 'HH:mm')}
                              </p>
                            </>
                          ) : (
                            <div className="flex items-center gap-2 text-black/40 font-black italic uppercase text-xs">
                              <span className="h-0.5 w-4 bg-black/20" /> Continuing Match <span className="h-0.5 w-4 bg-black/20" />
                            </div>
                          )}
                        </div>
                        {isStartOfBooking && isMyBooking && !past && (
                          <button onClick={() => cancelBooking(booking.id)} className="p-1.5 hover:bg-black/20 rounded-full transition-colors">
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ) : (
                    !past && (
                      <button 
                        onClick={() => handleBookSlot(slotId)}
                        className="w-full h-full flex items-center justify-center gap-2 text-xs font-black uppercase italic text-zinc-700 hover:text-orange-500 hover:border-orange-500 border-2 border-dashed border-zinc-800 transition-all rounded-lg py-4"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Available Space</span>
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
                <h2 className="text-3xl font-black italic uppercase tracking-tighter">Reserve Your Slot</h2>
              </div>

              <div className="mb-6">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 block">Team Name</label>
                <input 
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Enter your team name..."
                  className="w-full bg-zinc-800 border-2 border-zinc-700 rounded-xl px-4 py-4 text-white font-bold focus:border-orange-500 outline-none transition-all italic"
                />
              </div>

              <div className="mb-6">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 block">Select Sport</label>
                <div className="grid grid-cols-2 gap-3">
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
              </div>

              <div className="mb-6">
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 block">Booking Duration</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 6].map(h => (
                    <button
                      key={h}
                      onClick={() => setDuration(h)}
                      className={cn(
                        "flex-1 py-3 rounded-xl border-2 transition-all font-black text-sm uppercase",
                        duration === h ? "border-orange-500 bg-orange-500 text-black" : "border-zinc-800 text-zinc-500"
                      )}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
                <p className="text-[9px] font-bold text-zinc-600 mt-2 uppercase italic">
                  Ends at {selectedSlot ? format(new Date(selectedSlot.getTime() + duration * 60 * 60 * 1000), 'HH:mm') : '--:--'}
                </p>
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
                  disabled={!teamName.trim() || isSubmitting}
                  className="flex-1 py-4 rounded-2xl bg-orange-500 text-black font-black hover:bg-orange-600 transition-all uppercase tracking-widest text-xs shadow-lg shadow-orange-950 disabled:opacity-50 disabled:grayscale flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Confirm Slot
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
