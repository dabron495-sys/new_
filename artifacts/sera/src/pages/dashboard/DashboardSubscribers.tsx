import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useGetSubscriptionSettings, useUpdateSubscriptionSettings, useListMySubscriptions } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

export default function DashboardSubscribers() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [enabled, setEnabled] = useState(false);
  const [price, setPrice] = useState('100');

  const { data: settings } = useGetSubscriptionSettings({ query: { enabled: isAuthenticated } } as any);
  const { data: subscribers, isLoading } = useListMySubscriptions({ query: { enabled: isAuthenticated } } as any);
  const updateMutation = useUpdateSubscriptionSettings();

  useEffect(() => {
    if (settings) {
      setEnabled((settings as any).isEnabled);
      setPrice(String((settings as any).monthlyPrice || 100));
    }
  }, [settings]);

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role === 'buyer') { setLocation('/become-creator'); return null; }

  const handleSave = () => {
    updateMutation.mutate({ data: { isEnabled: enabled, monthlyPrice: parseFloat(price) || 100 } }, {
      onSuccess: () => { toast({ title: 'Settings saved!' }); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  const subs = (subscribers as any[]) || [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div><h1 className="text-2xl font-bold">Subscribers</h1><p className="text-muted-foreground text-sm">Manage your subscription settings and view subscribers</p></div>

        <Card>
          <CardHeader><h2 className="font-semibold">Subscription Settings</h2></CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Enable Subscriptions</p>
                <p className="text-sm text-muted-foreground">Allow fans to subscribe for exclusive content</p>
              </div>
              <Switch checked={enabled} onCheckedChange={setEnabled} />
            </div>
            <div>
              <Label>Monthly Price (ETB)</Label>
              <Input type="number" min="10" value={price} onChange={(e) => setPrice(e.target.value)} className="mt-1.5 w-40" disabled={!enabled} />
            </div>
            <Button onClick={handleSave} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? 'Saving…' : 'Save Settings'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Active Subscribers</h2>
              <span className="text-sm text-muted-foreground font-medium">{subs.length} total</span>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : !subs.length ? (
              <div className="text-center py-10">
                <Users className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground">No subscribers yet. Enable subscriptions to start earning.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {subs.map((sub: any) => (
                  <div key={sub.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <Avatar className="w-8 h-8"><AvatarFallback>{sub.subscriberName?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{sub.subscriberName}</p>
                      <p className="text-xs text-muted-foreground">Subscribed {formatDistanceToNow(new Date(sub.createdAt), { addSuffix: true })}</p>
                    </div>
                    <span className="text-sm font-medium text-emerald-600">{sub.monthlyPrice} ETB/mo</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
