import { CalendarClock } from 'lucide-react';
import { Badge, EmptyState, PageHeader } from '@/components/ui';

export function SessionsPage() {
  return (
    <div>
      <PageHeader
        title="Attendance Sessions"
        description="Manage QR-enabled attendance sessions for your organization."
        badge={<Badge variant="amber">Placeholder</Badge>}
      />

      <EmptyState
        icon={<CalendarClock className="h-6 w-6" />}
        badge={<Badge variant="blue">Coming in Upcoming Stage</Badge>}
        title="Attendance Sessions Module"
        description="QR code session creation, dynamic token rotation, and live check-in tracking will be implemented in a subsequent stage."
      />
    </div>
  );
}
