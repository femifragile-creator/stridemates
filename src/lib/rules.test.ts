import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  rankFeed,
  joinBlockReason,
  canCreateGroup,
  groupLifecycle,
  offenceOutcome,
  computeBadges,
  topBadge,
  longestStreak,
  makeSessionSecret,
  aliasProblem,
  looksLikeContactDetails,
  localDayKey,
  distanceKm,
} from './rules.ts';

const bodija = { lat: 7.4255, lng: 3.915 };
const agodi = { lat: 7.41, lng: 3.91 };
const lekki = { lat: 6.4474, lng: 3.4723 };
const now = new Date('2026-10-28T10:00:00Z');

test('feed ranks by day, then distance, then activity match', () => {
  const m = (id: string, startsAt: string, activity: any, at: { lat: number; lng: number }) => ({
    id, startsAt, activity, areaLat: at.lat, areaLng: at.lng,
  });
  const ranked = rankFeed(
    [
      m('sun-near', '2026-11-01T06:00:00Z', 'Walking', bodija),
      m('sat-far', '2026-10-31T05:00:00Z', 'Walking', agodi),
      m('sat-near-cycling', '2026-10-31T07:00:00Z', 'Cycling', bodija),
      m('sat-near-walking', '2026-10-31T08:00:00Z', 'Walking', bodija),
      m('lagos', '2026-10-30T06:00:00Z', 'Walking', lekki),
      m('past', '2026-10-27T06:00:00Z', 'Walking', bodija),
    ],
    bodija,
    ['Walking'],
    now,
  ).map((x) => x.id);
  assert.deepEqual(ranked, ['sat-near-walking', 'sat-near-cycling', 'sat-far', 'sun-near']);
});

test('local day uses Nigerian time', () => {
  assert.equal(localDayKey('2026-10-30T23:30:00Z'), '2026-10-31');
});

test('distance between Bodija and Agodi is a couple of km', () => {
  const d = distanceKm(bodija, agodi);
  assert.ok(d > 1 && d < 3, String(d));
});

test('new users hold one meetup at a time', () => {
  assert.equal(joinBlockReason(0, 0), null);
  assert.ok(joinBlockReason(0, 1));
  assert.equal(joinBlockReason(1, 3), null);
});

test('group creation needs one completed meetup', () => {
  assert.equal(canCreateGroup(0), false);
  assert.equal(canCreateGroup(1), true);
});

test('group lifecycle: nudge at 90 idle days, archive 30 days later', () => {
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
  assert.equal(groupLifecycle(daysAgo(10), now), 'active');
  assert.equal(groupLifecycle(daysAgo(95), now), 'nudge');
  assert.equal(groupLifecycle(daysAgo(121), now), 'archive');
});

test('offence ladder', () => {
  assert.equal(offenceOutcome('disrespect', 0), 'warning');
  assert.equal(offenceOutcome('bullying', 1), 'suspension');
  assert.equal(offenceOutcome('disrespect', 2), 'deletion');
  assert.equal(offenceOutcome('physical_threat', 0), 'deletion');
});

test('badges', () => {
  const none = {
    morningMeetupsAttended: 0, weatherAttended: { rain: false, heat: false }, meetupsOrganisedThatHappened: 0,
    longestGroupStreakDays: 0, adventureOrHikeAttended: 0, distinctPositiveRaters: 0, foundedAnArea: false,
  };
  assert.deepEqual(computeBadges(none), []);
  const lots = { ...none, morningMeetupsAttended: 5, weatherAttended: { rain: true, heat: true }, meetupsOrganisedThatHappened: 5,
    longestGroupStreakDays: 30, adventureOrHikeAttended: 1, distinctPositiveRaters: 5, foundedAnArea: true };
  assert.equal(computeBadges(lots).length, 7);
  assert.equal(topBadge(['early_riser', 'trailblazer']), 'trailblazer');
  assert.equal(topBadge([]), null);
});

test('streaks', () => {
  assert.equal(longestStreak(['2026-10-01', '2026-10-02', '2026-10-04', '2026-10-05', '2026-10-06']), 3);
  assert.equal(longestStreak([]), 0);
});

test('session secret shape', () => {
  const s = makeSessionSecret(() => 0.5);
  assert.match(s.code, /^STRIDE-\d{3}$/);
  assert.ok(s.pairColour && s.pairSymbol);
});

test('alias and contact checks', () => {
  assert.equal(aliasProblem('SundayStrider'), null);
  assert.ok(aliasProblem('Ada Obi'));
  assert.ok(looksLikeContactDetails('call me 08031234567'));
  assert.ok(looksLikeContactDetails('my insta is @ada.runs'));
  assert.ok(looksLikeContactDetails('ada@example.com'));
  assert.equal(looksLikeContactDetails('See you at 6 by the gate'), false);
});
