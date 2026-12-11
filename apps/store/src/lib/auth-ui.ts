/** Field styles shared by the sign-in and password reset forms. */
export const authField =
  'h-[52px] w-full rounded-[14px] border border-rule-strong bg-[#f7f9fc] pl-11 pr-4 text-[14px] font-normal text-ink outline-none transition-[box-shadow,border-color,background-color] duration-200 placeholder:text-ink-4 hover:border-ink-4 focus:border-navy focus:bg-plate focus:shadow-[0_0_0_4px_var(--color-navy-tint)]'

/** The leading icon inside a field; it takes the accent while the field has focus (see .auth-field). */
export const authIcon =
  'auth-field-icon pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-4 transition-colors duration-200'

/** Entrance delay for one element in a staggered `.rise` chain. */
export const delay = (ms: number) => ({ ['--d' as string]: `${ms}ms` })
