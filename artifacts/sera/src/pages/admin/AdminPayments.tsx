import { useState } from 'react';
import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAdminListPendingPayments, useAdminApprovePayment, useAdminRejectPayment } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle, XCircle, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

export default function AdminPayments() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: payments, isLoading } = useAdminListPendingPayments({ query: { enabled: isAuthenticated && role === 'admin' } } as any);
  const approveMutation = useAdminApprovePayment();
  const rejectMutation = useAdminRejectPayment();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role !== 'admin') { setLocation('/'); return null; }

  const list = (payments as any[]) || [];

  const handleApprove = (orderId: string) => {
    approveMutation.mutate({ orderId }, {
      onSuccess: () => { toast({ title: 'Payment approved!' }); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  const handleReject = () => {
    if (!rejectId) return;
    rejectMutation.mutate({ orderId: rejectId, data: { reason: rejectReason } }, {
      onSuccess: () => { toast({ title: 'Payment rejected' }); setRejectId(null); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  return (
    <DashboardLayout isAdmin>
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold">Pending Payments</h1><p className="text-muted-foreground text-sm">Review and approve payment submissions</p></div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
        ) : !list.length ? (
          <Card><CardContent className="p-12 text-center">
            <h3 className="font-semibold">All caught up!</h3>
            <p className="text-sm text-muted-foreground mt-1">No pending payments to review</p>
          </CardContent></Card>
        ) : (
          <div className="space-y-3">
            {list.map((p: any) => (
              <Card key={p.id} className="border-amber-200">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">{p.reference}</span>
                        <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(p.createdAt), { addSuffix: true })}</span>
                      </div>
                      <p className="font-medium">{p.itemTitle}</p>
                      <p className="text-sm text-muted-foreground">Buyer ID: {p.buyerId}</p>
                      {p.transactionId && <p className="text-sm text-muted-foreground">TX: {p.transactionId}</p>}
                      {p.matchScore && <p className="text-sm"><span className="text-muted-foreground">Match score: </span><strong className={p.matchScore >= 0.8 ? 'text-emerald-600' : 'text-amber-600'}>{(p.matchScore * 100).toFixed(0)}%</strong></p>}
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="text-xl font-bold">{p.amount?.toLocaleString()} ETB</span>
                      {p.proofUrl && (
                        <a href={p.proofUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary flex items-center gap-1 hover:underline">
                          View Proof </a>
                      )}
                      <div className="flex gap-2">
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleApprove(p.id)} disabled={approveMutation.isPending}>
                          Approve
                        </Button>
                        <Button size="sm" variant="outline" className="text-red-500 border-red-200 hover:bg-red-50" onClick={() => setRejectId(p.id)}>
                          Reject
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!rejectId} onOpenChange={() => setRejectId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject Payment</DialogTitle></DialogHeader>
          <div className="py-2"><Label>Reason</Label><Input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Why is this payment rejected?" className="mt-1.5" /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={rejectMutation.isPending}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
