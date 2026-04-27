import * as React from 'react';
import { useState, useEffect } from 'react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { signOut, User } from 'firebase/auth';
import { Settings, LogOut, Shield, MapPin, Users, Award, ChevronRight, Plus, X, Loader2, Trophy } from 'lucide-react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, getDocs } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function UserProfilePage({ user }: { user: User }) {
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [team, setTeam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [teamName, setTeamName] = useState('');
  const [village, setVillage] = useState('');
  const [slogan, setSlogan] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'teams'), where('captainId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        setTeam({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
      } else {
        setTeam(null);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'teams');
    });

    return unsubscribe;
  }, [user.uid]);

  const handleLogout = () => {
    if (confirm("Log out of Kreeda-Ankana?")) {
      signOut(auth);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !village.trim()) return;

    setIsSubmitting(true);
    const path = 'teams';
    try {
      const docRef = await addDoc(collection(db, path), {
        name: teamName.trim(),
        village: village.trim(),
        slogan: slogan.trim(),
        captainId: user.uid,
        members: [user.uid],
        createdAt: serverTimestamp()
      });

      // Update user profile with teamId
      await updateDoc(doc(db, 'users', user.uid), {
        teamId: docRef.id,
        village: village.trim()
      });

      setIsCreatingTeam(false);
      setTeamName('');
      setVillage('');
      setSlogan('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setIsSubmitting(false);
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
          <span className="text-orange-500 text-xs font-bold uppercase tracking-widest bg-orange-500/10 px-3 py-1 rounded-full border border-orange-500/20">
            {team ? 'Team Captain' : 'Unattached Player'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-zinc-800">
           <StatBox label="Wins" value={team?.stats?.wins || "0"} />
           <StatBox label="Matches" value={team?.stats?.matches || "0"} />
           <StatBox label="Karma" value="450" />
        </div>
      </div>

      <div className="space-y-3">
        {team ? (
          <ProfileLink icon={Users} label="My Team" value={team.name} subtitle={team.village} />
        ) : (
          <button 
            onClick={() => setIsCreatingTeam(true)}
            className="w-full bg-orange-500 text-black p-6 flex flex-col items-center gap-2 transform -skew-x-6 hover:skew-x-0 transition-all shadow-xl group border-2 border-white"
          >
            <Plus className="w-6 h-6 group-hover:scale-125 transition-transform" />
            <span className="font-black uppercase italic tracking-tighter text-xl">Establish Your Team</span>
            <span className="text-[10px] font-bold uppercase opacity-60">Lead your village to glory</span>
          </button>
        )}
        <ProfileLink icon={MapPin} label="Home Base" value={team?.village || "No Base Set"} />
        <ProfileLink icon={Award} label="Achievements" value="Beginner" />
      </div>

      <button 
        onClick={handleLogout}
        className="w-full mt-8 flex items-center justify-center gap-3 py-4 rounded-2xl bg-zinc-900 border border-zinc-800 text-red-500 font-bold uppercase tracking-widest text-xs hover:bg-red-500/10 transition-all border-dashed"
      >
        <LogOut className="w-5 h-5" />
        Exit Application
      </button>

      {/* Team Creation Modal */}
      <AnimatePresence>
        {isCreatingTeam && (
          <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreatingTeam(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="relative w-full max-w-md bg-zinc-900 border-t-8 border-orange-500 p-8 shadow-2xl"
            >
              <button 
                onClick={() => setIsCreatingTeam(false)}
                className="absolute top-4 right-4 p-2 text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="mb-8">
                <h3 className="text-4xl font-black italic uppercase tracking-tighter leading-none">Register <br/><span className="text-orange-500">New Team</span></h3>
                <p className="text-zinc-500 font-mono text-[10px] mt-2 uppercase italic tracking-widest">Village Sports Registry</p>
              </div>

              <form onSubmit={handleCreateTeam} className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-2 block">Team Name</label>
                  <input
                    required
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="e.g. Basavapura Bulls"
                    className="w-full bg-zinc-800 border-2 border-zinc-700 p-4 font-bold text-white focus:border-orange-500 outline-none transition-all italic uppercase"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-2 block">Village / Locality</label>
                  <input
                    required
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="e.g. Basavapura"
                    className="w-full bg-zinc-800 border-2 border-zinc-700 p-4 font-bold text-white focus:border-orange-500 outline-none transition-all italic uppercase"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-2 block">Battle Cry (Slogan)</label>
                  <input
                    value={slogan}
                    onChange={(e) => setSlogan(e.target.value)}
                    placeholder="e.g. Victory or Nothing!"
                    className="w-full bg-zinc-800 border-2 border-zinc-700 p-4 font-bold text-white focus:border-orange-500 outline-none transition-all italic"
                  />
                </div>

                <div className="pt-4">
                  <button 
                    disabled={isSubmitting}
                    className="w-full py-5 bg-orange-500 text-black font-black uppercase italic text-lg transform -skew-x-12 hover:skew-x-0 transition-all flex items-center justify-center gap-3 shadow-[8px_8px_0px_white]"
                  >
                    {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <>Establish Team <ChevronRight className="w-6 h-6" /></>}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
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

function ProfileLink({ icon: Icon, label, value, subtitle }: { icon: any, label: string, value: string, subtitle?: string }) {
  return (
    <button className="w-full bg-zinc-900 border border-zinc-800 p-5 flex items-center gap-5 hover:bg-zinc-800 transition-all text-left">
      <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-none transform -rotate-3 group-hover:rotate-0 transition-transform">
        <Icon className="w-6 h-6 text-orange-500" />
      </div>
      <div className="flex-1">
        <div className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-1">{label}</div>
        <div className="text-base font-black uppercase italic tracking-tight text-white leading-none">{value}</div>
        {subtitle && <div className="text-[10px] font-bold text-zinc-600 uppercase mt-1 italic">{subtitle}</div>}
      </div>
      <ChevronRight className="w-5 h-5 text-zinc-800" />
    </button>
  );
}
