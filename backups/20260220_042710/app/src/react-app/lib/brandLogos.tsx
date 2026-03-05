import hpLogo from "@/assets/brands/hp.png";
import kyoceraLogo from "@/assets/brands/kyocera.png";
import xeroxLogo from "@/assets/brands/xerox.png";
import brotherLogo from "@/assets/brands/brother.png";
import canonLogo from "@/assets/brands/canon.png";
import lexmarkLogo from "@/assets/brands/lexmark.png";
import toshibaLogo from "@/assets/brands/toshiba.png";

const BRAND_LOGOS: Record<string, string> = {
  hp: hpLogo,
  kyocera: kyoceraLogo,
  xerox: xeroxLogo,
  brother: brotherLogo,
  canon: canonLogo,
  lexmark: lexmarkLogo,
  toshiba: toshibaLogo,
};

export function getBrandLogo(brand: string): string | null {
  const key = brand.toLowerCase().trim();
  return BRAND_LOGOS[key] || null;
}

export function BrandLogo({ brand, className = "h-6" }: { brand: string; className?: string }) {
  const logo = getBrandLogo(brand);
  if (!logo) return null;
  // HP logo is square, needs a bit more height to visually match wide logos
  const isHP = brand.toLowerCase().trim() === "hp";
  const sizeClass = isHP ? className.replace(/h-(\d+)/g, (_, n) => `h-${Math.round(Number(n) * 1.2)}`) : className;
  return <img src={logo} alt={brand} className={`${sizeClass} object-contain brightness-90 opacity-80`} />;
}
