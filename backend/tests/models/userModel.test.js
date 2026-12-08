import test from "node:test";
import assert from "node:assert/strict";
import User, { USER_ROLES } from "../../src/models/userModels.js";
import Customer from "../../src/models/customerModel.js";

const validAccount = () => ({
  name: " Alex Mercer ",
  email: " ADMIN@EXAMPLE.COM ",
  password: "securePassword123",
});

test("staff model uses a separate collection from customers", () => {
  assert.equal(User.modelName, "User");
  assert.equal(User.collection.name, "staff_users");
  assert.notEqual(User.collection.name, Customer.collection.name);
  assert.deepEqual(USER_ROLES, ["admin", "editor"]);
});

test("staff schema requires name, email and password", () => {
  const error = new User({}).validateSync();
  for (const field of ["name", "email", "password"]) {
    assert.ok(error.errors[field]);
  }
});

test("staff schema normalizes profile fields and defaults to editor", () => {
  const user = new User(validAccount());
  assert.equal(user.validateSync(), undefined);
  assert.equal(user.name, "Alex Mercer");
  assert.equal(user.email, "admin@example.com");
  assert.equal(user.initials, "AM");
  assert.equal(user.role, "editor");
  assert.equal(user.isActive, true);
  assert.equal(user.isEmailVerified, false);
  assert.equal(user.lastLogin, null);
});

test("staff schema rejects invalid emails, roles and password lengths", () => {
  for (const [field, value] of [
    ["name", "A"],
    ["email", "invalid-email"],
    ["role", "customer"],
    ["password", "short"],
    ["password", "a".repeat(73)],
    ["password", "é".repeat(37)],
  ]) {
    const user = new User({ ...validAccount(), [field]: value });
    assert.ok(user.validateSync()?.errors[field], `${field}: ${value}`);
  }
});

test("staff passwords are excluded from queries and serialized documents", () => {
  const user = new User(validAccount());
  assert.equal(User.schema.path("password").options.select, false);
  assert.equal("password" in user.toJSON(), false);
  assert.equal("password" in user.toObject(), false);
  assert.equal("password" in JSON.parse(JSON.stringify(user)), false);
});

test("save hashes passwords, preserves unchanged hashes and hashes replacements", async (t) => {
  let inserted;
  t.mock.method(User.collection, "insertOne", async (document) => {
    inserted = { ...document };
    return { acknowledged: true, insertedId: document._id };
  });
  t.mock.method(User.collection, "updateOne", async () => ({
    acknowledged: true, matchedCount: 1, modifiedCount: 1,
  }));

  const user = new User(validAccount());
  await user.save();
  assert.notEqual(inserted.password, validAccount().password);
  assert.equal(await user.comparePassword(validAccount().password), true);
  assert.equal(await user.comparePassword("incorrect"), false);
  assert.equal(await user.comparePassword(null), false);
  assert.equal(await user.comparePassword("a".repeat(73)), false);
  assert.ok(user.createdAt instanceof Date);
  assert.ok(user.updatedAt instanceof Date);

  const originalHash = user.password;
  user.name = "Updated Staff";
  await user.save();
  assert.equal(user.password, originalHash);

  user.password = "newPassword456";
  await user.save();
  assert.notEqual(user.password, originalHash);
  assert.equal(await user.comparePassword("newPassword456"), true);
  assert.equal(await user.comparePassword(validAccount().password), false);

  const withoutPassword = User.hydrate({ name: "Staff", email: "staff@example.com" });
  assert.equal(await withoutPassword.comparePassword("newPassword456"), false);
});
