// Single source of truth for the app's outer width.
// App.jsx (main container) and BottomNav.jsx (fixed bottom bar) both read this,
// so flipping LAYOUT_WIDTH switches the whole shell in one place.
//
// Available modes:
//   PHONE      — original mobile portrait. 480px at every viewport.
//   RESPONSIVE — phone-shaped on mobile, widens on tablet (md) and desktop (lg).
//
// To switch: change the value assigned to LAYOUT_WIDTH below.
// Both literals are kept in this file so Tailwind's JIT scanner picks them up
// regardless of which one is active.

export const LAYOUT_PHONE = "max-w-phone";
export const LAYOUT_RESPONSIVE = "max-w-phone md:max-w-2xl lg:max-w-3xl";

export const LAYOUT_WIDTH = LAYOUT_RESPONSIVE;
