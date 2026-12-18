import DashboardClient from '@/components/dashboard-client';
import { getCurrentUser } from '@/lib/auth';
import { listRequests } from '@/lib/request-service';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const user = await getCurrentUser();
  const requests = await listRequests(user);

  return <DashboardClient initial={requests} user={user} />;
}