/**
 * Where the story page's pictures go: the page (DOM) puts its panels'
 * canvases here, the story renderer paints them. Panel index to canvas.
 */
export const storyCanvases = new Map<number, HTMLCanvasElement>();
