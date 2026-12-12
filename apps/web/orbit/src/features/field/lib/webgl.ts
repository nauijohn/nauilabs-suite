/**
 * Whether this browser can draw the 3D map. Asked once, before the 3D code
 * is fetched: without WebGL the flat map is shown and the download is saved.
 */
export function supportsWebGL(): boolean {
  if (typeof WebGL2RenderingContext === 'undefined' && typeof WebGLRenderingContext === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    if (context === null) return false
    // Hand the context straight back: a browser only allows a few at once, and the map needs one.
    ;(context as Partial<WebGLRenderingContext>).getExtension?.('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}
