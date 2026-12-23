// Shared by the webapp's buttons.

// A button in the top bar, like the profile button: a light pill with a
// border, as high as it (42px)
export const barButtonClass =
  'flex h-9 cursor-pointer items-center justify-center rounded-full border border-neutral-200 admin-dark:border-neutral-700 bg-neutral-50 admin-dark:bg-neutral-900 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 md:h-8.5';

// A button that deletes something: always red, in the sidebar's "Log uit"
// red. Added to a button's own classes, over its neutral colours.
export const dangerClass = 'border-[#d4475e]/35! text-[#d4475e]! hover:border-[#d4475e]/60! hover:bg-[#d4475e]/15!';

// Filled in, for deleting on an edit screen and in the confirm dialog: the
// notifications' red, fixed (theirs turns blue in some themes)
export const dangerFilledClass = 'bg-[#e41e3f] text-white hover:bg-[#c41935]';
