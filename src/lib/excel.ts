import ExcelJS from "exceljs";

export type Col = { key: string; header: string; width?: number; num?: boolean; note?: string };

export const PARTNER_COLS: Col[] = [
  { key: "code", header: "관리코드", note: "비우면 자동. 같은 코드가 있으면 수정됩니다" },
  { key: "name", header: "상호*", width: 24 },
  { key: "kind", header: "구분", note: "매출처 / 매입처 / 수입처 / 겸용" },
  { key: "ceo", header: "대표자" },
  { key: "bizNo", header: "사업자번호", width: 14 },
  { key: "bizType", header: "업태" },
  { key: "bizItem", header: "종목" },
  { key: "phone", header: "전화", width: 14 },
  { key: "mobile", header: "휴대폰", width: 14 },
  { key: "fax", header: "팩스", width: 14 },
  { key: "email", header: "이메일", width: 22 },
  { key: "zip", header: "우편번호" },
  { key: "address", header: "주소", width: 36 },
  { key: "contactName", header: "담당자" },
  { key: "priceGrade", header: "단가등급", num: true, note: "1~5" },
  { key: "creditLimit", header: "외상한도", num: true },
  { key: "openingBalance", header: "이월잔액", num: true, note: "받을돈 +, 줄돈 -" },
  { key: "country", header: "국가", note: "KR, JP" },
  { key: "currency", header: "통화", note: "KRW, JPY" },
  { key: "memo", header: "메모", width: 24 },
];

export const ITEM_COLS: Col[] = [
  { key: "code", header: "관리코드", note: "비우면 자동. 같은 코드가 있으면 수정됩니다" },
  { key: "name", header: "품명*", width: 24 },
  { key: "spec", header: "규격", width: 16 },
  { key: "brand", header: "브랜드" },
  { key: "model", header: "모델명" },
  { key: "category", header: "분류", note: "없는 분류는 자동 생성" },
  { key: "unit", header: "단위", note: "EA, 개, 켤레..." },
  { key: "boxUnit", header: "묶음단위", note: "BOX, 타..." },
  { key: "boxQty", header: "묶음입수", num: true },
  { key: "barcode", header: "바코드", width: 16 },
  { key: "purchasePrice", header: "입고원가", num: true },
  { key: "price1", header: "단가1", num: true },
  { key: "price2", header: "단가2", num: true },
  { key: "price3", header: "단가3", num: true },
  { key: "price4", header: "단가4", num: true },
  { key: "price5", header: "단가5", num: true },
  { key: "openingStock", header: "이월재고", num: true },
  { key: "openingCost", header: "이월단가", num: true },
  { key: "safetyStock", header: "안전재고", num: true },
  { key: "originCountry", header: "원산지", note: "JP 등" },
  { key: "hsCode", header: "HS코드" },
  { key: "foreignCurrency", header: "수입통화", note: "JPY" },
  { key: "foreignPrice", header: "수입외화단가", num: true },
  { key: "memo", header: "메모", width: 24 },
];

export async function buildWorkbook(sheet: string, cols: Col[], rows: Record<string, unknown>[], withNotes: boolean) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheet);
  ws.columns = cols.map((c) => ({ header: c.header, key: c.key, width: c.width ?? 12 }));
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
  ws.views = [{ state: "frozen", ySplit: 1 }];
  if (withNotes) cols.forEach((c, i) => { if (c.note) ws.getCell(1, i + 1).note = c.note; });
  rows.forEach((r) => ws.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** 업로드된 엑셀 → 행 배열 (머리글 이름으로 칸을 찾으므로 칸 순서가 달라도 됨) */
export async function readWorkbook(buf: ArrayBuffer, cols: Col[]) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const ws = wb.worksheets[0];
  if (!ws) throw new Error("시트가 없습니다.");
  const norm = (s: string) => s.replace(/[\s*]/g, "");
  const headerIdx = new Map<string, number>();
  ws.getRow(1).eachCell((cell, col) => headerIdx.set(norm(String(cell.text ?? "")), col));
  const map = cols.map((c) => ({ c, idx: headerIdx.get(norm(c.header)) })).filter((m) => m.idx);
  if (!map.length) throw new Error("머리글(첫 줄)을 찾을 수 없습니다. 양식을 내려받아 사용하세요.");
  const out: { row: number; data: Record<string, string> }[] = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const data: Record<string, string> = {};
    let any = false;
    for (const { c, idx } of map) {
      const t = String(row.getCell(idx!).text ?? "").trim();
      if (t) any = true;
      data[c.key] = t;
    }
    if (any) out.push({ row: n, data });
  });
  return out;
}
