import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "./cx";

type Look = "primary" | "secondary" | "quiet";
type Size = "md" | "sm";

const LOOKS: Record<Look, string> = {
  primary: "bg-forest text-ivory hover:bg-forest-deep active:bg-forest-deep",
  secondary: "border border-control bg-paper text-ink hover:border-forest hover:text-forest",
  quiet: "text-forest underline decoration-sage underline-offset-4 hover:decoration-current",
};

const SIZES: Record<Size, string> = {
  md: "min-h-11 px-5 text-base",
  sm: "min-h-10 px-3.5 text-sm",
};

export function buttonClass(look: Look = "primary", size: Size = "md", extra?: string) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:opacity-45",
    LOOKS[look],
    look === "quiet" ? "min-h-10 px-0 text-sm" : SIZES[size],
    extra,
  );
}

interface Styling {
  look?: Look;
  size?: Size;
}

export function Button({ look, size, className, type = "button", ...rest }: ComponentProps<"button"> & Styling) {
  return <button type={type} className={buttonClass(look, size, className)} {...rest} />;
}

export function ButtonLink({ look, size, className, ...rest }: ComponentProps<typeof Link> & Styling) {
  return <Link className={buttonClass(look, size, className)} {...rest} />;
}
