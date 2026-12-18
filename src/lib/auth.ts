
import { createClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';
import { currentDemoUser } from '@/lib/demo-store';
import type { AppUser, UserRole } from '@/types/request';

export async function getCurrentUser(): Promise<AppUser> {
  const supabase = await createClient();

  // Demo authentication
  if (!supabase) {
    if (
      process.env.NODE_ENV === 'production' &&
      process.env.ALLOW_DEMO_AUTH !== 'true'
    ) {
      throw new Error('UNAUTHENTICATED');
    }

    const cookieStore = await cookies();

    const role: UserRole =
      cookieStore.get('prewise_demo_role')?.value === 'Reviewer'
        ? 'Reviewer'
        : 'Creator';

    return currentDemoUser(role);
  }

  // Supabase authentication
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error('AUTHENTICATION ERROR:', authError?.message);
    throw new Error('UNAUTHENTICATED');
  }

  // Fetch the authenticated user's profile
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  // Temporary debugging
  if (
    error ||
    !profile ||
    !['Creator', 'Reviewer'].includes(profile.role)
  ) {
    console.error('PROFILE LOOKUP DEBUG:', {
      userId: user.id,
      email: user.email,
      errorCode: error?.code,
      errorMessage: error?.message,
      errorDetails: error?.details,
      profile
    });

    throw new Error('PROFILE_NOT_CONFIGURED');
  }

  return {
    id: user.id,
    email: user.email ?? '',
    role: profile.role as UserRole
  };
}
