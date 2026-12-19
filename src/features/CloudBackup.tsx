import { useState } from "react";
import {
  createClient,
  type SupabaseClient,
  type Session,
} from "@supabase/supabase-js";
import { Button } from "../components/ui/Button";
import { useFootnotes } from "../services/FootnotesProvider";
let client: SupabaseClient | null = null;
let current: Session | null = null;
function cloud() {
  const url = import.meta.env.VITE_SUPABASE_URL,
    key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
    client.auth.onAuthStateChange((_event, s) => {
      current = s;
    });
  }
  return client;
}
export function CloudBackup() {
  const { adapter, invalidate } = useFootnotes(),
    [session, setSession] = useState(current);
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const c = cloud();
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setMessage((e as Error).message || "Cloud request failed.");
    } finally {
      setBusy(false);
    }
  }
  if (!c)
    return (
      <section className="border-t border-ink/25 pt-8">
        <h2 className="h3">Optional cloud backup</h2>
        <p className="mt-2 text-muted">
          Supabase is not configured. The private guest session still works.
        </p>
      </section>
    );
  const login = (signup: boolean) =>
    run(async () => {
      const result = signup
        ? await c.auth.signUp({ email, password })
        : await c.auth.signInWithPassword({ email, password });
      setPassword("");
      if (result.error)
        throw Error(
          "Could not sign in or create an account. Check email, password, confirmation or rate limits.",
        );
      setSession(result.data.session);
      setMessage(
        result.data.session
          ? "Signed in. Your session remains separate until you save or restore."
          : "Check your email for account confirmation, then sign in.",
      );
    });
  const owner = async () => {
    const { data, error } = await c.auth.getUser();
    if (error || !data.user)
      throw Error("Sign in again before using cloud backup.");
    return data.user.id;
  };
  return (
    <section className="border-t border-ink/25 pt-8 space-y-4">
      <h2 className="h3">Optional cloud backup</h2>
      <p className="text-muted max-w-3xl">
        Save the current parsed sources, privacy settings and review details to
        your own Supabase account. Includes private records if present. AI
        results are not backed up; restoring requires fresh analysis. Backups
        stay until you delete them. Guest use never needs login.
      </p>
      {!session ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void login(false);
          }}
          className="grid gap-3 max-w-lg"
        >
          <label className="font-semibold">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full p-3 bg-cream-light border border-ink/30"
            />
          </label>
          <label className="font-semibold">
            Password
            <input
              type="password"
              autoComplete="current-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full p-3 bg-cream-light border border-ink/30"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={busy}>
              Sign in
            </Button>
            <Button
              type="button"
              variant="quiet"
              disabled={busy || !email || password.length < 8}
              onClick={() => void login(true)}
            >
              Create account
            </Button>
          </div>
        </form>
      ) : (
        <>
          <p className="text-sm font-semibold">
            Signed in as {session.user.email}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={busy}
              onClick={() => {
                if (
                  !confirm(
                    "Save this session’s parsed sources, including any private entries, to your account? This replaces your previous cloud source backup.",
                  )
                )
                  return;
                void run(async () => {
                  const id = await owner();
                  const snapshot = await adapter.getBackup();
                  const { error } = await c
                    .from("footnotes_source_backups")
                    .upsert(
                      {
                        owner_id: id,
                        snapshot,
                        saved_at: new Date().toISOString(),
                      },
                      { onConflict: "owner_id" },
                    );
                  if (error)
                    throw Error(
                      "Backup could not be saved. No success was recorded.",
                    );
                  setMessage("Cloud source backup saved.");
                });
              }}
            >
              Save source backup
            </Button>
            <Button
              variant="quiet"
              disabled={busy}
              onClick={() => {
                if (
                  !confirm(
                    "Replace the current session with your cloud backup? Generated results will be cleared.",
                  )
                )
                  return;
                void run(async () => {
                  const id = await owner();
                  const { data, error } = await c
                    .from("footnotes_source_backups")
                    .select("snapshot")
                    .eq("owner_id", id)
                    .maybeSingle();
                  if (error) throw Error("Could not read cloud backup.");
                  if (!data) throw Error("No cloud backup yet.");
                  const result = await adapter.restoreBackup(data.snapshot);
                  localStorage.removeItem("footnotes.sample.v1");
                  invalidate();
                  setMessage(
                    `Restored ${result.restored} sources. Analyse them from Sources.`,
                  );
                });
              }}
            >
              Restore backup
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                if (!confirm("Permanently delete your cloud source backup?"))
                  return;
                void run(async () => {
                  const id = await owner();
                  const { error } = await c
                    .from("footnotes_source_backups")
                    .delete()
                    .eq("owner_id", id);
                  if (error) throw Error("Cloud deletion failed.");
                  setMessage("Cloud source backup deleted.");
                });
              }}
            >
              Delete cloud backup
            </Button>
            <Button
              variant="quiet"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await c.auth.signOut();
                  setSession(null);
                  setMessage(
                    "Signed out. The guest session remains until cleared.",
                  );
                })
              }
            >
              Sign out
            </Button>
          </div>
        </>
      )}
      {message && (
        <p role="status" className="text-sm font-medium">
          {message}
        </p>
      )}
    </section>
  );
}
