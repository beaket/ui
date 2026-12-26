// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  type DialogContentProps,
  type DialogProps,
} from "./dialog.tsx";

afterEach(cleanup);

function Example({ root, content }: { root?: DialogProps; content?: DialogContentProps }) {
  return (
    <Dialog {...root}>
      <DialogTrigger>Open</DialogTrigger>
      <DialogPortal>
        <DialogOverlay data-testid="overlay" />
        <DialogContent {...content}>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Description</DialogDescription>
          <DialogClose>Close</DialogClose>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}

test("opens with an accessible name, moves focus in, and returns it on Escape", async () => {
  const user = userEvent.setup();
  render(<Example />);
  await user.click(screen.getByText("Open"));
  const dialog = screen.getByRole("dialog", { name: "Title", description: "Description" });
  expect(dialog.contains(document.activeElement)).toBe(true);
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(screen.getByText("Open"));
});

test("preventClose blocks Escape and outside clicks but not the close button", async () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  const onEscapeKeyDown = vi.fn();
  render(<Example content={{ preventClose: true, onEscapeKeyDown }} />);
  await user.click(screen.getByText("Open"));
  await user.keyboard("{Escape}");
  expect(onEscapeKeyDown).toHaveBeenCalledOnce();
  await user.click(screen.getByTestId("overlay"));
  expect(screen.queryByRole("dialog")).not.toBeNull();
  await user.click(screen.getByText("Close"));
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("warns when a controlled dialog cannot change", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  render(<Example root={{ open: true }} />);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining("read-only"));
  warn.mockRestore();
});

test("ships no classes: appearance belongs to the copied style file", async () => {
  render(<Example root={{ defaultOpen: true }} />);
  const parts = document.querySelectorAll("[data-slot]");
  expect(parts.length).toBe(6);
  for (const part of parts) expect(part.hasAttribute("class")).toBe(false);
});
