import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";

export async function requireRole(role: "teacher" | "admin" | "student") {
  const user = await requireUser();
  if (user.role !== role) notFound();
  return user;
}
