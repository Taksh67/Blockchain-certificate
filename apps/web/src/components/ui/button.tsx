import * as React from "react";
import { cn } from "@/lib/utils";

const variantClasses = {
  default: "bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20",
  destructive: "bg-red-600 text-white hover:bg-red-500 shadow-lg shadow-red-500/20",
  outline: "border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-200 hover:text-white",
  secondary: "bg-slate-800 text-slate-100 hover:bg-slate-700",
  ghost: "hover:bg-slate-800/80 hover:text-white text-slate-300",
  link: "text-blue-400 underline-offset-4 hover:underline",
};

const sizeClasses = {
  default: "h-10 px-5 py-2",
  sm: "h-9 rounded-lg px-3 text-xs",
  lg: "h-11 rounded-xl px-8 text-base",
  icon: "h-10 w-10 p-0",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variantClasses;
  size?: keyof typeof sizeClasses;
  asChild?: boolean;
  render?: React.ReactElement;
  nativeButton?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      asChild = false,
      render,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      nativeButton = true,
      children,
      ...props
    },
    ref
  ) => {
    const combinedClassName = cn(
      "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
      variantClasses[variant],
      sizeClasses[size],
      className
    );

    if (render) {
      return React.cloneElement(render, {
        className: cn(combinedClassName, render.props.className),
        children: children ?? render.props.children,
      });
    }

    if (asChild && React.isValidElement(children)) {
      return React.cloneElement(children as React.ReactElement, {
        className: cn(combinedClassName, (children as React.ReactElement).props.className),
      });
    }

    return (
      <button ref={ref} className={combinedClassName} {...props}>
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
