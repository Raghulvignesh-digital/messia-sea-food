import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Logo from "../../components/Logo";
import { isSupabaseConfigured } from "../../integrations/supabase";

export default function AdminLogin() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/admin/products" replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = await signIn(email.trim(), password);
    setBusy(false);
    if (err) setError(err);
    else navigate("/admin/products");
  };

  return (
    <div className="grid min-h-screen place-items-center bg-ocean-50 px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-sm">
        <Logo />
        <h1 className="mt-5 text-2xl font-bold text-ocean-900">Admin sign in</h1>
        {!isSupabaseConfigured && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">Supabase is not configured. Check the .env file.</p>
        )}
        <label htmlFor="email" className="mt-4 block text-sm font-bold">Email</label>
        <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
        <label htmlFor="password" className="mt-3 block text-sm font-bold">Password</label>
        <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className="mt-5 w-full rounded-full bg-ocean-700 px-6 py-3 font-bold text-white disabled:opacity-60">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
