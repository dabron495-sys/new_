import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useListMyServiceRequests, useAcceptServiceRequest, useDeclineServiceRequest, useDeliverServiceRequest } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { InboxIcon, Check, X, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

const statusColor: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  accepted: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-blue-100 text-blue-700',
  delivered: 'bg-purple-100 text-purple-700',
  completed: 'bg-emerald-100 text-emerald-700',
  declined: 'bg-gray-100 text-gray-700',
  disputed: 'bg-red-100 text-red-700',
};

export default function DashboardRequests() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role, user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: requests, isLoading } = useListMyServiceRequests({ query: { enabled: isAuthenticated } } as any);
  const acceptMutation = useAcceptServiceRequest();
  const declineMutation = useDeclineServiceRequest();
  const deliverMutation = useDeliverServiceRequest();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role === 'buyer') { setLocation('/become-creator'); return null; }

  const reqs = (requests as any[]) || [];
  const incoming = reqs.filter((r: any) => r.creatorId === user?.id);
  const sent = reqs.filter((r: any) => r.buyerId === user?.id);

  const handleAccept = (id: string) => {
    acceptMutation.mutate({ requestId: id }, {
      onSuccess: () => { toast({ title: 'Request accepted!' }); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  const handleDecline = (id: string) => {
    declineMutation.mutate({ requestId: id }, {
      onSuccess: () => { toast({ title: 'Request declined' }); qc.invalidateQueries(); },
    });
  };

  const handleDeliver = (id: string) => {
    deliverMutation.mutate({ requestId: id }, {
      onSuccess: () => { toast({ title: 'Marked as delivered!' }); qc.invalidateQueries(); },
    });
  };

  function RequestRow({ r, isIncoming }: { r: any; isIncoming: boolean }) {
    return (
      <Card className="hover:border-primary/50 transition-colors">
        <CardContent className="p-4">
          <div className="flex items-start gap-4">
            <div className="flex-1 min-w-0">
              <p className="font-medium">{r.serviceTitle || 'Service Request'}</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {isIncoming ? `From: ${r.buyerName || r.buyerId}` : `To: ${r.creatorName || r.creatorId}`}
              </p>
              {r.brief && <p className="text-sm text-muted-foreground mt-1 line-clamp-2 italic">"{r.brief}"</p>}
              <p className="text-xs text-muted-foreground mt-1">{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</p>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <span className={`text-xs px-2 py-0.5 rounded-xl font-medium ${statusColor[r.status] || 'bg-gray-100 text-gray-700'}`}>{r.status}</span>
              <span className="font-semibold text-sm">{r.agreedPrice || r.servicePrice} ETB</span>
              {isIncoming && r.status === 'pending' && (
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" className="text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={() => handleAccept(r.id)}>
                    Accept
                  </Button>
                  <Button size="sm" variant="outline" className="text-red-500 border-red-200 hover:bg-red-50" onClick={() => handleDecline(r.id)}>
                    Decline
                  </Button>
                </div>
              )}
              {isIncoming && (r.status === 'accepted' || r.status === 'in_progress') && (
                <Button size="sm" onClick={() => handleDeliver(r.id)} disabled={deliverMutation.isPending}>
                  Mark Delivered
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold">Service Requests</h1><p className="text-muted-foreground text-sm">Manage incoming requests and your sent orders</p></div>

        <Tabs defaultValue="incoming">
          <TabsList><TabsTrigger value="incoming">Incoming ({incoming.length})</TabsTrigger><TabsTrigger value="sent">Sent ({sent.length})</TabsTrigger></TabsList>

          <TabsContent value="incoming" className="mt-4">
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
            ) : !incoming.length ? (
              <div className="text-center py-16">
                <p className="text-muted-foreground">No incoming requests yet</p>
              </div>
            ) : (
              <div className="space-y-3">{incoming.map((r: any) => <RequestRow key={r.id} r={r} isIncoming />)}</div>
            )}
          </TabsContent>

          <TabsContent value="sent" className="mt-4">
            {!sent.length ? (
              <div className="text-center py-16">
                <p className="text-muted-foreground">You haven't sent any service requests</p>
              </div>
            ) : (
              <div className="space-y-3">{sent.map((r: any) => <RequestRow key={r.id} r={r} isIncoming={false} />)}</div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
