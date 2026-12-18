import { redirect } from 'next/navigation';
import DashboardClient from '@/components/dashboard-client';
import { getCurrentUser } from '@/lib/auth';
import { listRequests } from '@/lib/request-service';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  let user;

  try {
    user = await getCurrentUser();
  } catch (error) {
    if (error instanceof Error && error.message === 'UNAUTHENTICATED') {
      redirect('/login');
    }
    throw error;
  }

  const requests = await listRequests(user);

  return <DashboardClient initial={requests} user={user} />;
}