const MAX_URL_PARAM_LENGTH = 4000;

function _toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function _fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Compresses a JSON-serializable value using `deflate-raw` and encodes it as base64url.
 */
export async function encodeStateToUrlParam(state: unknown): Promise<string> {
  const json = JSON.stringify(state);
  const stream = new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  return _toBase64Url(compressed);
}

/**
 * Decodes and decompresses a base64url `deflate-raw` parameter back into its value.
 */
export async function decodeStateFromUrlParam<T = unknown>(param: string): Promise<T> {
  const bytes = _fromBase64Url(param);
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const json = await new Response(stream).text();
  return JSON.parse(json) as T;
}

/**
 * Returns true if the encoded `?w=` parameter fits safely within URL length limits.
 * When false, the notebook should be exported as a `.dfnb` file instead.
 */
export function canFitInUrl(encodedParam: string, maxLength = MAX_URL_PARAM_LENGTH): boolean {
  return encodedParam.length <= maxLength;
}
