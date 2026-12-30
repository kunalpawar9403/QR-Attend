import { Link } from 'react-router-dom';
import { Building2, KeyRound, Mail, Shield, UserCircle2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, PageHeader } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

export function ProfilePage() {
  const { user, memberships, activeMembership } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Profile"
        description="Your account identity, active organization memberships, and security settings."
        actions={
          <Link to="/auth/forgot-password">
            <Button variant="outline" size="sm" leftIcon={<KeyRound className="h-4 w-4" />}>
              Reset Password
            </Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Account Identity" />
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-blue-soft text-brand-blue">
                <UserCircle2 className="h-7 w-7" />
              </div>
              <div>
                <p className="text-base font-semibold text-brand-navy">
                  {user?.firstName} {user?.lastName}
                </p>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Mail className="h-3.5 w-3.5" />
                  <span>{user?.email}</span>
                </div>
              </div>
            </div>

            {user?.isSuperAdmin && (
              <Badge variant="navy">
                <Shield className="h-3 w-3" /> Platform Super Admin
              </Badge>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Organization Memberships" />
          <div className="space-y-3">
            {memberships.map((m) => (
              <div
                key={m.organization.id}
                className="flex items-center justify-between rounded-control border border-surface-border bg-surface-muted/50 p-3"
              >
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-4 w-4 text-brand-blue" />
                  <div>
                    <p className="text-sm font-semibold text-brand-navy">
                      {m.organization.name}
                    </p>
                    <p className="text-xs text-slate-500">{m.organization.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="blue">{m.role.name}</Badge>
                  {activeMembership?.organization.id === m.organization.id && (
                    <Badge variant="teal">Active</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
