import test from "node:test";
import assert from "node:assert/strict";
import api from "../axios.js";
import { login, getSession, logout } from "../auth.js";

test("auth client sends login credentials and restores and ends a session", async (t) => {
  const requests = [];
  const user = { name: "Alex", role: "editor" };
  const adapter = api.defaults.adapter;
  t.after(() => { api.defaults.adapter = adapter; });
  api.defaults.adapter = async (config) => {
    requests.push(config);
    return { status: 200, data: { success: true, data: { user } }, config, headers: {} };
  };
  const credentials = { email: "alex@example.com", password: "secret", superAdmin: false };
  assert.deepEqual((await login(credentials)).data.user, user);
  const controller = new AbortController();
  assert.deepEqual(await getSession(controller.signal), user);
  await logout();
  assert.deepEqual(requests.map(({ method, url }) => [method, url]), [
    ["post", "/auth/login"], ["get", "/auth/me"], ["post", "/auth/logout"],
  ]);
  assert.deepEqual(JSON.parse(requests[0].data), credentials);
  assert.equal(requests[0].headers.get("X-NexaOps-Client"), "web");
  assert.equal(requests[1].signal, controller.signal);
});

test("credential errors propagate; protected API 401 responses expire the UI session", async (t) => {
  const adapter = api.defaults.adapter;
  const originalWindow = globalThis.window;
  const events = [];
  globalThis.window = { dispatchEvent: (event) => events.push(event.type) };
  t.after(() => {
    api.defaults.adapter = adapter;
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  });
  api.defaults.adapter = async (config) => {
    throw Object.assign(new Error("Unauthorized"), { config, response: { status: 401, data: { message: "Invalid credentials" } } });
  };
  await assert.rejects(login({ email: "alex@example.com", password: "wrong" }), /Unauthorized/);
  assert.deepEqual(events, []);
  await assert.rejects(api.get("/products"), /Unauthorized/);
  assert.deepEqual(events, ["session-expired"]);
});
