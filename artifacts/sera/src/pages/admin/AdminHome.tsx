import { Link, useLocation } from 'wouter';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAdminGetPlatformStats } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Package, TrendingUp, ShoppingBag, BadgeCheck, Clock, AlertTriangle, Wallet, ArrowRight } from 'lucide-react';

function StatCard({ label, value, icon: Icon, color, sub }: any) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">{label}</span>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}><Icon className="w-4 h-4" /></div>
        </div>
        <div className="text-2xl font-bold">{value ?? <Skeleton className="h-7 w-20" />}</div>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function AdminHome() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { data: stats } = useAdminGetPlatformStats({ query: { enabled: isAuthenticated && role === 'admin' } } as any);

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }
  if (!authLoading && role !== 'admin') { setLocation('/'); return null; }

  const s = stats as any;

  return (
    <DashboardLayout isAdmin>
      <div className="space-y-8">
        <div><h1 className="text-2xl font-bold">Platform Overview</h1><p className="text-muted-foreground text-sm">Sera admin dashboard</p></div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Users" value={s?.totalUsers?.toLocaleString()} icon={Users} color="bg-blue-100 text-blue-600" />
          <StatCard label="Creators" value={s?.totalCreators?.toLocaleString()} icon={BadgeCheck} color="bg-purple-100 text-purple-600" sub={`${s?.verifiedCreators || 0} verified`} />
          <StatCard label="Platform GMV" value={s ? `${s.totalGmv?.toLocaleString()} ETB` : null} icon={TrendingUp} color="bg-emerald-100 text-emerald-600" />
          <StatCard label="Platform Revenue" value={s ? `${s.totalRevenue?.toLocaleString()} ETB` : null} icon={Wallet} color="bg-amber-100 text-amber-600" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Products" value={s?.totalProducts?.toLocaleString()} icon={Package} color="bg-indigo-100 text-indigo-600" />
          <StatCard label="Transactions" value={s?.totalTransactions?.toLocaleString()} icon={ShoppingBag} color="bg-pink-100 text-pink-600" />
          <StatCard label="Active Streams" value={s?.activeStreams || 0} icon={Clock} color="bg-red-100 text-red-600" />
          <StatCard label="Verified Creators" value={s?.verifiedCreators || 0} icon={BadgeCheck} color="bg-teal-100 text-teal-600" />
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Pending Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { href: '/admin/payments', label: 'Pending Payments', count: s?.pendingPayments, icon: ShoppingBag, color: 'text-amber-600' },
              { href: '/admin/verification', label: 'Verifications', count: s?.pendingVerifications, icon: BadgeCheck, color: 'text-blue-600' },
              { href: '/admin/withdrawals', label: 'Withdrawals', count: s?.pendingWithdrawals, icon: Wallet, color: 'text-emerald-600' },
              { href: '/admin/moderation', label: 'Reports', count: s?.pendingModerations, icon: AlertTriangle, color: 'text-red-600' },
            ].map(({ href, label, count, icon: Icon, color }) => (
              <Link key={href} href={href}>
                <Card className="hover:border-primary hover:shadow-md transition-all cursor-pointer">
                  <CardContent className="p-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Icon className={`w-6 h-6 ${color}`} />
                      <div>
                        <p className="font-medium text-sm">{label}</p>
                        <p className="text-2xl font-bold">{count ?? 0}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
