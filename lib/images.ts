/** Next/image should not run user photos (short-lived signed URLs) or SVGs through the optimizer. */
export function shouldSkipOptimization(src: string): boolean {
  return src.endsWith(".svg") || /^https?:\/\//.test(src);
}
