import type { Transition } from "framer-motion";

/** Small things: menus, toasts. Slows down into place and never overshoots. */
export const quick: Transition = { duration: 0.16, ease: [0.22, 1, 0.36, 1] };
/** Larger moves: sheets and panels that open. */
export const soft: Transition = { duration: 0.26, ease: [0.22, 1, 0.36, 1] };
