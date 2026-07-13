import { Link } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useListServices, useListCategories } from '@workspace/api-client-react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, BadgeCheck, Briefcase, Clock } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

export default function Services() {
  const [category, setCategory] = useState('');
  const { data: categories } = useListCategories();
  const { data: services, isLoading } = useListServices({ category: category || undefined });

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Services</h1>
          <p className="text-muted-foreground">Hire talented Ethiopian creators for custom work</p>
        </div>

        {/* Category chips */}
        <div className="flex flex-wrap gap-2 mb-8">
          <Badge variant={category === '' ? 'default' : 'outline'} className="cursor-pointer px-3 py-1" onClick={() => setCategory('')}>All</Badge>
          {categories?.map((c: any) => (
            <Badge key={c.slug} variant={category === c.slug ? 'default' : 'outline'} className="cursor-pointer px-3 py-1" onClick={() => setCategory(c.slug)}>
              {c.name}
            </Badge>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-video w-full" />
                <CardContent className="p-4 space-y-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : !(services as any)?.length ? (
          <div className="text-center py-20">
            <Briefcase className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-1">No services yet</h3>
            <p className="text-muted-foreground text-sm">Creators haven't listed services in this category yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(services as any[]).map((service: any) => (
              <Link key={service.id} href={`/services/${service.id}`} className="group block">
                <Card className="overflow-hidden hover:border-primary hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
                  <div className="aspect-video bg-muted relative overflow-hidden">
                    {service.thumbnailUrl ? (
                      <img src={service.thumbnailUrl} alt={service.title} className="object-cover w-full h-full  transition-transform" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Briefcase className="w-10 h-10 text-muted-foreground/30" />
                      </div>
                    )}
                    <Badge className="absolute top-2 left-2 bg-background/90 text-foreground border">
                      <Clock className="w-3 h-3 mr-1" />{service.deliveryDays}d delivery
                    </Badge>
                  </div>
                  <CardContent className="p-4">
                    <div className="text-[10px] font-bold text-primary uppercase tracking-wider mb-1">{service.category}</div>
                    <h3 className="font-semibold leading-tight line-clamp-2 mb-3 group-hover:text-primary transition-colors">{service.title}</h3>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Avatar className="w-6 h-6"><AvatarFallback className="text-xs">{service.creatorName?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
                        <span className="text-sm text-muted-foreground truncate max-w-[100px]">{service.creatorName}</span>
                        {service.creatorVerified && <BadgeCheck className="w-3.5 h-3.5 text-blue-500" />}
                      </div>
                      <span className="font-bold text-primary">{service.price} ETB</span>
                    </div>
                    {service.avgRating > 0 && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-amber-500">
                        <Star className="w-3 h-3 fill-current" />{Number(service.avgRating).toFixed(1)} ({service.reviewCount})
                      </div>
                    )}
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
