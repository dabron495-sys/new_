import { AlertTriangle, Rocket } from "lucide-react";
import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { useTelegramLogin } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

declare global {
  interface Window {
    onTelegramAuth: (user: any) => void;
  }
}

export default function Login() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, setToken } = useAuth();
  const loginMutation = useTelegramLogin();

  useEffect(() => {
    if (isAuthenticated) setLocation('/');
  }, [isAuthenticated]);

  useEffect(() => {
    window.onTelegramAuth = async (telegramData: any) => {
      loginMutation.mutate({ data: { telegramData } }, {
        onSuccess: (data) => {
          setToken(data.accessToken);
          setLocation('/');
        },
      });
    };

    const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME;
    if (botUsername) {
      const script = document.createElement('script');
      script.src = 'https://telegram.org/js/telegram-widget.js?22';
      script.setAttribute('data-telegram-login', botUsername);
      script.setAttribute('data-size', 'large');
      script.setAttribute('data-onauth', 'onTelegramAuth(user)');
      script.setAttribute('data-request-access', 'write');
      script.async = true;
      document.getElementById('telegram-widget')?.appendChild(script);
    }

    return () => { delete (window as any).onTelegramAuth; };
  }, []);

  // Dev login — only shown when no bot username is configured
  const handleDevLogin = () => {
    const fakeData = {
      id: 123456789,
      first_name: 'Dev',
      last_name: 'User',
      username: 'devuser',
      photo_url: null,
      auth_date: Math.floor(Date.now() / 1000),
      hash: 'devhash',
    };
    loginMutation.mutate({ data: { telegramData: fakeData } }, {
      onSuccess: (data) => {
        setToken(data.accessToken);
        setLocation('/');
      },
    });
  };

  const hasBotUsername = !!import.meta.env.VITE_TELEGRAM_BOT_USERNAME;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center pb-2 pt-10">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center">
              <span className="font-bold text-primary-foreground text-4xl leading-none">S</span>
            </div>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome to Sera</h1>
          <p className="text-muted-foreground mt-2">Ethiopia's creator economy platform</p>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6 pb-10 pt-6">
          <div className="w-full text-center space-y-3">
            <p className="text-sm text-muted-foreground">Sign in with your Telegram account to continue</p>
            {hasBotUsername ? (
              <div id="telegram-widget" className="flex justify-center min-h-[50px]" />
            ) : (
              <div className="space-y-3">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
                  Dev mode — Telegram bot not configured
                </div>
                <Button
                  onClick={handleDevLogin}
                  disabled={loginMutation.isPending}
                  className="w-full bg-[#2AABEE] hover:bg-[#229ED9] text-white"
                  size="lg"
                >
                  {loginMutation.isPending ? 'Signing in…' : 'Dev Login (skip Telegram)'}
                </Button>
              </div>
            )}
            {loginMutation.isError && (
              <p className="text-sm text-destructive">Login failed. Please try again.</p>
            )}
          </div>
          <div className="text-xs text-muted-foreground text-center">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
