import { useEffect, useState } from "react";
import AdminHeader from "../components/AdminHeader";
import AdminLogin from "../components/admin/AdminLogin";
import AdminDashboard from "../components/admin/AdminDashboard";
import { supabase, supabaseConfigured } from "../lib/supabase";

const ADMIN_SESSION_KEY = "neuraxis_admin_verified";

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      return;
    }

    const init = async () => {
      const verifiedThisSession = sessionStorage.getItem(ADMIN_SESSION_KEY) === "1";

      if (!verifiedThisSession) {
        await supabase.auth.signOut();
        setSession(null);
        setChecking(false);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setSession(data.session);
      } else {
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
      }
      setChecking(false);
    };

    init();

    const { data: listener } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "SIGNED_OUT") {
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
        setSession(null);
      } else if (event === "SIGNED_IN" && s) {
        sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
        setSession(s);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    await supabase?.auth.signOut();
    setSession(null);
  };

  const onLogin = (newSession) => {
    sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
    setSession(newSession);
  };

  return (
    <div className="relative min-h-screen">
      <div
        className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full opacity-60 blur-[90px]"
        style={{
          background:
            "radial-gradient(circle, rgba(217,119,87,0.16), transparent 70%)",
        }}
      />
      <AdminHeader />
      <main className="relative mx-auto max-w-[1100px] px-4 py-10 sm:px-6 sm:py-16">
        {!supabaseConfigured ? (
          <p className="text-center text-[var(--color-muted)]">
            Configure Supabase environment variables to use the admin dashboard.
          </p>
        ) : checking ? (
          <p className="text-center text-[var(--color-muted)]">Loading…</p>
        ) : session ? (
          <AdminDashboard onSignOut={signOut} />
        ) : (
          <AdminLogin onLogin={onLogin} />
        )}
      </main>
    </div>
  );
}
