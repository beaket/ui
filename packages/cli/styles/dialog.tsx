"use client";

import * as Base from "@beaket/react/dialog";
import { clsx, type ClassValue } from "clsx";
import { X } from "lucide-react";
import type { ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const Dialog = Base.Dialog;
export const DialogTrigger = Base.DialogTrigger;
export const DialogClose = Base.DialogClose;

const sizes = {
  sm: "sm:max-w-sm",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
  full: "sm:max-w-[calc(100%-2rem)]",
};

export interface DialogContentProps extends Base.DialogContentProps {
  size?: keyof typeof sizes;
  /** Accessible name of the corner close button. */
  closeLabel?: string;
  hideCloseButton?: boolean;
}

export function DialogContent({
  className,
  children,
  size = "md",
  closeLabel = "Close dialog",
  hideCloseButton = false,
  ...props
}: DialogContentProps) {
  return (
    <Base.DialogPortal>
      <Base.DialogOverlay className="bg-bg-emphasis/50 fixed inset-0 z-40" />
      <Base.DialogContent
        className={cn(
          "fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
          "grid w-full max-w-[calc(100%-2rem)] gap-4 p-6",
          "border-border bg-bg-overlay text-fg shadow-offset-overlay border",
          sizes[size],
          className,
        )}
        {...props}
      >
        {children}
        {!hideCloseButton && (
          <Base.DialogClose
            aria-label={closeLabel}
            className={cn(
              "text-fg-muted hover:text-fg absolute top-4 right-4 transition-colors duration-100",
              "before:absolute before:inset-[-14px] before:content-['']",
              "focus-visible:outline-border-focus outline-none focus-visible:outline-2 focus-visible:outline-offset-2",
            )}
          >
            <X className="size-4" aria-hidden="true" />
          </Base.DialogClose>
        )}
      </Base.DialogContent>
    </Base.DialogPortal>
  );
}

export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-2 text-left", className)} {...props} />;
}

export function DialogTitle({ className, ...props }: Base.DialogTitleProps) {
  return (
    <Base.DialogTitle className={cn("text-xl leading-7 font-semibold", className)} {...props} />
  );
}

export function DialogDescription({ className, ...props }: Base.DialogDescriptionProps) {
  return <Base.DialogDescription className={cn("text-fg-muted text-sm", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("mt-4 flex items-center justify-end gap-2", className)} {...props} />
  );
}
