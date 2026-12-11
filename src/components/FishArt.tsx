import { Fish, Shell } from "lucide-react";

interface Props {
  category: string;
  imageUrl?: string;
  alt?: string;
  className?: string;
}

// Shows the uploaded product photo, or a simple icon until one is added in the admin.
export default function FishArt({ category, imageUrl, alt = "", className = "" }: Props) {
  if (imageUrl) {
    return <img src={imageUrl} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  }
  const shell = ["prawns", "crabs", "squid", "other"].includes(category);
  const Icon = shell ? Shell : Fish;
  const tone = category === "freshwater-fish" ? "bg-fresh-50 text-fresh-600" : "bg-ocean-50 text-ocean-600";
  return (
    <div className={`grid place-items-center ${tone} ${className}`} role="img" aria-label="Product photo coming soon">
      <Icon size={44} strokeWidth={1.5} aria-hidden />
    </div>
  );
}
