import { Redirect } from 'expo-router';
import { Loading } from '../components/ui';
import { useSession } from '../lib/session';

// Sends people to the right place: welcome, finish profile, or the feed.
export default function Index() {
  const { ready, signedIn, phoneVerified, profile } = useSession();
  if (!ready) return <Loading />;
  if (!signedIn) return <Redirect href="/welcome" />;
  if (!phoneVerified) return <Redirect href={{ pathname: '/verify', params: { step: 'phone' } }} />;
  if (!profile) return <Redirect href="/profile-setup" />;
  return <Redirect href="/feed" />;
}
