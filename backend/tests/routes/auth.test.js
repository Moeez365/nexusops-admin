import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import bcrypt from "bcryptjs";
import authRouter from "../../src/routes/user.js";
import { requireAuth, createLoginLimiter } from "../../src/middleware/auth.js";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import Session from "../../src/models/sessionModel.js";
import User from "../../src/models/userModels.js";
import config from "../../src/config/env.js";

test("login, session restoration, expiry, deactivation and logout over HTTP", async (t) => {
  const sessions = new Map();
  const user = new User({ name: "Alex Mercer", email: "alex@example.com", password: await bcrypt.hash("correct password", 4) });
  t.mock.method(User, "findOne", ({ email }) => ({ select: async () => email === user.email ? user : null }));
  t.mock.method(User, "findById", async () => user);
  t.mock.method(User, "updateOne", async () => ({ modifiedCount: 1 }));
  t.mock.method(Session, "create", async (session) => { sessions.set(session.tokenHash, session); return session; });
  t.mock.method(Session, "findOne", async ({ tokenHash, expiresAt }) => {
    const session = sessions.get(tokenHash);
    return session?.expiresAt > expiresAt.$gt ? session : null;
  });
  t.mock.method(Session, "deleteOne", async ({ tokenHash }) => sessions.delete(tokenHash));
  const originalSecret = config.SUPER_ADMIN_PASSWORD;
  config.SUPER_ADMIN_PASSWORD = "test-super-admin-password";
  t.after(() => { config.SUPER_ADMIN_PASSWORD = originalSecret; });
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRouter);
  app.get("/api/private", requireAuth, (_req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const request = (path, { body, cookie, header = true } = {}) => fetch(`${base}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", ...(header ? { "X-NexaOps-Client": "web" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const credentials = { email: " ALEX@EXAMPLE.COM ", password: "correct password" };
  assert.equal((await request("/private")).status, 401);
  assert.equal((await request("/auth/login", { body: credentials, header: false })).status, 403);
  for (const body of [{}, { email: { $ne: null }, password: "x" }, { ...credentials, superAdmin: "true" }, { ...credentials, password: "x".repeat(73) }]) {
    assert.equal((await request("/auth/login", { body })).status, 400);
  }
  for (const body of [{ ...credentials, password: "wrong" }, { ...credentials, email: "missing@example.com" }]) {
    const response = await request("/auth/login", { body });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).message, "Invalid credentials");
  }
  user.isActive = false;
  assert.equal((await request("/auth/login", { body: credentials })).status, 401);
  user.isActive = true;
  const response = await request("/auth/login", { body: credentials });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const result = await response.json();
  assert.equal(result.data.user.email, "alex@example.com");
  assert.equal(Object.hasOwn(result.data.user, "password"), false);
  const setCookie = response.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Strict/i);
  const cookie = setCookie.split(";")[0];
  assert.ok(!sessions.has(cookie.split("=")[1]), "Only a hash of the token is stored");
  assert.equal((await request("/private", { cookie })).status, 200);
  assert.equal((await request("/auth/me", { cookie })).status, 200);
  user.isActive = false;
  assert.equal((await request("/auth/me", { cookie })).status, 401);
  user.isActive = true;
  const renewed = await request("/auth/login", { body: credentials, cookie });
  const renewedCookie = renewed.headers.get("set-cookie").split(";")[0];
  assert.notEqual(renewedCookie, cookie);
  assert.equal((await request("/auth/me", { cookie })).status, 401);
  for (const session of sessions.values()) session.expiresAt = new Date(0);
  assert.equal((await request("/auth/me", { cookie: renewedCookie })).status, 401);
  const fresh = await request("/auth/login", { body: credentials });
  const freshCookie = fresh.headers.get("set-cookie").split(";")[0];
  const loggedOut = await request("/auth/logout", { body: {}, cookie: freshCookie });
  assert.equal(loggedOut.status, 200);
  assert.equal((await request("/auth/me", { cookie: freshCookie })).status, 401);
  assert.equal((await request("/auth/logout", { body: {} })).status, 200);
  const superCredentials = { email: "admin", password: config.SUPER_ADMIN_PASSWORD, superAdmin: true };
  const superResponse = await request("/auth/login", { body: superCredentials });
  assert.equal(superResponse.status, 200);
  assert.equal((await superResponse.json()).data.user.role, "super-admin");
  const superCookie = superResponse.headers.get("set-cookie").split(";")[0];
  assert.equal((await request("/auth/me", { cookie: superCookie })).status, 200);
  config.SUPER_ADMIN_PASSWORD = "rotated-password";
  assert.equal((await request("/auth/me", { cookie: superCookie })).status, 401);
  config.SUPER_ADMIN_PASSWORD = "";
  assert.equal((await request("/auth/login", { body: superCredentials })).status, 401);
  assert.equal((await request("/auth/login", { body: { ...superCredentials, superAdmin: false } })).status, 401);
});

test("login attempts are limited before checking more credentials", () => {
  const limiter = createLoginLimiter();
  let allowed = 0;
  let status;
  const res = { set: () => {}, status(code) { status = code; return this; }, json: () => {} };
  for (let i = 0; i < 21; i++) limiter({ ip: "127.0.0.1" }, res, () => allowed++);
  assert.equal(allowed, 20);
  assert.equal(status, 429);
});
