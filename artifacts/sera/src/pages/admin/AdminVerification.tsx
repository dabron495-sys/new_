import { useState } from 'react';
import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAdminListVerificationQueue, useAdminApproveVerification, useAdminRejectVerification } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { BadgeCheck, XCircle, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

export default function AdminVerification() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: queue, isLoading } = useAdminListVerificationQueue(undefined, { query: { enabled: isAuthenticated && role === 'admin' } } as any);
  const approveMutation = useAdminApproveVerification();
  const rejectMutation = useAdminRejectVerification();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role !== 'admin') { setLocation('/'); return null; }

  const list = (queue as any[]) || [];

  const handleApprove = (id: string) => {
    approveMutation.mutate({ applicationId: id }, {
      onSuccess: () => { toast({ title: 'Verification approved!' }); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  const handleReject = () => {
    if (!rejectId) return;
    rejectMutation.mutate({ applicationId: rejectId, data: { reason: rejectReason } }, {
      onSuccess: () => { toast({ title: 'Application rejected' }); setRejectId(null); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  return (
    <DashboardLayout isAdmin>
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold">Verification Queue</h1><p className="text-muted-foreground text-sm">Review creator verification applications</p></div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
        ) : !list.length ? (
          <Card><CardContent className="p-12 text-center">
            <h3 className="font-semibold">Queue is empty</h3>
            <p className="text-sm text-muted-foreground mt-1">No pending verification applications</p>
          </CardContent></Card>
        ) : (
          <div className="space-y-3">
            {list.map((app: any) => (
              <Card key={app.id} className="border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <Avatar className="w-12 h-12 shrink-0">
                      {app.profilePhotoUrl ? <img src={app.profilePhotoUrl} alt="" className="w-full h-full object-cover rounded-xl" /> : null}
                      <AvatarFallback>{app.username?.[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">@{app.username}</p>
                      <p className="text-sm text-muted-foreground">{app.displayName}</p>
                      <p className="text-xs text-muted-foreground">Submitted {formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}</p>
                      <div className="flex gap-3 mt-2">
                        {app.profilePhotoUrl && (
                          <a href={app.profilePhotoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary flex items-center gap-1 hover:underline">
                            Profile Photo </a>
                        )}
                        {app.selfiePhotoUrl && (
                          <a href={app.selfiePhotoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary flex items-center gap-1 hover:underline">
                            Selfie </a>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleApprove(app.id)} disabled={approveMutation.isPending}>
                        Approve
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-500 border-red-200 hover:bg-red-50" onClick={() => setRejectId(app.id)}>
                        Reject
                      </Button>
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
          <DialogHeader><DialogTitle>Reject Application</DialogTitle></DialogHeader>
          <div className="py-2"><Label>Reason (shown to applicant)</Label><Input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="e.g. Photo quality too low, please resubmit" className="mt-1.5" /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={rejectMutation.isPending}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
