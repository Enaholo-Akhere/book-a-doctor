/** Joins class names, skipping falsy ones (the project has no `cn`/tailwind-merge). */
export const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');
