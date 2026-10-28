import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { errMsg } from '../components/ui';
import { api } from './api';
import type { MeetupDetail } from './types';

export function useMeetup(id: string) {
  const [meetup, setMeetup] = useState<MeetupDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      setMeetup(await api.getMeetup(id));
      setError(null);
    } catch (e) {
      setError(errMsg(e));
    }
  }, [id]);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return { meetup, error, reload };
}
