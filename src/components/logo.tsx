import logoImage from "@/assets/logo.png";
import readerLogoImage from "@/assets/logo-reader.webp";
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
  lowPriority = false,
}: {
  size?: keyof typeof SIZES;
  className?: string;
  lowPriority?: boolean;
}) {
  return (
    <img
      src={lowPriority ? readerLogoImage : logoImage}
      alt="Holavia"
      {...(lowPriority
        ? { width: 1196, height: 333, fetchPriority: "low" as const, decoding: "async" as const }
        : {})}
      className={cn("w-auto", SIZES[size], className)}
    />
  );
}
