// In-memory backend with sample Ibadan data. Lets anyone run the app with
// zero setup. Applies the same rules as the database via ../rules.
import { AREAS, areaById } from '../areas';
import {
  canCreateGroup,
  computeBadges,
  distanceKm,
  isPositive,
  joinBlockReason,
  localDayKey,
  localHour,
  longestStreak,
  makeSessionSecret,
  rankFeed,
  topBadge,
} from '../rules';
import type {
  Activity,
  BadgeId,
  BoardEntry,
  ChatMessage,
  GroupAnswer,
  MeetupDetail,
  MeetupSecret,
  MeetupSummary,
  MembershipStatus,
  Profile,
  StrideGroup,
  Weather,
} from '../types';
import type { Api, ProfileInput } from './types';

const ME = 'me';
const HOUR = 3600_000;

// Local Nigerian time (UTC+1) `days` from today at hh:mm, as ISO.
function at(days: number, hh: number, mm = 0): string {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days, hh - 1, mm));
  return d.toISOString();
}

type Person = { id: string; alias: string; avatar: number; badges: BadgeId[]; completed: number };
type Member = { status: MembershipStatus; checkedIn: boolean };
type DemoMeetup = Omit<MeetupSummary, 'confirmedCount' | 'organiser'> & { organiserId: string; foundedArea: boolean };

const people: Record<string, Person> = {
  u1: { id: 'u1', alias: 'MorningMiles', avatar: 2, badges: ['trailblazer', 'early_riser'], completed: 23 },
  u2: { id: 'u2', alias: 'HillChaser', avatar: 1, badges: ['early_riser'], completed: 41 },
  u3: { id: 'u3', alias: 'PedalPal', avatar: 3, badges: ['all_weather'], completed: 12 },
  u4: { id: 'u4', alias: 'QuietPacer', avatar: 4, badges: ['good_energy'], completed: 8 },
  u5: { id: 'u5', alias: 'EarlyBird', avatar: 5, badges: ['anchor'], completed: 30 },
};

let me: (ProfileInput & { id: string }) | null = null;
let session = false;
let phoneVerified = false;

const meetups: DemoMeetup[] = [
  { id: 'm1', activity: 'Walking', areaId: 'ibadan-bodija', landmark: 'Bodija Market, main entrance', startsAt: at(3, 6), maxSize: 6, vibe: 'Easy pace and lots of talking. Nobody gets left behind.', approval: 'manual', organiserId: 'u1', foundedArea: true },
  { id: 'm2', activity: 'Running', areaId: 'ibadan-bodija', landmark: 'Secretariat road junction', startsAt: at(3, 6, 30), maxSize: 8, vibe: '5K at a pace where you can still talk. Walk breaks are fine.', approval: 'auto', organiserId: 'u2', foundedArea: false },
  { id: 'm3', activity: 'Cycling', areaId: 'ibadan-bodija', landmark: 'Bodija Market, car park side', startsAt: at(4, 7), maxSize: 5, vibe: 'Flat route, about an hour. Bring water and a helmet.', approval: 'manual', organiserId: 'u3', foundedArea: false },
  { id: 'm4', activity: 'Picnic', areaId: 'ibadan-agodi', landmark: 'Agodi Gardens, front gate', startsAt: at(4, 16), maxSize: 10, vibe: 'Short walk round the gardens, then food on the grass.', approval: 'manual', organiserId: 'u4', foundedArea: true },
];
const members: Record<string, Record<string, Member>> = {
  m1: { u1: { status: 'confirmed', checkedIn: false }, u2: { status: 'confirmed', checkedIn: false }, u4: { status: 'confirmed', checkedIn: false } },
  m2: { u2: { status: 'confirmed', checkedIn: false }, u5: { status: 'confirmed', checkedIn: false }, u1: { status: 'confirmed', checkedIn: false } },
  m3: { u3: { status: 'confirmed', checkedIn: false }, u5: { status: 'confirmed', checkedIn: false } },
  m4: { u4: { status: 'confirmed', checkedIn: false }, u1: { status: 'confirmed', checkedIn: false }, u5: { status: 'confirmed', checkedIn: false } },
};
const secrets: Record<string, MeetupSecret> = {
  m1: { code: 'STRIDE-447', pairColour: 'Blue', pairSymbol: 'Flame' },
  m2: { code: 'STRIDE-218', pairColour: 'Green', pairSymbol: 'Bolt' },
  m3: { code: 'STRIDE-903', pairColour: 'Purple', pairSymbol: 'Wave' },
  m4: { code: 'STRIDE-561', pairColour: 'Gold', pairSymbol: 'Sun' },
};
const messages: Record<string, ChatMessage[]> = {};
const ratings: Record<string, { rater: string; score: number; weather: Weather | null }[]> = {};

