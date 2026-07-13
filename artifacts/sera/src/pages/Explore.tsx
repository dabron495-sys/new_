import { useState, useCallback } from 'react';
import { Link } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useListProducts, useListCategories } from '@workspace/api-client-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Star, BadgeCheck, Package, SlidersHorizontal } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

function ProductSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="aspect-[4/3] w-full" />
      <CardContent className="p-4 space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-4 w-24" />
      </CardContent>
    </Card>
  );
}

export default function Explore() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<string>('newest');
  const [freeOnly, setFreeOnly] = useState(false);

  const debounce = useCallback((value: string) => {
    const t = setTimeout(() => setDebouncedSearch(value), 400);
    return () => clearTimeout(t);
  }, []);

  const handleSearch = (v: string) => {
    setSearch(v);
    debounce(v);
  };

  const { data: categories } = useListCategories();
  const { data, isLoading } = useListProducts({
    category: category || undefined,
    search: debouncedSearch || undefined,
    sort: sort as any,
    freeOnly: freeOnly || undefined,
    limit: 40,
  });

  const products = (data as any)?.items ?? data ?? [];

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Explore</h1>
          <p className="text-muted-foreground">Discover digital products from Ethiopian creators</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search products…"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="popular">Popular</SelectItem>
              <SelectItem value="rating">Top Rated</SelectItem>
              <SelectItem value="price_asc">Price: Low→High</SelectItem>
              <SelectItem value="price_desc">Price: High→Low</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant={freeOnly ? 'default' : 'outline'}
            onClick={() => setFreeOnly(!freeOnly)}
            className="shrink-0"
          >
            Free only
          </Button>
        </div>

        {/* Category chips */}
        <div className="flex flex-wrap gap-2 mb-8">
          <Badge
            variant={category === '' ? 'default' : 'outline'}
            className="cursor-pointer text-sm px-3 py-1"
            onClick={() => setCategory('')}
          >
            All
          </Badge>
          {categories?.map((cat: any) => (
            <Badge
              key={cat.slug}
              variant={category === cat.slug ? 'default' : 'outline'}
              className="cursor-pointer text-sm px-3 py-1"
              onClick={() => setCategory(cat.slug)}
            >
              {cat.name}
            </Badge>
          ))}
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => <ProductSkeleton key={i} />)}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <Package className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-1">No products found</h3>
            <p className="text-muted-foreground text-sm">Try different filters or search terms</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((product: any, i: number) => (
              <div key={product.id} className={`animate-fade-in-up animate-stagger-${(i % 5) + 1}`}>
                <Link href={`/products/${product.id}`} className="group block h-full">
                  <Card className="overflow-hidden h-full border-border transition-all duration-200 hover:border-primary/50">
                    <div className="aspect-[4/3] relative bg-muted overflow-hidden">
                      {product.thumbnailUrl ? (
                        <img src={product.thumbnailUrl} alt={product.title} className="object-cover w-full h-full  transition-transform duration-200" />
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
                      <div className="text-[10px] font-bold text-primary uppercase tracking-wider mb-1">{product.category}</div>
                      <h3 className="font-semibold text-sm leading-tight line-clamp-2 mb-2 group-hover:text-primary transition-colors">{product.title}</h3>
                      <div className="flex items-center justify-between mt-auto">
                        <div className="flex items-center gap-1.5">
                          <Avatar className="w-5 h-5">
                            <AvatarFallback className="text-[10px]">{product.creatorName?.[0]?.toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <span className="text-xs text-muted-foreground truncate max-w-[80px]">{product.creatorName}</span>
                          {product.creatorVerified && <BadgeCheck className="w-3 h-3 text-blue-500 shrink-0" />}
                        </div>
                        {product.avgRating > 0 && (
                          <div className="flex items-center gap-0.5 text-xs text-amber-500">
                            <Star className="w-3 h-3 fill-current" />
                            <span>{Number(product.avgRating).toFixed(1)}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
