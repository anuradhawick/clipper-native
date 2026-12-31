// Image bytes → a data URL for an <Image> src, the MIME sniffed from the
// magic bytes (the bytes cross from Rust as a Uint8Array; the base64 happens
// here, once, for every image the app shows).

/** The bytes as a data URL ("" for none). */
export const imageSrc = (bytes: Uint8Array | null | undefined): string => {
  if (!bytes || bytes.length === 0) {
    return "";
  }
  let mime = "image/png";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    mime = "image/jpeg";
  } else if (bytes.length > 3 && bytes[0] === 0x47 && bytes[1] === 0x49) {
    mime = "image/gif";
  } else if (bytes.length > 4 && bytes[0] === 0x00 && bytes[1] === 0x00) {
    mime = "image/x-icon";
  }
  // Chunked: the bytes spread into fromCharCode a chunk at a time (a large
  // image would overflow the call stack in one go).
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.slice(i, i + CHUNK));
  }
  return `data:${mime};base64,${btoa(binary)}`;
};