type DemoGroup = Omit<StrideGroup, 'memberCount' | 'myRole' | 'todayAnswer' | 'stridingToday'> & { organiserId: string; members: Record<string, 'pending' | 'confirmed'>; checkins: Record<string, Record<string, GroupAnswer>> };
const groups: DemoGroup[] = [
  {
    id: 'g1', name: 'Bodija Dawn Walkers', activity: 'Walking', areaId: 'ibadan-bodija', frequency: 'daily', schedule: 'Every day, 6:00 AM', state: 'active', organiserId: 'u1',
    members: { u1: 'confirmed', u2: 'confirmed', u5: 'confirmed' },
    checkins: { [localDayKey(new Date().toISOString())]: { u1: 'striding', u2: 'striding', u5: 'striding' } },
  },
];

// ---------- tiny event bus for "live" updates ----------
const listeners: Record<string, Set<() => void>> = {};
const on = (key: string, cb: () => void) => {
  (listeners[key] ??= new Set()).add(cb);
  return () => listeners[key]?.delete(cb);
};
const emit = (key: string) => listeners[key]?.forEach((cb) => cb());
const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));

// ---------- helpers ----------
const person = (id: string): Person => {
  if (id === ME && me) return { id: ME, alias: me.alias, avatar: me.avatar, badges: myBadges(), completed: myCompleted() };
  return people[id];
};
const confirmedCount = (mid: string) => Object.values(members[mid] ?? {}).filter((m) => m.status === 'confirmed').length;
const hasStarted = (m: DemoMeetup) => new Date(m.startsAt).getTime() <= Date.now();

function myCompleted(): number {
  return meetups.filter((m) => members[m.id]?.[ME]?.checkedIn && hasStarted(m)).length;
}
function myActive(): number {
  return meetups.filter((m) => {
    const mm = members[m.id]?.[ME];
    return mm && (mm.status === 'pending' || mm.status === 'confirmed') && !mm.checkedIn &&
      new Date(m.startsAt).getTime() > Date.now() - 3 * HOUR && m.organiserId !== ME;
  }).length;
}
function myBadges(): BadgeId[] {
  const attended = meetups.filter((m) => members[m.id]?.[ME]?.checkedIn && hasStarted(m));
  const weather = attended.flatMap((m) => (ratings[m.id] ?? []).map((r) => r.weather));
  const raters = new Set(
    attended.flatMap((m) => (ratings[m.id] ?? []).filter((r) => r.rater !== ME && isPositive(r.score) && members[m.id]?.[r.rater]?.checkedIn).map((r) => r.rater)),
  );
  const myGroupDays = groups.flatMap((g) => Object.entries(g.checkins).filter(([, a]) => a[ME] === 'striding').map(([d]) => d));
  return computeBadges({
    foundedAnArea: meetups.some((m) => m.organiserId === ME && m.foundedArea),
    morningMeetupsAttended: attended.filter((m) => localHour(m.startsAt) < 9).length,
    weatherAttended: { rain: weather.includes('rain'), heat: weather.includes('heat') },
    meetupsOrganisedThatHappened: meetups.filter((m) => m.organiserId === ME && hasStarted(m) && Object.values(members[m.id]).filter((x) => x.checkedIn).length >= 2).length,
    longestGroupStreakDays: longestStreak(myGroupDays),
    adventureOrHikeAttended: attended.filter((m) => m.activity === 'Hiking' || m.activity === 'Adventure').length,
    distinctPositiveRaters: raters.size,
  });
}
function summary(m: DemoMeetup): MeetupSummary {
  const o = person(m.organiserId);
  const { organiserId, foundedArea, ...rest } = m;
  return { ...rest, confirmedCount: confirmedCount(m.id), organiser: { id: o.id, alias: o.alias, avatar: o.avatar, topBadge: topBadge(o.badges), meetupsCompleted: o.completed } };
}
function requireProfile() {
  if (!me) throw new Error('Finish your profile first.');
}
function fail(msg: string): never {
  throw new Error(msg);
}

