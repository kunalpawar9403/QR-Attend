import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Button, EmptyState } from '@/components/ui';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-muted px-4">
      <div className="w-full max-w-lg">
        <EmptyState
          icon={<FileQuestion className="h-6 w-6" />}
          title="Page not found"
          description="The route you requested does not exist in this application."
          action={
            <Link to="/dashboard">
              <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Return to Dashboard
              </Button>
            </Link>
          }
        />
      </div>
    </div>
  );
}
