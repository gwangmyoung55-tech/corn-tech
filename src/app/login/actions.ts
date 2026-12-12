"use server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { createSession, destroySession } from "@/lib/session";
import { audit } from "@/lib/audit";

export async function login(_: unknown, fd: FormData) {
  const loginId = String(fd.get("loginId") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const [u] = await db.select().from(schema.users).where(eq(schema.users.loginId, loginId));
  if (!u || !u.active || !(await bcrypt.compare(password, u.passwordHash))) {
    return { error: "아이디 또는 비밀번호가 맞지 않습니다." };
  }
  await createSession({ uid: u.id, name: u.name, role: u.role });
  await audit(u.id, "login", "user", u.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
