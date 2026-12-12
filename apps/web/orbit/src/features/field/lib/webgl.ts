/**
 * Whether this browser can draw the 3D map. Asked once, before the 3D code
 * is fetched: without WebGL the flat map is shown and the download is saved.
 */
export function supportsWebGL(): boolean {
  if (typeof WebGL2RenderingContext === 'undefined' && typeof WebGLRenderingContext === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) !== null
  } catch {
    return false
  }
}
