import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { AuthProvider } from '@/contexts/AuthContext';
import NotFound from '@/pages/not-found';

// Pages
import Home from '@/pages/Home';
import Explore from '@/pages/Explore';
import Category from '@/pages/Category';
import ProductDetail from '@/pages/ProductDetail';
import Services from '@/pages/Services';
import ServiceDetail from '@/pages/ServiceDetail';
import CreatorProfile from '@/pages/CreatorProfile';
import Feed from '@/pages/Feed';
import Library from '@/pages/Library';
import Orders from '@/pages/Orders';
import Checkout from '@/pages/Checkout';
import Messages from '@/pages/Messages';
import Notifications from '@/pages/Notifications';
import Login from '@/pages/Login';
import BecomeCreator from '@/pages/BecomeCreator';
import Settings from '@/pages/Settings';

// Dashboard Pages
import DashboardHome from '@/pages/dashboard/DashboardHome';
import DashboardProducts from '@/pages/dashboard/DashboardProducts';
import DashboardServices from '@/pages/dashboard/DashboardServices';
import DashboardPosts from '@/pages/dashboard/DashboardPosts';
import DashboardSubscribers from '@/pages/dashboard/DashboardSubscribers';
import DashboardWallet from '@/pages/dashboard/DashboardWallet';
import DashboardRequests from '@/pages/dashboard/DashboardRequests';

// Admin Pages
import AdminHome from '@/pages/admin/AdminHome';
import AdminUsers from '@/pages/admin/AdminUsers';
import AdminPayments from '@/pages/admin/AdminPayments';
import AdminVerification from '@/pages/admin/AdminVerification';
import AdminWithdrawals from '@/pages/admin/AdminWithdrawals';
import AdminModeration from '@/pages/admin/AdminModeration';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/explore" component={Explore} />
      <Route path="/categories/:slug" component={Category} />
      <Route path="/products/:id" component={ProductDetail} />
      <Route path="/services" component={Services} />
      <Route path="/services/:id" component={ServiceDetail} />
      <Route path="/creators/:username" component={CreatorProfile} />
      
      {/* Auth Routes */}
      <Route path="/login" component={Login} />
      <Route path="/feed" component={Feed} />
      <Route path="/library" component={Library} />
      <Route path="/orders" component={Orders} />
      <Route path="/checkout/:type/:id" component={Checkout} />
      <Route path="/messages" component={Messages} />
      <Route path="/notifications" component={Notifications} />
      <Route path="/become-creator" component={BecomeCreator} />
      <Route path="/settings" component={Settings} />
      
      {/* Dashboard Routes */}
      <Route path="/dashboard" component={DashboardHome} />
      <Route path="/dashboard/products" component={DashboardProducts} />
      <Route path="/dashboard/services" component={DashboardServices} />
      <Route path="/dashboard/posts" component={DashboardPosts} />
      <Route path="/dashboard/subscribers" component={DashboardSubscribers} />
      <Route path="/dashboard/wallet" component={DashboardWallet} />
      <Route path="/dashboard/requests" component={DashboardRequests} />

      {/* Admin Routes */}
      <Route path="/admin" component={AdminHome} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/payments" component={AdminPayments} />
      <Route path="/admin/verification" component={AdminVerification} />
      <Route path="/admin/withdrawals" component={AdminWithdrawals} />
      <Route path="/admin/moderation" component={AdminModeration} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
