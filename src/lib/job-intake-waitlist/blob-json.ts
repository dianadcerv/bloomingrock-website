type BlobAccess = "public" | "private";

const PRIVATE_ACCESS = "private" as BlobAccess;

export async function readJsonBlob<T>(
  pathname: string,
  token: string,
): Promise<T | null> {
  const { get } = await import("@vercel/blob");
  try {
    const result = await get(pathname, { access: PRIVATE_ACCESS, token });
    if (!result) return null;
    const text = await new Response(result.stream).text();
    return JSON.parse(text) as T;
  } catch {
    return null;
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

export async function listAllBlobs(
  prefix: string,
  token: string,
): Promise<{ pathname: string }[]> {
  const { list } = await import("@vercel/blob");
  const all: { pathname: string }[] = [];
  let cursor: string | undefined;

  do {
    const page = await list({ prefix, token, cursor });
    for (const blob of page.blobs) {
      all.push({ pathname: blob.pathname });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  return all;
}