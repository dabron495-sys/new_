import { useLocation } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useListNotifications, useMarkNotificationsRead } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Bell, CheckCheck } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

export default function Notifications() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const qc = useQueryClient();
  const { data: notifications, isLoading } = useListNotifications(undefined, { query: { enabled: isAuthenticated } } as any);
  const markReadMutation = useMarkNotificationsRead();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }

  const handleMarkAll = () => {
    markReadMutation.mutate({ data: {} }, { onSuccess: () => qc.invalidateQueries() });
  };

  const ns = (notifications as any[]) || [];
  const unreadCount = ns.filter((n: any) => !n.isRead).length;

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">Notifications</h1>
            {unreadCount > 0 && <p className="text-muted-foreground text-sm">{unreadCount} unread</p>}
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAll} disabled={markReadMutation.isPending}>
              <CheckCheck className="w-4 h-4 mr-2" />Mark all read
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i}><CardContent className="p-4 flex gap-3"><Skeleton className="w-10 h-10 rounded-xl shrink-0" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-48" /><Skeleton className="h-3 w-64" /></div></CardContent></Card>
            ))}
          </div>
        ) : !ns.length ? (
          <div className="text-center py-20">
            <Bell className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-1">No notifications yet</h3>
            <p className="text-muted-foreground text-sm">We'll let you know when something happens</p>
          </div>
        ) : (
          <div className="space-y-2">
            {ns.map((n: any) => (
              <Card key={n.id} className={cn("hover:border-primary transition-colors", !n.isRead && "border-primary/30 bg-primary/5")}>
                <CardContent className="p-4">
                  <div className="flex gap-3">
                    <div className={cn("w-2 h-2 rounded-xl mt-1.5 shrink-0", n.isRead ? "bg-muted" : "bg-primary")} />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{n.title}</p>
                      <p className="text-muted-foreground text-sm">{n.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
