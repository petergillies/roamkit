import { listShowcaseTrips } from '@/lib/storage';
import LandingClient from '@/components/LandingClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const showcaseTrips = await listShowcaseTrips();
  return <LandingClient showcaseTrips={showcaseTrips} />;
}
