import logoAsset from "@/assets/logo.png.asset.json";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-8",
  md: "h-10",
  lg: "h-14",
} as const;

/**
 * The Holavia wordmark. Its background is the page cream, so only place it
 * on cream surfaces (bg-background).
 */
export function Logo({
  size = "md",
  className,
}: {
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <img src={logoAsset.url} alt="Holavia" className={cn("w-auto", SIZES[size], className)} />
  );
}
