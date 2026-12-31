// The app's shared class strings, in one source: the menu popup's look, the
// menu item's look, the tag chip and the card base. The copies that drifted
// apart live here as named variants — the nav bar's accent-token popup against
// the rows' neutral one — so a look changes once.

/** The interactive surface's hover/focus/active recipe (the row hover). */
export const HOVER_CLASS =
  "hover:bg-black/5 focus:bg-black/5 active:bg-black/10 dark:hover:bg-white/10 dark:focus:bg-white/10 dark:active:bg-white/15";

/** A menu item's look: the row hover recipe. */
export const MENU_ITEM_CLASS = `flex flex-row items-center gap-2 rounded-md px-3 py-2 cursor-pointer ${HOVER_CLASS}`;

/** A menu item's accent-token variant (the nav bar's): the palette's
 * readable-on-accent ink — the yellow palette keeps dark text in both
 * lightings, which would land dark-on-dark on the accent surface in
 * yellow-dark. */
export const MENU_ITEM_CLASS_ACCENT = `${MENU_ITEM_CLASS} text-accent-foreground`;

/** The menu popup's look: the app's neutral surface. Its first frame is
 * hidden and faded in (the entrance motion masks the anchored popup's
 * first-frame misplacement). */
export const POPUP_CLASS =
  "min-w-44 rounded-lg bg-white p-1 shadow-lg dark:bg-neutral-800 transition-opacity duration-150";

/** The menu popup's accent-token variant (the nav bar's): it follows the
 * palette's accent and lighting. */
export const POPUP_CLASS_ACCENT = "min-w-44 rounded-lg bg-accent p-1 shadow-lg";

/** The tag chip's look: the row hover recipe, rounder and tighter. */
export const CHIP_CLASS = `cursor-pointer rounded-full border border-solid px-3 py-1 ${HOVER_CLASS}`;

/** The card base every card composes from. */
export const CARD_BASE =
  "rounded-lg border border-solid bg-slate-50/30 shadow-lg";
