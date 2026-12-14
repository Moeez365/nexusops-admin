/**
 * @file navigation.js
 * @description Centralized navigation item definitions for sidebar and mobile drawer.
 */

export const NAV_ITEMS = [
  { label: "Dashboard", to: "/admin", icon: "dashboard" },
  { label: "Orders", to: "/admin/orders", icon: "shopping_cart" },
  { label: "Products", to: "/admin/products", icon: "inventory_2" },
  { label: "Collections", to: "/admin/collections", icon: "collections_bookmark" },
  { label: "Inventory", to: "/admin/stock", icon: "inventory", comingSoon: true },
  { label: "Customers", to: "/admin/customers", icon: "group" },
  { label: "Analytics", to: "/admin/analytics", icon: "insights" },
  { label: "Discounts", to: "/admin/discounts", icon: "sell", comingSoon: true },
  { label: "Marketing", to: "/admin/marketing", icon: "campaign", comingSoon: true },
  { label: "Reviews", to: "/admin/reviews", icon: "star", comingSoon: true },
  { label: "AI Assistant", to: "/admin/ai-assistant", icon: "auto_awesome", comingSoon: true },
  { label: "Media Gallery", to: "/admin/media-gallery", icon: "photo_library" },
  { label: "Staff & Permissions", to: "/admin/staff-permissions", icon: "admin_panel_settings", section: "Administration", comingSoon: true },
  { label: "Activity Logs", to: "/admin/activity-logs", icon: "history", section: "Administration", comingSoon: true },
  { label: "Notifications", to: "/admin/notifications", icon: "notifications", section: "Administration", comingSoon: true },
  { label: "Settings", to: "/admin/settings", icon: "settings", section: "Administration" },
];

export const NAV_GROUPS = [
  { label: "Store management", items: NAV_ITEMS.filter((item) => !item.section) },
  { label: "Administration", items: NAV_ITEMS.filter((item) => item.section === "Administration") },
];

export const DESKTOP_NAV_STORAGE_KEY = "nexaops_desktop_nav_collapsed";
export const LEGACY_NAV_STORAGE_KEY = "vaultos_desktop_nav_collapsed";

