import { useEffect, useState } from "react";

export type MagnifyTrigger = "press" | "hover" | "drag";

export interface MagnifyInteraction {
  /** The magnify amount to feed the lens: `amount` while active (and enabled), else 0. */
  magnify: number;
  /** Whether the surface is currently in its interactive (magnified) state. */
  active: boolean;
  /** Pointer is down on the element (for idiomatic press feedback). */
  pressed: boolean;
  /** Pointer is hovering the element (for idiomatic hover feedback). */
  hovered: boolean;
  /** Pointer handlers for the "press"/"hover" triggers (spread or compose onto the element). */
  handlers: {
    onPointerEnter: () => void;
    onPointerLeave: () => void;
    onPointerDown: () => void;
    onPointerUp: () => void;
  };
  /** For the "drag" trigger: call on pointer-down to begin; a global pointer-up ends it. */
  begin: () => void;
}

/**
 * Shared "drop on interaction" state machine for interactable glass components.
 * `press`/`hover` use the returned handlers; `drag` uses `begin()` plus a global
 * pointer-up/cancel listener (so a release outside the element still ends it).
 * SSR-safe: the window listener lives inside an effect.
 */
export function useMagnifyOnInteraction(opts: {
  enabled?: boolean;
  amount?: number;
  trigger?: MagnifyTrigger;
}): MagnifyInteraction {
  const { enabled = true, amount = 0.5, trigger = "press" } = opts;
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!dragging) return;
    const end = () => setDragging(false);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [dragging]);

  const active =
    trigger === "drag" ? dragging : trigger === "hover" ? hovered || pressed : pressed;
  const magnify = active && enabled ? amount : 0;

  return {
    magnify,
    active,
    pressed,
    hovered,
    handlers: {
      onPointerEnter: () => setHovered(true),
      onPointerLeave: () => {
        setHovered(false);
        setPressed(false);
      },
      onPointerDown: () => setPressed(true),
      onPointerUp: () => setPressed(false),
    },
    begin: () => setDragging(true),
  };
}
