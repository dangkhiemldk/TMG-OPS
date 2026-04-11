import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Staff } from '../types';

interface AuthContextType {
  user: any | null; // Mapped to Firebase's User shape { uid, displayName, email }
  userData: Staff | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, userData: null, loading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [userData, setUserData] = useState<Staff | null>(null);
  const [loading, setLoading] = useState(true);

  const handleSession = async (session: any) => {
    const currentUser = session?.user ?? null;
    if (currentUser) {
      setUser({
        uid: currentUser.id,
        email: currentUser.email,
        displayName: currentUser.user_metadata?.full_name || currentUser.email
      });
      
      const { data, error } = await supabase.from('staff').select('*').eq('id', currentUser.id).single();
      if (data && !error) {
        setUserData({
          id: data.id,
          employeeId: data.employee_id,
          name: data.name,
          branchId: data.branch_id,
          role: data.role,
          permissions: data.permissions || []
        });
      } else {
        setUserData(null);
      }
    } else {
      setUser(null);
      setUserData(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      handleSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, userData, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
