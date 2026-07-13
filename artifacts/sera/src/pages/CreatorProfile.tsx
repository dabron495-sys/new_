import { Link, useParams } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useGetCreatorStorefront, useFollowCreator, useUnfollowCreator, useSubscribeToCreator } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { BadgeCheck, MapPin, Users, Package, Briefcase, Heart, Lock, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function CreatorProfile() {
  const { username } = useParams<{ username: string }>();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: creator, isLoading } = useGetCreatorStorefront(username);
  const followMutation = useFollowCreator();
  const unfollowMutation = useUnfollowCreator();
  const subscribeMutation = useSubscribeToCreator();

  const c = creator as any;

  const handleFollow = () => {
    if (!isAuthenticated) { window.location.href = '/login'; return; }
    if (c?.isFollowing) {
      unfollowMutation.mutate({ creatorId: c.id }, {
        onSuccess: () => { queryClient.invalidateQueries(); toast({ title: 'Unfollowed' }); },
      });
    } else {
      followMutation.mutate({ creatorId: c.id }, {
        onSuccess: () => { queryClient.invalidateQueries(); toast({ title: 'Following!' }); },
      });
    }
  };

  const handleSubscribe = () => {
    if (!isAuthenticated) { window.location.href = '/login'; return; }
    subscribeMutation.mutate({ creatorId: c.id }, {
      onSuccess: (order: any) => {
        toast({ title: 'Subscription order created', description: `Reference: ${order.reference}` });
      },
    });
  };

  if (isLoading) {
    return (
      <Shell>
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="flex gap-6 mb-8">
            <div className="flex-1 space-y-3">
              </div>
          </div>
        </div>
      </Shell>
    );
  }

  if (!c) {
    return (
      <Shell>
        <div className="text-center py-20">
          <h2 className="text-xl font-semibold">Creator not found</h2>
          <Link href="/explore"><Button variant="link">Back to Explore</Button></Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row gap-6 mb-8 p-6 bg-card rounded-2xl border">
          <div className="relative shrink-0">
            <Avatar className="w-24 h-24 border-4 border-background shadow-md">
              <AvatarImage src={c.avatarUrl || ''} />
              <AvatarFallback className="text-3xl font-bold bg-primary text-primary-foreground">
                {c.displayName?.[0]?.toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {c.isVerified && (
              <div className="absolute -bottom-1 -right-1 bg-background rounded-xl p-0.5">
                </div>
            )}
          </div>
          <div className="flex-1">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2">
                  {c.displayName}
                  {c.isVerified && <BadgeCheck className="w-5 h-5 text-blue-500" />}
                </h1>
                <p className="text-muted-foreground">@{c.username}</p>
                {c.location && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                    {c.location}
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant={c.isFollowing ? 'outline' : 'default'} onClick={handleFollow}
                  disabled={followMutation.isPending || unfollowMutation.isPending}>
                  {c.isFollowing ? 'Unfollow' : 'Follow'}
                </Button>
                {c.subscriptionSettings?.isEnabled && !c.isSubscribed && (
                  <Button variant="outline" onClick={handleSubscribe} disabled={subscribeMutation.isPending}>
                    Subscribe {c.subscriptionSettings.monthlyPrice} ETB/mo
                  </Button>
                )}
              </div>
            </div>
            {c.bio && <p className="mt-3 text-sm text-muted-foreground">{c.bio}</p>}
            <div className="flex gap-4 mt-3 text-sm">
              <div className="flex items-center gap-1"><strong>{c.followerCount}</strong> <span className="text-muted-foreground">followers</span></div>
              <div className="flex items-center gap-1"><strong>{c.products?.length || 0}</strong> <span className="text-muted-foreground">products</span></div>
              {c.avgRating > 0 && <div className="flex items-center gap-1"><strong>{Number(c.avgRating).toFixed(1)}</strong></div>}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="products">
          <TabsList className="mb-6">
            <TabsTrigger value="products">Products ({c.products?.length || 0})</TabsTrigger>
            <TabsTrigger value="services">Services ({c.services?.length || 0})</TabsTrigger>
            <TabsTrigger value="posts">Posts ({c.posts?.length || 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            {!c.products?.length ? (
              <div className="text-center py-12 text-muted-foreground">No products yet.</div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {c.products.map((p: any) => (
                  <Link key={p.id} href={`/products/${p.id}`} className="group block">
                    <Card className="overflow-hidden hover:border-primary hover:shadow-md transition-all hover:-translate-y-0.5">
                      <div className="aspect-[4/3] bg-muted overflow-hidden relative">
                        {p.thumbnailUrl ? <img src={p.thumbnailUrl} alt={p.title} className="w-full h-full object-cover  transition-transform" /> : <div className="w-full h-full flex items-center justify-center"></div>}
                        <Badge className={`absolute top-2 right-2 text-xs ${p.isFree ? 'bg-emerald-500' : 'bg-primary'}`}>{p.isFree ? 'Free' : `${p.price} ETB`}</Badge>
                      </div>
                      <CardContent className="p-3">
                        <p className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">{p.title}</p>
                        {p.avgRating > 0 && <div className="flex items-center gap-0.5 mt-1 text-xs text-amber-500">{Number(p.avgRating).toFixed(1)}</div>}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="services">
            {!c.services?.length ? (
              <div className="text-center py-12 text-muted-foreground">No services listed.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {c.services.map((s: any) => (
                  <Link key={s.id} href={`/services/${s.id}`} className="group block">
                    <Card className="hover:border-primary hover:shadow-md transition-all hover:-translate-y-0.5">
                      <CardContent className="p-4">
                        <h3 className="font-semibold group-hover:text-primary transition-colors mb-1">{s.title}</h3>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{s.category}</span>
                          <span className="font-bold text-primary">{s.price} ETB</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="posts">
            {!c.posts?.length ? (
              <div className="text-center py-12 text-muted-foreground">No posts yet.</div>
            ) : (
              <div className="space-y-4">
                {c.posts.map((p: any) => (
                  <Card key={p.id} className="overflow-hidden">
                    <CardContent className="p-4">
                      {p.isLocked ? (
                        <div className="flex flex-col items-center py-6 text-muted-foreground">
                          <p className="font-medium">Subscribers only</p>
                          {c.subscriptionSettings?.isEnabled && (
                            <Button size="sm" className="mt-3" onClick={handleSubscribe}>
                              Subscribe for {c.subscriptionSettings.monthlyPrice} ETB/mo
                            </Button>
                          )}
                        </div>
                      ) : (
                        <>
                          {p.content && <p className="text-sm mb-3">{p.content}</p>}
                          {p.mediaUrls?.length > 0 && (
                            <div className="grid grid-cols-2 gap-2 mb-3">
                              {p.mediaUrls.slice(0, 4).map((url: string, i: number) => (
                                <img key={i} src={url} alt="" className="rounded-lg w-full object-cover aspect-square" />
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <span>{p.likeCount}</span>
                            <span>{p.commentCount} comments</span>
                            <span>{new Date(p.createdAt).toLocaleDateString()}</span>
                          </div>
                        </>
                      )}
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
