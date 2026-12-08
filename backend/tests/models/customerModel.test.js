import test from "node:test";
import assert from "node:assert/strict";
import Customer, { CUSTOMER_TIERS } from "../../src/models/customerModel.js";

test("Customer model preserves the existing customer collection", () => {
  assert.equal(Customer.modelName, "Customer");
  assert.equal(Customer.collection.name, "users");
});

test("CUSTOMER_TIERS matches luxury frontend customer tiers", () => {
  assert.ok(CUSTOMER_TIERS.includes("VIP"));
  assert.ok(CUSTOMER_TIERS.includes("Active"));
  assert.ok(CUSTOMER_TIERS.includes("New"));
});

test("Customer schema validates required fields (name, email, password)", () => {
  const invalidCustomer = new Customer({});
  const validationError = invalidCustomer.validateSync();

  assert.ok(validationError);
  assert.ok(validationError.errors.name);
  assert.ok(validationError.errors.email);
  assert.ok(validationError.errors.password);
});

test("Customer schema rejects invalid email format", () => {
  const customerWithBadEmail = new Customer({
    name: "John Doe",
    email: "not-an-email",
    password: "securePassword123",
  });
  const validationError = customerWithBadEmail.validateSync();

  assert.ok(validationError);
  assert.ok(validationError.errors.email);
});

test("Customer schema computes 'initials' virtual properly", () => {
  const customer = new Customer({
    name: "Sophia Laurent",
    email: "s.laurent@paris.luxury",
    password: "securePassword123",
  });

  assert.strictEqual(customer.initials, "SL");
});

test("Customer schema defaults to tier 'New' with zero initial spend", () => {
  const customer = new Customer({
    name: "Elena Dubois",
    email: "e.dubois@maison.fr",
    password: "securePassword123",
  });

  assert.strictEqual(customer.tier, "New");
  assert.strictEqual(customer.isActive, true);
  assert.strictEqual(customer.totalSpent, 0);
  assert.strictEqual(customer.ordersCount, 0);
});

