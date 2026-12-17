import test from "node:test";
import assert from "node:assert/strict";
import app from "../../src/app.js";
import Customer from "../../src/models/customerModel.js";
import Session from "../../src/models/sessionModel.js";
import User from "../../src/models/userModels.js";

test("customer endpoints and legacy aliases return customer data", async (t) => {
  t.mock.method(Session, "findOne", async () => ({ userId: "507f1f77bcf86cd799439011" }));
  t.mock.method(User, "findById", async () => new User({ name: "Staff", email: "staff@example.com", isActive: true }));
  const headers = { Cookie: `nexaops_session=${"a".repeat(64)}` };
  const customer = { _id: "507f1f77bcf86cd799439011", name: "Alex Mercer" };
  t.mock.method(Customer, "find", () => ({
    sort: () => ({ skip: () => ({ limit: async () => [customer] }) }),
  }));
  t.mock.method(Customer, "countDocuments", async () => 1);
  t.mock.method(Customer, "aggregate", async () => [{ totalSpent: 100 }]);
  t.mock.method(Customer, "findById", async () => customer);

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  for (const path of ["products", "collections", "orders", "settings", "customers", "users", "analytics", "upload"]) {
    const response = await fetch(`${baseUrl}/${path}`);
    assert.equal(response.status, 401, `${path} must require authentication`);
  }
  const unsafeWrite = await fetch(`${baseUrl}/customers`, { method: "POST", headers });
  assert.equal(unsafeWrite.status, 403);

  for (const path of ["customers", "users"]) {
    const listResponse = await fetch(`${baseUrl}/${path}`, { headers });
    assert.equal(listResponse.status, 200);
    const list = await listResponse.json();
    assert.deepEqual(list.data, [customer]);
    assert.equal(list.pagination.total, 1);

    const statsResponse = await fetch(`${baseUrl}/${path}/stats`, { headers });
    assert.equal(statsResponse.status, 200);
    assert.equal((await statsResponse.json()).data.totalCustomers, 1);

    const detailResponse = await fetch(`${baseUrl}/${path}/${customer._id}`, { headers });
    assert.equal(detailResponse.status, 200);
    assert.deepEqual((await detailResponse.json()).data, customer);

  }
});
