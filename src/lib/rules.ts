// Stridemates business rules as pure functions.
// The demo backend uses these directly; the database (supabase/migrations)
// enforces the same rules server side. Keep the two in step.

import type { Activity, BadgeId, ReportCategory } from './types';

// ---------- Time ----------
// Nigeria is UTC+1 all year (no daylight saving), so local day maths is simple.
const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function localDayKey(iso: string): string {
  const d = new Date(new Date(iso).getTime() + LAGOS_OFFSET_MS);
  return d.toISOString().slice(0, 10);
}

export function localHour(iso: string): number {
  return new Date(new Date(iso).getTime() + LAGOS_OFFSET_MS).getUTCHours();
}

// ---------- Distance ----------
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// ---------- Feed ranking ----------
// 1. Time first: soonest day first.
// 2. Distance second: within the same day, closer areas first.
// 3. Activity match third: within the same day and distance, preferred activities first.
export const FEED_RADIUS_KM = 15;

export type RankableMeetup = { id: string; startsAt: string; activity: Activity; areaLat: number; areaLng: number };

export function rankFeed<T extends RankableMeetup>(
  meetups: T[],
  home: { lat: number; lng: number },
  preferred: Activity[],
  now: Date,
): T[] {
  const nowMs = now.getTime();
  return meetups
    .filter((m) => new Date(m.startsAt).getTime() > nowMs - 60 * 60 * 1000) // hide once an hour past start
    .map((m) => ({ m, km: distanceKm(home, { lat: m.areaLat, lng: m.areaLng }) }))
    .filter((x) => x.km <= FEED_RADIUS_KM)
    .sort((a, b) => {
      const day = localDayKey(a.m.startsAt).localeCompare(localDayKey(b.m.startsAt));
      if (day !== 0) return day;
      const dist = Math.round(a.km) - Math.round(b.km); // whole km so tiny differences don't dominate
      if (dist !== 0) return dist;
      const match = Number(preferred.includes(b.m.activity)) - Number(preferred.includes(a.m.activity));
      if (match !== 0) return match;
      return new Date(a.m.startsAt).getTime() - new Date(b.m.startsAt).getTime();
    })
    .map((x) => x.m);
}

// ---------- Access rules ----------
// New users may hold one active meetup (pending or confirmed, not yet finished)
// until they complete their first meetup.
export function joinBlockReason(meetupsCompleted: number, activeMemberships: number): string | null {
  if (meetupsCompleted === 0 && activeMemberships >= 1) {
    return 'New Striders can join one meetup at a time. Finish your first stride and everything opens up.';
  }
  return null;
}

export const canCreateGroup = (meetupsCompleted: number): boolean => meetupsCompleted >= 1;

// ---------- Group lifespan ----------
export const GROUP_NUDGE_DAYS = 90;
export const GROUP_ARCHIVE_AFTER_NUDGE_DAYS = 30;

export function groupLifecycle(lastActivityIso: string, now: Date): 'active' | 'nudge' | 'archive' {
  const idleDays = (now.getTime() - new Date(lastActivityIso).getTime()) / DAY_MS;
  if (idleDays >= GROUP_NUDGE_DAYS + GROUP_ARCHIVE_AFTER_NUDGE_DAYS) return 'archive';
  if (idleDays >= GROUP_NUDGE_DAYS) return 'nudge';
  return 'active';
}

// ---------- Reporting ----------
export const URGENT_CATEGORIES: ReportCategory[] = ['sexual_harassment', 'physical_threat', 'theft'];
export const isUrgent = (c: ReportCategory): boolean => URGENT_CATEGORIES.includes(c);

// What happens when a moderator upholds a report.
// priorUpheldMinor = upheld minor offences on record BEFORE this one.
export function offenceOutcome(category: ReportCategory, priorUpheldMinor: number): 'warning' | 'suspension' | 'deletion' {
  if (isUrgent(category)) return 'deletion'; // urgent: suspended on report, deleted on confirmation
  const n = priorUpheldMinor + 1;
  if (n === 1) return 'warning';
  if (n === 2) return 'suspension';
  return 'deletion';
}

export const TEMP_SUSPENSION_DAYS = 14;

