/**
 * @file navigation.js
 * @description Centralized navigation item definitions for sidebar and mobile drawer.
 */

export const NAV_ITEMS = [
  { label: "Dashboard", to: "/admin", icon: "dashboard" },
  { label: "Products", to: "/admin/inventory", icon: "inventory_2" },
  { label: "Collections", to: "/admin/collections", icon: "collections_bookmark" },
  { label: "Media Gallery", to: "/admin/media-gallery", icon: "photo_library" },
  { label: "Orders", to: "/admin/orders", icon: "shopping_cart" },
  { label: "Customers", to: "/admin/customers", icon: "group" },
  { label: "Analytics", to: "/admin/analytics", icon: "insights" },
  { label: "Settings", to: "/admin/settings", icon: "settings" },
];

export const DESKTOP_NAV_STORAGE_KEY = "nexaops_desktop_nav_collapsed";
export const LEGACY_NAV_STORAGE_KEY = "vaultos_desktop_nav_collapsed";

