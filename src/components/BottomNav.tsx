import { NavLink } from "react-router-dom";
import { Home, Fish, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";

const item = ({ isActive }: { isActive: boolean }) =>
  `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-semibold ${isActive ? "text-ocean-700" : "text-mute"}`;

export default function BottomNav() {
  const { count } = useCart();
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
