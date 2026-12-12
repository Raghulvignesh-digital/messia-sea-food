import { Navigate, NavLink, Outlet } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Logo from "../components/Logo";

const link = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-bold sm:px-3 sm:text-sm ${isActive ? "bg-ocean-700 text-white" : "text-ocean-700 hover:bg-ocean-50"}`;

export default function AdminLayout() {
  const { session, isAdmin, loading, signOut } = useAuth();

  if (loading) return <p className="px-4 py-16 text-center text-mute">Checking your login…</p>;
  if (!session) return <Navigate to="/admin/login" replace />;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">This account is not an admin</h1>
        <p className="mt-2 text-mute">Sign in with the admin email, or ask the owner to grant access.</p>
        <button type="button" onClick={() => void signOut()} className="mt-6 rounded-full bg-ocean-700 px-6 py-3 font-bold text-white">
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-3 py-3">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="rounded-full bg-fresh-50 px-2 py-1 text-xs font-bold text-fresh-700">Admin</span>
            <button type="button" onClick={() => void signOut()} className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-mute hover:text-ocean-700">
              <LogOut size={16} aria-hidden /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
          <nav className="-mx-3 mt-3 flex gap-1 overflow-x-auto px-3 pb-1" aria-label="Admin">
            <NavLink to="/admin/dashboard" className={link}>Dashboard</NavLink>
            <NavLink to="/admin/orders" className={link}>Orders</NavLink>
            <NavLink to="/admin/customers" className={link}>Customers</NavLink>
            <NavLink to="/admin/settings" className={link}>Settings</NavLink>
            <NavLink to="/admin/products" className={link}>Products</NavLink>
            <NavLink to="/admin/categories" className={link}>Categories</NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6"><Outlet /></main>
    </div>
  );
}
