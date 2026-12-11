import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Phone } from "lucide-react";
import Logo from "./Logo";
import { BUSINESS_PHONE, whatsappLink, whatsappLinkForNumber } from "../utils/format";
import { fetchWhatsappNumber } from "../services/orders";

export default function Footer() {
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);
  useEffect(() => {
    void fetchWhatsappNumber().then(setWhatsappNumber).catch(() => setWhatsappNumber(null));
  }, []);
  const wa = whatsappLinkForNumber(whatsappNumber, "Hi Messia Sea Food, I have a question.")
    ?? whatsappLink("Hi Messia Sea Food, I have a question.");
  return (
    <footer className="mt-16 bg-ocean-900 pb-24 text-ocean-100 md:pb-10">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-3 text-sm">Fresh Fish. Fresh Delivery.</p>
          <p className="mt-1 text-sm">Chennai, Tamil Nadu</p>
        </div>
        <div>
          <h2 className="font-display text-base font-semibold text-white">Browse</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/shop" className="hover:text-white">All seafood</Link></li>
            <li><Link to="/cart" className="hover:text-white">Your cart</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-display text-base font-semibold text-white">Talk to us</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-white">
                  <MessageCircle size={16} aria-hidden /> WhatsApp us
                </a>
              </li>
            )}
            {BUSINESS_PHONE && (
              <li>
                <a href={`tel:${BUSINESS_PHONE}`} className="inline-flex items-center gap-2 hover:text-white">
                  <Phone size={16} aria-hidden /> {BUSINESS_PHONE}
                </a>
              </li>
            )}
            {!wa && !BUSINESS_PHONE && <li>Contact details are added in the store settings.</li>}
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs">© {new Date().getFullYear()} Messia Sea Food</p>
    </footer>
  );
}
