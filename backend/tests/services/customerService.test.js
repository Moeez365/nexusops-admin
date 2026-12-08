import test from "node:test";
import assert from "node:assert/strict";
import {
  fetchCustomerById,
  createCustomerAccount,
  updateCustomerDetails,
  removeCustomerAccount,
} from "../../src/services/customerService.js";

test("fetchCustomerById throws a 400 error when given an invalid ObjectId", async () => {
  await assert.rejects(
    async () => {
      await fetchCustomerById("invalid-id-123");
    },
    (err) => err.statusCode === 400 && err.message === "Invalid customer ID"
  );
});

test("createCustomerAccount throws a 400 error when email is missing", async () => {
  await assert.rejects(
    async () => {
      await createCustomerAccount({ name: "Alex Mercer" });
    },
    (err) => err.statusCode === 400 && err.message === "Email is required"
  );
});

test("updateCustomerDetails throws a 400 error when given an invalid ObjectId", async () => {
  await assert.rejects(
    async () => {
      await updateCustomerDetails("bad-id", { name: "Updated Name" });
    },
    (err) => err.statusCode === 400 && err.message === "Invalid customer ID"
  );
});

test("updateCustomerDetails throws a 400 error when given a password under 6 characters", async () => {
  await assert.rejects(
    async () => {
      await updateCustomerDetails("507f1f77bcf86cd799439011", { password: "123" });
    },
    (err) =>
      err.statusCode === 400 &&
      err.message === "Password must be at least 6 characters"
  );
});

test("removeCustomerAccount throws a 400 error when given an invalid ObjectId", async () => {
  await assert.rejects(
    async () => {
      await removeCustomerAccount("bad-id");
    },
    (err) => err.statusCode === 400 && err.message === "Invalid customer ID"
  );
});

