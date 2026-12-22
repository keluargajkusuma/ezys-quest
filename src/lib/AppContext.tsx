import { feel } from './feedback';
import { clearReminders, scheduleReminders } from './reminders';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Role, Snapshot } from './types';
import type { Store } from './store';
import { createLocalStore } from './localStore';
import { createSupabaseStore } from './supabaseStore';
import { supabase } from './supabase';
import { storage } from './storage';
import { computeStats, type Stats } from './rules';

interface AppState {
  ready: boolean;
  store: Store | null;
  snap: Snapshot | null;
  stats: Stats | null;
  error: string | null;
  /** True when the app was built without Supabase keys. */
  demo: boolean;
  refresh(): Promise<void>;
  /** Runs a change, then reloads data. */
  act(fn: (s: Store) => Promise<void>): Promise<void>;
  signInDemo(role: Role): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

const Ctx = createContext<AppState | null>(null);
const DEMO_ROLE_KEY = 'ezysquest:demo:role';

export function AppProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Store | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const demo = !supabase;

  useEffect(() => {
    if (snap) void scheduleReminders(snap);
  }, [snap]);

  const open = useCallback(async (s: Store) => {
    setStore(s);
    setSnap(await s.load());
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session) await open(await createSupabaseStore(supabase));
        } else {
          const role = storage.getItem(DEMO_ROLE_KEY) as Role | null;
          if (role) await open(createLocalStore(role));
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setReady(true);
      }
    })();
  }, [open]);

  const refresh = useCallback(async () => {
    if (!store) return;
    try {
      setSnap(await store.load());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [store]);

  const value = useMemo<AppState>(
    () => ({
      ready,
      store,
      snap,
      stats: snap ? computeStats(snap) : null,
      error,
      demo,
      refresh,
      async act(fn) {
        if (!store) return;
        const before = snap ? computeStats(snap).level : null;
        await fn(store);
        const next = await store.load();
        if (before !== null && computeStats(next).level > before) feel.levelUp();
        setSnap(next);
      },
      async signInDemo(role) {
        storage.setItem(DEMO_ROLE_KEY, role);
        await open(createLocalStore(role));
      },
      async signIn(email, password) {
        if (!supabase) throw new Error('Supabase is not set up');
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw new Error(err.message);
        await open(await createSupabaseStore(supabase));
      },
      async signOut() {
        await clearReminders();
        await store?.signOut();
        storage.removeItem(DEMO_ROLE_KEY);
        setStore(null);
        setSnap(null);
      },
    }),
    [ready, store, snap, error, demo, refresh, open],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside AppProvider');
  return v;
}

/** For screens that only render once signed in. */
export function useSignedIn() {
  const app = useApp();
  return { ...app, snap: app.snap!, stats: app.stats!, store: app.store! };
}
