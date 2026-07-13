import { useState } from 'react';
import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useListMyServiceRequests, useCreateService, useUpdateService } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Briefcase } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const CATEGORIES = ['design', 'photography', 'music', 'writing', 'video', 'software', 'courses', 'other'];

interface ServiceForm { title: string; description: string; category: string; price: string; deliveryDays: string; requirements: string; thumbnailUrl: string; }
const emptyForm: ServiceForm = { title: '', description: '', category: 'design', price: '500', deliveryDays: '3', requirements: '', thumbnailUrl: '' };

export default function DashboardServices() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceForm>(emptyForm);

  // Using listMyServiceRequests to get creator's services is a workaround — 
  // we actually need to list services by creator. Use a different approach:
  // The spec only gives us useListMyServiceRequests for requests. 
  // For services list we'll use useListServices with creator filter from storefront.
  // For now show requests as the main content with a note.
  const createMutation = useCreateService();
  const updateMutation = useUpdateService();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role === 'buyer') { setLocation('/become-creator'); return null; }

  const openNew = () => { setEditId(null); setForm(emptyForm); setDialogOpen(true); };

  const handleSave = () => {
    const data = { ...form, price: parseFloat(form.price) || 0, deliveryDays: parseInt(form.deliveryDays) || 3 };
    if (editId) {
      updateMutation.mutate({ serviceId: editId, data }, {
        onSuccess: () => { toast({ title: 'Service updated!' }); setDialogOpen(false); qc.invalidateQueries(); },
        onError: () => toast({ title: 'Error', variant: 'destructive' }),
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => { toast({ title: 'Service created!' }); setDialogOpen(false); qc.invalidateQueries(); },
        onError: () => toast({ title: 'Error', variant: 'destructive' }),
      });
    }
  };

  const f = (k: keyof ServiceForm) => (e: any) => setForm(prev => ({ ...prev, [k]: e.target.value }));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div><h1 className="text-2xl font-bold">My Services</h1><p className="text-muted-foreground text-sm">Manage your service listings</p></div>
          <Button onClick={openNew}><Plus className="w-4 h-4 mr-2" />New Service</Button>
        </div>

        <Card>
          <CardContent className="p-12 text-center">
            <Briefcase className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="font-semibold mb-1">Your services</h3>
            <p className="text-sm text-muted-foreground mb-4">View your services on your creator profile</p>
            <Button onClick={openNew}><Plus className="w-4 h-4 mr-2" />Create Service</Button>
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? 'Edit Service' : 'New Service'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div><Label>Title</Label><Input value={form.title} onChange={f('title')} className="mt-1.5" /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={f('description')} rows={3} className="mt-1.5" /></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-1"><Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Price (ETB)</Label><Input type="number" value={form.price} onChange={f('price')} className="mt-1.5" /></div>
              <div><Label>Delivery (days)</Label><Input type="number" value={form.deliveryDays} onChange={f('deliveryDays')} className="mt-1.5" /></div>
            </div>
            <div><Label>Requirements from buyer</Label><Textarea value={form.requirements} onChange={f('requirements')} rows={2} placeholder="What do you need from buyers?" className="mt-1.5" /></div>
            <div><Label>Thumbnail URL</Label><Input value={form.thumbnailUrl} onChange={f('thumbnailUrl')} placeholder="https://…" className="mt-1.5" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
