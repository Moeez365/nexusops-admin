import { useState, useEffect, useCallback } from "react";
import { getAnalyticsData } from "../api/analytics";

export function useDashboard(initialRange = "7 days") {
  const [activeRange, setActiveRange] = useState(initialRange);
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const reloadDashboard = useCallback(() => setRefreshCount((count) => count + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadDashboard() {
      setIsLoading(true);
      setErrorMessage(null);
      setAnalytics(null);
      try {
        const response = await getAnalyticsData({ range: activeRange }, { signal: controller.signal });
        if (!controller.signal.aborted) setAnalytics(response?.data ?? null);
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorMessage(error?.response?.data?.message || error.message || "Failed to load dashboard data");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    loadDashboard();
    return () => controller.abort();
  }, [activeRange, refreshCount]);

  return {
    activeRange,
    setActiveRange,
    analytics,
    isLoading,
    errorMessage,
    hasError: Boolean(errorMessage),
    reloadDashboard,
  };
}

export default useDashboard;
