import { useCallback, useEffect, useState } from 'react';
import { Badge, Card, CardHeader, PageHeader, Spinner } from '@/components/ui';
import { faceService } from '@/services/faceService';
import type { FaceVerificationAttemptItem } from '@/types/face';

export function FaceVerificationHistoryPage() {
  const [items, setItems] = useState<FaceVerificationAttemptItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await faceService.getHistory({ page: 1, limit: 30 });
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Face Verification History"
        description="Audit log of biometric verification attempts (no raw images or templates stored)."
      />

      <Card>
        <CardHeader title="Recent Verification Attempts" />
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No face verification attempts recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Result</th>
                  <th className="py-2.5 pr-4">PAD Level</th>
                  <th className="py-2.5 pr-4">Model</th>
                  <th className="py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-brand-navy">
                        {item.user
                          ? `${item.user.firstName} ${item.user.lastName}`
                          : item.userId}
                      </p>
                      <p className="text-xs text-slate-500">{item.user?.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={item.status === 'PASSED' ? 'teal' : 'amber'}>
                        {item.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {item.protectionLevel}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {item.modelVersion}
                    </td>
                    <td className="py-3 text-xs text-slate-600">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
