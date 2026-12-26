export function assetPath(path) {
  return new URL(import.meta.env.BASE_URL + path, document.baseURI).href;
}

export const originalExample = assetPath("contoh-asli.webp");
export const alignedExample = assetPath("contoh-selaras.webp");
export const selfHostedRuntime = import.meta.env.VITE_RAUT_SELF_HOST === "1";
