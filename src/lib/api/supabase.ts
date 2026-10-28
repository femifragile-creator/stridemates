// Live backend on Supabase. Rules are enforced in the database
// (supabase/migrations); this file only calls it and reshapes the results.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { topBadge } from '../rules';
import type { Activity, BadgeId, BoardEntry, ChatMessage, MeetupSummary, Profile, StrideGroup } from '../types';
import type { Api } from './types';

type FeedRow = {
  id: string; activity: Activity; area_id: string; landmark: string; starts_at: string; max_size: number;
  confirmed_count: number; vibe: string; approval: 'auto' | 'manual'; organiser_id: string; organiser_alias: string;
  organiser_avatar: number; organiser_badges: BadgeId[]; organiser_completed: number;
};

const toSummary = (r: FeedRow): MeetupSummary => ({
  id: r.id, activity: r.activity, areaId: r.area_id, landmark: r.landmark, startsAt: r.starts_at,
  maxSize: r.max_size, confirmedCount: r.confirmed_count, vibe: r.vibe, approval: r.approval,
  organiser: { id: r.organiser_id, alias: r.organiser_alias, avatar: r.organiser_avatar, topBadge: topBadge(r.organiser_badges ?? []), meetupsCompleted: r.organiser_completed },
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function check(res: { data: any; error: { message: string } | null }): any {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

const localToday = () => new Date(Date.now() + 3600_000).toISOString().slice(0, 10);

export function makeSupabaseApi(url: string, anonKey: string): Api {
  const sb: SupabaseClient = createClient(url, anonKey, {
    auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  const uid = async () => {
    const { data } = await sb.auth.getUser();
    if (!data.user) throw new Error('Please sign in again.');
    return data.user.id;
  };
  const aliases = async (ids: string[]) => {
    const rows = check(await sb.from('public_profiles').select('id, alias, avatar').in('id', Array.from(new Set(ids)))) as { id: string; alias: string; avatar: number }[];
    return new Map(rows.map((r) => [r.id, r]));
  };

  const api: Api = {
    mode: 'live',

    async hasSession() {
      const { data } = await sb.auth.getSession();
      return !!data.session;
    },
    async verification() {
      const { data } = await sb.auth.getUser();
      return { email: !!data.user?.email_confirmed_at, phone: !!data.user?.phone_confirmed_at };
    },
    async startEmail(email) {
      check(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } }));
    },
    async confirmEmail(email, code) {
      check(await sb.auth.verifyOtp({ email, token: code, type: 'email' }));
    },
    async startPhone(phone) {
      check(await sb.auth.updateUser({ phone }));
    },
    async confirmPhone(phone, code) {
      check(await sb.auth.verifyOtp({ phone, token: code, type: 'phone_change' }));
    },
    async signOut() {
      await sb.auth.signOut();
    },

    async getMyProfile() {
      const id = await uid();
      const own = check(await sb.from('profiles').select('*').eq('id', id).maybeSingle()) as any;
      if (!own) return null;
      const pub = check(await sb.from('public_profiles').select('meetups_completed, badges').eq('id', id).single()) as any;
      return {
        id, alias: own.alias, avatar: own.avatar, personality: own.personality, activities: own.activities,
        preferredTime: own.preferred_time, areaId: own.area_id, meetupsCompleted: pub.meetups_completed, badges: pub.badges,
      } as Profile;
    },
    async saveProfile(p) {
      const id = await uid();
      const row = { alias: p.alias, avatar: p.avatar, personality: p.personality, activities: p.activities, preferred_time: p.preferredTime, area_id: p.areaId };
      const exists = check(await sb.from('profiles').select('id').eq('id', id).maybeSingle());
      const res = exists ? await sb.from('profiles').update(row).eq('id', id) : await sb.from('profiles').insert({ id, ...row });
      if (res.error) throw new Error(res.error.message.includes('duplicate') ? 'That alias is taken. Try another.' : res.error.message);
      return (await api.getMyProfile())!;
    },

    async feed(areaId, activity) {
      const rows = check(await sb.rpc('feed', { p_area: areaId, p_activity: activity })) as FeedRow[];
      return rows.map(toSummary);
    },
    async getMeetup(id) {
      const me = await uid();
      const [row] = check(await sb.rpc('meetup_summary', { p_meetup: id })) as FeedRow[];
      if (!row) throw new Error('Meetup not found.');
      const mine = check(await sb.from('meetup_members').select('status, checked_in_at').eq('meetup_id', id).eq('user_id', me).maybeSingle()) as any;
      const secret = check(await sb.from('meetup_secrets').select('code, pair_colour, pair_symbol').eq('meetup_id', id).maybeSingle()) as any;
      const rated = check(await sb.from('ratings').select('meetup_id').eq('meetup_id', id).eq('rater_id', me).maybeSingle());
      return {
        ...toSummary(row),
        myStatus: mine?.status === 'left' ? 'none' : mine?.status ?? 'none',
        isOrganiser: row.organiser_id === me,
        checkedIn: !!mine?.checked_in_at,
        hasRated: !!rated,
        secret: secret ? { code: secret.code, pairColour: secret.pair_colour, pairSymbol: secret.pair_symbol } : null,
      };
    },
    async createMeetup(m) {
      const me = await uid();
      const row = check(await sb.from('meetups').insert({
        organiser_id: me, activity: m.activity, area_id: m.areaId, landmark: m.landmark, starts_at: m.startsAt,
        max_size: m.maxSize, vibe: m.vibe, approval: m.approval,
      }).select('id, founded_area').single()) as any;
      return { id: row.id, foundedArea: row.founded_area };
    },
    async requestToJoin(id, why, note) {
      return check(await sb.rpc('request_to_join', { p_meetup: id, p_why: why, p_note: note })) as 'pending' | 'confirmed';
    },
    async leaveMeetup(id) {
      check(await sb.rpc('leave_meetup', { p_meetup: id }));
    },

    async joinRequests(id) {
      const rows = check(await sb.from('meetup_members').select('user_id, why, note').eq('meetup_id', id).eq('status', 'pending')) as any[];
      if (rows.length === 0) return [];
      const pubs = check(await sb.from('public_profiles').select('id, alias, avatar, meetups_completed').in('id', rows.map((r) => r.user_id))) as any[];
      return rows.map((r) => {
        const p = pubs.find((x) => x.id === r.user_id);
        return { userId: r.user_id, alias: p?.alias ?? 'Strider', avatar: p?.avatar ?? 0, why: r.why, note: r.note, meetupsCompleted: p?.meetups_completed ?? 0 };
      });
    },
    async decideRequest(id, userId, approve) {
      check(await sb.rpc('decide_request', { p_meetup: id, p_user: userId, p_approve: approve }));
    },

    async listMessages(meetupId) {
      const me = await uid();
      const rows = check(await sb.from('messages').select('id, user_id, body, sent_at').eq('meetup_id', meetupId).order('sent_at')) as any[];
      const who = await aliases(rows.map((r) => r.user_id));
      return rows.map((r): ChatMessage => ({
        id: r.id, userId: r.user_id, alias: who.get(r.user_id)?.alias ?? 'Strider', avatar: who.get(r.user_id)?.avatar ?? 0,
        text: r.body, sentAt: r.sent_at, mine: r.user_id === me,
      }));
    },
    async sendMessage(meetupId, text) {
      const me = await uid();
      check(await sb.from('messages').insert({ meetup_id: meetupId, user_id: me, body: text }));
    },
    onMessages(meetupId, cb) {
      const ch = sb.channel('chat:' + meetupId)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `meetup_id=eq.${meetupId}` }, cb)
        .subscribe();
      return () => { sb.removeChannel(ch); };
    },

    async board(meetupId) {
      const me = await uid();
      const rows = check(await sb.from('meetup_members').select('user_id, checked_in_at').eq('meetup_id', meetupId).eq('status', 'confirmed')) as any[];
      const who = await aliases(rows.map((r) => r.user_id));
      return rows.map((r): BoardEntry => ({
        userId: r.user_id, alias: who.get(r.user_id)?.alias ?? 'Strider', avatar: who.get(r.user_id)?.avatar ?? 0,
        arrived: !!r.checked_in_at, isMe: r.user_id === me,
      }));
    },
    onBoard(meetupId, cb) {
      const ch = sb.channel('board:' + meetupId)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'meetup_members', filter: `meetup_id=eq.${meetupId}` }, cb)
        .subscribe();
      return () => { sb.removeChannel(ch); };
    },
    async checkIn(meetupId) {
      check(await sb.rpc('check_in', { p_meetup: meetupId }));
    },
    async rate(meetupId, score, weather) {
      check(await sb.rpc('rate_meetup', { p_meetup: meetupId, p_score: score, p_weather: weather }));
    },
    async report(r) {
      check(await sb.rpc('file_report', {
        p_reported: r.reportedUserId, p_meetup: r.meetupId ?? null, p_group: r.groupId ?? null, p_category: r.category, p_details: r.details,
      }));
    },

    async groups(areaId) {
      const me = await uid();
      // Groups in the same city; the list is small at launch.
      const city = areaId.split('-')[0];
      const gs = check(await sb.from('stride_groups').select('*').like('area_id', city + '-%').order('last_activity_at', { ascending: false })) as any[];
      const ids = gs.map((g) => g.id);
      if (ids.length === 0) return [];
      const mems = check(await sb.from('group_members').select('group_id, user_id, status').in('group_id', ids)) as any[];
      const today = check(await sb.from('group_checkins').select('group_id, user_id, answer').in('group_id', ids).eq('day', localToday())) as any[];
      const who = await aliases(today.map((t) => t.user_id));
      return gs.map((g): StrideGroup => {
        const mine = mems.find((m) => m.group_id === g.id && m.user_id === me);
        return {
          id: g.id, name: g.name, activity: g.activity, areaId: g.area_id, frequency: g.frequency, schedule: g.schedule_text, state: g.state,
          memberCount: mems.filter((m) => m.group_id === g.id && m.status === 'confirmed').length,
          myRole: g.organiser_id === me ? 'organiser' : mine?.status === 'confirmed' ? 'member' : mine?.status === 'pending' ? 'pending' : 'none',
          todayAnswer: today.find((t) => t.group_id === g.id && t.user_id === me)?.answer ?? null,
          stridingToday: today.filter((t) => t.group_id === g.id && t.answer === 'striding')
            .map((t) => ({ userId: t.user_id, alias: who.get(t.user_id)?.alias ?? 'Strider', avatar: who.get(t.user_id)?.avatar ?? 0 })),
        };
      });
    },
    async groupCheckIn(groupId, answer) {
      check(await sb.rpc('group_check_in', { p_group: groupId, p_answer: answer }));
    },
    async requestGroupJoin(groupId, why, note) {
      check(await sb.rpc('request_group_join', { p_group: groupId, p_why: why, p_note: note }));
    },
    async createGroup(g) {
      return check(await sb.rpc('create_group', { p_name: g.name, p_activity: g.activity, p_area: g.areaId, p_frequency: g.frequency, p_schedule: g.schedule })) as string;
    },
  };
  return api;
}
