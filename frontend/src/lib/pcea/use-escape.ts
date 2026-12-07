import { useEffect, useRef } from "react";

/** Closes a pop-up window when the Escape key is pressed, while it is open. */
export function useEscapeToClose(open: boolean, close: () => void) {
  // Keep the latest close function without re-registering the listener on every render.
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
}
