import { ReactNode } from "react";

type CardProps = {
  title?: string;
  description?: string;
  children?: ReactNode;
  className?: string;
};

export function Card({ title, description, children, className = "" }: CardProps) {
  return (
    <div className={`glass-card reveal-up p-5 md:p-6 ${className}`}>
      {title ? <h3 className="text-lg font-semibold tracking-tight">{title}</h3> : null}
      {description ? <p className="mt-1 text-sm text-slate-300">{description}</p> : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
