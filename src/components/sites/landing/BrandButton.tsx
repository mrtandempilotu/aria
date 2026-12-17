import { cn } from "@/lib/utils";

type Size = "sm" | "md" | "lg";

const sizes: Record<Size, string> = {
  sm: "px-5 py-2 text-sm rounded-[20px]",
  md: "px-6 py-3 text-[15px] rounded-full",
  lg: "px-9 py-4 text-base rounded-full",
};

export function BrandButton({
  href,
  children,
  size = "md",
  className,
}: {
  href: string;
  children: React.ReactNode;
  size?: Size;
  className?: string;
}) {
  return (
    <a href={href} className={cn("btn-brand inline-flex items-center justify-center font-semibold whitespace-nowrap", sizes[size], className)}>
      {children}
    </a>
  );
}
