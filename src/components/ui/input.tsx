import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border border-[#cdd9c7] bg-white px-3.5 py-2 text-sm text-[#202820] placeholder:text-[#7c897d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E7D50] focus-visible:border-[#2E7D50] disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
