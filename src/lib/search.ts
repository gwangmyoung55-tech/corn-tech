import { ilike, or, type SQL, type Column } from "drizzle-orm";

/** 자유검색: 여러 칸에서 중간 글자까지 검색 (경영박사 '자유검색' 방식). 띄어쓰기로 여러 단어 AND 검색 */
export function freeSearch(q: string | undefined, cols: Column[]): SQL[] {
  const words = (q ?? "").trim().split(/\s+/).filter(Boolean);
  return words.map((w) => {
    const pat = `%${w.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    return or(...cols.map((c) => ilike(c, pat)))!;
  });
}
