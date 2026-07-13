import { useLocation, Link } from 'wouter';
import { useEffect } from 'react';
import { Shell } from '@/components/layout/Shell';
import { useBecomeCreator } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sparkles, Package, Wallet, Users, TrendingUp, CheckCircle, LayoutDashboard , PartyPopper } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function BecomeCreator() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const becomeMutation = useBecomeCreator();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) setLocation('/login');
  }, [authLoading, isAuthenticated, setLocation]);

  if (!authLoading && !isAuthenticated) return null;

  if (role === 'creator' || role === 'admin') {
    return (
      <Shell>
        <div className="container mx-auto px-4 py-20 text-center max-w-md">
          <CheckCircle className="w-16 h-16 mx-auto text-emerald-500 mb-4" />
          <h2 className="text-2xl font-bold mb-2">You're already a creator!</h2>
          <p className="text-muted-foreground mb-6">You have full access to all creator tools.</p>
          <Link href="/dashboard"><Button><LayoutDashboard className="w-4 h-4 mr-2" />Go to Dashboard</Button></Link>
        </div>
      </Shell>
    );
  }

  const handleBecome = () => {
    becomeMutation.mutate(undefined, {
      onSuccess: () => {
        toast({ title: 'Welcome, Creator!', description: 'You can now list products, services, and posts.' });
        qc.invalidateQueries();
        setLocation('/dashboard');
      },
      onError: () => toast({ title: 'Error', description: 'Could not upgrade your account.', variant: 'destructive' }),
    });
  };

  const perks = [
    { icon: Package, title: 'Sell Digital Products', desc: 'Upload templates, presets, guides, and more' },
    { icon: TrendingUp, title: 'Offer Services', desc: 'Get hired for custom design, writing, and more' },
    { icon: Users, title: 'Build Your Audience', desc: 'Post content, grow followers, sell subscriptions' },
    { icon: Wallet, title: 'Earn in ETB', desc: 'Get paid directly to your bank account' },
  ];

  return (
    <Shell>
      <div className="container mx-auto px-4 py-12 max-w-2xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl mb-4">
            <Sparkles className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold mb-3">Become a Creator</h1>
          <p className="text-muted-foreground text-lg">
            Join Ethiopia's growing creator economy. Sell your digital products, offer services, and earn money doing what you love.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
          {perks.map(({ icon: Icon, title, desc }) => (
            <Card key={title} className="border-border/60">
              <CardContent className="p-5">
                <Icon className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-semibold mb-1">{title}</h3>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-bold mb-2">Ready to start?</h2>
            <p className="text-muted-foreground text-sm mb-5">
              It's free to become a creator. Sera takes a 15% platform fee only when you make a sale.
            </p>
            <Button size="lg" onClick={handleBecome} disabled={becomeMutation.isPending} className="px-8">
              {becomeMutation.isPending ? 'Setting up your account…' : 'Become a Creator — It\'s Free'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}
