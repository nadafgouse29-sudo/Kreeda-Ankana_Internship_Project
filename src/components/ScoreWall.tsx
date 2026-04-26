import * as React from 'react';
import { useState, useEffect } from 'react';
import { db, auth } from '../lib/firebase';
import { ai, MODEL_NAME } from '../lib/gemini';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { Trophy, Medal, Plus, Sparkles, Loader2, ChevronRight, Share2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatDate } from '../lib/utils';
import { MatchResult } from '../types';

export default function ScoreWall() {
  const [results, setResults] = useState<MatchResult[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'results'),
      orderBy('playedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MatchResult));
      setResults(data);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end px-2 mb-8">
        <div>
          <h2 className="text-5xl font-black italic uppercase leading-none tracking-tighter">Score <br/><span className="text-yellow-400">Wall</span></h2>
          <p className="text-[10px] font-mono font-bold text-zinc-500 uppercase mt-2 italic tracking-widest">Village Match Ledger</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-orange-500 p-4 transform -skew-x-12 hover:skew-x-0 transition-all text-black shadow-[4px_4px_0px_white]"
        >
          <Plus className="w-6 h-6" />
        </button>
      </header>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <NewResultForm onClose={() => setIsAdding(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {results.map((result) => (
          <ResultCard key={result.id} result={result} />
        ))}
      </div>
    </div>
  );
}

function NewResultForm({ onClose }: { onClose: () => void }) {
  const [teamA, setTeamA] = useState({ name: '', score: 0 });
  const [teamB, setTeamB] = useState({ name: '', score: 0 });
  const [summary, setSummary] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const generateSummary = async () => {
    if (!teamA.name || !teamB.name || !ai) return;
    setIsGenerating(true);
    try {
      const winner = teamA.score > teamB.score ? teamA.name : (teamB.score > teamA.score ? teamB.name : 'Draw');
      const prompt = `Write a short, encouraging, and sporty summary for a village match between ${teamA.name} (${teamA.score}) and ${teamB.name} (${teamB.score}). ${winner !== 'Draw' ? winner + ' won.' : 'It was a draw.'} Use local village sports vibe. Keep it under 150 characters.`;
      
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt
      });
      setSummary(response.text || '');
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'results'), {
        teamA,
        teamB,
        summary,
        sport: 'Volleyball',
        playedAt: Timestamp.now(),
        createdAt: serverTimestamp(),
        winnerId: teamA.score > teamB.score ? 'teamA' : (teamB.score > teamA.score ? 'teamB' : 'draw')
      });
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4 shadow-2xl">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div>
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1 block">Home Team</label>
          <input 
            value={teamA.name} 
            onChange={e => setTeamA({...teamA, name: e.target.value})}
            placeholder="Team A" 
            className="w-full bg-zinc-800 border-none rounded-xl px-4 py-3 text-sm"
          />
          <input 
            type="number" 
            value={teamA.score} 
            onChange={e => setTeamA({...teamA, score: parseInt(e.target.value)})}
            className="w-full bg-zinc-800 border-none rounded-xl px-4 py-3 text-center text-xl font-black mt-2"
          />
        </div>
        <div className="font-black italic text-zinc-700 text-2xl mt-6">VS</div>
        <div>
          <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1 block">Away Team</label>
          <input 
            value={teamB.name} 
            onChange={e => setTeamB({...teamB, name: e.target.value})}
            placeholder="Team B" 
            className="w-full bg-zinc-800 border-none rounded-xl px-4 py-3 text-sm"
          />
          <input 
            type="number" 
            value={teamB.score} 
            onChange={e => setTeamB({...teamB, score: parseInt(e.target.value)})}
            className="w-full bg-zinc-800 border-none rounded-xl px-4 py-3 text-center text-xl font-black mt-2"
          />
        </div>
      </div>

      <div className="relative">
        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1 block">Match Summary</label>
        <textarea 
          value={summary}
          onChange={e => setSummary(e.target.value)}
          placeholder="Brief summary..."
          className="w-full bg-zinc-800 border-none rounded-2xl px-4 py-3 text-sm h-24 italic"
        />
        <button 
          type="button"
          onClick={generateSummary}
          disabled={isGenerating || !teamA.name || !teamB.name}
          className="absolute bottom-3 right-3 text-orange-500 flex items-center gap-1 hover:text-white transition-colors disabled:opacity-50"
        >
          {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span className="text-[10px] font-black underline uppercase tracking-widest">Magic Draft</span>
        </button>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={onClose} className="flex-1 py-3 font-bold text-zinc-500 text-xs uppercase tracking-widest">Discard</button>
        <button type="submit" className="flex-1 py-3 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-orange-500 hover:text-white transition-all shadow-lg active:scale-95">Post Score</button>
      </div>
    </form>
  );
}

function ResultCard({ result }: { result: MatchResult; key?: any }) {
  const winner = result.teamA.score > result.teamB.score ? result.teamA.name : (result.teamB.score > result.teamA.score ? result.teamB.name : 'Tie');

  return (
    <motion.div 
      initial={{ opacity: 0, x: -10 }}
      whileInView={{ opacity: 1, x: 0 }}
      className="bg-zinc-900 border-l-4 border-yellow-400 p-6 flex flex-col gap-4 shadow-xl"
    >
      <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
        <span className="text-[9px] font-mono text-zinc-500 uppercase italic font-bold tracking-widest">{result.sport} • {formatDate(result.playedAt?.toDate?.() || new Date())}</span>
        <div className="flex items-center gap-1 text-[9px] font-black text-yellow-400 uppercase italic">
          <Sparkles className="w-3 h-3" />
          Archive Verified
        </div>
      </div>

      <div className="flex justify-between items-center">
        <div className="flex flex-col">
           <h4 className="text-xl font-black italic uppercase tracking-tighter text-white">
             {result.teamA.name} <span className="text-zinc-700 mx-1">vs</span> {result.teamB.name}
           </h4>
           {result.summary && (
             <p className="text-xs text-zinc-400 mt-1 italic font-bold">“{result.summary}”</p>
           )}
        </div>
        <div className="text-3xl font-black italic text-orange-500 tracking-tighter flex items-baseline gap-1">
          {result.teamA.score}
          <span className="text-zinc-800 text-sm">-</span>
          {result.teamB.score}
        </div>
      </div>
    </motion.div>
  );
}
