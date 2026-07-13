import { useState } from 'react';
import { useLocation } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useListMyOrders } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ShoppingBag } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const statusColor: Record<string, string> = {
  completed: 'bg-emerald-100 text-emerald-700',
  awaiting_approval: 'bg-blue-100 text-blue-700',
  waiting_for_payment: 'bg-amber-100 text-amber-700',
  cancelled: 'bg-gray-100 text-gray-700',
  rejected: 'bg-red-100 text-red-700',
};

const statusLabel: Record<string, string> = {
  completed: 'Completed',
  awaiting_approval: 'Awaiting Approval',
  waiting_for_payment: 'Awaiting Payment',
  payment_sent: 'Payment Sent',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
  initiated: 'Initiated',
  matching: 'Matching SMS',
};

export default function Orders() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: orders, isLoading } = useListMyOrders({ query: { enabled: isAuthenticated } } as any);
  const [tab, setTab] = useState('all');

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }

  const allOrders = (orders as any[]) || [];
  const filtered = tab === 'all' ? allOrders
    : tab === 'pending' ? allOrders.filter((o: any) => ['waiting_for_payment', 'awaiting_approval', 'matching', 'payment_sent'].includes(o.status))
    : tab === 'completed' ? allOrders.filter((o: any) => o.status === 'completed')
    : allOrders.filter((o: any) => ['cancelled', 'rejected'].includes(o.status));

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1">My Orders</h1>
          <p className="text-muted-foreground">Your purchase history</p>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>

          <TabsContent value={tab}>
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => <Card key={i}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>)}
              </div>
            ) : !filtered.length ? (
              <div className="text-center py-20">
                <ShoppingBag className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
                <h3 className="text-lg font-semibold mb-1">No orders here</h3>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((order: any) => (
                  <Card key={order.id} className="hover:border-primary transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{order.itemTitle}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {order.reference} · {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                          </p>
                          <p className="text-xs text-muted-foreground capitalize mt-0.5">{order.type}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className="font-bold">{order.amount} ETB</span>
                          <span className={`text-xs px-2 py-0.5 rounded-xl font-medium ${statusColor[order.status] || 'bg-gray-100 text-gray-700'}`}>
                            {statusLabel[order.status] || order.status}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Shell>
  );
}
