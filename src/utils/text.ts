// The text/URL splitting: the URL regex decides which split parts are URLs.

export interface TextPart {
  content: string;
  type: "text" | "url";
}

// A non-global pattern: `test()` on it is stateless, so the order of the
// parts cannot shift a match (a `/g` regex's `test()` carries `lastIndex`
// between calls).
const URL_PATTERN = /(https?:\/\/[^\s]+)/;

const isUrl = (part: string): boolean => URL_PATTERN.test(part);

/** The text's parts: the plain text and the URLs, in order. */
export const processText = (text: string): TextPart[] =>
  text.split(URL_PATTERN).map((part) => ({
    content: part,
    type: isUrl(part) ? "url" : "text",
  }));

export const processBytes = (bytes: Array<number>): TextPart[] =>
  processText(new TextDecoder().decode(Uint8Array.from(bytes)));

export const asPlainText = (bytes: Array<number>): string =>
  new TextDecoder().decode(Uint8Array.from(bytes));
