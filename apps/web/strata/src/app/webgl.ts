/**
 * Whether this browser can draw the 3D city. Asked once, before the 3D code
 * is fetched: without WebGL the flat map is shown and the download is saved.
 */
export function supportsWebGL(): boolean {
  if (typeof WebGL2RenderingContext === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2');
    if (context === null) return false;
    // Hand the context straight back: a browser only allows a few at once, and the city needs one.
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
