import { useState, useEffect } from 'react';
import { getCurrentUser, setCurrentUser, createUser, authenticate, type LocalUser } from './storage';

export function useLocalAuth() {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
    setLoading(false);
  }, []);

  async function signUp(email: string, password: string): Promise<{ success: boolean; message: string }> {
    const newUser = createUser(email, password);
    if (newUser) {
      setCurrentUser(newUser.id);
      setUser(newUser);
      return { success: true, message: '注册成功' };
    }
    return { success: false, message: '邮箱已被注册' };
  }

  async function signIn(email: string, password: string): Promise<{ success: boolean; message: string }> {
    const foundUser = authenticate(email, password);
    if (foundUser) {
      setCurrentUser(foundUser.id);
      setUser(foundUser);
      return { success: true, message: '登录成功' };
    }
    return { success: false, message: '邮箱或密码错误' };
  }

  async function signOut(): Promise<void> {
    setCurrentUser(null);
    setUser(null);
  }

  return {
    user,
    loading,
    signUp,
    signIn,
    signOut,
  };
}

export function requireUser(): LocalUser | null {
  return getCurrentUser();
}