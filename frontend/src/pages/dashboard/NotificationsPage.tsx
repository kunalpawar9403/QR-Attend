import { useCallback, useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { Badge, Button, Card, EmptyState, PageHeader, TableSkeleton } from '@/components/ui';
import { useToast } from '@/context/ToastContext';
import { operationsService } from '@/services/operationsService';
import type { NotificationItem } from '@/types/domain';

export function NotificationsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await operationsService.listNotifications({ page: 1, limit: 30 });
      setItems(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const handleMarkRead = async (id: string) => {
    try {
      await operationsService.markNotificationRead(id);
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      showToast('success', 'Marked as read');
    } catch (err) {
      showToast('error', 'Action failed', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="System alerts, attendance updates, and approval notifications."
      />

      {loading ? (
        <Card padding="none">
          <TableSkeleton rows={4} cols={3} />
        </Card>
      ) : error ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-700">{error}</Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications"
          description="You are all caught up. New workspace alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card
              key={n.id}
              padding="sm"
              className={n.isRead ? 'opacity-80' : 'border-brand-blue/40'}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-brand-navy">{n.title}</h3>
                    {!n.isRead && <Badge variant="blue">Unread</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {!n.isRead && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleMarkRead(n.id)}
                    leftIcon={<Check className="h-3.5 w-3.5" />}
                  >
                    Mark Read
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
