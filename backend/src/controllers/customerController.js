import asyncHandler from "../utils/asyncHandler.js";
import {
  getCustomersList,
  fetchCustomerById,
  createCustomerAccount,
  updateCustomerDetails,
  removeCustomerAccount,
  getCustomerStatsMetrics,
} from "../services/customerService.js";

/**
 * @desc    Get all customers with filtering, search, sorting, and pagination
 * @route   GET /api/customers
 * @access  Admin
 */
export const getCustomers = asyncHandler(async (req, res) => {
  const result = await getCustomersList(req.query);

  return res.status(200).json({
    success: true,
    data: result.customers,
    total: result.total,
    tierCounts: result.tierCounts,
    pagination: result.pagination,
  });
});

/**
 * @desc    Get single customer by ID
 * @route   GET /api/customers/:id
 * @access  Admin / Authenticated Customer
 */
export const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await fetchCustomerById(req.params.id);

  return res.status(200).json({
    success: true,
    data: customer,
  });
});

/**
 * @desc    Create a new customer account
 * @route   POST /api/customers
 * @access  Admin
 */
export const createCustomer = asyncHandler(async (req, res) => {
  const newCustomer = await createCustomerAccount(req.body);

  return res.status(201).json({
    success: true,
    message: "Customer account created successfully",
    data: newCustomer,
  });
});

/**
 * @desc    Update customer details
 * @route   PUT /api/customers/:id
 * @access  Admin / Authenticated Customer
 */
export const updateCustomer = asyncHandler(async (req, res) => {
  const updatedCustomer = await updateCustomerDetails(req.params.id, req.body);

  return res.status(200).json({
    success: true,
    message: "Customer updated successfully",
    data: updatedCustomer,
  });
});

/**
 * @desc    Delete a customer account
 * @route   DELETE /api/customers/:id
 * @access  Admin
 */
export const deleteCustomer = asyncHandler(async (req, res) => {
  await removeCustomerAccount(req.params.id);

  return res.status(200).json({
    success: true,
    message: "Customer account deleted successfully",
  });
});

/**
 * @desc    Get customer directory KPI metrics
 * @route   GET /api/customers/stats
 * @access  Admin
 */
export const getCustomerStats = asyncHandler(async (req, res) => {
  const stats = await getCustomerStatsMetrics();

  return res.status(200).json({
    success: true,
    data: stats,
  });
});

