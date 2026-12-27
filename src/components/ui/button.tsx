import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[#173F2B] text-[#F8FAF5] shadow-sm hover:bg-[#1E5037] active:scale-[0.99]",
        secondary:
          "bg-[#2E7D50] text-white shadow-sm hover:bg-[#256741] active:scale-[0.99]",
        accent:
          "bg-[#B7D96B] text-[#173F2B] shadow-sm hover:bg-[#a9ce58] active:scale-[0.99]",
        outline:
          "border border-[#cdd9c7] bg-white text-[#173F2B] hover:bg-[#eef4ea] hover:border-[#2E7D50]/50",
        ghost: "text-[#202820] hover:bg-[#edf3e8] hover:text-[#173F2B]",
        destructive:
          "bg-[#c0392b] text-white shadow-sm hover:bg-[#a83125]",
        link: "text-[#2E7D50] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
