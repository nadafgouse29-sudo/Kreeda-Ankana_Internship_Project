import * as React from 'react';
import { auth } from '../lib/firebase';
import { signOut, User } from 'firebase/auth';
import { Settings, LogOut, Shield, MapPin, Users, Award, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function UserProfilePage({ user }: { user: User }) {
  const handleLogout = () => {
    if (confirm("Log out of Kreeda-Ankana?")) {
      signOut(auth);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-zinc-900 rounded-[40px] p-8 border border-zinc-800 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 blur-3xl -mr-16 -mt-16" />
        
        <div className="flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-orange-500/20 border-4 border-zinc-800 flex items-center justify-center mb-4 overflow-hidden relative group">
            {user.photoURL ? (
              <img src={user.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <Shield className="w-10 h-10 text-orange-500" />
            )}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer">
              <Settings className="w-6 h-6 text-white" />
            </div>
          </div>
          <h2 className="text-3xl font-black italic uppercase tracking-tighter mb-1">{user.displayName}</h2>
          <span className="text-orange-500 text-xs font-bold uppercase tracking-widest bg-orange-500/10 px-3 py-1 rounded-full border border-orange-500/20">Team Captain</span>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-zinc-800">
           <StatBox label="Wins" value="12" />
           <StatBox label="Matches" value="28" />
           <StatBox label="Karma" value="450" />
        </div>
      </div>

      <div className="space-y-3">
        <ProfileLink icon={MapPin} label="Village" value="Hampi North" />
        <ProfileLink icon={Users} label="My Team" value="Tungabhadra Tigers" />
        <ProfileLink icon={Award} label="Achievements" value="5 Unlocked" />
      </div>

      <button 
        onClick={handleLogout}
        className="w-full mt-8 flex items-center justify-center gap-3 py-4 rounded-2xl bg-zinc-900 border border-zinc-800 text-red-500 font-bold uppercase tracking-widest text-xs hover:bg-red-500/10 transition-all border-dashed"
      >
        <LogOut className="w-5 h-5" />
        Exit Application
      </button>

      <footer className="py-8 text-center">
        <p className="text-[10px] text-zinc-600 font-black uppercase tracking-[0.2em]">Kreeda-Ankana v1.0.0</p>
        <p className="text-[10px] text-zinc-700 italic mt-1">Fostering Youth Harmony through Sport</p>
      </footer>
    </div>
  );
}

function StatBox({ label, value }: { label: string, value: string }) {
  return (
    <div className="text-center">
      <div className="text-2xl font-black italic tracking-tighter text-white">{value}</div>
      <div className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mt-0.5">{label}</div>
    </div>
  );
}

function ProfileLink({ icon: Icon, label, value }: { icon: any, label: string, value: string }) {
  return (
    <button className="w-full bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center gap-4 hover:bg-zinc-800 transition-all text-left">
      <div className="p-2 bg-zinc-800 rounded-lg">
        <Icon className="w-5 h-5 text-zinc-400" />
      </div>
      <div className="flex-1">
        <div className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-0.5">{label}</div>
        <div className="text-sm font-bold text-zinc-200">{value}</div>
      </div>
      <ChevronRight className="w-4 h-4 text-zinc-700" />
    </button>
  );
}
