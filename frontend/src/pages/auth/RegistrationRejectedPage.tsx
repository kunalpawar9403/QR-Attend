import { Link, useLocation } from 'react-router-dom';
import { XCircle } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';

export function RegistrationRejectedPage() {
  const location = useLocation();
  const state = (location.state as {
    organizationName?: string;
    rejectionReason?: string;
  } | null) ?? {};

  return (
    <Card padding="lg" className="text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <XCircle className="h-7 w-7" />
      </div>

      <Badge variant="neutral">Request Declined</Badge>
      <h1 className="mt-3 text-2xl font-bold text-brand-navy">
        Registration Not Approved
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        {state.organizationName
          ? `Your request to join ${state.organizationName} was declined by an administrator.`
          : 'Your organization join request was declined by an administrator.'}
      </p>
      {state.rejectionReason && (
        <div className="mt-3 rounded-control border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          Reason: {state.rejectionReason}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Link to="/auth/join">
          <Button variant="outline" className="w-full sm:w-auto">
            Try Another Code
          </Button>
        </Link>
        <Link to="/auth/login">
          <Button variant="primary" className="w-full sm:w-auto">
            Back to Sign In
          </Button>
        </Link>
      </div>
    </Card>
  );
}
