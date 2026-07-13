import { Link, useParams } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useGetCategoryProducts, useListCategories } from '@workspace/api-client-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, BadgeCheck, Package } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

export default function Category() {
  const { slug } = useParams<{ slug: string }>();
  const { data: products, isLoading } = useGetCategoryProducts(slug);
  const { data: categories } = useListCategories();
  const cat = categories?.find((c: any) => c.slug === slug);

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1">{cat?.name || slug}</h1>
          <p className="text-muted-foreground">{cat?.description || `Browse ${cat?.name || slug} products from Ethiopian creators`}</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-[4/3] w-full" />
                <CardContent className="p-3 space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-5 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : !(products as any)?.items?.length ? (
          <div className="text-center py-20">
            <Package className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-1">No products yet</h3>
            <p className="text-muted-foreground text-sm">Be the first to publish in this category!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {((products as any)?.items as any[]).map((product: any) => (
              <Link key={product.id} href={`/products/${product.id}`} className="group block">
                <Card className="overflow-hidden border-border hover:border-primary hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
                  <div className="aspect-[4/3] bg-muted relative overflow-hidden">
                    {product.thumbnailUrl ? (
                      <img src={product.thumbnailUrl} alt={product.title} className="object-cover w-full h-full  transition-transform" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="w-10 h-10 text-muted-foreground/30" />
                      </div>
                    )}
                    <Badge className={`absolute top-2 right-2 text-xs font-bold ${product.isFree ? 'bg-emerald-500' : 'bg-primary'}`}>
                      {product.isFree ? 'Free' : `${product.price} ETB`}
                    </Badge>
                  </div>
                  <CardContent className="p-3">
                    <h3 className="font-semibold text-sm line-clamp-2 mb-2 group-hover:text-primary transition-colors">{product.title}</h3>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Avatar className="w-5 h-5"><AvatarFallback className="text-[10px]">{product.creatorName?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
                        <span className="text-xs text-muted-foreground truncate max-w-[80px]">{product.creatorName}</span>
                        {product.creatorVerified && <BadgeCheck className="w-3 h-3 text-blue-500" />}
                      </div>
                      {product.avgRating > 0 && (
                        <div className="flex items-center gap-0.5 text-xs text-amber-500">
                          <Star className="w-3 h-3 fill-current" />{Number(product.avgRating).toFixed(1)}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
