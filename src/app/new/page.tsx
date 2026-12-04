import type { Metadata } from 'next';
import TripBuilderClient from '@/components/builder/TripBuilderClient';

export const metadata: Metadata = {
  title: 'Create Your Pocket App — PocketTrip',
  description: 'Build a bespoke, themed, offline-ready pocket travel companion in 2 minutes with zero signup.',
};

export default function NewTripPage() {
  return <TripBuilderClient />;
}
