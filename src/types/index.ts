import { Timestamp } from "firebase/firestore";

export interface Ground {
  id: string;
  name: string;
  location: string;
  availableSports: string[];
}

export interface Booking {
  id: string;
  groundId: string;
  teamId: string;
  startTime: Timestamp;
  endTime: Timestamp;
  bookedBy: string;
  sport: string;
  createdAt: Timestamp;
}

export interface Team {
  id: string;
  name: string;
  village: string;
  slogan?: string;
  captainId: string;
  members: string[];
  logoUrl?: string;
}

export interface Challenge {
  id: string;
  posterId: string;
  teamId?: string;
  message: string;
  sport: string;
  scheduledAt: Timestamp;
  status: 'open' | 'accepted' | 'cancelled';
  createdAt: Timestamp;
}

export interface ChallengeReply {
  id: string;
  posterId: string;
  teamId?: string;
  message: string;
  createdAt: Timestamp;
}

export interface MatchResult {
  id: string;
  groundId: string;
  teamA: { id?: string; name: string; score: number };
  teamB: { id?: string; name: string; score: number };
  winnerId?: string;
  summary: string;
  sport: string;
  playedAt: Timestamp;
  createdAt: Timestamp;
}

export interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  teamId?: string;
  village?: string;
}
