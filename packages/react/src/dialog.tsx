"use client";

import * as Primitive from "@radix-ui/react-dialog";
import { useEffect, type ComponentProps } from "react";

// Bundlers replace NODE_ENV; this avoids depending on Node's types.
declare const process: { env: { NODE_ENV?: string } };

export type DialogProps = ComponentProps<typeof Primitive.Root>;

export function Dialog(props: DialogProps) {
  const readOnly = props.open !== undefined && !props.onOpenChange;
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && readOnly) {
      console.warn("Dialog: `open` without `onOpenChange` makes the dialog read-only.");
    }
  }, [readOnly]);
  return <Primitive.Root {...props} />;
}

export type DialogTriggerProps = ComponentProps<typeof Primitive.Trigger>;

export function DialogTrigger(props: DialogTriggerProps) {
  return <Primitive.Trigger data-slot="dialog-trigger" {...props} />;
}

export type DialogPortalProps = ComponentProps<typeof Primitive.Portal>;

export function DialogPortal(props: DialogPortalProps) {
  return <Primitive.Portal {...props} />;
}

export type DialogOverlayProps = ComponentProps<typeof Primitive.Overlay>;

export function DialogOverlay(props: DialogOverlayProps) {
  return <Primitive.Overlay data-slot="dialog-overlay" {...props} />;
}

export interface DialogContentProps extends ComponentProps<typeof Primitive.Content> {
  /** Ignore Escape and outside interaction; only a `DialogClose` or `open` closes the dialog. */
  preventClose?: boolean;
}

export function DialogContent({
  preventClose = false,
  onEscapeKeyDown,
  onInteractOutside,
  ...props
}: DialogContentProps) {
  return (
    <Primitive.Content
      data-slot="dialog-content"
      {...props}
      onEscapeKeyDown={(event) => {
        onEscapeKeyDown?.(event);
        if (preventClose) event.preventDefault();
      }}
      onInteractOutside={(event) => {
        onInteractOutside?.(event);
        if (preventClose) event.preventDefault();
      }}
    />
  );
}

export type DialogTitleProps = ComponentProps<typeof Primitive.Title>;

export function DialogTitle(props: DialogTitleProps) {
  return <Primitive.Title data-slot="dialog-title" {...props} />;
}

export type DialogDescriptionProps = ComponentProps<typeof Primitive.Description>;

export function DialogDescription(props: DialogDescriptionProps) {
  return <Primitive.Description data-slot="dialog-description" {...props} />;
}

export type DialogCloseProps = ComponentProps<typeof Primitive.Close>;

export function DialogClose(props: DialogCloseProps) {
  return <Primitive.Close data-slot="dialog-close" {...props} />;
}
