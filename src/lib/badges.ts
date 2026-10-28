import type { BadgeId } from './types';

export const BADGES: { id: BadgeId; name: string; how: string }[] = [
  { id: 'founding_strider', name: 'Founding Strider', how: 'Planned the first meetup in an area with none' },
  { id: 'early_riser', name: 'Early Riser', how: 'Five meetups that started before 9 AM' },
  { id: 'all_weather', name: 'All Weather', how: 'Has strided in both rain and heat' },
  { id: 'trailblazer', name: 'Trailblazer', how: 'Organised five or more meetups' },
  { id: 'anchor', name: 'Anchor', how: '30 days of group check-ins in a row' },
  { id: 'adventure_ready', name: 'Adventure Ready', how: 'Finished a hike or adventure meetup' },
  { id: 'good_energy', name: 'Good Energy', how: 'Good ratings from five different people' },
];

export const badgeName = (id: BadgeId) => BADGES.find((b) => b.id === id)?.name ?? id;
