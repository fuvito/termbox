// Some labels begin with a symbol ("✏ Edit"). Next to an icon the symbol is not wanted.
export const plainLabel = (label: string): string => label.replace(/^[^\p{L}\p{N}]+/u, '')
