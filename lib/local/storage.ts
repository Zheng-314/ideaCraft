export interface LocalUser {
  id: string;
  email: string;
  password: string;
  subscription: 'free' | 'pro';
  createdAt: string;
}

export interface LocalIdea {
  id: string;
  userId: string;
  content: string;
  title: string | null;
  status: 'generating' | 'complete' | 'error';
  isPublic: boolean;
  shareToken: string | null;
  createdAt: string;
  documents: Record<string, {
    docType: string;
    content: string | null;
    status: string;
  }>;
}

const STORAGE_KEYS = {
  USERS: 'ideacraft_users',
  CURRENT_USER: 'ideacraft_current_user',
  IDEAS: 'ideacraft_ideas',
};

function getStorage(): Storage | null {
  if (typeof window !== 'undefined') {
    return window.localStorage;
  }
  return null;
}

export function getUsers(): LocalUser[] {
  const storage = getStorage();
  if (!storage) return [];
  
  const data = storage.getItem(STORAGE_KEYS.USERS);
  return data ? JSON.parse(data) : [];
}

export function saveUsers(users: LocalUser[]): void {
  const storage = getStorage();
  if (!storage) return;
  
  storage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

export function createUser(email: string, password: string): LocalUser | null {
  const users = getUsers();
  if (users.some(u => u.email === email)) {
    return null;
  }
  
  const newUser: LocalUser = {
    id: generateId(),
    email,
    password: hashPassword(password),
    subscription: 'free',
    createdAt: new Date().toISOString(),
  };
  
  users.push(newUser);
  saveUsers(users);
  return newUser;
}

export function authenticate(email: string, password: string): LocalUser | null {
  const users = getUsers();
  const hashedPassword = hashPassword(password);
  return users.find(u => u.email === email && u.password === hashedPassword) || null;
}

export function getCurrentUser(): LocalUser | null {
  const storage = getStorage();
  if (!storage) return null;
  
  const userId = storage.getItem(STORAGE_KEYS.CURRENT_USER);
  if (!userId) return null;
  
  const users = getUsers();
  return users.find(u => u.id === userId) || null;
}

export function setCurrentUser(userId: string | null): void {
  const storage = getStorage();
  if (!storage) return;
  
  if (userId) {
    storage.setItem(STORAGE_KEYS.CURRENT_USER, userId);
  } else {
    storage.removeItem(STORAGE_KEYS.CURRENT_USER);
  }
}

export function getIdeas(userId: string): LocalIdea[] {
  const storage = getStorage();
  if (!storage) return [];
  
  const data = storage.getItem(STORAGE_KEYS.IDEAS);
  const allIdeas: LocalIdea[] = data ? JSON.parse(data) : [];
  return allIdeas.filter(i => i.userId === userId);
}

export function getIdea(userId: string, ideaId: string): LocalIdea | null {
  const ideas = getIdeas(userId);
  return ideas.find(i => i.id === ideaId) || null;
}

export function saveIdea(idea: LocalIdea): void {
  const storage = getStorage();
  if (!storage) return;
  
  const data = storage.getItem(STORAGE_KEYS.IDEAS);
  const allIdeas: LocalIdea[] = data ? JSON.parse(data) : [];
  
  const index = allIdeas.findIndex(i => i.id === idea.id);
  if (index >= 0) {
    allIdeas[index] = idea;
  } else {
    allIdeas.push(idea);
  }
  
  storage.setItem(STORAGE_KEYS.IDEAS, JSON.stringify(allIdeas));
}

export function createIdea(userId: string, content: string): LocalIdea {
  const idea: LocalIdea = {
    id: generateId(),
    userId,
    content,
    title: null,
    status: 'generating',
    isPublic: false,
    shareToken: null,
    createdAt: new Date().toISOString(),
    documents: {},
  };
  
  saveIdea(idea);
  return idea;
}

export function updateUserSubscription(userId: string, subscription: 'free' | 'pro'): void {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (user) {
    user.subscription = subscription;
    saveUsers(users);
  }
}

export function getUserById(userId: string): LocalUser | null {
  const users = getUsers();
  return users.find(u => u.id === userId) || null;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString();
}