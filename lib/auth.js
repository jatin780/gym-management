import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "ironpulse-gym-super-secret-jwt-key-2026"
);

const ENTRANCE_SECRET = new TextEncoder().encode(
  process.env.GYM_ENTRANCE_SECRET || "ironpulse-entrance-qr-secret-2026"
);

export const SESSION_COOKIE_NAME = "gym_session";

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(JWT_SECRET);
}

export async function verifySessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload;
  } catch {
    return null;
  }
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function signEntranceQrToken() {
  return new SignJWT({ type: "GYM_ENTRANCE", gym: "IRONPULSE" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(ENTRANCE_SECRET);
}

export async function verifyEntranceQrToken(token) {
  try {
    const { payload } = await jwtVerify(token, ENTRANCE_SECRET);
    return payload?.type === "GYM_ENTRANCE";
  } catch {
    return false;
  }
}

export async function signOtpVerifiedToken(email) {
  return new SignJWT({ type: "OTP_VERIFIED", email: email.toLowerCase() })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30m")
    .sign(JWT_SECRET);
}

export async function verifyOtpVerifiedToken(token, email) {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return (
      payload?.type === "OTP_VERIFIED" &&
      payload?.email === email.trim().toLowerCase()
    );
  } catch {
    return false;
  }
}
