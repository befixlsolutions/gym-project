import "dotenv/config";
import type express from "express";
import jwt from "jsonwebtoken";

const DEV_SECRET = "aaroh-dev-secret-change-me";
const secret = process.env.JWT_SECRET || DEV_SECRET;
/* The fallback is public in this repository, so anyone could sign a login with it. */
if (secret === DEV_SECRET && (process.env.NODE_ENV === "production" || process.env.VERCEL)) {
  throw new Error("JWT_SECRET is not set. Add a long random value to the environment.");
}

const COOKIE = "aaroh_token";

export type Authed = express.Request & { userId: string };

export function setSession(res: express.Response, userId: string) {
  res.cookie(COOKIE, jwt.sign({ sub: userId }, secret, { expiresIn: "7d" }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSession(res: express.Response) {
  res.clearCookie(COOKIE, { path: "/" });
}

/** The signed-in person, or null. */
export function readUserId(req: express.Request): string | null {
  const token = req.cookies?.[COOKIE] as string | undefined;
  if (!token) return null;
  try {
    return (jwt.verify(token, secret) as { sub: string }).sub;
  } catch {
    return null;
  }
}

export function requireUser(req: express.Request, res: express.Response, next: express.NextFunction) {
  const userId = readUserId(req);
  if (!userId) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  (req as Authed).userId = userId;
  next();
}

const hits = new Map<string, number[]>();

export function limited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < 10 * 60 * 1000);
  if (recent.length >= 12) return true;
  recent.push(now);
  hits.set(key, recent);
  return false;
}
