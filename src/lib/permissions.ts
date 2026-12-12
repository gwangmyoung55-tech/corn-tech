import type { Role } from "@/db/schema";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "관리자(사장)",
  accounting: "경리",
  sales: "영업",
  warehouse: "창고",
};

export type Permission =
  | "partner.edit" // 거래처 등록/수정
  | "partner.balance" // 거래처 잔액·외상한도 보기
  | "item.edit" // 품목 등록/수정
  | "cost.view" // 원가·매입가·이익 보기
  | "warehouse.edit"
  | "data.import" // 엑셀 일괄 등록
  | "users.manage"
  | "settings.edit";

const MATRIX: Record<Role, Permission[]> = {
  admin: [
    "partner.edit", "partner.balance", "item.edit", "cost.view", "warehouse.edit",
    "data.import", "users.manage", "settings.edit",
  ],
  accounting: ["partner.edit", "partner.balance", "item.edit", "cost.view", "warehouse.edit", "data.import"],
  sales: ["partner.edit", "partner.balance"],
  warehouse: ["item.edit", "warehouse.edit"],
};

export function can(role: Role | undefined, perm: Permission): boolean {
  return !!role && MATRIX[role].includes(perm);
}
