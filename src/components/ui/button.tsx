import { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  className?: string;
  variant?: "jade" | "gold" | "ghost";
};

export function Button({ children, className = "", variant = "jade", type = "button", ...props }: ButtonProps) {
  const variants = {
    jade: "bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.35)]",
    gold: "bg-amber-400/90 hover:bg-amber-300 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.3)]",
    ghost: "border border-emerald-300/20 hover:bg-emerald-400/10",
  };

  return (
    <button
      type={type}
      className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
