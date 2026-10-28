import { demoApi } from './demo';
import { makeSupabaseApi } from './supabase';
import type { Api } from './types';

// With Supabase keys in .env the app is live; without them it runs in demo mode.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const api: Api = url && key ? makeSupabaseApi(url, key) : demoApi;
export type { Api } from './types';
