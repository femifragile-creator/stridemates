import type {
  Activity,
  BoardEntry,
  ChatMessage,
  GroupAnswer,
  MeetupDetail,
  MeetupSummary,
  NewMeetup,
  Profile,
  ReportCategory,
  StrideGroup,
  Weather,
} from '../types';

export type ProfileInput = Omit<Profile, 'id' | 'meetupsCompleted' | 'badges'>;
export type Unsubscribe = () => void;
export type JoinRequest = { userId: string; alias: string; avatar: number; why: string; note: string; meetupsCompleted: number };
// Whether email and phone are both confirmed (both are required).
export type Verification = { email: boolean; phone: boolean };

// Everything the screens need from a backend. Two implementations:
//   demo.ts     — in-memory, runs with no setup (sample Ibadan data)
//   supabase.ts — the real thing, used when Supabase keys are configured
export interface Api {
  mode: 'demo' | 'live';

  // Verification. Codes are sent by email and SMS; neither is ever shown to other users.
  hasSession(): Promise<boolean>;
  verification(): Promise<Verification>;
  startEmail(email: string): Promise<void>;
  confirmEmail(email: string, code: string): Promise<void>;
  startPhone(phone: string): Promise<void>;
  confirmPhone(phone: string, code: string): Promise<void>;
  signOut(): Promise<void>;

  getMyProfile(): Promise<Profile | null>;
  saveProfile(p: ProfileInput): Promise<Profile>;

  feed(areaId: string, activity: Activity | null): Promise<MeetupSummary[]>;
  getMeetup(id: string): Promise<MeetupDetail>;
  createMeetup(m: NewMeetup): Promise<{ id: string; foundedArea: boolean }>;
  requestToJoin(id: string, why: string, note: string): Promise<'pending' | 'confirmed'>;
  leaveMeetup(id: string): Promise<void>;
  // Organiser only: pending join requests and the decision on each.
  joinRequests(id: string): Promise<JoinRequest[]>;
  decideRequest(id: string, userId: string, approve: boolean): Promise<void>;

  listMessages(meetupId: string): Promise<ChatMessage[]>;
  sendMessage(meetupId: string, text: string): Promise<void>;
  onMessages(meetupId: string, cb: () => void): Unsubscribe;

  board(meetupId: string): Promise<BoardEntry[]>;
  onBoard(meetupId: string, cb: () => void): Unsubscribe;
  checkIn(meetupId: string): Promise<void>;
  rate(meetupId: string, score: number, weather: Weather | null): Promise<void>;
  report(input: { reportedUserId: string; meetupId?: string; groupId?: string; category: ReportCategory; details: string }): Promise<void>;

  groups(areaId: string): Promise<StrideGroup[]>;
  groupCheckIn(groupId: string, answer: GroupAnswer): Promise<void>;
  requestGroupJoin(groupId: string, why: string, note: string): Promise<void>;
  createGroup(g: { name: string; activity: Activity; areaId: string; frequency: StrideGroup['frequency']; schedule: string }): Promise<string>;

  // Demo-only shortcuts so a single tester can walk the whole journey.
  demo?: {
    approve(meetupId: string): Promise<void>;
    startMeetupNow(meetupId: string): Promise<void>;
  };
}
