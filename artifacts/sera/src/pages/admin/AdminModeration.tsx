import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAdminListModerationQueue } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Flag, CheckCircle, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

export default function AdminModeration() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();

  const { data: reports, isLoading } = useAdminListModerationQueue({ query: { enabled: isAuthenticated && role === 'admin' } } as any);

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role !== 'admin') { setLocation('/'); return null; }

  const list = (reports as any[]) || [];

  const handleDismiss = (id: string) => {
    // In a full implementation, call an API to dismiss the report
    toast({ title: 'Report dismissed (not yet implemented)' });
  };

  const handleRemove = (id: string) => {
    toast({ title: 'Content removal not yet implemented' });
  };

  const contentTypeColor: Record<string, string> = {
    product: 'bg-blue-100 text-blue-700',
    service: 'bg-purple-100 text-purple-700',
    post: 'bg-amber-100 text-amber-700',
    user: 'bg-red-100 text-red-700',
  };

  return (
    <DashboardLayout isAdmin>
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold">Moderation Queue</h1><p className="text-muted-foreground text-sm">Review reported content</p></div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
        ) : !list.length ? (
          <Card><CardContent className="p-12 text-center">
            <CheckCircle className="w-12 h-12 mx-auto text-emerald-500/40 mb-4" />
            <h3 className="font-semibold">Queue is clear</h3>
            <p className="text-sm text-muted-foreground mt-1">No pending reports to review</p>
          </CardContent></Card>
        ) : (
          <div className="space-y-3">
            {list.map((r: any) => (
              <Card key={r.id} className="border-red-200">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <Flag className="w-4 h-4 text-red-500" />
                        <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${contentTypeColor[r.contentType] || 'bg-gray-100 text-gray-700'}`}>
                          {r.contentType}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">{r.contentId}</span>
                      </div>
                      <p className="font-medium capitalize">{r.reason?.replace(/_/g, ' ')}</p>
                      {r.notes && <p className="text-sm text-muted-foreground mt-1 italic">"{r.notes}"</p>}
                      <p className="text-xs text-muted-foreground mt-1">
                        Reporter: {r.reporterId} · {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => handleDismiss(r.id)}>
                        <CheckCircle className="w-3.5 h-3.5 mr-1" />Dismiss
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-500 border-red-200 hover:bg-red-50" onClick={() => handleRemove(r.id)}>
                        <Trash2 className="w-3.5 h-3.5 mr-1" />Remove
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
