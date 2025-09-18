import { authClient } from '@/lib/auth-client';

export const useCurrentUser = () => {
  const { data: session, error } = authClient.useSession();
  // console.log('useCurrentUser, session:', session);
  if (error) {
    // Only log error in development mode and if it's not a network/connectivity issue
    if (process.env.NODE_ENV === 'development' && !error.message?.includes('fetch')) {
      console.error('useCurrentUser, error:', error);
    }
    return null;
  }
  return session?.user;
};
