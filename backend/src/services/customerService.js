import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Customer, { CUSTOMER_TIERS } from "../models/customerModel.js";
import { escapeRegex } from "../utils/sanitize.js";

/**
 * Fetch customers list with filtering (tier), search, sorting, and pagination
 */
export const getCustomersList = async (queryParams = {}) => {
  const {
    search,
    tier,
    sortBy = "newest",
    page = 1,
    limit = 20,
  } = queryParams;

  const filter = {};

  // Tier filter (e.g. VIP, Active, New)
  if (tier && tier !== "all") {
    // Case-insensitive match for tier to handle 'vip', 'active', 'new'
    const matchedTier = CUSTOMER_TIERS.find(
      (t) => t.toLowerCase() === String(tier).toLowerCase()
    );
    if (matchedTier) {
      filter.tier = matchedTier;
    }
  }

  // Search filter across name, email, and location
  if (search && String(search).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(search).trim()), "i");
    filter.$or = [
      { name: safeRegex },
      { email: safeRegex },
      { location: safeRegex },
    ];
  }

  // Sorting
  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    name_asc: { name: 1 },
    name_desc: { name: -1 },
    spent_desc: { totalSpent: -1 },
    spent_asc: { totalSpent: 1 },
    orders_desc: { ordersCount: -1 },
    orders_asc: { ordersCount: 1 },
  };
  const sortQuery = sortMap[sortBy] || { createdAt: -1 };

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [customers, total] = await Promise.all([
    Customer.find(filter).sort(sortQuery).skip(skip).limit(parsedLimit),
    Customer.countDocuments(filter),
  ]);

  // Tab aggregation counts for customer tiers
  const [allCount, vipCount, activeCount, newCount] = await Promise.all([
    Customer.countDocuments(),
    Customer.countDocuments({ tier: "VIP" }),
    Customer.countDocuments({ tier: "Active" }),
    Customer.countDocuments({ tier: "New" }),
  ]);

  const tierCounts = {
    all: allCount,
    vip: vipCount,
    active: activeCount,
    new: newCount,
  };

  return {
    customers,
    total,
    tierCounts,
    pagination: {
      total,
      page: parsedPage,
      limit: parsedLimit,
      pages: Math.ceil(total / parsedLimit) || 1,
    },
  };
};

/**
 * Fetch a single customer by ID
 */
export const fetchCustomerById = async (customerId) => {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    const error = new Error("Invalid customer ID");
    error.statusCode = 400;
    throw error;
  }

  const customer = await Customer.findById(customerId);
  if (!customer) {
    const error = new Error("Customer not found");
    error.statusCode = 404;
    throw error;
  }

  return customer;
};

/**
 * Create a new customer account
 */
export const createCustomerAccount = async (payload = {}) => {
  const { email } = payload;
  if (!email) {
    const error = new Error("Email is required");
    error.statusCode = 400;
    throw error;
  }

  const existingCustomer = await Customer.findOne({ email});
  if (existingCustomer) {
    const error = new Error("A customer with this email address already exists");
    error.statusCode = 409;
    throw error;
  }
  if (
    typeof payload.password === "string" &&
    payload.password.length >= 6
  ) {
    payload.password = await bcrypt.hash(payload.password, 10);
  }

  const customer = await Customer.create(payload);
  let {password, ...safeCustomer} = customer.toObject();
  return safeCustomer;
};

/**
 * Update customer details
 */
export const updateCustomerDetails = async (customerId, updatePayload = {}) => {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    const error = new Error("Invalid customer ID");
    error.statusCode = 400;
    throw error;
  }

  const nextPayload = { ...updatePayload };

  // Prevent duplicate email collisions if updating email
  if (nextPayload.email) {
    const existing = await Customer.findOne({
      email: nextPayload.email,
      _id: { $ne: customerId },
    });
    if (existing) {
      const error = new Error("Another customer is already registered with this email");
      error.statusCode = 409;
      throw error;
    }
  }

  // Validate and hash new password when provided; exclude if blank
  if (
    typeof nextPayload.password === "string" &&
    nextPayload.password.length > 0
  ) {
    if (nextPayload.password.length < 6) {
      const error = new Error("Password must be at least 6 characters");
      error.statusCode = 400;
      throw error;
    }
    nextPayload.password = await bcrypt.hash(nextPayload.password, 10);
  } else {
    delete nextPayload.password;
  }

  const updatedCustomer = await Customer.findByIdAndUpdate(customerId, nextPayload, {
    new: true,
    runValidators: true,
  });

  if (!updatedCustomer) {
    const error = new Error("Customer not found");
    error.statusCode = 404;
    throw error;
  }

  return updatedCustomer;
};

/**
 * Delete a customer
 */
export const removeCustomerAccount = async (customerId) => {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    const error = new Error("Invalid customer ID");
    error.statusCode = 400;
    throw error;
  }

  const deletedCustomer = await Customer.findByIdAndDelete(customerId);
  if (!deletedCustomer) {
    const error = new Error("Customer not found");
    error.statusCode = 404;
    throw error;
  }

  return deletedCustomer;
};

/**
 * Compute customer directory KPI statistics matching frontend Customers view
 */
export const getCustomerStatsMetrics = async () => {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [totalCustomers, vipPatrons, newThisMonth, spendAggregate] = await Promise.all([
    Customer.countDocuments(),
    Customer.countDocuments({ tier: "VIP" }),
    Customer.countDocuments({ createdAt: { $gte: startOfMonth } }),
    Customer.aggregate([
      { $group: { _id: null, totalSpent: { $sum: "$totalSpent" } } },
    ]),
  ]);

  const totalSpent = spendAggregate[0]?.totalSpent || 0;

  return {
    summaryCards: [
      {
        label: "Total Customers",
        value: totalCustomers.toLocaleString(),
        icon: "group",
      },
      {
        label: "VIP Patrons",
        value: vipPatrons.toLocaleString(),
        icon: "workspace_premium",
      },
      {
        label: "New This Month",
        value: newThisMonth.toLocaleString(),
        icon: "person_add",
      },
    ],
    totalCustomers,
    vipPatrons,
    newThisMonth,
    totalSpent,
  };
};

