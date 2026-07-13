import { useState } from 'react';
import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAdminListPendingWithdrawals, useAdminApproveWithdrawal } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle, Wallet } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

export default function AdminWithdrawals() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: withdrawals, isLoading } = useAdminListPendingWithdrawals({ query: { enabled: isAuthenticated && role === 'admin' } } as any);
  const approveMutation = useAdminApproveWithdrawal();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role !== 'admin') { setLocation('/'); return null; }

  const list = (withdrawals as any[]) || [];

  const handleApprove = (id: string) => {
    approveMutation.mutate({ withdrawalId: id }, {
      onSuccess: () => { toast({ title: 'Withdrawal approved!' }); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  return (
    <DashboardLayout isAdmin>
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold">Pending Withdrawals</h1><p className="text-muted-foreground text-sm">Process creator withdrawal requests</p></div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
        ) : !list.length ? (
          <Card><CardContent className="p-12 text-center">
            <h3 className="font-semibold">No pending withdrawals</h3>
            <p className="text-sm text-muted-foreground mt-1">All withdrawal requests have been processed</p>
          </CardContent></Card>
        ) : (
          <div className="space-y-3">
            {list.map((w: any) => (
              <Card key={w.id} className="border-amber-200">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium">{w.bankName}</p>
                        <span className="text-xs text-muted-foreground">·</span>
                        <span className="font-mono text-sm">{w.accountNumber}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">Account: {w.accountName}</p>
                      <p className="text-sm text-muted-foreground">Creator ID: {w.creatorId}</p>
                      <p className="text-xs text-muted-foreground mt-1">{formatDistanceToNow(new Date(w.createdAt), { addSuffix: true })}</p>
                    </div>
                    <div className="flex flex-col items-end gap-3 shrink-0">
                      <span className="text-xl font-bold">{w.amount?.toLocaleString()} ETB</span>
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleApprove(w.id)} disabled={approveMutation.isPending}>
                        Mark as Sent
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
