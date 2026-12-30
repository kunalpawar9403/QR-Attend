import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';

export function RegistrationApprovedPage() {
  return (
    <Card padding="lg" className="text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-teal-soft text-brand-teal">
        <CheckCircle2 className="h-7 w-7" />
      </div>

      <Badge variant="teal">Approved</Badge>
      <h1 className="mt-3 text-2xl font-bold text-brand-navy">
        Registration Approved
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Your organization membership is active and your profile has been linked. You can
        now sign in to record attendance and scan QR codes.
      </p>

      <div className="mt-6">
        <Link to="/auth/login">
          <Button variant="primary">Sign In to Workspace</Button>
        </Link>
      </div>
    </Card>
  );
}
