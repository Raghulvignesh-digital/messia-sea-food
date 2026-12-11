import { useState, type FormEvent } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Search, ShoppingBag } from "lucide-react";
import Logo from "./Logo";
import { useCart } from "../context/CartContext";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? "bg-ocean-50 text-ocean-700" : "text-mute hover:text-ocean-700"}`;

export default function Header() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const { count } = useCart();

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : "/shop");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Logo />
        <nav className="ml-4 hidden gap-1 md:flex" aria-label="Main">
          <NavLink to="/" end className={navClass}>Home</NavLink>
          <NavLink to="/shop" className={navClass}>Shop</NavLink>
        </nav>

        <form onSubmit={onSearch} role="search" className="ml-auto hidden flex-1 max-w-md sm:block">
          <label htmlFor="site-search" className="sr-only">Search fish and seafood</label>
          <div className="relative">
            <Search size={18} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
            <input
              id="site-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search vanjaram, prawns, crab…"
              className="w-full rounded-full border border-line bg-ocean-50 py-2 pl-10 pr-4 text-sm placeholder:text-mute"
            />
          </div>
        </form>

        <Link
          to="/cart"
          className="relative ml-auto grid h-10 w-10 place-items-center rounded-full bg-ocean-700 text-white sm:ml-0"
          aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
        >
          <ShoppingBag size={20} aria-hidden />
          {count > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-fresh-600 px-1 text-xs font-bold">
              {count}
            </span>
          )}
        </Link>
      </div>

      <form onSubmit={onSearch} role="search" className="px-4 pb-3 sm:hidden">
        <label htmlFor="site-search-m" className="sr-only">Search fish and seafood</label>
        <div className="relative">
          <Search size={18} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input
            id="site-search-m"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search fish and seafood"
            className="w-full rounded-full border border-line bg-ocean-50 py-2 pl-10 pr-4 text-sm placeholder:text-mute"
          />
        </div>
      </form>
    </header>
  );
}
