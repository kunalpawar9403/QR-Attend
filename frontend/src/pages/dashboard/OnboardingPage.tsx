import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Building2, Plus } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Input, PageHeader } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/services/apiClient';
import { authService } from '@/services/authService';
import type { OrganizationType } from '@/types/auth';

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function OnboardingPage() {
  const { refreshSession, switchOrganization } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [type, setType] = useState<OrganizationType>('CORPORATE');
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const created = await authService.createOrganization({
        name,
        slug,
        type,
        timezone,
      });
      await refreshSession();
      await switchOrganization(created.data.id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to create organization.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Organization Onboarding"
        description="Provision a new tenant workspace with isolated roles and settings."
        badge={<Badge variant="teal">Multi-Tenant</Badge>}
      />

      <Card>
        <CardHeader
          title="New Organization Details"
          description="You will be assigned as the Organization Owner for this workspace."
        />

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-control border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <Input
            label="Organization Name"
            name="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugEdited) setSlug(toSlug(e.target.value));
            }}
            placeholder="Acme Corp"
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Slug"
              name="slug"
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(toSlug(e.target.value));
              }}
              placeholder="acme-corp"
              required
            />

            <div className="w-full space-y-1.5">
              <label
                htmlFor="orgType"
                className="block text-sm font-medium text-brand-navy"
              >
                Organization Type
              </label>
              <select
                id="orgType"
                value={type}
                onChange={(e) => setType(e.target.value as OrganizationType)}
                className="block w-full rounded-control border border-surface-border bg-brand-white px-3.5 py-2.5 text-sm text-brand-navy focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
              >
                <option value="CORPORATE">Corporate</option>
                <option value="SCHOOL">School</option>
                <option value="COLLEGE">College</option>
                <option value="COACHING">Coaching</option>
              </select>
            </div>
          </div>

          <Input
            label="Timezone"
            name="timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="UTC"
            required
          />

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/dashboard')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              leftIcon={<Plus className="h-4 w-4" />}
              rightIcon={<Building2 className="h-4 w-4" />}
            >
              Create Workspace
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
