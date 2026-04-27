import * as React from 'react';
import { useState, useEffect } from 'react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Calendar, Trophy, MessageSquare, User as UserIcon, LogIn, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Components
import GroundCalendar from './components/GroundCalendar';
import ChallengeBoard from './components/ChallengeBoard';
import ScoreWall from './components/ScoreWall';
import UserProfilePage from './components/UserProfilePage';

enum Tab {
  CALENDAR = 'calendar',
  CHALLENGES = 'challenges',
  SCORES = 'scores',
  PROFILE = 'profile'
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>(Tab.CALENDAR);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Sync user profile
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (!userDoc.exists()) {
          await setDoc(doc(db, 'users', user.uid), {
            displayName: user.displayName,
            email: user.email,
            createdAt: new Date()
          });
        }
        setUser(user);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-zinc-950 text-orange-500">
        <motion.div
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-4xl font-black uppercase tracking-tighter"
        >
          Kreeda-Ankana
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-zinc-950 p-6 text-center">
        <h1 className="text-6xl font-black text-white italic uppercase tracking-tighter mb-4 leading-none">
          Ready to <br /> <span className="text-orange-500">Play?</span>
        </h1>
        <p className="text-zinc-400 mb-8 max-w-xs">
          Connect with your village sports community, book grounds, and challenge other teams.
        </p>
        <button
          onClick={handleLogin}
          className="flex items-center gap-3 bg-white text-black px-8 py-4 rounded-full font-bold hover:bg-orange-500 hover:text-white transition-all transform hover:scale-105 active:scale-95"
        >
          <LogIn className="w-5 h-5" />
          START JOURNEY
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-24 font-sans selection:bg-orange-500 selection:text-white border-x-4 md:border-8 border-orange-500">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800 p-8 flex justify-between items-end bg-zinc-900/50">
        <div>
          <span className="text-[10px] font-bold text-orange-500 tracking-[0.3em] uppercase italic">Village Digital Board</span>
          <h1 className="text-4xl md:text-5xl font-black italic uppercase leading-[0.8] tracking-tighter">
            Kreeda <br/><span className="text-white">Ankana</span>
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="p-6"
          >
            {activeTab === Tab.CALENDAR && <GroundCalendar />}
            {activeTab === Tab.CHALLENGES && <ChallengeBoard />}
            {activeTab === Tab.SCORES && <ScoreWall />}
            {activeTab === Tab.PROFILE && <UserProfilePage user={user} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-zinc-950 border-t border-zinc-800 pb-safe z-50 px-4 py-2">
        <div className="max-w-xl mx-auto grid grid-cols-4 gap-2 h-16">
          <NavItem
            icon={Calendar}
            label="Ground"
            active={activeTab === Tab.CALENDAR}
            onClick={() => setActiveTab(Tab.CALENDAR)}
          />
          <NavItem
            icon={MessageSquare}
            label="Challenge"
            active={activeTab === Tab.CHALLENGES}
            onClick={() => setActiveTab(Tab.CHALLENGES)}
          />
          <NavItem
            icon={Trophy}
            label="Scores"
            active={activeTab === Tab.SCORES}
            onClick={() => setActiveTab(Tab.SCORES)}
          />
          <NavItem
            icon={UserIcon}
            label="Profile"
            active={activeTab === Tab.PROFILE}
            onClick={() => setActiveTab(Tab.PROFILE)}
          />
        </div>
      </nav>
    </div>
  );
}

function NavItem({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center transition-all relative group h-full transform -skew-x-12",
        active ? "bg-orange-500 text-black shadow-lg" : "bg-zinc-900 text-zinc-500 hover:bg-zinc-800 hover:text-white"
      )}
    >
      <div className="transform skew-x-12 flex flex-col items-center">
        <Icon className={cn("w-5 h-5", active ? "text-black" : "text-zinc-600")} />
        <span className="text-[8px] font-black uppercase tracking-widest mt-1">{label}</span>
      </div>
    </button>
  );
}
