import bcrypt from "bcryptjs";
import { getServerEnv } from "@/lib/env.server";

export async function validateAdminCredentials(username: string, password: string) {
  const env = getServerEnv();
  if (!env.ADMIN_USERNAME) return false;
  if (username !== env.ADMIN_USERNAME) return false;

  if (env.ADMIN_PASSWORD_HASH) {
    return bcrypt.compare(password, env.ADMIN_PASSWORD_HASH);
  }

  if (env.ADMIN_PASSWORD) {
    return password === env.ADMIN_PASSWORD;
  }

  return false;
}
