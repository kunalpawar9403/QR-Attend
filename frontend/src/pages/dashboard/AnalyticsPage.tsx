import { BarChart3 } from 'lucide-react';
import { ResponsiveContainer } from 'recharts';
import { Badge, Card, CardHeader, EmptyState, PageHeader } from '@/components/ui';

export function AnalyticsPage() {
  return (
    <div>
      <PageHeader
        title="Attendance Analytics"
        description="Visual insights and attendance trends powered by Recharts."
        badge={<Badge variant="amber">Placeholder</Badge>}
      />

      <Card className="mb-6">
        <CardHeader
          title="Chart Container Ready"
          description="Recharts is configured and ready to render live tenant attendance metrics once attendance tracking is implemented."
        />
        <div className="h-12 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <div className="flex h-full items-center justify-center rounded-control border border-dashed border-surface-border bg-surface-muted text-xs text-slate-500">
              Recharts ResponsiveContainer initialized (awaiting real attendance data)
            </div>
          </ResponsiveContainer>
        </div>
      </Card>

      <EmptyState
        icon={<BarChart3 className="h-6 w-6" />}
        badge={<Badge variant="blue">Stage 3+</Badge>}
        title="No Operational Data Yet"
        description="Attendance charts and exportable reports will appear here once session check-ins are active."
      />
    </div>
  );
}
