import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const options = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 };
function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 32, options,
    (error, key) => error ? reject(error) : resolve(key)));
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return ["s1", salt, (await derive(password, salt)).toString("hex")].join("$");
}
export async function verifyPassword(password: string, encoded?: string) {
  const [version, salt, hex] = (encoded ?? "").split("$");
  const valid = version === "s1" && /^[a-f0-9]{32}$/.test(salt) && /^[a-f0-9]{64}$/.test(hex);
  const actual = await derive(password, valid ? salt : "00000000000000000000000000000000");
  return valid && timingSafeEqual(actual, Buffer.from(hex, "hex"));
}
