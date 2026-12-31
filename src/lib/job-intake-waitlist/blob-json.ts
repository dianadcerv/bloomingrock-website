type BlobAccess = "public" | "private";

const PRIVATE_ACCESS = "private" as BlobAccess;

export class BlobReadError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "BlobReadError";
  }
}

export function blobReadWriteToken(): string | null {
  return process.env.BLOB_READ_WRITE_TOKEN?.trim() || null;
}

export async function readJsonBlob<T>(
  pathname: string,
  token: string,
): Promise<T | null> {
  const { BlobNotFoundError, get } = await import("@vercel/blob");
  try {
    const result = await get(pathname, {
      access: PRIVATE_ACCESS,
      token,
      useCache: false,
    });
    if (!result) return null;
    const text = await new Response(result.stream).text();
    try {
      return JSON.parse(text) as T;
    } catch (parseError) {
      throw new BlobReadError(`Invalid JSON at ${pathname}`, parseError);
    }
  } catch (err) {
    if (err instanceof BlobReadError) throw err;
    if (err instanceof BlobNotFoundError) return null;
    throw new BlobReadError(`Failed to read ${pathname}`, err);
  }
}

export async function writeJsonBlob(
  pathname: string,
  value: unknown,
  token: string,
): Promise<void> {
  const { put } = await import("@vercel/blob");
  await put(pathname, JSON.stringify(value), {
    access: PRIVATE_ACCESS,
    token,
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}