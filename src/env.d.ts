/// <reference types="astro/client" />

// Cloudflare Workers extension that the DOM typings leave out.
interface SubtleCrypto {
  timingSafeEqual(a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView): boolean;
}
