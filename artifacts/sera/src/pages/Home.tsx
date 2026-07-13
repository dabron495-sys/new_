import { Shell } from '@/components/layout/Shell';
import { useGetTrendingProducts, useGetFeaturedCreators, useGetNewProducts, useGetStaffPickProducts } from '@workspace/api-client-react';
import { Link } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Star, TrendingUp, Sparkles, Zap, BadgeCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

function ProductCard({ product }: { product: any }) {
  return (
    <Link href={`/products/${product.id}`} className="group block">
      <Card className="overflow-hidden border-border transition-all duration-200 hover:border-primary/50 bg-card">
        <div className="aspect-[4/3] relative bg-muted overflow-hidden">
          {product.thumbnailUrl ? (
            <img src={product.thumbnailUrl} alt={product.title} className="object-cover w-full h-full transition-transform  " />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground">
              <Package className="w-12 h-12 opacity-20" />
            </div>
          )}
          {product.isFree ? (
            <Badge className="absolute top-3 right-3 bg-secondary text-secondary-foreground hover:bg-secondary">Free</Badge>
          ) : (
            <Badge className="absolute top-3 right-3 bg-primary text-primary-foreground hover:bg-primary font-bold">{product.price} ETB</Badge>
          )}
        </div>
        <CardContent className="p-4">
          <div className="text-xs text-primary font-bold mb-2 uppercase tracking-wider">{product.category}</div>
          <h3 className="font-semibold text-base leading-tight mb-2 line-clamp-1 group-hover:text-primary transition-colors">{product.title}</h3>
          
          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center gap-2">
              <Avatar className="w-6 h-6 border">
                <AvatarImage src={product.creator?.avatarUrl} />
                <AvatarFallback>{product.creator?.username?.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-muted-foreground truncate max-w-[100px]">
                {product.creator?.displayName || product.creator?.username}
              </span>
            </div>
            
            {product.avgRating > 0 && (
              <div className="flex items-center gap-1 text-sm font-medium text-amber-500">
                <Star className="w-4 h-4 fill-current" />
                <span>{product.avgRating.toFixed(1)}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function CreatorCard({ creator }: { creator: any }) {
  return (
    <Link href={`/creators/${creator.username}`} className="group block">
      <Card className="p-6 text-center border-border hover:border-primary/50 transition-all duration-200 bg-card">
        <div className="relative inline-block mb-4">
          <Avatar className="w-24 h-24 border-4 border-background shadow-md">
            <AvatarImage src={creator.avatarUrl} />
            <AvatarFallback className="text-2xl bg-primary text-primary-foreground font-semibold">
              {creator.displayName?.charAt(0) || creator.username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          {creator.isVerified && (
            <div className="absolute bottom-0 right-0 bg-background rounded-xl p-0.5">
              <BadgeCheck className="w-6 h-6 text-blue-500 fill-white" />
            </div>
          )}
        </div>
        <h3 className="font-semibold text-base group-hover:text-primary transition-colors flex items-center justify-center gap-1">
          {creator.displayName || creator.username}
        </h3>
        <p className="text-sm text-muted-foreground mb-4">@{creator.username}</p>
        <p className="text-sm text-muted-foreground line-clamp-2 min-h-[40px] mb-4">
          {creator.bio || "Digital creator from Ethiopia"}
        </p>
        <div className="flex justify-center">
          <Button variant="outline" size="sm" className="w-full group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-all">
            View Store
          </Button>
        </div>
      </Card>
    </Link>
  );
}

import { Package } from 'lucide-react';

export default function Home() {
  const { data: trending, isLoading: loadingTrending } = useGetTrendingProducts();
  const { data: featuredCreators, isLoading: loadingCreators } = useGetFeaturedCreators();
  const { data: newProducts, isLoading: loadingNew } = useGetNewProducts();

  return (
    <Shell>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-secondary text-secondary-foreground py-20 md:py-32">
        <div className="absolute inset-0 bg-secondary"></div>
        
        <div className="container relative z-10 mx-auto px-4 text-center">
          <Badge className="mb-6 bg-primary/20 text-primary hover:bg-primary/30 border-none px-4 py-1.5 text-sm uppercase tracking-widest font-bold">
            Addis Ababa's Digital Market
          </Badge>
          <h1 className="text-4xl md:text-6xl font-semibold mb-6 max-w-4xl mx-auto leading-[1.1] tracking-tight">
            Ethiopia's creative energy, <span className="text-primary italic">packaged</span> and ready.
          </h1>
          <p className="text-xl text-secondary-foreground/80 max-w-2xl mx-auto mb-10">
            Buy, sell, and discover digital products, services, and exclusive content from the most vibrant creators in Ethiopia.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" className="h-12 px-8 text-base font-semibold w-full sm:w-auto" asChild>
              <Link href="/explore">Start Exploring</Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 px-8 text-base font-semibold w-full sm:w-auto" asChild>
              <Link href="/become-creator">Become a Creator</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-16 space-y-24">
        
        {/* Trending Section */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-600 rounded-lg">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">Trending Now</h2>
            </div>
            <Link href="/explore?sort=popular" className="text-primary font-bold hover:underline">
              View all
            </Link>
          </div>
          
          {loadingTrending ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-80 bg-muted rounded-xl opacity-50" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trending?.map((product, i) => (
                <div key={product.id} className={`animate-fade-in-up animate-stagger-${(i % 5) + 1}`}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Featured Creators */}
        <section className="bg-muted/50 rounded-xl p-8 md:p-12 border border-border">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-lg">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">Featured Creators</h2>
            </div>
          </div>
          
          {loadingCreators ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-64 bg-muted rounded-xl opacity-50" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredCreators?.map((creator, i) => (
                <div key={creator.id} className={`animate-fade-in-up animate-stagger-${(i % 5) + 1}`}>
                  <CreatorCard creator={creator} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* New Arrivals */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-lg">
                <Zap className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">Fresh Drops</h2>
            </div>
            <Link href="/explore?sort=newest" className="text-primary font-bold hover:underline">
              View all
            </Link>
          </div>
          
          {loadingNew ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-80 bg-muted rounded-xl opacity-50" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {newProducts?.map((product, i) => (
                <div key={product.id} className={`animate-fade-in-up animate-stagger-${(i % 5) + 1}`}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </section>
        
        {/* CTA */}
        <section className="relative overflow-hidden rounded-xl bg-primary text-primary-foreground p-12 md:p-20 text-center">
          
          <div className="relative z-10 max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-semibold mb-6">Ready to share your craft?</h2>
            <p className="text-lg md:text-xl mb-10 text-primary-foreground/90">
              Join hundreds of Ethiopian creators making a living doing what they love. Zero upfront costs, powerful tools, and local payments built right in.
            </p>
            <Button size="lg" variant="secondary" className="h-12 px-8 text-base font-semibold" asChild>
              <Link href="/become-creator">Start Selling Today</Link>
            </Button>
          </div>
        </section>

      </div>
    </Shell>
  );
}