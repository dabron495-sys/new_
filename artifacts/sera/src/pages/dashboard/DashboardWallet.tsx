import { useState } from 'react';
import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useGetWallet, useListWalletTransactions, useRequestWithdrawal, useListWithdrawals } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Wallet, ArrowUpRight, ArrowDownLeft, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

const withdrawalStatus: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-blue-100 text-blue-700',
  completed: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function DashboardWallet() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');

  const { data: wallet, isLoading: walletLoading } = useGetWallet({ query: { enabled: isAuthenticated } } as any);
  const { data: transactions } = useListWalletTransactions(undefined, { query: { enabled: isAuthenticated } } as any);
  const { data: withdrawals } = useListWithdrawals({ query: { enabled: isAuthenticated } } as any);
  const withdrawMutation = useRequestWithdrawal();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role === 'buyer') { setLocation('/become-creator'); return null; }

  const w = wallet as any;
  const txs = (transactions as any[]) || [];
  const wds = (withdrawals as any[]) || [];

  const handleWithdraw = () => {
    if (!amount || !bankName || !accountNumber || !accountName) {
      toast({ title: 'All fields required', variant: 'destructive' }); return;
    }
    withdrawMutation.mutate({ data: { amount: parseFloat(amount), bankName: bankName as any, accountNumber, accountName } }, {
      onSuccess: () => {
        toast({ title: 'Withdrawal requested!', description: 'Your request will be processed within 1-2 business days.' });
        setDialogOpen(false);
        qc.invalidateQueries();
      },
      onError: () => toast({ title: 'Error', description: 'Could not request withdrawal.', variant: 'destructive' }),
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold">Wallet</h1><p className="text-muted-foreground text-sm">Manage your earnings and withdrawals</p></div>

        {/* Balance Cards */}
        {walletLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border-emerald-200 bg-emerald-50">
              <CardContent className="p-5">
                <p className="text-sm text-emerald-700 font-medium">Available</p>
                <p className="text-2xl font-bold text-emerald-600 mt-1">{w?.availableBalance?.toLocaleString() || 0} ETB</p>
              </CardContent>
            </Card>
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="p-5">
                <p className="text-sm text-amber-700 font-medium">Pending</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">{w?.pendingBalance?.toLocaleString() || 0} ETB</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground font-medium">Total Earned</p>
                <p className="text-2xl font-bold mt-1">{w?.totalEarned?.toLocaleString() || 0} ETB</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground font-medium">Total Withdrawn</p>
                <p className="text-2xl font-bold mt-1">{w?.totalWithdrawn?.toLocaleString() || 0} ETB</p>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="flex justify-end">
          <Button onClick={() => setDialogOpen(true)} disabled={!w?.availableBalance}>
            Request Withdrawal
          </Button>
        </div>

        {/* Transactions */}
        <Card>
          <CardHeader><h2 className="font-semibold">Transaction History</h2></CardHeader>
          <CardContent>
            {!txs.length ? (
              <div className="text-center py-10">
                <p className="text-sm text-muted-foreground">No transactions yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {txs.map((tx: any) => (
                  <div key={tx.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50">
                    <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center shrink-0", tx.direction === 'credit' ? 'bg-emerald-100' : 'bg-red-100')}>
                      {tx.direction === 'credit' ? <ArrowDownLeft className="w-4 h-4 text-emerald-600" /> : <ArrowUpRight className="w-4 h-4 text-red-600" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium capitalize">{tx.type?.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true })}</p>
                    </div>
                    <span className={cn("font-semibold text-sm", tx.direction === 'credit' ? 'text-emerald-600' : 'text-red-600')}>
                      {tx.direction === 'credit' ? '+' : '-'}{tx.amount?.toLocaleString()} ETB
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Withdrawal History */}
        {wds.length > 0 && (
          <Card>
            <CardHeader><h2 className="font-semibold">Withdrawal Requests</h2></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {wds.map((wd: any) => (
                  <div key={wd.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{wd.bankName} · {wd.accountNumber}</p>
                      <p className="text-xs text-muted-foreground">{wd.accountName} · {formatDistanceToNow(new Date(wd.createdAt), { addSuffix: true })}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{wd.amount?.toLocaleString()} ETB</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${withdrawalStatus[wd.status] || 'bg-gray-100 text-gray-700'}`}>{wd.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Request Withdrawal</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">Available: <strong className="text-foreground">{w?.availableBalance?.toLocaleString() || 0} ETB</strong></p>
            <div><Label>Amount (ETB)</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1.5" max={w?.availableBalance} /></div>
            <div><Label>Bank Name</Label><Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g. Commercial Bank of Ethiopia" className="mt-1.5" /></div>
            <div><Label>Account Number</Label><Input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className="mt-1.5" /></div>
            <div><Label>Account Holder Name</Label><Input value={accountName} onChange={(e) => setAccountName(e.target.value)} className="mt-1.5" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleWithdraw} disabled={withdrawMutation.isPending}>
              {withdrawMutation.isPending ? 'Submitting…' : 'Request Withdrawal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
