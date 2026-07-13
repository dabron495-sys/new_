import { Link, useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useGetDashboardStats } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp, Package, Users, ShoppingBag, Plus, Briefcase, ImagePlus } from 'lucide-react';

function StatCard({ label, value, icon: Icon, color }: { label: string; value: any; icon: any; color: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-muted-foreground">{label}</span>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
        <div className="text-2xl font-bold">{value ?? <Skeleton className="h-7 w-20" />}</div>
      </CardContent>
    </Card>
  );
}

export default function DashboardHome() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { data: stats } = useGetDashboardStats({ query: { enabled: isAuthenticated } } as any);

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role === 'buyer') { setLocation('/become-creator'); return null; }

  const s = stats as any;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold mb-1">Creator Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's how you're doing.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Revenue" value={s ? `${s.totalRevenue?.toLocaleString()} ETB` : null} icon={TrendingUp} color="bg-emerald-100 text-emerald-600" />
          <StatCard label="Products" value={s?.totalProducts} icon={Package} color="bg-blue-100 text-blue-600" />
          <StatCard label="Followers" value={s?.totalFollowers} icon={Users} color="bg-purple-100 text-purple-600" />
          <StatCard label="Total Sales" value={s?.totalSales} icon={ShoppingBag} color="bg-amber-100 text-amber-600" />
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link href="/dashboard/products">
              <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                <Plus className="w-6 h-6 text-primary" />
                <span>Add Product</span>
              </Button>
            </Link>
            <Link href="/dashboard/services">
              <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                <Briefcase className="w-6 h-6 text-primary" />
                <span>Add Service</span>
              </Button>
            </Link>
            <Link href="/dashboard/posts">
              <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                <ImagePlus className="w-6 h-6 text-primary" />
                <span>Create Post</span>
              </Button>
            </Link>
          </div>
        </div>

        {s && (
          <Card>
            <CardContent className="p-5">
              <h2 className="font-semibold mb-4">Overview</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div><p className="text-2xl font-bold">{s.totalPosts || 0}</p><p className="text-sm text-muted-foreground">Posts</p></div>
                <div><p className="text-2xl font-bold">{s.totalServices || 0}</p><p className="text-sm text-muted-foreground">Services</p></div>
                <div><p className="text-2xl font-bold">{s.totalSubscribers || 0}</p><p className="text-sm text-muted-foreground">Subscribers</p></div>
                <div><p className="text-2xl font-bold">{s.pendingRequests || 0}</p><p className="text-sm text-muted-foreground">Pending Requests</p></div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
