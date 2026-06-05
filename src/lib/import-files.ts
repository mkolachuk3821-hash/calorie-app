export const IMPORT_FILES = [
  { key: 'apr-may', label: 'Квітень–Травень 2026' },
  { key: 'jun',     label: 'Червень 2026' },
] as const

export type ImportFileKey = typeof IMPORT_FILES[number]['key']
