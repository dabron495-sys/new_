import { useState } from 'react';
import { useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useCreatePost, useDeletePost } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ImagePlus, Plus, Heart, MessageCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

export default function DashboardPosts() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role, user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [content, setContent] = useState('');
  const [mediaUrls, setMediaUrls] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'subscribers_only'>('public');

  const createMutation = useCreatePost();
  const deleteMutation = useDeletePost();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role === 'buyer') { setLocation('/become-creator'); return null; }

  const handleCreate = () => {
    if (!content.trim()) { toast({ title: 'Content required', variant: 'destructive' }); return; }
    const mediaArray = mediaUrls.split('\n').map(u => u.trim()).filter(Boolean);
    createMutation.mutate({ data: { content, visibility, mediaUrls: mediaArray } }, {
      onSuccess: () => {
        toast({ title: 'Post published!' });
        setDialogOpen(false);
        setContent(''); setMediaUrls(''); setVisibility('public');
        qc.invalidateQueries();
      },
      onError: () => toast({ title: 'Error publishing post', variant: 'destructive' }),
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div><h1 className="text-2xl font-bold">My Posts</h1><p className="text-muted-foreground text-sm">Share updates with your followers and subscribers</p></div>
          <Button onClick={() => setDialogOpen(true)}>New Post</Button>
        </div>

        <Card>
          <CardContent className="p-12 text-center">
            <h3 className="font-semibold mb-1">Share with your audience</h3>
            <p className="text-sm text-muted-foreground mb-4">Posts appear in your followers' feeds and on your profile</p>
            <Button onClick={() => setDialogOpen(true)}>Create Post</Button>
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>New Post</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Content</Label>
              <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} placeholder="Share something with your audience…" className="mt-1.5" />
            </div>
            <div>
              <Label>Media URLs (one per line)</Label>
              <Textarea value={mediaUrls} onChange={(e) => setMediaUrls(e.target.value)} rows={3} placeholder="https://image1.jpg&#10;https://image2.jpg" className="mt-1.5" />
            </div>
            <div>
              <Label>Visibility</Label>
              <Select value={visibility} onValueChange={(v) => setVisibility(v as any)}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public — everyone can see</SelectItem>
                  <SelectItem value="subscribers_only">Subscribers only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Publishing…' : 'Publish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
