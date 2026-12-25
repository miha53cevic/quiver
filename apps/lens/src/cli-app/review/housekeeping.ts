// What lens reviews itself: no Node here, so the viewer may import it too.

/** Units lens reviews without the agent (nothing found): import-only and formatting-only changes. */
export function isHousekeeping(unit: { formattingOnly?: boolean; importsOnly?: boolean }): boolean {
  return !!unit.formattingOnly || !!unit.importsOnly;
}
