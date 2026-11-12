export interface CursorResult<T> {
  items: T[];
  nextCursor?: string;
}

/** Follow bounded API pages for lists used by cross-conversation filters and counts. */
export async function collectCursorPages<T extends { id: string }>(
  fetchPage: (cursor?: string) => Promise<CursorResult<T>>,
): Promise<T[]> {
  const items = new Map<string, T>();
  const visited = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await fetchPage(cursor);
    for (const item of page.items) {
      if (!items.has(item.id)) items.set(item.id, item);
    }
    cursor = page.nextCursor;
    if (cursor && visited.has(cursor)) throw new Error('Không tải được trang dữ liệu tiếp theo.');
    if (cursor) visited.add(cursor);
  } while (cursor);
  return [...items.values()];
}