export const demoApi: Api = {
  mode: 'demo',

  async hasSession() { return session; },
  async verification() { return { email: session, phone: phoneVerified }; },
  async startEmail(email) { await wait(); if (!/.+@.+\..+/.test(email)) fail('Enter a valid email address.'); },
  async confirmEmail(_e, code) { await wait(); if (!/^\d{6}$/.test(code)) fail('Enter the 6-digit code. In demo mode any 6 digits work.'); session = true; },
  async startPhone(phone) { await wait(); if (phone.replace(/\D/g, '').length < 10) fail('Enter a valid phone number.'); },
  async confirmPhone(_p, code) { await wait(); if (!/^\d{6}$/.test(code)) fail('Enter the 6-digit code. In demo mode any 6 digits work.'); phoneVerified = true; },
  async signOut() { session = false; phoneVerified = false; },

  async getMyProfile() {
    if (!me) return null;
    return { ...me, meetupsCompleted: myCompleted(), badges: myBadges() } as Profile;
  },
  async saveProfile(p) {
    await wait();
    const taken = Object.values(people).some((x) => x.alias.toLowerCase() === p.alias.toLowerCase());
    if (taken) fail('That alias is taken. Try another.');
    me = { ...p, id: ME };
    return (await demoApi.getMyProfile())!;
  },

  async feed(areaId, activity) {
    await wait();
    const home = areaById(areaId)!;
    const rows = meetups
      .filter((m) => !activity || m.activity === activity)
      .map((m) => { const a = areaById(m.areaId)!; return { ...summary(m), areaLat: a.lat, areaLng: a.lng }; });
    return rankFeed(rows, home, me?.activities ?? [], new Date());
  },

  async getMeetup(id) {
    await wait(80);
    const m = meetups.find((x) => x.id === id) ?? fail('Meetup not found.');
    const mine = members[id]?.[ME];
    const confirmed = mine?.status === 'confirmed';
    return {
      ...summary(m),
      myStatus: mine?.status ?? 'none',
      isOrganiser: m.organiserId === ME,
      checkedIn: !!mine?.checkedIn,
      hasRated: !!ratings[id]?.some((r) => r.rater === ME),
      secret: confirmed ? secrets[id] : null,
    } satisfies MeetupDetail;
  },

  async createMeetup(input) {
    requireProfile();
    await wait();
    if (new Date(input.startsAt).getTime() <= Date.now()) fail('Pick a time in the future.');
    const id = 'm' + (meetups.length + 1) + '-' + Date.now();
    const foundedArea = !meetups.some((m) => m.areaId === input.areaId);
    meetups.push({ ...input, id, organiserId: ME, foundedArea });
    members[id] = { [ME]: { status: 'confirmed', checkedIn: false } };
    secrets[id] = makeSessionSecret();
    return { id, foundedArea };
  },

  async requestToJoin(id, why, note) {
    requireProfile();
    await wait();
    const m = meetups.find((x) => x.id === id) ?? fail('Meetup not found.');
    if (m.organiserId === ME) fail("You're organising this one.");
    if (hasStarted(m)) fail('This meetup has already started.');
    if (why.trim().length < 3 || note.trim().length < 3) fail("Say a little about why you're interested and who you are.");
    const block = joinBlockReason(myCompleted(), myActive());
    if (block) fail(block);
    if (confirmedCount(id) >= m.maxSize) fail('This meetup is full.');
    const status = m.approval === 'auto' ? 'confirmed' : 'pending';
    members[id][ME] = { status, checkedIn: false };
    return status;
  },

  async leaveMeetup(id) {
    const mm = members[id]?.[ME];
    if (mm && !mm.checkedIn) mm.status = 'none';
  },

  async joinRequests() {
    return []; // sample organisers are other people; your own meetups get requests in live mode
  },
  async decideRequest() {},

  async listMessages(mid) {
    if (members[mid]?.[ME]?.status !== 'confirmed') return [];
    return messages[mid] ?? [];
  },
  async sendMessage(mid, text) {
    if (members[mid]?.[ME]?.status !== 'confirmed') fail('Chat opens once you are confirmed.');
    const p = person(ME);
    (messages[mid] ??= []).push({ id: String(Date.now()), userId: ME, alias: p.alias, avatar: p.avatar, text, sentAt: new Date().toISOString(), mine: true });
    emit('chat:' + mid);
  },
  onMessages: (mid, cb) => on('chat:' + mid, cb),

  async board(mid) {
    return Object.entries(members[mid] ?? {})
      .filter(([, m]) => m.status === 'confirmed')
      .map(([uid, m]): BoardEntry => { const p = person(uid); return { userId: uid, alias: p.alias, avatar: p.avatar, arrived: m.checkedIn, isMe: uid === ME }; });
  },
  onBoard: (mid, cb) => on('board:' + mid, cb),

  async checkIn(mid) {
    const m = meetups.find((x) => x.id === mid) ?? fail('Meetup not found.');
    if (members[mid]?.[ME]?.status !== 'confirmed') fail('Only confirmed members can check in.');
    const t = new Date(m.startsAt).getTime();
    if (Date.now() < t - HOUR || Date.now() > t + 3 * HOUR) fail('Check-in opens an hour before the start time.');
    members[mid][ME].checkedIn = true;
    emit('board:' + mid);
  },

  async rate(mid, score, weather) {
    const m = meetups.find((x) => x.id === mid) ?? fail('Meetup not found.');
    if (!members[mid]?.[ME]?.checkedIn || !hasStarted(m)) fail("You can rate a meetup after you've checked in.");
    if (ratings[mid]?.some((r) => r.rater === ME)) fail("You've already rated this one.");
    (ratings[mid] ??= []).push({ rater: ME, score, weather });
  },

  async report() {
    await wait();
  },

  async groups(areaId) {
    await wait();
    const home = areaById(areaId)!;
    const today = localDayKey(new Date().toISOString());
    return groups
      .filter((g) => distanceKm(home, areaById(g.areaId)!) <= 15)
      .map((g): StrideGroup => {
        const role = g.organiserId === ME ? 'organiser' : g.members[ME] === 'confirmed' ? 'member' : g.members[ME] === 'pending' ? 'pending' : 'none';
        const answers = g.checkins[today] ?? {};
        const { organiserId, members: mem, checkins, ...rest } = g;
        return {
          ...rest,
          memberCount: Object.values(mem).filter((s) => s === 'confirmed').length,
          myRole: role,
          todayAnswer: answers[ME] ?? null,
          stridingToday: Object.entries(answers).filter(([, a]) => a === 'striding').map(([uid]) => { const p = person(uid); return { userId: uid, alias: p.alias, avatar: p.avatar }; }),
        };
      });
  },
  async groupCheckIn(gid, answer) {
    const g = groups.find((x) => x.id === gid) ?? fail('Group not found.');
    if (g.members[ME] !== 'confirmed') fail('Only group members can check in.');
    const today = localDayKey(new Date().toISOString());
    (g.checkins[today] ??= {})[ME] = answer;
    g.state = 'active';
  },
  async requestGroupJoin(gid, why, note) {
    requireProfile();
    if (why.trim().length < 3 || note.trim().length < 3) fail("Say a little about why you're interested and who you are.");
    const g = groups.find((x) => x.id === gid) ?? fail('Group not found.');
    g.members[ME] = 'confirmed'; // demo: the organiser says yes straight away
  },
  async createGroup(input) {
    requireProfile();
    if (!canCreateGroup(myCompleted())) fail('You can start a Stride Group after your first meetup.');
    const id = 'g' + Date.now();
    groups.push({ id, name: input.name, activity: input.activity, areaId: input.areaId, frequency: input.frequency, schedule: input.schedule, state: 'active', organiserId: ME, members: { [ME]: 'confirmed' }, checkins: {} });
    return id;
  },

  demo: {
    async approve(mid) {
      const mm = members[mid]?.[ME];
      if (!mm || mm.status !== 'pending') return;
      mm.status = 'confirmed';
      const m = meetups.find((x) => x.id === mid)!;
      const o = person(m.organiserId);
      const others = Object.keys(members[mid]).filter((u) => u !== ME && u !== m.organiserId).map(person);
      const t = new Date().toISOString();
      messages[mid] = [
        { id: 'a', userId: o.id, alias: o.alias, avatar: o.avatar, text: `Welcome, everyone. Look for ${secrets[mid].pairColour} ${secrets[mid].pairSymbol} on your screen when you arrive.`, sentAt: t, mine: false },
        ...(others[0] ? [{ id: 'b', userId: others[0].id, alias: others[0].alias, avatar: others[0].avatar, text: "I'll be there five minutes early.", sentAt: t, mine: false }] : []),
        ...(others[1] ? [{ id: 'c', userId: others[1].id, alias: others[1].alias, avatar: others[1].avatar, text: 'First time at this one. Is the pace really easy?', sentAt: t, mine: false }] : []),
        { id: 'd', userId: o.id, alias: o.alias, avatar: o.avatar, text: 'Very easy. If you can talk, you are going fast enough.', sentAt: t, mine: false },
      ];
      emit('chat:' + mid);
    },
    async startMeetupNow(mid) {
      const m = meetups.find((x) => x.id === mid);
      if (!m) return;
      m.startsAt = new Date(Date.now() - 5 * 60_000).toISOString();
      const others = Object.keys(members[mid]).filter((u) => u !== ME);
      others.slice(0, 2).forEach((u) => (members[mid][u].checkedIn = true));
      emit('board:' + mid);
    },
  },
};

export const DEMO_AREAS = AREAS;
