import { Fish } from "lucide-react";
import { Link } from "react-router-dom";

export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Messia Sea Food home">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${light ? "bg-white text-ocean-700" : "bg-ocean-700 text-white"}`}>
        <Fish size={20} aria-hidden />
      </span>
      <span className={`font-display text-lg font-bold leading-none ${light ? "text-white" : "text-ocean-900"}`}>
        Messia <span className={light ? "text-fresh-100" : "text-fresh-600"}>Sea Food</span>
      </span>
    </Link>
  );
}
