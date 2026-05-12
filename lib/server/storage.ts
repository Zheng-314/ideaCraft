import { cookies } from 'next/headers';
import fs from 'fs';
import path from 'path';

export interface ServerUser {
  id: string;
  email: string;
  password: string;
  subscription: 'free' | 'pro';
  analysesThisMonth: number;
  monthResetAt: string;
  createdAt: string;
}

export interface ServerIdea {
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

// ── Persistence ──────────────────────────────────────────────────────────────
// In dev, persist to .dev-data/ so server restarts don't wipe sessions.
// In production this should be replaced with a real database.

const DATA_DIR = path.join(process.cwd(), '.dev-data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const IDEAS_FILE = path.join(DATA_DIR, 'ideas.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson<T>(file: string, fallback: T): T {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson(file: string, data: unknown) {
  ensureDataDir();
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
}

// ── Cookie session ────────────────────────────────────────────────────────────

const COOKIE_KEY = 'ideacraft_session';

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_KEY);
  return session?.value || null;
}

export async function setSessionUserId(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_KEY, userId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_KEY);
}

// ── Users ─────────────────────────────────────────────────────────────────────

export function getUsers(): ServerUser[] {
  return readJson<ServerUser[]>(USERS_FILE, []);
}

export function saveUsers(users: ServerUser[]): void {
  writeJson(USERS_FILE, users);
}

export function createUser(email: string, password: string): ServerUser | null {
  const users = getUsers();
  if (users.some(u => u.email === email)) return null;

  const newUser: ServerUser = {
    id: generateId(),
    email,
    password: hashPassword(password),
    subscription: 'free',
    analysesThisMonth: 0,
    monthResetAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  saveUsers(users);
  return newUser;
}

export function authenticate(email: string, password: string): ServerUser | null {
  const users = getUsers();
  const hashedPassword = hashPassword(password);
  return users.find(u => u.email === email && u.password === hashedPassword) || null;
}

export function getUserById(userId: string): ServerUser | null {
  return getUsers().find(u => u.id === userId) || null;
}

export async function getCurrentUser(): Promise<ServerUser | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;
  return getUserById(userId);
}

export function updateUserSubscription(userId: string, subscription: 'free' | 'pro'): void {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (user) {
    user.subscription = subscription;
    saveUsers(users);
  }
}

// ── Quota ─────────────────────────────────────────────────────────────────────
// Free plan: FREE_MONTHLY_LIMIT analyses per calendar month. Pro: unlimited.
// Counted at the idea level (1 idea = 1 quota unit, regardless of doc count).

export const FREE_MONTHLY_LIMIT = 3;

function isNewMonth(resetAt: string): boolean {
  const reset = new Date(resetAt);
  const now = new Date();
  return now.getFullYear() !== reset.getFullYear() || now.getMonth() !== reset.getMonth();
}

export function checkAndConsumeQuota(userId: string): {
  allowed: boolean;
  used: number;
  limit: number;
} {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return { allowed: false, used: 0, limit: FREE_MONTHLY_LIMIT };

  // Backfill for users created before quota fields existed
  if (user.analysesThisMonth === undefined) user.analysesThisMonth = 0;
  if (!user.monthResetAt) user.monthResetAt = new Date().toISOString();

  if (isNewMonth(user.monthResetAt)) {
    user.analysesThisMonth = 0;
    user.monthResetAt = new Date().toISOString();
  }

  const limit = user.subscription === 'pro' ? Infinity : FREE_MONTHLY_LIMIT;
  const used = user.analysesThisMonth;

  if (used >= limit) {
    saveUsers(users);
    return { allowed: false, used, limit };
  }

  user.analysesThisMonth = used + 1;
  saveUsers(users);
  return { allowed: true, used: user.analysesThisMonth, limit };
}

// ── Ideas ─────────────────────────────────────────────────────────────────────

function getAllIdeas(): ServerIdea[] {
  return readJson<ServerIdea[]>(IDEAS_FILE, []);
}

function saveAllIdeas(ideas: ServerIdea[]): void {
  writeJson(IDEAS_FILE, ideas);
}

export function getIdeas(userId: string): ServerIdea[] {
  return getAllIdeas().filter(i => i.userId === userId);
}

export function getIdea(userId: string, ideaId: string): ServerIdea | null {
  return getAllIdeas().find(i => i.id === ideaId && i.userId === userId) || null;
}

export function saveIdea(idea: ServerIdea): void {
  const all = getAllIdeas();
  const index = all.findIndex(i => i.id === idea.id);
  if (index >= 0) {
    all[index] = idea;
  } else {
    all.push(idea);
  }
  saveAllIdeas(all);
}

export function createIdea(userId: string, content: string): ServerIdea {
  const idea: ServerIdea = {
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

export function updateIdea(userId: string, ideaId: string, patch: Partial<Pick<ServerIdea, 'title' | 'status'>>): ServerIdea | null {
  const all = getAllIdeas();
  const idea = all.find(i => i.id === ideaId && i.userId === userId);
  if (!idea) return null;
  Object.assign(idea, patch);
  saveAllIdeas(all);
  return idea;
}

export function deleteIdea(userId: string, ideaId: string): void {
  saveAllIdeas(getAllIdeas().filter(i => !(i.id === ideaId && i.userId === userId)));
}

// ── Helpers ───────────────────────────────────────────────────────────────────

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
