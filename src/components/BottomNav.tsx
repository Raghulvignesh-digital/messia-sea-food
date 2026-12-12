import { NavLink } from "react-router-dom";
import { Home, Fish, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";

const item = ({ isActive }: { isActive: boolean }) =>
  `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-semibold ${isActive ? "text-ocean-700" : "text-mute"}`;

export default function BottomNav() {
  const { count, lines } = useCart();
  const navigate = useNavigate();
  if (count > 0) {
    return (
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ocean-900 pb-[env(safe-area-inset-bottom)] md:bottom-4 md:left-1/2 md:w-[680px] md:-translate-x-1/2 md:rounded-2xl md:border md:border-line md:pb-0">
        <div className="flex items-center gap-3 p-3">
          <div className="min-w-0 flex-1 pl-1 text-white">
            <p className="font-bold">{count} {count === 1 ? "item" : "items"} added</p>
            <p className="truncate text-xs text-ocean-100">{lines[lines.length - 1]?.name}</p>
          </div>
          <button type="button" onClick={() => navigate("/checkout")} className="rounded-full bg-fresh-600 px-5 py-3 text-sm font-bold text-white">
            Checkout
          </button>
        </div>
      </div>
    );
  }
  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <NavLink to="/" end className={item}><Home size={20} aria-hidden />Home</NavLink>
      <NavLink to="/shop" className={item}><Fish size={20} aria-hidden />Shop</NavLink>
      <NavLink to="/cart" className={item}>
        <ShoppingBag size={20} aria-hidden />Cart{count > 0 ? ` (${count})` : ""}
      </NavLink>
    </nav>
  );
}
