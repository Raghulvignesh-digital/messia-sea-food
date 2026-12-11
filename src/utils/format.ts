const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export const formatINR = (n: number) => inr.format(n);
export const formatKg = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} kg`;

const digits = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");
export const WHATSAPP_NUMBER = digits(import.meta.env.VITE_WHATSAPP_NUMBER);
export const BUSINESS_PHONE: string = import.meta.env.VITE_BUSINESS_PHONE ?? "";

export const whatsappLink = (text: string) =>
  WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}` : null;

export const whatsappLinkForNumber = (number: string | null | undefined, text: string) => {
  const digitsOnly = digits(number);
  return digitsOnly ? `https://wa.me/${digitsOnly}?text=${encodeURIComponent(text)}` : null;
};
