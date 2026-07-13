import { useState } from 'react';
import { Link, useParams, useLocation } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useGetService, useRequestService } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Star, BadgeCheck, Briefcase, Clock, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function ServiceDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [brief, setBrief] = useState('');

  const { data: service, isLoading } = useGetService(id);
  const requestMutation = useRequestService();

  const handleRequest = () => {
    if (!isAuthenticated) { setLocation('/login'); return; }
    if (!brief.trim()) { toast({ title: 'Please describe your project', variant: 'destructive' }); return; }
    requestMutation.mutate({ serviceId: id, data: { brief } }, {
      onSuccess: () => {
        toast({ title: 'Request sent!', description: 'The creator will review your request.' });
        setOpen(false);
        setBrief('');
      },
      onError: () => toast({ title: 'Error', description: 'Could not send request.', variant: 'destructive' }),
    });
  };

  if (isLoading) {
    return (
      <Shell>
        <div className="container mx-auto px-4 py-8 max-w-3xl space-y-4">
          </div>
      </Shell>
    );
  }

  if (!service) {
    return (
      <Shell>
        <div className="text-center py-20">
          <h2 className="text-xl font-semibold">Service not found</h2>
          <Link href="/services"><Button variant="link">Back to Services</Button></Link>
        </div>
      </Shell>
    );
  }

  const s = service as any;

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Main */}
          <div className="md:col-span-2 space-y-6">
            {s.thumbnailUrl && (
              <img src={s.thumbnailUrl} alt={s.title} className="w-full rounded-xl object-cover aspect-video" />
            )}
            <div>
              <Badge variant="outline" className="mb-2 text-primary">{s.category}</Badge>
              <h1 className="text-2xl font-bold">{s.title}</h1>
            </div>
            <div className="flex items-center gap-2">
              <Avatar className="w-8 h-8 border">
                <AvatarFallback>{s.creatorName?.[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="font-medium">{s.creatorName}</span>
              {s.creatorVerified && <BadgeCheck className="w-4 h-4 text-blue-500" />}
            </div>
            {s.avgRating > 0 && (
              <div className="flex items-center gap-1 text-sm text-amber-500">
                {Number(s.avgRating).toFixed(1)} ({s.reviewCount} reviews)
              </div>
            )}
            <Card>
              <CardHeader><h2 className="font-semibold">About this service</h2></CardHeader>
              <CardContent><p className="text-muted-foreground whitespace-pre-wrap">{s.description}</p></CardContent>
            </Card>
            {s.requirements && (
              <Card>
                <CardHeader><h2 className="font-semibold">What I need from you</h2></CardHeader>
                <CardContent><p className="text-muted-foreground whitespace-pre-wrap">{s.requirements}</p></CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <Card className="sticky top-24">
              <CardContent className="p-6 space-y-4">
                <div className="text-3xl font-bold text-primary">{s.price} ETB</div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>{s.deliveryDays} day{s.deliveryDays !== 1 ? 's' : ''} delivery</span>
                </div>
                <Button className="w-full" size="lg" onClick={() => setOpen(true)}>
                  Request Service
                </Button>
                <div className="space-y-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">Secure payment</div>
                  <div className="flex items-center gap-2">2 free revisions</div>
                  <div className="flex items-center gap-2">Money-back guarantee</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Request Service</DialogTitle></DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="brief">Describe your project</Label>
                <Textarea
                  id="brief"
                  placeholder="Tell the creator exactly what you need, including any specific requirements, style preferences, or reference links…"
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  rows={5}
                  className="mt-1.5"
                />
              </div>
              <p className="text-sm text-muted-foreground">Price: <strong>{s.price} ETB</strong> · Delivery: <strong>{s.deliveryDays} days</strong></p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleRequest} disabled={requestMutation.isPending}>
                {requestMutation.isPending ? 'Sending…' : 'Send Request'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Shell>
  );
}
