import { useState } from 'react';
import { Link, useParams } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useGetProduct, usePurchaseProduct, useReviewProduct } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Star, BadgeCheck, Package, Download, ShoppingCart, Tag } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`w-5 h-5 cursor-pointer transition-colors ${s <= value ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'}`}
          onClick={() => onChange?.(s)}
        />
      ))}
    </div>
  );
}

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const { data: product, isLoading } = useGetProduct(id);
  const purchaseMutation = usePurchaseProduct();
  const reviewMutation = useReviewProduct();

  const handlePurchase = () => {
    if (!isAuthenticated) { window.location.href = '/login'; return; }
    purchaseMutation.mutate({ productId: id }, {
      onSuccess: (order: any) => {
        if (order.status === 'completed') {
          toast({ title: 'Added to your library!', description: 'Free product added successfully.' });
        } else {
          toast({ title: 'Order created!', description: `Reference: ${order.reference}. Complete payment to get access.` });
        }
      },
      onError: () => toast({ title: 'Error', description: 'Could not initiate purchase.', variant: 'destructive' }),
    });
  };

  const handleReview = () => {
    reviewMutation.mutate({ productId: id, data: { rating, comment: reviewComment } }, {
      onSuccess: () => {
        toast({ title: 'Review submitted!' });
        setReviewComment('');
        queryClient.invalidateQueries({ queryKey: ['/api/products', id] });
      },
      onError: () => toast({ title: 'Error', description: 'Could not submit review.', variant: 'destructive' }),
    });
  };

  if (isLoading) {
    return (
      <Shell>
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-4">
              </div>
          </div>
        </div>
      </Shell>
    );
  }

  if (!product) {
    return (
      <Shell>
        <div className="container mx-auto px-4 py-20 text-center">
          <h2 className="text-xl font-semibold">Product not found</h2>
          <Link href="/explore"><Button variant="link">Back to Explore</Button></Link>
        </div>
      </Shell>
    );
  }

  const p = product as any;

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="grid md:grid-cols-2 gap-8 mb-10">
          {/* Thumbnail */}
          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-muted">
            {p.thumbnailUrl ? (
              <img src={p.thumbnailUrl} alt={p.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                </div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col gap-4">
            <div>
              <Badge variant="outline" className="mb-2 text-primary border-primary/30 bg-primary/5">{p.category}</Badge>
              <h1 className="text-2xl font-bold leading-tight">{p.title}</h1>
            </div>

            {/* Creator */}
            <Link href={`/creators/${p.creatorUsername || p.creatorId}`} className="flex items-center gap-2 hover:underline w-fit">
              <Avatar className="w-8 h-8 border">
                <AvatarImage src={p.creatorAvatarUrl || ''} />
                <AvatarFallback>{p.creatorName?.[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="font-medium text-sm">{p.creatorName}</span>
              {p.creatorVerified && <BadgeCheck className="w-4 h-4 text-blue-500" />}
            </Link>

            {/* Rating */}
            {p.reviewCount > 0 && (
              <div className="flex items-center gap-2">
                <StarRating value={Math.round(p.avgRating)} />
                <span className="text-sm text-muted-foreground">{Number(p.avgRating).toFixed(1)} ({p.reviewCount} reviews)</span>
              </div>
            )}

            {/* Price */}
            <div className="flex items-center gap-3">
              {p.isFree ? (
                <span className="text-3xl font-bold text-emerald-600">Free</span>
              ) : (
                <span className="text-3xl font-bold text-primary">{p.price} ETB</span>
              )}
              {p.salesCount > 0 && (
                <span className="text-sm text-muted-foreground">{p.salesCount} sold</span>
              )}
            </div>

            {/* Tags */}
            {p.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {p.tags.map((tag: string) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            {/* Purchase */}
            <Button
              size="lg"
              className="mt-2"
              onClick={handlePurchase}
              disabled={purchaseMutation.isPending}
            >
              {purchaseMutation.isPending ? 'Processing…' : p.isFree ? (
                <>Get Free</>
              ) : (
                <>Purchase {p.price} ETB</>
              )}
            </Button>
          </div>
        </div>

        {/* Description */}
        <Card className="mb-8">
          <CardHeader><h2 className="text-lg font-semibold">Description</h2></CardHeader>
          <CardContent>
            <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{p.description}</p>
          </CardContent>
        </Card>

        {/* Reviews */}
        <Card className="mb-8">
          <CardHeader><h2 className="text-lg font-semibold">Reviews</h2></CardHeader>
          <CardContent className="space-y-4">
            {p.reviews?.length === 0 && (
              <p className="text-muted-foreground text-sm">No reviews yet. Be the first!</p>
            )}
            {p.reviews?.map((r: any) => (
              <div key={r.id} className="flex gap-3">
                <Avatar className="w-8 h-8 shrink-0"><AvatarFallback>U</AvatarFallback></Avatar>
                <div>
                  <StarRating value={r.rating} />
                  {r.comment && <p className="text-sm text-muted-foreground mt-1">{r.comment}</p>}
                </div>
              </div>
            ))}
            {isAuthenticated && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h3 className="font-medium text-sm">Write a Review</h3>
                  <StarRating value={rating} onChange={setRating} />
                  <Textarea
                    placeholder="Share your experience…"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    rows={3}
                  />
                  <Button size="sm" onClick={handleReview} disabled={reviewMutation.isPending}>
                    {reviewMutation.isPending ? 'Submitting…' : 'Submit Review'}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}
