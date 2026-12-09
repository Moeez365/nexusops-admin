import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import User from "../../src/models/userModels.js";
import { createUser } from "../../src/services/userService.js";

const validAccount = () => ({
  name: " Alex Mercer ",
  email: " ADMIN@EXAMPLE.COM ",
  password: " securePassword123 ",
});

test("createUser rejects invalid inputs before querying or writing", async (t) => {
  const findOne = t.mock.method(User, "findOne", async () => {
    assert.fail("Invalid input must not query the database");
  });
  const insert = t.mock.method(User.collection, "insertOne", async () => {
    assert.fail("Invalid input must not write to the database");
  });
  const inputs = [undefined, null, [], "invalid", {},
    ...[
      ["name", " "], ["name", "A"], ["name", 123],
      ["email", "invalid"], ["email", { $ne: null }],
      ["password", "short"], ["password", 12345678],
      ["password", "a".repeat(73)], ["password", "\u00e9".repeat(37)],
      ["role", "customer"], ["role", null], ["phone", {}], ["avatar", []],
    ].map(([key, value]) => ({ ...validAccount(), [key]: value })),
  ];
  for (const input of inputs) {
    await assert.rejects(createUser(input), (error) => error.statusCode === 400);
  }
  assert.equal(findOne.mock.callCount(), 0);
  assert.equal(insert.mock.callCount(), 0);
});

test("createUser normalizes fields, hashes once, defaults role, and returns safe data", async (t) => {
  const input = { ...validAccount(), avatar: " avatar.png ", phone: " 12345 ",
    _id: "507f1f77bcf86cd799439011", isEmailVerified: true, isActive: false,
    lastLogin: new Date(0), createdAt: new Date(0), unknown: "ignored",
  };
  const snapshot = structuredClone(input);
  const findOne = t.mock.method(User, "findOne", async (filter) => {
    assert.deepEqual(filter, { email: "admin@example.com" });
    return null;
  });
  let inserted;
  t.mock.method(User.collection, "insertOne", async (document) => {
    inserted = { ...document };
    return { acknowledged: true, insertedId: document._id };
  });

  const result = await createUser(input);
  assert.equal(result.name, "Alex Mercer");
  assert.equal(result.email, "admin@example.com");
  assert.equal(result.role, "editor");
  assert.equal(result.avatar, "avatar.png");
  assert.equal(result.phone, "12345");
  assert.equal(result.isEmailVerified, false);
  assert.equal(result.isActive, true);
  assert.equal(result.lastLogin, null);
  assert.notEqual(String(result._id), input._id);
  assert.notEqual(result.createdAt.getTime(), 0);
  assert.equal(result.unknown, undefined);
  assert.equal(Object.hasOwn(result, "password"), false);
  assert.equal(await bcrypt.compare(input.password, inserted.password), true);
  assert.equal(await bcrypt.compare(input.password.trim(), inserted.password), false);
  assert.deepEqual(input, snapshot);
  assert.equal(findOne.mock.callCount(), 1);
});

test("createUser rejects an existing normalized email without writing", async (t) => {
  t.mock.method(User, "findOne", async () => ({ _id: "existing" }));
  const insert = t.mock.method(User.collection, "insertOne", async () => assert.fail("Must not write"));
  await assert.rejects(createUser(validAccount()), (error) => error.statusCode === 409);
  assert.equal(insert.mock.callCount(), 0);
});

test("createUser maps concurrent unique-index collisions to conflict", async (t) => {
  t.mock.method(User, "findOne", async () => null);
  t.mock.method(User.collection, "insertOne", async () => {
    throw Object.assign(new Error("duplicate key"), { code: 11000, keyPattern: { email: 1 } });
  });
  await assert.rejects(createUser({ ...validAccount(), role: "admin" }), (error) =>
    error.statusCode === 409 && /already exists/.test(error.message));
});

test("createUser preserves unexpected database failures", async (t) => {
  const failure = new Error("Database unavailable");
  t.mock.method(User, "findOne", async () => { throw failure; });
  await assert.rejects(createUser(validAccount()), (error) => error === failure);
});