// ---------- Ratings ----------
// Scores: 4 great, 3 good, 2 okay, 1 not great. Experience-based, not person-based.
// A positive rating counts towards everyone who checked in to that meetup, except the rater.
export const isPositive = (score: number): boolean => score >= 3;

// ---------- Badges ----------
export const EARLY_RISER_MEETUPS = 5; // meetups starting before 9:00 local time
export const EARLY_RISER_BEFORE_HOUR = 9;
export const TRAILBLAZER_ORGANISED = 5;
export const ANCHOR_STREAK_DAYS = 30;
export const GOOD_ENERGY_RATERS = 5;

export type BadgeStats = {
  morningMeetupsAttended: number;
  weatherAttended: { rain: boolean; heat: boolean };
  meetupsOrganisedThatHappened: number;
  longestGroupStreakDays: number;
  adventureOrHikeAttended: number;
  distinctPositiveRaters: number;
  foundedAnArea: boolean;
};

export function computeBadges(s: BadgeStats): BadgeId[] {
  const out: BadgeId[] = [];
  if (s.foundedAnArea) out.push('founding_strider');
  if (s.morningMeetupsAttended >= EARLY_RISER_MEETUPS) out.push('early_riser');
  if (s.weatherAttended.rain && s.weatherAttended.heat) out.push('all_weather');
  if (s.meetupsOrganisedThatHappened >= TRAILBLAZER_ORGANISED) out.push('trailblazer');
  if (s.longestGroupStreakDays >= ANCHOR_STREAK_DAYS) out.push('anchor');
  if (s.adventureOrHikeAttended >= 1) out.push('adventure_ready');
  if (s.distinctPositiveRaters >= GOOD_ENERGY_RATERS) out.push('good_energy');
  return out;
}

// Which badge to show on a meetup card when someone has several.
const BADGE_PRIORITY: BadgeId[] = [
  'trailblazer',
  'good_energy',
  'anchor',
  'founding_strider',
  'early_riser',
  'all_weather',
  'adventure_ready',
];
export function topBadge(badges: BadgeId[]): BadgeId | null {
  return BADGE_PRIORITY.find((b) => badges.includes(b)) ?? null;
}

// Longest run of consecutive local days in a list of 'YYYY-MM-DD' keys.
export function longestStreak(dayKeys: string[]): number {
  const days = Array.from(new Set(dayKeys)).sort();
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const k of days) {
    const t = Date.parse(k + 'T00:00:00Z');
    run = prev !== null && t - prev === DAY_MS ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

// ---------- In-person recognition ----------
export const PAIR_SYMBOLS = ['Flame', 'Wave', 'Leaf', 'Star', 'Bolt', 'Sun', 'Moon', 'Arrow'] as const;
export const PAIR_COLOUR_NAMES = ['Blue', 'Green', 'Orange', 'Purple', 'Teal', 'Red', 'Gold', 'Navy'] as const;

export function makeSessionSecret(rand: () => number = Math.random): { code: string; pairColour: string; pairSymbol: string } {
  const n = 100 + Math.floor(rand() * 900);
  return {
    code: `STRIDE-${n}`,
    pairColour: PAIR_COLOUR_NAMES[Math.floor(rand() * PAIR_COLOUR_NAMES.length)],
    pairSymbol: PAIR_SYMBOLS[Math.floor(rand() * PAIR_SYMBOLS.length)],
  };
}

// ---------- Profile checks ----------
const ALIAS_RE = /^[A-Za-z0-9_]{3,20}$/;
export function aliasProblem(alias: string): string | null {
  if (!ALIAS_RE.test(alias)) return 'Use 3 to 20 letters, numbers or underscores.';
  return null;
}

// Light guard for the "never share contact details" rule in chat and profile text.
const CONTACT_PATTERNS = [
  /(\+?234|0)[789][01]\d[\s-]?\d{3}[\s-]?\d{4}/, // Nigerian mobile numbers
  /\b\d{10,}\b/, // long digit runs
  /[\w.+-]+@[\w-]+\.[\w.]+/, // emails
  /(^|\s)@[A-Za-z0-9_.]{3,}/, // social handles
  /\b(instagram|insta|whatsapp|snapchat|tiktok|twitter|facebook)\b/i,
];
export function looksLikeContactDetails(text: string): boolean {
  return CONTACT_PATTERNS.some((re) => re.test(text));
}
