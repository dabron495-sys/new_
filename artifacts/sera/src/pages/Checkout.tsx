import { useState, useEffect } from 'react';
import { useLocation, useParams } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ShoppingCart, Tag, Banknote, Copy, CheckCircle2, Clock, ArrowLeft, Smartphone, Building2 } from 'lucide-react';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function apiFetch(path: string, opts?: RequestInit) {
  const res = await fetch(`${BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || 'Request failed');
  }
  return res.json();
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  waiting_for_payment: { label: 'Waiting for payment', color: 'bg-amber-100 text-amber-800', icon: <Clock className="w-4 h-4" /> },
  payment_sent: { label: 'Payment sent', color: 'bg-blue-100 text-blue-800', icon: <Clock className="w-4 h-4" /> },
  awaiting_approval: { label: 'Awaiting approval', color: 'bg-violet-100 text-violet-800', icon: <Clock className="w-4 h-4" /> },
  completed: { label: 'Completed', color: 'bg-emerald-100 text-emerald-800', icon: <CheckCircle2 className="w-4 h-4" /> },
  cancelled: { label: 'Cancelled', color: 'bg-gray-100 text-gray-600', icon: null },
};

interface OrderInfo {
  orderId: string;
  reference: string;
  amount: number;
  fee: number;
  total: number;
  telebirrPhone: string;
  cbeAccount: string;
  isFree?: boolean;
  status?: string;
}

interface ItemInfo {
  id: string;
  title: string;
  price: number;
  isFree?: boolean;
  thumbnailUrl?: string | null;
  description: string;
  type: 'product' | 'service';
  deliveryDays?: number;
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="ml-2 p-1 rounded hover:bg-muted transition-colors"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
    </button>
  );
}

export default function Checkout() {
  const { type, id } = useParams<{ type: 'product' | 'service'; id: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const [item, setItem] = useState<ItemInfo | null>(null);
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [savingsAmount, setSavingsAmount] = useState(0);
  const [serviceBrief, setServiceBrief] = useState('');
  const [loading, setLoading] = useState(true);
  const [initiating, setInitiating] = useState(false);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [pollingStatus, setPollingStatus] = useState<string | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation(`/login?redirect=/checkout/${type}/${id}`);
    }
  }, [authLoading, isAuthenticated]);

  // Load item details
  useEffect(() => {
    if (!isAuthenticated) return;
    const endpoint = type === 'product' ? `/products/${id}` : `/services/${id}`;
    apiFetch(endpoint)
      .then((data) => setItem({ ...data, type }))
      .catch(() => toast({ title: 'Item not found', variant: 'destructive' }))
      .finally(() => setLoading(false));
  }, [id, type, isAuthenticated]);

  // Poll order status once created
  useEffect(() => {
    if (!order?.orderId || order.isFree) return;
    const interval = setInterval(async () => {
      try {
        const s = await apiFetch(`/checkout/${order.orderId}/status`);
        setPollingStatus(s.status);
        if (s.status === 'completed') clearInterval(interval);
      } catch { /* silent */ }
    }, 8000);
    return () => clearInterval(interval);
  }, [order?.orderId]);

  const initiateCheckout = async () => {
    if (!item) return;
    if (type === 'service' && serviceBrief.trim().length < 10) {
      toast({ title: 'Brief required', description: 'Please describe what you need (at least 10 characters).', variant: 'destructive' });
      return;
    }
    setInitiating(true);
    try {
      const body = type === 'service' ? { brief: serviceBrief } : {};
      const result = await apiFetch(`/checkout/${type}/${id}`, { method: 'POST', body: JSON.stringify(body) });
      setOrder(result);
      if (result.isFree) {
        toast({ title: '🎉 Added to Library!', description: `"${item.title}" is now in your library.` });
        setTimeout(() => setLocation('/library'), 1500);
      }
    } catch (e: any) {
      toast({ title: 'Checkout failed', description: e.message, variant: 'destructive' });
    } finally {
      setInitiating(false);
    }
  };

  const applyCoupon = async () => {
    if (!order || !couponCode.trim()) return;
    setApplyingCoupon(true);
    try {
      const result = await apiFetch(`/checkout/${order.orderId}/apply-coupon`, {
        method: 'POST',
        body: JSON.stringify({ code: couponCode.trim() }),
      });
      setSavingsAmount(result.savings);
      setOrder((prev) => prev ? { ...prev, total: result.newTotal } : prev);
      setCouponApplied(true);
      toast({ title: '🎟️ Coupon applied!', description: result.message });
    } catch (e: any) {
      toast({ title: 'Invalid coupon', description: e.message, variant: 'destructive' });
    } finally {
      setApplyingCoupon(false);
    }
  };

  if (!authLoading && !isAuthenticated) return null;

  const currentStatus = pollingStatus || order?.status || null;
  const statusInfo = currentStatus ? statusConfig[currentStatus] : null;

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => setLocation(type === 'product' ? `/products/${id}` : `/services/${id}`)} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold">Checkout</h1>
            <p className="text-sm text-muted-foreground">Complete your purchase</p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        ) : !item ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Item not found or unavailable.</p>
              <Button variant="outline" className="mt-4" onClick={() => setLocation('/explore')}>Browse products</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-5">
            {/* Item card */}
            <Card>
              <CardContent className="p-5 flex gap-4 items-start">
                {item.thumbnailUrl && (
                  <img src={item.thumbnailUrl} alt={item.title} className="w-20 h-20 rounded-lg object-cover flex-shrink-0" />
                )}
                {!item.thumbnailUrl && (
                  <div className="w-20 h-20 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <ShoppingCart className="w-8 h-8 text-muted-foreground/50" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">{type}</p>
                      <h2 className="font-semibold text-base leading-snug">{item.title}</h2>
                    </div>
                    <Badge variant={item.isFree ? 'secondary' : 'outline'} className="text-sm">
                      {item.isFree ? 'Free' : `${item.price.toLocaleString()} ETB`}
                    </Badge>
                  </div>
                  {item.deliveryDays && (
                    <p className="text-xs text-muted-foreground mt-2">Delivery in {item.deliveryDays} day(s)</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Service brief (before order creation) */}
            {type === 'service' && !order && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Describe your requirements</CardTitle>
                </CardHeader>
                <CardContent>
                  <Label htmlFor="brief" className="text-sm text-muted-foreground mb-2 block">
                    Tell the creator what you need — the more detail, the better.
                  </Label>
                  <Textarea
                    id="brief"
                    placeholder="e.g. I need a logo for my fashion brand, modern style, primary colours blue and white…"
                    value={serviceBrief}
                    onChange={(e) => setServiceBrief(e.target.value)}
                    rows={4}
                    className="resize-none"
                  />
                  <p className="text-xs text-muted-foreground mt-1.5">{serviceBrief.length} / 500 chars</p>
                </CardContent>
              </Card>
            )}

            {/* Order summary / payment instructions */}
            {!order ? (
              <Card>
                <CardContent className="p-5">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Item price</span>
                      <span>{item.isFree ? 'Free' : `${item.price.toLocaleString()} ETB`}</span>
                    </div>
                    {!item.isFree && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Platform fee (~7.5%)</span>
                        <span>{(item.price * 0.075).toFixed(2)} ETB</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between font-semibold">
                      <span>Total</span>
                      <span className="text-primary">{item.isFree ? 'Free' : `${(item.price + item.price * 0.075).toFixed(2)} ETB`}</span>
                    </div>
                  </div>
                  <Button
                    className="w-full mt-5 gap-2"
                    onClick={initiateCheckout}
                    disabled={initiating}
                  >
                    {initiating ? 'Processing…' : item.isFree ? '⬇️ Get for Free' : '🛒 Proceed to Payment'}
                  </Button>
                </CardContent>
              </Card>
            ) : !order.isFree ? (
              <>
                {/* Order status */}
                {statusInfo && (
                  <div className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium ${statusInfo.color}`}>
                    {statusInfo.icon}
                    {statusInfo.label}
                  </div>
                )}

                {/* Payment instructions */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Banknote className="w-5 h-5" />
                      Payment Instructions
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Order reference */}
                    <div className="bg-muted/50 rounded-lg p-4">
                      <p className="text-xs text-muted-foreground mb-1">Order Reference (include in payment note)</p>
                      <div className="flex items-center">
                        <span className="font-mono font-bold text-lg tracking-wider">{order.reference}</span>
                        <CopyButton value={order.reference} />
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="flex items-center justify-between px-1">
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div className="flex justify-between gap-8"><span>Item price</span><span>{order.amount.toLocaleString()} ETB</span></div>
                        <div className="flex justify-between gap-8"><span>Fee</span><span>{order.fee.toFixed(2)} ETB</span></div>
                        {couponApplied && <div className="flex justify-between gap-8 text-emerald-600"><span>Discount</span><span>-{savingsAmount.toFixed(2)} ETB</span></div>}
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-primary/5 rounded-lg px-4 py-3">
                      <span className="font-semibold">Total to send</span>
                      <span className="font-bold text-xl text-primary">{order.total.toFixed(2)} ETB</span>
                    </div>

                    <Separator />

                    {/* Payment accounts */}
                    <div className="space-y-3">
                      <p className="text-sm font-medium">Send to <em>one</em> of:</p>
                      <div className="flex items-center gap-3 p-3 rounded-lg border">
                        <div className="w-9 h-9 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <Smartphone className="w-4 h-4 text-amber-600" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground">Telebirr</p>
                          <p className="font-mono font-semibold">{order.telebirrPhone}</p>
                        </div>
                        <CopyButton value={order.telebirrPhone} />
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg border">
                        <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <Building2 className="w-4 h-4 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground">CBE (Commercial Bank of Ethiopia)</p>
                          <p className="font-mono font-semibold">{order.cbeAccount}</p>
                        </div>
                        <CopyButton value={order.cbeAccount} />
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      After paying, <strong>open the Sera Telegram bot</strong> and press ✅ I've Paid on your order to submit your payment proof.
                    </p>
                  </CardContent>
                </Card>

                {/* Coupon */}
                {!couponApplied && (
                  <Card>
                    <CardContent className="p-5">
                      <p className="text-sm font-medium mb-3 flex items-center gap-2">
                        <Tag className="w-4 h-4" /> Have a coupon?
                      </p>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Enter coupon code"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                          className="font-mono uppercase"
                          onKeyDown={(e) => e.key === 'Enter' && applyCoupon()}
                        />
                        <Button variant="outline" onClick={applyCoupon} disabled={applyingCoupon || !couponCode.trim()}>
                          {applyingCoupon ? '…' : 'Apply'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {couponApplied && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-medium">
                    <Tag className="w-4 h-4" />
                    Coupon applied! You saved {savingsAmount.toFixed(2)} ETB.
                  </div>
                )}

                <Button variant="ghost" size="sm" className="w-full" onClick={() => setLocation('/orders')}>
                  View all my orders
                </Button>
              </>
            ) : null}
          </div>
        )}
      </div>
    </Shell>
  );
}
