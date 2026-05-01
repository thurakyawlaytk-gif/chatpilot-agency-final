import { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  className?: string;
  variant?: "jade" | "gold" | "ghost";
};

export function Button({ children, className = "", variant = "jade", type = "button", ...props }: ButtonProps) {
  const variants = {
    jade: "bg-emerald-400/90 hover:bg-emerald-300 text-slate-950 shadow-[0_2px_10px_rgba(52,211,153,0.18)]",
    gold: "bg-amber-400/90 hover:bg-amber-300 text-slate-950 shadow-[0_2px_10px_rgba(251,191,36,0.16)]",
    ghost: "border border-emerald-300/20 bg-slate-900/20 text-slate-200 hover:bg-emerald-400/10",
  };

  return (
    <button
      type={type}
      className={`fast-interaction rounded-xl px-4 py-2 text-sm font-semibold hover:-translate-y-px active:translate-y-px active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:transform-none ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
