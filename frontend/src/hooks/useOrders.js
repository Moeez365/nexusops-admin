import { useState, useEffect, useCallback } from "react";
import { getOrders, getOrderStats, updateOrderStatus as apiUpdateOrderStatus } from "../api/orders";
import { getStoreSettings } from "../api/settings";
import { formatCurrency, formatDate } from "../utils";
import { ORDER_SUMMARY_CARDS } from "../constants/orders";

export const ORDER_STATUS_CHOICES = Object.freeze([
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
]);

const DEFAULT_PAGINATION = { total: 0, page: 1, limit: 20, pages: 1 };
const DEFAULT_STATUS_COUNTS = {
  All: 0,
  Pending: 0,
  Processing: 0,
  Shipped: 0,
  Delivered: 0,
  Cancelled: 0,
};
const PAGE_LIMIT = 20;
const SEARCH_DEBOUNCE_MS = 300;

const isCanceledRequest = (error) =>
  error?.name === "CanceledError" ||
  error?.name === "AbortError" ||
  error?.code === "ERR_CANCELED";

/**
 * Custom hook encapsulating order data fetching, server-side filtering/sorting/pagination,
 * and optimistic status updates.
 */
export function useOrders() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const [summaryCards, setSummaryCards] = useState(ORDER_SUMMARY_CARDS);
  const [defaultCurrency, setDefaultCurrency] = useState("USD");
  const [tabCounts, setTabCounts] = useState(DEFAULT_STATUS_COUNTS);
  const [pagination, setPagination] = useState(DEFAULT_PAGINATION);

  const [searchQuery, setSearchQueryState] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [statusTab, setStatusTabState] = useState("All");
  const [sortBy, setSortByState] = useState("newest");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [notification, setNotification] = useState(null);
  const [drawerOrder, setDrawerOrder] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch summary stats and store currency once on mount
  useEffect(() => {
    let ignore = false;
    async function loadMeta() {
      const [statsRes, settingsRes] = await Promise.allSettled([
        getOrderStats(),
        getStoreSettings(),
      ]);
      if (ignore) return;
      if (statsRes.status === "fulfilled" && statsRes.value?.data?.summaryCards) {
        setSummaryCards(statsRes.value.data.summaryCards);
      }
      if (
        settingsRes.status === "fulfilled" &&
        settingsRes.value?.data?.commerce?.defaultCurrency
      ) {
        setDefaultCurrency(settingsRes.value.data.commerce.defaultCurrency);
      }
    }
    loadMeta();
    return () => {
      ignore = true;
    };
  }, []);

  // Fetch paginated orders whenever filters, sort, or page change
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setErrorMessage(null);

    async function loadOrders() {
      try {
        const ordersRes = await getOrders(
          {
            status: statusTab === "All" ? undefined : statusTab,
            search: debouncedSearchQuery.trim() || undefined,
            sortBy,
            page,
            limit: PAGE_LIMIT,
          },
          controller.signal
        );

        if (Array.isArray(ordersRes?.data)) {
          const mappedOrders = ordersRes.data.map((order) => {
            const rawTotal = order.total;
            const numericTotal = typeof rawTotal === "number" ? rawTotal : 0;
            const formattedTotal =
              typeof rawTotal === "number"
                ? formatCurrency(rawTotal, order.currency || defaultCurrency)
                : rawTotal;

            const productName =
              order.product ||
              (order.items?.[0]?.name
                ? `${order.items[0].name}${order.items.length > 1 ? ` (+${order.items.length - 1} more)` : ""}`
                : "Bespoke Order");

            return {
              id: order.orderNumber || order.id || order._id,
              rawId: order._id || order.id,
              customer: order.customer || "Guest Client",
              email: order.email || "No email",
              product: productName,
              date: formatDate(order.createdAt),
              rawDate: order.createdAt,
              status: order.status || "Pending",
              total: formattedTotal,
              numericTotal,
            };
          });

          setOrders(mappedOrders);
        }

        if (ordersRes?.statusCounts) {
          setTabCounts({ ...DEFAULT_STATUS_COUNTS, ...ordersRes.statusCounts });
        }
        if (ordersRes?.pagination) {
          setPagination(ordersRes.pagination);
        } else {
          const fallbackTotal = Array.isArray(ordersRes?.data) ? ordersRes.data.length : 0;
          setPagination({ total: fallbackTotal, page, limit: PAGE_LIMIT, pages: 1 });
        }
      } catch (err) {
        if (isCanceledRequest(err)) return;
        const message = err?.response?.data?.message || err.message || "Failed to load orders";
        setErrorMessage(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadOrders();
    return () => controller.abort();
  }, [statusTab, debouncedSearchQuery, sortBy, page, defaultCurrency, reloadTick]);

  const setSearchQuery = useCallback((value) => {
    setSearchQueryState(value);
    setPage(1);
  }, []);

  const setStatusTab = useCallback((value) => {
    setStatusTabState(value);
    setPage(1);
  }, []);

  const setSortBy = useCallback((value) => {
    setSortByState(value);
    setPage(1);
  }, []);

  const reloadOrders = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  const updateOrderStatus = useCallback(
    async (order, newStatus) => {
      if (!order || order.status === newStatus) return;

      const previousStatus = order.status;
      const orderKey = order.id;

      // Optimistic update
      setOrders((prev) =>
        prev.map((item) => (item.id === orderKey ? { ...item, status: newStatus } : item))
      );
      setDrawerOrder((prev) =>
        prev?.id === orderKey ? { ...prev, status: newStatus } : prev
      );
      setUpdatingOrderId(orderKey);
      setNotification(null);

      try {
        const targetId = order.rawId || order.id;
        await apiUpdateOrderStatus(targetId, newStatus);

        setNotification({
          type: "success",
          message: `Order ${order.id} status changed to ${newStatus}`,
        });

        // Refresh stats and tab counts in background
        const statsRes = await getOrderStats().catch(() => null);
        if (statsRes?.data?.summaryCards) {
          setSummaryCards(statsRes.data.summaryCards);
        }
        setReloadTick((t) => t + 1);
      } catch (err) {
        // Rollback on error
        setOrders((prev) =>
          prev.map((item) => (item.id === orderKey ? { ...item, status: previousStatus } : item))
        );
        setDrawerOrder((prev) =>
          prev?.id === orderKey ? { ...prev, status: previousStatus } : prev
        );
        setNotification({
          type: "error",
          message:
            err?.response?.data?.message ||
            `Failed to update status for order ${order.id}`,
        });
      } finally {
        setUpdatingOrderId(null);
      }
    },
    []
  );

  const handleResetFilters = useCallback(() => {
    setStatusTabState("All");
    setSearchQueryState("");
    setDebouncedSearchQuery("");
    setSortByState("newest");
    setPage(1);
  }, []);

  return {
    orders,
    rawOrdersCount: tabCounts.All ?? pagination.total,
    pagination,
    page,
    setPage,
    isLoading,
    errorMessage,
    hasError: Boolean(errorMessage),
    summaryCards,
    searchQuery,
    setSearchQuery,
    statusTab,
    setStatusTab,
    sortBy,
    setSortBy,
    tabCounts,
    updatingOrderId,
    notification,
    setNotification,
    drawerOrder,
    setDrawerOrder,
    updateOrderStatus,
    handleResetFilters,
    reloadOrders,
  };
}

export default useOrders;
