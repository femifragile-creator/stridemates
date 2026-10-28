export const ACTIVITIES = ['Walking', 'Running', 'Hiking', 'Gym', 'Cycling', 'Picnic', 'Adventure'] as const;
export type Activity = (typeof ACTIVITIES)[number];

export const TIMES = ['Early morning', 'Morning', 'Afternoon', 'Evening', 'Flexible'] as const;
export type PreferredTime = (typeof TIMES)[number];

export type Area = {
  id: string;
  city: 'Ibadan' | 'Lagos' | 'Abuja';
  name: string;
  lat: number; // approximate neighbourhood centre, never a user's position
  lng: number;
};

export type BadgeId =
  | 'founding_strider'
  | 'early_riser'
  | 'all_weather'
  | 'trailblazer'
  | 'anchor'
  | 'adventure_ready'
  | 'good_energy';

export type Profile = {
  id: string;
  alias: string;
  avatar: number; // index into the curated avatar set
  personality: string;
  activities: Activity[];
  preferredTime: PreferredTime;
  areaId: string;
  meetupsCompleted: number;
  badges: BadgeId[];
};

export type MeetupSummary = {
  id: string;
  activity: Activity;
  areaId: string;
  landmark: string;
  startsAt: string; // ISO timestamp
  maxSize: number;
  confirmedCount: number;
  vibe: string;
  organiser: { id: string; alias: string; avatar: number; topBadge: BadgeId | null; meetupsCompleted: number };
  approval: 'auto' | 'manual';
};

export type MembershipStatus = 'none' | 'pending' | 'confirmed' | 'declined';

export type MeetupSecret = { code: string; pairColour: string; pairSymbol: string };

export type MeetupDetail = MeetupSummary & {
  myStatus: MembershipStatus;
  isOrganiser: boolean;
  checkedIn: boolean;
  hasRated: boolean;
  secret: MeetupSecret | null; // only for confirmed members and the organiser
};

export type BoardEntry = { userId: string; alias: string; avatar: number; arrived: boolean; isMe: boolean };

export type ChatMessage = { id: string; userId: string; alias: string; avatar: number; text: string; sentAt: string; mine: boolean };

export type Weather = 'clear' | 'rain' | 'heat';

export type ReportCategory = 'disrespect' | 'bullying' | 'sexual_harassment' | 'physical_threat' | 'theft';

export type GroupAnswer = 'striding' | 'sitting_out' | 'maybe';

export type StrideGroup = {
  id: string;
  name: string;
  activity: Activity;
  areaId: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  schedule: string; // e.g. "Every day, 6:00 AM"
  memberCount: number;
  myRole: 'organiser' | 'member' | 'pending' | 'none';
  state: 'active' | 'archived';
  todayAnswer: GroupAnswer | null;
  stridingToday: { userId: string; alias: string; avatar: number }[];
};

export type NewMeetup = {
  activity: Activity;
  areaId: string;
  landmark: string;
  startsAt: string;
  maxSize: number;
  vibe: string;
  approval: 'auto' | 'manual';
};
