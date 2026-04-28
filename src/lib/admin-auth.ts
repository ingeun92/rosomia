import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "rosomia_admin";

function getAdminPassword(): string | undefined {
  return process.env.ADMIN_PASSWORD || process.env.ADMIN_ACCESS_TOKEN;
}

function getSessionSecret(): string | undefined {
  return process.env.ADMIN_SESSION_SECRET || getAdminPassword();
}

export function isAdminConfigured(): boolean {
  return Boolean(getAdminPassword() && getSessionSecret());
}

export function createAdminSessionValue(): string | null {
  const secret = getSessionSecret();
  const password = getAdminPassword();

  if (!secret || !password) {
    return null;
  }

  return createHash("sha256").update(`${password}:${secret}`).digest("hex");
}

export function isValidAdminPassword(candidate: string): boolean {
  const password = getAdminPassword();

  if (!password || !candidate) {
    return false;
  }

  const candidateBuffer = Buffer.from(candidate);
  const passwordBuffer = Buffer.from(password);

  if (candidateBuffer.length !== passwordBuffer.length) {
    return false;
  }

  return timingSafeEqual(candidateBuffer, passwordBuffer);
}

export async function isAdminSession(): Promise<boolean> {
  const expected = createAdminSessionValue();

  if (!expected) {
    return false;
  }

  const cookieStore = await cookies();
  const actual = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  return actual === expected;
}
