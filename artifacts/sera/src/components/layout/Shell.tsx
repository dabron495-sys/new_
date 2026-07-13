import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Menu, X, Bell, ShoppingBag, LayoutDashboard, LogOut, MessageSquare, Settings, Library } from 'lucide-react';
import { useGetUnreadCount } from '@workspace/api-client-react';
import { cn } from '@/lib/utils';

export function Shell({ children }: { children: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const [location] = useLocation();

  const { data: unreadCount } = useGetUnreadCount({
    query: { enabled: isAuthenticated }
  } as any);

  const unreadNum = (unreadCount as any)?.count ?? 0;

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full bg-white border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="font-bold text-primary-foreground text-lg leading-none">S</span>
              </div>
              <span className="font-semibold text-lg hidden sm:inline-block text-foreground">Sera</span>
            </Link>
            
            <nav className="hidden md:flex items-center gap-1">
              <Link href="/explore" className={cn(
                "px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                location.startsWith('/explore') ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}>
                Explore
              </Link>
              <Link href="/services" className={cn(
                "px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                location.startsWith('/services') ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}>
                Services
              </Link>
              {isAuthenticated && (
                <Link href="/feed" className={cn(
                  "px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  location.startsWith('/feed') ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                )}>
                  Feed
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <Link href="/messages" className={cn(
                  "p-2 rounded-lg transition-colors",
                  location === '/messages' ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                )}>
                  <MessageSquare className="w-5 h-5" />
                </Link>
                <Link href="/notifications" className={cn(
                  "p-2 rounded-lg transition-colors relative",
                  location === '/notifications' ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                )}>
                  <Bell className="w-5 h-5" />
                  {unreadNum > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-destructive text-white text-[10px] font-bold flex items-center justify-center rounded-md">
                      {unreadNum > 9 ? '9+' : unreadNum}
                    </span>
                  )}
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring ml-1">
                      <Avatar className="w-8 h-8 rounded-lg">
                        <AvatarImage src={(user as any)?.avatarUrl || ''} className="rounded-lg" />
                        <AvatarFallback className="rounded-lg bg-secondary text-foreground text-sm font-medium">
                          {(user as any)?.displayName?.charAt(0) || (user as any)?.username?.[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="p-2 border-b border-border">
                      <p className="font-medium text-sm truncate">{(user as any)?.displayName || (user as any)?.username}</p>
                      <p className="text-xs text-muted-foreground truncate">@{(user as any)?.username}</p>
                    </div>
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard" className="cursor-pointer w-full flex items-center">
                        <LayoutDashboard className="w-4 h-4 mr-2" /> Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/library" className="cursor-pointer w-full flex items-center">
                        <Library className="w-4 h-4 mr-2" /> My Library
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/orders" className="cursor-pointer w-full flex items-center">
                        <ShoppingBag className="w-4 h-4 mr-2" /> My Orders
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/settings" className="cursor-pointer w-full flex items-center">
                        <Settings className="w-4 h-4 mr-2" /> Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive cursor-pointer">
                      <LogOut className="w-4 h-4 mr-2" /> Log out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Button variant="ghost" asChild>
                  <Link href="/login">Log in</Link>
                </Button>
                <Button asChild>
                  <Link href="/login">Get Started</Link>
                </Button>
              </div>
            )}
            <button 
              className="md:hidden p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary transition-colors" 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-white p-4">
            <nav className="flex flex-col gap-1">
              <Link href="/explore" className="px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-secondary" onClick={() => setIsMobileMenuOpen(false)}>Explore</Link>
              <Link href="/services" className="px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-secondary" onClick={() => setIsMobileMenuOpen(false)}>Services</Link>
              {isAuthenticated ? (
                <>
                  <Link href="/feed" className="px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-secondary" onClick={() => setIsMobileMenuOpen(false)}>Feed</Link>
                  <Link href="/dashboard" className="px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-secondary" onClick={() => setIsMobileMenuOpen(false)}>Dashboard</Link>
                  <Link href="/library" className="px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-secondary" onClick={() => setIsMobileMenuOpen(false)}>Library</Link>
                </>
              ) : (
                <div className="flex flex-col gap-2 pt-3 mt-3 border-t border-border">
                  <Button variant="outline" asChild className="w-full">
                    <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>Log in</Link>
                  </Button>
                  <Button asChild className="w-full">
                    <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>Get Started</Link>
                  </Button>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-white mt-12 py-12">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="font-bold text-primary-foreground text-lg leading-none">S</span>
              </div>
              <span className="font-semibold text-lg text-foreground">Sera</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              The easiest place for Ethiopian creators to build an audience and earn money from digital content.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-sm text-foreground mb-4">Discover</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/explore" className="hover:text-foreground transition-colors">Products</Link></li>
              <li><Link href="/services" className="hover:text-foreground transition-colors">Services</Link></li>
              <li><Link href="/explore" className="hover:text-foreground transition-colors">Creators</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-sm text-foreground mb-4">Creators</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/become-creator" className="hover:text-foreground transition-colors">Sell on Sera</Link></li>
              <li><Link href="/dashboard" className="hover:text-foreground transition-colors">Dashboard</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-sm text-foreground mb-4">Legal</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
              <li><Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-8 pt-8 border-t border-border">
          <p className="text-xs text-muted-foreground">&copy; 2026 Sera. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
