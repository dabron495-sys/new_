import { useState } from 'react';
import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  useListMyProducts, useCreateProduct, useUpdateProduct,
  useDeleteProduct, usePublishProduct
} from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Package, Pencil, Trash2, Globe } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const CATEGORIES = ['design', 'photography', 'music', 'writing', 'video', 'software', 'courses', 'other'];

const statusColor: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  published: 'bg-emerald-100 text-emerald-700',
  archived: 'bg-amber-100 text-amber-700',
};

interface ProductForm { title: string; description: string; category: string; price: string; isFree: boolean; thumbnailUrl: string; fileUrl: string; }
const emptyForm: ProductForm = { title: '', description: '', category: 'design', price: '100', isFree: false, thumbnailUrl: '', fileUrl: '' };

export default function DashboardProducts() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);

  const { data: products, isLoading } = useListMyProducts({ query: { enabled: isAuthenticated } } as any);
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();
  const publishMutation = usePublishProduct();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role === 'buyer') { setLocation('/become-creator'); return null; }

  const openNew = () => { setEditId(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (p: any) => {
    setEditId(p.id);
    setForm({ title: p.title, description: p.description || '', category: p.category, price: String(p.price), isFree: p.isFree, thumbnailUrl: p.thumbnailUrl || '', fileUrl: p.fileUrl || '' });
    setDialogOpen(true);
  };

  const handleSave = () => {
    const data = { ...form, price: parseFloat(form.price) || 0, tags: [] };
    if (editId) {
      updateMutation.mutate({ productId: editId, data }, {
        onSuccess: () => { toast({ title: 'Product updated!' }); setDialogOpen(false); qc.invalidateQueries(); },
        onError: () => toast({ title: 'Error', variant: 'destructive' }),
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => { toast({ title: 'Product created!' }); setDialogOpen(false); qc.invalidateQueries(); },
        onError: () => toast({ title: 'Error', variant: 'destructive' }),
      });
    }
  };

  const handlePublish = (id: string) => {
    publishMutation.mutate({ productId: id }, {
      onSuccess: () => { toast({ title: 'Published!' }); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error publishing', variant: 'destructive' }),
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm('Delete this product?')) return;
    deleteMutation.mutate({ productId: id }, {
      onSuccess: () => { toast({ title: 'Deleted' }); qc.invalidateQueries(); },
    });
  };

  const f = (k: keyof ProductForm) => (e: any) => setForm(prev => ({ ...prev, [k]: e.target.value }));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div><h1 className="text-2xl font-bold">My Products</h1><p className="text-muted-foreground text-sm">Manage your digital products</p></div>
          <Button onClick={openNew}>New Product</Button>
        </div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        ) : !(products as any[])?.length ? (
          <Card><CardContent className="p-12 text-center">
            <h3 className="font-semibold mb-1">No products yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Create your first digital product to start selling</p>
            <Button onClick={openNew}>Create Product</Button>
          </CardContent></Card>
        ) : (
          <div className="space-y-3">
            {(products as any[]).map((p: any) => (
              <Card key={p.id} className="hover:border-primary/50 transition-colors">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-muted shrink-0 overflow-hidden">
                    {p.thumbnailUrl ? <img src={p.thumbnailUrl} alt="" className="w-full h-full object-cover" /> : <Package className="w-full h-full p-3 text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{p.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${statusColor[p.status] || 'bg-gray-100 text-gray-700'}`}>{p.status}</span>
                      <span className="text-xs text-muted-foreground capitalize">{p.category}</span>
                      <span className="text-xs font-medium text-primary">{p.isFree ? 'Free' : `${p.price} ETB`}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {p.status === 'draft' && (
                      <Button size="sm" variant="outline" onClick={() => handlePublish(p.id)} disabled={publishMutation.isPending}>
                        Publish
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => openEdit(p)}></Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(p.id)}></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? 'Edit Product' : 'New Product'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div><Label>Title</Label><Input value={form.title} onChange={f('title')} className="mt-1.5" /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={f('description')} rows={3} className="mt-1.5" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Price (ETB)</Label><Input type="number" value={form.price} onChange={f('price')} className="mt-1.5" disabled={form.isFree} /></div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.isFree} onCheckedChange={(v) => setForm(p => ({ ...p, isFree: v }))} id="isFree" />
              <Label htmlFor="isFree">Free product</Label>
            </div>
            <div><Label>Thumbnail URL</Label><Input value={form.thumbnailUrl} onChange={f('thumbnailUrl')} placeholder="https://…" className="mt-1.5" /></div>
            <div><Label>File URL (download link)</Label><Input value={form.fileUrl} onChange={f('fileUrl')} placeholder="https://…" className="mt-1.5" /></div>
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
