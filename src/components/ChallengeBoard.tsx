import * as React from 'react';
import { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, Timestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { MessageSquare, Send, ThumbsUp, Trash2, User as UserIcon, Calendar, Trophy, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatDate } from '../lib/utils';
import { Challenge, ChallengeReply } from '../types';

export default function ChallengeBoard() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedSport, setSelectedSport] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'challenges'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Challenge));
      setChallenges(data);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const handlePostChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !auth.currentUser) return;

    try {
      await addDoc(collection(db, 'challenges'), {
        posterId: auth.currentUser.uid,
        posterName: auth.currentUser.displayName,
        posterPhoto: auth.currentUser.photoURL,
        message: newMessage,
        sport: 'Volleyball', // Default or from a picker
        status: 'open',
        createdAt: serverTimestamp(),
        scheduledAt: Timestamp.fromDate(new Date(Date.now() + 86400000)) // Tomorrow
      });
      setNewMessage('');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* New Post Input */}
      <form onSubmit={handlePostChallenge} className="bg-zinc-900 p-6 border-l-8 border-orange-500 shadow-2xl skew-x-[-2deg]">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-6 bg-orange-500"></div>
          <h3 className="text-xl font-black uppercase italic">Issue a Challenge</h3>
        </div>
        <textarea
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Our team is ready for a match! Who's in?"
          className="w-full bg-zinc-950/50 border-none p-4 text-sm resize-none h-24 placeholder:text-zinc-600 focus:ring-1 focus:ring-orange-500 rounded font-bold italic"
        />
        <div className="flex justify-end mt-4">
          <button 
            type="submit"
            disabled={!newMessage.trim()}
            className="bg-orange-500 text-black px-8 py-3 font-black uppercase italic text-sm transform -skew-x-12 hover:skew-x-0 transition-all disabled:opacity-50 shadow-lg"
          >
            Broadcast Match Request
          </button>
        </div>
      </form>

      {/* Feed Heading */}
      <div className="flex items-center gap-3 px-2 mt-8 mb-4">
        <h2 className="text-3xl font-black uppercase italic tracking-tighter">Active Boards</h2>
        <div className="flex-1 h-px bg-zinc-800"></div>
      </div>

      {/* Feed */}
      <div className="space-y-6">
        {challenges.map((challenge) => (
          <ChallengeCard key={challenge.id} challenge={challenge} />
        ))}
      </div>
    </div>
  );
}

function ChallengeCard({ challenge }: { challenge: any; key?: any }) {
  const [replies, setReplies] = useState<ChallengeReply[]>([]);
  const [replyText, setReplyText] = useState('');
  const [showReplies, setShowReplies] = useState(false);
  const isOwner = auth.currentUser?.uid === challenge.posterId;

  useEffect(() => {
    const q = query(
      collection(db, `challenges/${challenge.id}/replies`),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(q, (snapshot) => {
      setReplies(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChallengeReply)));
    });
  }, [challenge.id]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !auth.currentUser) return;

    await addDoc(collection(db, `challenges/${challenge.id}/replies`), {
      posterId: auth.currentUser.uid,
      posterName: auth.currentUser.displayName,
      message: replyText,
      createdAt: serverTimestamp()
    });
    setReplyText('');
    setShowReplies(true);
  };

  const handleAccept = async () => {
    if (!isOwner && confirm("Accept this challenge?")) {
      await updateDoc(doc(db, 'challenges', challenge.id), {
        status: 'accepted'
      });
    }
  };

  const handleDelete = async () => {
    if (confirm("Delete this challenge?")) {
      await deleteDoc(doc(db, 'challenges', challenge.id));
    }
  };

  return (
    <motion.div 
      layout
      className={cn(
        "bg-zinc-950 border-t-4 border-orange-500 shadow-2xl overflow-hidden",
        challenge.status === 'accepted' && "opacity-40 grayscale"
      )}
    >
      <div className="p-6">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white rounded-none transform rotate-3 flex items-center justify-center border-2 border-orange-500 overflow-hidden">
              {challenge.posterPhoto ? (
                <img src={challenge.posterPhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full bg-orange-500" />
              )}
            </div>
            <div>
              <div className="font-black text-xs uppercase tracking-widest text-orange-500 mb-0.5">{challenge.posterName || 'Warrior'}</div>
              <div className="text-[9px] text-zinc-600 font-mono font-bold uppercase italic">{formatDate(challenge.createdAt?.toDate?.() || new Date())}</div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {challenge.status === 'open' ? (
              <span className="bg-orange-500 text-black text-[9px] px-3 py-1 font-black uppercase italic">Enlisting</span>
            ) : (
              <span className="bg-zinc-800 text-zinc-500 text-[9px] px-3 py-1 font-black uppercase italic">Accepted</span>
            )}
          </div>
        </div>

        <div className="mb-6">
          <p className="text-lg font-black italic uppercase leading-tight text-white mb-2 decoration-orange-500 underline decoration-2 underline-offset-4">
            “{challenge.message}”
          </p>
          <div className="flex items-center gap-2">
            <Calendar className="w-3 h-3 text-zinc-600" />
            <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">{challenge.sport} • Expected Match</span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-zinc-900 pt-4">
          <button 
            onClick={() => setShowReplies(!showReplies)}
            className="flex items-center gap-2 text-[10px] font-black uppercase italic hover:text-orange-500 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            {replies.length} REPLIES
          </button>
          {challenge.status === 'open' && !isOwner && (
            <button 
              onClick={handleAccept}
              className="bg-white text-black px-6 py-2 font-black uppercase italic text-xs transform -skew-x-12 hover:skew-x-0 transition-all shadow-xl"
            >
              Accept Challenge
            </button>
          )}
          {isOwner && (
            <button onClick={handleDelete} className="p-2 text-zinc-700 hover:text-red-500 transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showReplies && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-zinc-950/50 border-t border-zinc-800"
          >
            <div className="p-4 space-y-4">
              {replies.map(reply => (
                <div key={reply.id} className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center border border-zinc-700 shrink-0">
                    <UserIcon className="w-3 h-3 text-zinc-500" />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-zinc-400 capitalize">{reply.posterName}</div>
                    <div className="text-sm text-zinc-300">{reply.message}</div>
                  </div>
                </div>
              ))}
              
              <form onSubmit={handleReply} className="flex gap-2 mt-4">
                <input 
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your reply..."
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-full px-4 py-2 text-xs focus:ring-1 focus:ring-orange-500 outline-none"
                />
                <button type="submit" className="p-2 bg-orange-500 text-white rounded-full hover:bg-orange-600 transition-colors">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
