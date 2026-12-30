import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

export function ModuleRestrictedPage({ reason }: { reason?: string }) {
  const { activeMembership } = useAuth();

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <Card padding="lg" className="w-full max-w-md text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-amber-soft text-brand-amber">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <Badge variant="amber">Module Unavailable</Badge>
        <h1 className="mt-3 text-xl font-bold text-brand-navy">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {reason ??
            `This module is not enabled for ${
              activeMembership?.organization.type ?? 'your'
            } organizations or your current role.`}
        </p>
        <div className="mt-6">
          <Link to="/dashboard">
            <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
