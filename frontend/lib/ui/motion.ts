import type { Transition } from "framer-motion";

/** Quick with a little overshoot: buttons, pills, small things. */
export const snappy: Transition = { type: "spring", stiffness: 520, damping: 30 };
/** Heavier: sheets and cards. */
export const soft: Transition = { type: "spring", stiffness: 340, damping: 32 };
