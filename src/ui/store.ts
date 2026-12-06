import { parseState } from "../core/state.ts";
import type { SavedState } from "../core/state.ts";

// Speicher für den Zustand: bevorzugt die private Ablage pro Person (db, data/users/<id>/clocks),
// zusätzlich localStorage als Rückfall. Fehlt beides, läuft die App einfach ohne Speichern.
export interface Store {
  load(): Promise<SavedState | null>;
  save(state: SavedState): Promise<void>;
}

const LOCAL_KEY = "clocks.state";
const OPEN_TIMEOUT_MS = 4000;

function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(fallback), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      () => {
        clearTimeout(t);
        resolve(fallback);
      },
    );
  });
}

async function openDoc(): Promise<any | null> {
  if (typeof claude === "undefined") return null;
  try {
    const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]);
    const id = user ? await user.id() : null;
    if (!db || !id) return null;
    return db.collection(`data/users/${id}`).doc("clocks");
  } catch {
    return null;
  }
}

export async function openStore(): Promise<Store> {
  const doc = await withTimeout<any>(openDoc(), OPEN_TIMEOUT_MS, null);
  let chain: Promise<void> = Promise.resolve();

  return {
    async load() {
      if (doc) {
        try {
          const snap = await withTimeout<any>(doc.get(), OPEN_TIMEOUT_MS, null);
          const state = snap && snap.exists ? parseState(snap.data()) : null;
          if (state) return state;
        } catch {
          // weiter mit localStorage
        }
      }
      try {
        return parseState(localStorage.getItem(LOCAL_KEY));
      } catch {
        return null;
      }
    },
    save(state) {
      // localStorage sofort (auch wenn die App gleich beendet wird), db der Reihe nach, eine Schreibung zur Zeit
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
      } catch {
        // nicht verfügbar: egal
      }
      if (doc) {
        chain = chain.then(() => doc.set(JSON.parse(JSON.stringify(state))).catch(() => undefined));
      }
      return chain;
    },
  };
}
