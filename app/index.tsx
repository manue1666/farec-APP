import { Redirect } from 'expo-router';

import { useSession } from '@/lib/session';

export default function IndexScreen() {
  const { user } = useSession();
  return <Redirect href={user ? '/(tabs)' : '/login'} />;
}
