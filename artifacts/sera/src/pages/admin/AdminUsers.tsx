import { useState } from 'react';
import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAdminListUsers, useAdminBanUser, useAdminUnbanUser } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, BadgeCheck, ShieldOff, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

const roleColor: Record<string, string> = {
  buyer: 'bg-gray-100 text-gray-700',
  creator: 'bg-blue-100 text-blue-700',
  admin: 'bg-purple-100 text-purple-700',
};

export default function AdminUsers() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [banReason, setBanReason] = useState('');
  const [banTargetId, setBanTargetId] = useState<string | null>(null);

  const { data, isLoading } = useAdminListUsers({ search: search || undefined, role: roleFilter || undefined }, { query: { enabled: isAuthenticated && role === 'admin' } } as any);
  const banMutation = useAdminBanUser();
  const unbanMutation = useAdminUnbanUser();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role !== 'admin') { setLocation('/'); return null; }

  const users = (data as any)?.items ?? [];

  const handleBan = () => {
    if (!banTargetId) return;
    banMutation.mutate({ userId: banTargetId, data: { reason: banReason } }, {
      onSuccess: () => { toast({ title: 'User banned' }); setBanTargetId(null); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  const handleUnban = (userId: string) => {
    unbanMutation.mutate({ userId }, {
      onSuccess: () => { toast({ title: 'User unbanned' }); qc.invalidateQueries(); },
    });
  };

  return (
    <DashboardLayout isAdmin>
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold">Users</h1><p className="text-muted-foreground text-sm">Manage platform users</p></div>

        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search users…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="All roles" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">All roles</SelectItem>
              <SelectItem value="buyer">Buyer</SelectItem>
              <SelectItem value="creator">Creator</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : !users.length ? (
              <div className="p-12 text-center text-muted-foreground">No users found</div>
            ) : (
              <div className="divide-y">
                {users.map((u: any) => (
                  <div key={u.id} className="flex items-center gap-3 p-4 hover:bg-muted/30">
                    <Avatar className="w-9 h-9 shrink-0">
                      <AvatarFallback>{u.displayName?.[0]?.toUpperCase() || u.username?.[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-sm">{u.displayName || u.username}</span>
                        {u.isVerified && <BadgeCheck className="w-3.5 h-3.5 text-blue-500" />}
                      </div>
                      <p className="text-xs text-muted-foreground">@{u.username} · Joined {formatDistanceToNow(new Date(u.createdAt), { addSuffix: true })}</p>
                    </div>
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${roleColor[u.role] || 'bg-gray-100 text-gray-700'}`}>{u.role}</span>
                    {u.isBanned ? (
                      <Button size="sm" variant="outline" onClick={() => handleUnban(u.id)} disabled={unbanMutation.isPending}>
                        <Shield className="w-3.5 h-3.5 mr-1" />Unban
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" className="text-red-500 border-red-200 hover:bg-red-50" onClick={() => setBanTargetId(u.id)}>
                        <ShieldOff className="w-3.5 h-3.5 mr-1" />Ban
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!banTargetId} onOpenChange={() => setBanTargetId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Ban User</DialogTitle></DialogHeader>
          <div className="py-2">
            <Label>Reason</Label>
            <Input value={banReason} onChange={(e) => setBanReason(e.target.value)} placeholder="Reason for ban…" className="mt-1.5" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBanTargetId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleBan} disabled={banMutation.isPending}>
              {banMutation.isPending ? 'Banning…' : 'Confirm Ban'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
