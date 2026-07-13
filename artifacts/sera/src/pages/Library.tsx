import { Link, useLocation } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useListLibrary } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BookOpen, Download, Package } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function Library() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: items, isLoading } = useListLibrary({ query: { enabled: isAuthenticated } } as any);

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1">My Library</h1>
          <p className="text-muted-foreground">Your purchased digital products</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}><CardContent className="p-4 space-y-2">
                <Skeleton className="h-32 w-full rounded" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-24" />
              </CardContent></Card>
            ))}
          </div>
        ) : !(items as any[])?.length ? (
          <div className="text-center py-20">
            <BookOpen className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-1">Your library is empty</h3>
            <p className="text-muted-foreground text-sm mb-6">Purchase digital products to access them here</p>
            <Link href="/explore"><Button><Package className="w-4 h-4 mr-2" />Explore Products</Button></Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(items as any[]).map((item: any) => (
              <Card key={item.orderId} className="hover:border-primary hover:shadow-md transition-all">
                <CardContent className="p-4">
                  <div className="w-full aspect-video bg-muted rounded-lg mb-3 flex items-center justify-center">
                    <Package className="w-10 h-10 text-muted-foreground/30" />
                  </div>
                  <h3 className="font-semibold mb-1 line-clamp-2">{item.title}</h3>
                  <p className="text-xs text-muted-foreground mb-3">
                    Purchased {formatDistanceToNow(new Date(item.purchasedAt), { addSuffix: true })}
                  </p>
                  {item.fileUrl ? (
                    <a href={item.fileUrl} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" className="w-full"><Download className="w-3.5 h-3.5 mr-2" />Download</Button>
                    </a>
                  ) : (
                    <Button size="sm" variant="outline" className="w-full" disabled>
                      File not available yet
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
