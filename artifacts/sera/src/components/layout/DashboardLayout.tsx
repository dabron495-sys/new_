import { Link, useLocation } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { 
  LayoutDashboard, 
  Package, 
  Briefcase, 
  ImagePlus, 
  Users, 
  Wallet, 
  InboxIcon,
  ArrowLeftRight,
  BadgeCheck,
  Flag,
  UserCog
} from 'lucide-react';
import { Shell } from './Shell';
import { cn } from '@/lib/utils';

interface DashboardLayoutProps {
  children: React.ReactNode;
  isAdmin?: boolean;
}

export function DashboardLayout({ children, isAdmin = false }: DashboardLayoutProps) {
  const [location] = useLocation();

  const creatorLinks = [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/products', label: 'Products', icon: Package },
    { href: '/dashboard/services', label: 'Services', icon: Briefcase },
    { href: '/dashboard/posts', label: 'Posts', icon: ImagePlus },
    { href: '/dashboard/requests', label: 'Requests', icon: InboxIcon },
    { href: '/dashboard/subscribers', label: 'Subscribers', icon: Users },
    { href: '/dashboard/wallet', label: 'Wallet', icon: Wallet },
  ];

  const adminLinks = [
    { href: '/admin', label: 'Platform Stats', icon: LayoutDashboard },
    { href: '/admin/users', label: 'Users', icon: UserCog },
    { href: '/admin/payments', label: 'Pending Payments', icon: ArrowLeftRight },
    { href: '/admin/verification', label: 'Verification', icon: BadgeCheck },
    { href: '/admin/withdrawals', label: 'Withdrawals', icon: Wallet },
    { href: '/admin/moderation', label: 'Moderation', icon: Flag },
  ];

  const links = isAdmin ? adminLinks : creatorLinks;

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <aside className="w-full md:w-56 shrink-0">
            <nav className="flex md:flex-col gap-1 overflow-x-auto pb-4 md:pb-0 md:sticky md:top-24">
              {links.map((link) => {
                const Icon = link.icon;
                const isActive = location === link.href || (link.href !== '/dashboard' && link.href !== '/admin' && location.startsWith(link.href));
                
                return (
                  <Link 
                    key={link.href} 
                    href={link.href}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap',
                      isActive 
                        ? 'bg-[#EEF2FF] text-primary' 
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
          
          <main className="flex-1 min-w-0">
            {children}
          </main>
        </div>
      </div>
    </Shell>
  );
}