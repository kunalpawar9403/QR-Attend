import { Link, useLocation } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';

export function PendingApprovalPage() {
  const location = useLocation();
  const state = (location.state as {
    organizationName?: string;
    requestedSubjectType?: string;
  } | null) ?? {};

  return (
    <Card padding="lg" className="text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-amber-soft text-brand-amber">
        <Clock className="h-7 w-7" />
      </div>

      <Badge variant="amber">Pending Approval</Badge>
      <h1 className="mt-3 text-2xl font-bold text-brand-navy">
        Registration Request Submitted
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        {state.organizationName
          ? `Your request to join ${state.organizationName} as a ${state.requestedSubjectType ?? 'member'} is awaiting administrator approval.`
          : 'Your organization join request is awaiting administrator approval.'}
      </p>
      <p className="mt-2 text-xs text-slate-500">
        You cannot access attendance scanning or workspace data until an administrator
        approves your account.
      </p>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Link to="/auth/login">
          <Button variant="primary" className="w-full sm:w-auto">
            Back to Sign In
          </Button>
        </Link>
      </div>
    </Card>
  );
}
