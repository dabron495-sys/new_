import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useGetMe, useLogout } from '@workspace/api-client-react';
import type { User } from '@workspace/api-client-react';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  role: 'buyer' | 'creator' | 'admin' | null;
  setToken: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(() => localStorage.getItem('sera_token'));
  
  const { data: user, isLoading, refetch } = useGetMe({
    query: {
      enabled: !!token,
      queryKey: ['me', token]
    }
  });

  const logoutMutation = useLogout();

  const setToken = (newToken: string) => {
    localStorage.setItem('sera_token', newToken);
    setTokenState(newToken);
  };

  const logout = () => {
    localStorage.removeItem('sera_token');
    setTokenState(null);
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        window.location.href = '/login';
      }
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: isLoading && !!token,
        isAuthenticated: !!user,
        role: user?.role || null,
        setToken,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
