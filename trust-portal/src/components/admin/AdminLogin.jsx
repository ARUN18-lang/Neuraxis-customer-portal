import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { fieldClass, btnPrimary } from "../../lib/styles";

export default function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) {
      setError("Portal not configured.");
      return;
    }
    setLoading(true);
    setError("");
    const { error: authError, data } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (authError) {
      setError(authError.message);
      return;
    }
    onLogin(data.session);
  };

  return (
    <div className="mx-auto w-full max-w-sm">
      <h1 className="text-[28px] font-medium tracking-tight">Admin sign in</h1>
      <p className="mt-2 text-[15px] text-[var(--color-muted)]">
        Neuraxis team access only. Sign in with your authorized credentials.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className="mb-2 block text-[13px] font-medium text-[var(--color-muted)]">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={fieldClass}
            autoComplete="username"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-2 block text-[13px] font-medium text-[var(--color-muted)]">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={fieldClass}
            autoComplete="current-password"
          />
        </div>
        {error && (
          <p className="text-[13px] text-[var(--color-accent)]">{error}</p>
        )}
        <button type="submit" disabled={loading} className={`${btnPrimary} w-full`}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
