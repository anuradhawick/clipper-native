// Ambient declarations for the asset imports the bundler resolves. The
// framework's generated types (`.nsh/types/nsh/assets.d.ts`) cover the image
// and font families; images arrive as URLs — the shape `<Image>`'s `src` and
// the tray's `icon` take.
declare module "*.ico" {
  /** The asset's URL (the shape `<Image>`'s `src` takes). */
  const src: string;
  export default src;
}
