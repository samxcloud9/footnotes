import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { FootnotesAdapter } from "./adapter";

interface Ctx {
  adapter: FootnotesAdapter;
  /** Bumps whenever data changes (persona loaded, correction made). Hooks refetch on change. */
  version: number;
  invalidate: () => void;
}

const FootnotesContext = createContext<Ctx | null>(null);

export function FootnotesProvider({
  adapter,
  children,
}: {
  adapter: FootnotesAdapter;
  children: ReactNode;
}) {
  const [version, setVersion] = useState(0);
  const invalidate = useCallback(() => setVersion((v) => v + 1), []);
  const value = useMemo(
    () => ({ adapter, version, invalidate }),
    [adapter, version, invalidate],
  );
  return (
    <FootnotesContext.Provider value={value}>
      {children}
    </FootnotesContext.Provider>
  );
}

export function useFootnotes(): Ctx {
  const ctx = useContext(FootnotesContext);
  if (!ctx)
    throw new Error("useFootnotes must be used inside <FootnotesProvider>");
  return ctx;
}

/** Generic loader: `useResource(a => a.getYear())`. Refetches when `invalidate()` is called. */
export function useResource<T>(load: (a: FootnotesAdapter) => Promise<T>) {
  const { adapter, version } = useFootnotes();
  const [state, setState] = useState<{
    data?: T;
    error?: Error;
    loading: boolean;
  }>({ loading: true });
  const [local, setLocal] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    load(adapter)
      .then((data) => alive && setState({ data, loading: false }))
      .catch((error: Error) => alive && setState({ error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adapter, version, local]);
  return {
    ...state,
    reload: () => setLocal((n) => n + 1),
    setData: (data: T) => setState({ data, loading: false }),
  };
}
