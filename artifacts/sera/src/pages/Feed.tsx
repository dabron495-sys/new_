import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useListFeedPosts, useLikePost, useListPostComments, useCreateComment } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Heart, MessageCircle, BadgeCheck, Lock, Users } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

function PostComments({ postId }: { postId: string }) {
  const { data: comments } = useListPostComments(postId);
  const createComment = useCreateComment();
  const [text, setText] = useState('');
  const qc = useQueryClient();

  const submit = () => {
    if (!text.trim()) return;
    createComment.mutate({ postId, data: { content: text } }, {
      onSuccess: () => { setText(''); qc.invalidateQueries(); },
    });
  };

  return (
    <div className="mt-3 pt-3 border-t space-y-3">
      {(comments as any[])?.map((c: any) => (
        <div key={c.id} className="flex gap-2 text-sm">
          <Avatar className="w-6 h-6 shrink-0"><AvatarFallback className="text-[10px]">{c.userDisplayName?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
          <div>
            <span className="font-medium mr-1.5">{c.userDisplayName}</span>
            <span className="text-muted-foreground">{c.content}</span>
          </div>
        </div>
      ))}
      <div className="flex gap-2">
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment…" className="h-8 text-sm"
          onKeyDown={(e) => e.key === 'Enter' && submit()} />
        <Button size="sm" onClick={submit} disabled={createComment.isPending}>Post</Button>
      </div>
    </div>
  );
}

function PostCard({ post }: { post: any }) {
  const [showComments, setShowComments] = useState(false);
  const likeMutation = useLikePost();
  const qc = useQueryClient();

  const handleLike = () => {
    likeMutation.mutate({ postId: post.id }, { onSuccess: () => qc.invalidateQueries() });
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        {/* Header */}
        <div className="flex items-center gap-3 p-4">
          <Link href={`/creators/${post.creatorUsername}`}>
            <Avatar className="w-10 h-10 border cursor-pointer">
              <AvatarImage src={post.creatorAvatarUrl || ''} />
              <AvatarFallback>{post.creatorName?.[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
          </Link>
          <div className="flex-1">
            <Link href={`/creators/${post.creatorUsername}`} className="font-semibold text-sm hover:underline flex items-center gap-1">
              {post.creatorName}
              {post.creatorVerified && <BadgeCheck className="w-3.5 h-3.5 text-blue-500" />}
            </Link>
            <p className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</p>
          </div>
          {post.visibility === 'subscribers_only' && (
            <Badge variant="outline" className="text-xs"><Lock className="w-3 h-3 mr-1" />Subscribers</Badge>
          )}
        </div>

        {/* Content */}
        {post.isLocked ? (
          <div className="px-4 pb-4 flex flex-col items-center py-6 text-muted-foreground bg-muted/30">
            <Lock className="w-8 h-8 mb-2" />
            <p className="text-sm font-medium">Subscribe to see this post</p>
          </div>
        ) : (
          <>
            {post.content && <p className="px-4 pb-3 text-sm">{post.content}</p>}
            {post.mediaUrls?.length > 0 && (
              <div className={`grid gap-0.5 mb-1 ${post.mediaUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {post.mediaUrls.slice(0, 4).map((url: string, i: number) => (
                  <img key={i} src={url} alt="" className="w-full object-cover aspect-square" />
                ))}
              </div>
            )}
          </>
        )}

        {/* Actions */}
        <div className="px-4 py-3 flex items-center gap-4 border-t">
          <button onClick={handleLike} className={`flex items-center gap-1.5 text-sm transition-colors ${post.isLiked ? 'text-rose-500' : 'text-muted-foreground hover:text-rose-500'}`}>
            <Heart className={`w-4 h-4 ${post.isLiked ? 'fill-current' : ''}`} />{post.likeCount}
          </button>
          <button onClick={() => setShowComments(!showComments)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <MessageCircle className="w-4 h-4" />{post.commentCount}
          </button>
        </div>

        {showComments && !post.isLocked && (
          <div className="px-4 pb-4">
            <PostComments postId={post.id} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Feed() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: posts, isLoading } = useListFeedPosts(undefined, { query: { enabled: isAuthenticated } } as any);

  if (!authLoading && !isAuthenticated) {
    setLocation('/login');
    return null;
  }

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8 max-w-xl">
        <h1 className="text-2xl font-bold mb-6">Your Feed</h1>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}><CardContent className="p-4 space-y-3">
                <div className="flex gap-3"><Skeleton className="w-10 h-10 rounded-xl" /><div className="space-y-1.5 flex-1"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-20" /></div></div>
                <Skeleton className="h-24 w-full" />
              </CardContent></Card>
            ))}
          </div>
        ) : !(posts as any[])?.length ? (
          <div className="text-center py-20">
            <Users className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-1">Your feed is empty</h3>
            <p className="text-muted-foreground text-sm mb-6">Follow some creators to see their posts here</p>
            <Link href="/explore"><Button>Explore Creators</Button></Link>
          </div>
        ) : (
          <div className="space-y-4">
            {(posts as any[]).map((post: any) => <PostCard key={post.id} post={post} />)}
          </div>
        )}
      </div>
    </Shell>
  );
}
