import { useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Outlet,
  useLocation,
  Route,
  Routes,
} from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import About from "./pages/About";
import AddProduct from "./pages/AddProduct";
import Product from "./pages/Product";
import MediaGallery from "./pages/MediaGallery";
import Collection from "./pages/Collection";
import AddCollection from "./pages/AddCollection";
import Orders from "./pages/Orders";
import CreateOrder from "./pages/CreateOrder";
import EditOrder from "./pages/EditOrder";
import Settings from "./pages/Settings";
import Analytics from "./pages/Analytics";
import Customers from "./pages/Customers";
import AddCustomer from "./pages/AddCustomer";
import Login from "./pages/Login";
import AuthenticatedLayout from "./components/AuthenticatedLayout";
import AccountNavbar from "./components/AccountNavbar";
import ComingSoon from "./pages/ComingSoon";
import NexaOpsLogo from "./components/NexaOpsLogo";
import {
  NAV_ITEMS,
  NAV_GROUPS,
  DESKTOP_NAV_STORAGE_KEY,
  LEGACY_NAV_STORAGE_KEY,
} from "./constants/navigation";

function AppLayout({ account }) {
  const mobileNavRef = useRef(null);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(() => {
    try {
      const stored =
        localStorage.getItem(DESKTOP_NAV_STORAGE_KEY) ??
        localStorage.getItem(LEGACY_NAV_STORAGE_KEY);
      return stored === "true";
    } catch {
      return false;
    }
  });

  const toggleDesktopNav = () => {
    setIsDesktopCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(DESKTOP_NAV_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const openMobileNav = () => setIsMobileNavOpen(true);
    const toggleDesktop = () => toggleDesktopNav();

    window.addEventListener("open-mobile-navigation", openMobileNav);
    window.addEventListener("toggle-desktop-navigation", toggleDesktop);
    return () => {
      window.removeEventListener("open-mobile-navigation", openMobileNav);
      window.removeEventListener("toggle-desktop-navigation", toggleDesktop);
    };
  }, []);

  useEffect(() => {
    if (!isMobileNavOpen) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = mobileNavRef.current;
    panel.querySelector("a, button")?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsMobileNavOpen(false);
      if (event.key !== "Tab") return;
      const controls = panel.querySelectorAll("a, button");
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = (event) => {
      if (event.matches) setIsMobileNavOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    desktopQuery.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      desktopQuery.removeEventListener("change", closeOnDesktop);
      previousFocus?.focus();
    };
  }, [isMobileNavOpen]);

  const renderNavigation = (isCollapsed = false, onNavigate) =>
    NAV_GROUPS.map((group, groupIndex) => (
      <div
        key={group.label}
        role="group"
        aria-label={group.label}
        className={groupIndex ? "mt-3 border-t border-outline-variant/50 pt-3" : ""}
      >
        {groupIndex > 0 && (
          <p className={isCollapsed ? "sr-only" : "mb-1 px-3 text-xs font-medium text-on-surface-variant"}>
            {group.label}
          </p>
        )}
        <div className="space-y-0.5">
          {group.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/admin"}
              title={isCollapsed ? item.label : undefined}
              aria-label={item.label}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex min-h-10 shrink-0 items-center rounded-lg text-sm transition-colors ${
                  isCollapsed ? "mx-auto w-11 justify-center" : "gap-3 px-3"
                } ${
                  isActive
                    ? "bg-primary-container font-semibold text-primary"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                }`
              }
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
                {item.icon}
              </span>
              <span className={isCollapsed ? "sr-only" : "truncate"}>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    ));

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <div className="flex min-h-dvh flex-col md:flex-row">
        {isMobileNavOpen && (
          <div className="fixed inset-0 z-[60] md:hidden">
            <button
              className="mobile-nav-backdrop absolute inset-0 bg-inverse-surface/35 backdrop-blur-sm"
              type="button"
              aria-label="Close navigation"
              onClick={() => setIsMobileNavOpen(false)}
            />
            <aside ref={mobileNavRef} role="dialog" aria-modal="true" aria-label="Navigation" className="mobile-nav-panel absolute left-0 top-0 flex h-full w-80 max-w-[86vw] flex-col border-r border-outline-variant/40 bg-surface-container-lowest/95 px-4 py-5 shadow-[0_24px_70px_rgba(50,35,75,0.22)] backdrop-blur-2xl">
              <div className="mobile-nav-brand mb-3 shrink-0 border-b border-outline-variant/50 pb-4 flex items-center justify-between">
                <Link
                  to="/admin"
                  onClick={() => setIsMobileNavOpen(false)}
                  className="inline-flex items-center"
                >
                  <NexaOpsLogo size="md" />
                </Link>
                <button
                  className="rounded-full p-2 text-on-surface-variant transition-all hover:bg-primary/5 hover:text-primary active:scale-95"
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setIsMobileNavOpen(false)}
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">
                {renderNavigation(false, () => setIsMobileNavOpen(false))}
              </nav>

              <div className="mt-3 flex shrink-0 items-center justify-between border-t border-outline-variant/40 pt-4">
                <span className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant opacity-60">
                  NexaOps Admin v1.0.4
                </span>
                <span className="inline-flex items-center gap-1.5 font-label-mono text-[9px] uppercase tracking-widest text-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Secured
                </span>
              </div>
            </aside>
          </div>
        )}
        <div
          className={`hidden shrink-0 transition-[width] duration-300 ease-in-out md:block ${
            isDesktopCollapsed ? "w-20" : "w-72"
          }`}
        />
        <aside
          className={`fixed left-0 top-0 z-50 hidden h-dvh flex-col border-r border-outline-variant/40 bg-surface-container-lowest/90 py-4 backdrop-blur-2xl transition-[width,padding] duration-300 ease-in-out md:flex ${
            isDesktopCollapsed ? "w-20 px-2.5 items-center" : "w-72 px-4"
          }`}
        >
          {isDesktopCollapsed ? (
            <div className="mb-3 flex shrink-0 flex-col items-center gap-3 border-b border-outline-variant/50 pb-3">
              <Link
                to="/admin"
                title="NexaOps Admin"
                aria-label="NexaOps Admin dashboard"
                className="flex justify-center"
              >
                <NexaOpsLogo size="sm" showText={false} />
              </Link>
              <button
                type="button"
                onClick={toggleDesktopNav}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-outline-variant/40 text-on-surface-variant transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-95"
              >
                <span className="material-symbols-outlined text-[18px]">
                  menu
                </span>
              </button>
            </div>
          ) : (
            <div className="mb-3 flex shrink-0 flex-col border-b border-outline-variant/50 pb-4">
              <div className="flex items-center justify-between px-1">
                <Link to="/admin" className="inline-flex items-center">
                  <NexaOpsLogo size="lg" />
                </Link>
                <button
                  type="button"
                  onClick={toggleDesktopNav}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar (icons only)"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-outline-variant/40 text-on-surface-variant transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-95"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    menu_open
                  </span>
                </button>
              </div>
            </div>
          )}

          <nav aria-label="Main navigation" className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain p-1">
            {renderNavigation(isDesktopCollapsed)}
          </nav>

          <div
            className={`mt-3 shrink-0 border-t border-outline-variant/40 pt-3 ${
              isDesktopCollapsed
                ? "flex w-full items-center justify-center"
                : "flex w-full items-center justify-between"
            }`}
          >
            {isDesktopCollapsed ? (
              <span
                className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-primary/20"
                title="NexaOps Admin v1.0.4 · Secured"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              </span>
            ) : (
              <>
                <span className="font-label-mono text-[10px] uppercase tracking-widest text-on-surface-variant opacity-60">
                  NexaOps Admin v1.0.4
                </span>
                <span className="inline-flex items-center gap-1.5 font-label-mono text-[9px] uppercase tracking-widest text-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Secured
                </span>
              </>
            )}
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <AccountNavbar {...account} />
          <Outlet />
        </div>
      </div>
    </div>
  );
}

function LegacyProductRedirect() {
  const { pathname, search, hash } = useLocation();
  const productPath = pathname.replace(/^\/admin\/inventory(?=\/|$)/, "/admin/products");
  return <Navigate to={`${productPath}${search}${hash}`} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<AuthenticatedLayout>{(account) => <AppLayout account={account} />}</AuthenticatedLayout>}>
          <Route index element={<Dashboard />} />
          {NAV_ITEMS.filter((item) => item.comingSoon).map((item) => (
            <Route
              key={item.to}
              path={item.to.slice("/admin/".length)}
              element={<ComingSoon title={item.label} icon={item.icon} />}
            />
          ))}
          <Route path="analytics" element={<Analytics />} />
          <Route path="customers">
            <Route index element={<Customers />} />
            <Route path="add-customer" element={<AddCustomer />} />
          </Route>
          <Route path="about" element={<About />} />
          <Route path="orders">
            <Route index element={<Orders />} />
            <Route path="create-order" element={<CreateOrder />} />
            <Route path=":id/edit" element={<EditOrder />} />
          </Route>
          <Route path="settings" element={<Settings />} />
          <Route path="inventory/*" element={<LegacyProductRedirect />} />
          <Route path="products">
            <Route index element={<Product />} />
            <Route path="add-product" element={<AddProduct />} />
          </Route>
          <Route path="media-gallery" element={<MediaGallery />} />
          <Route path="collections">
            <Route index element={<Collection />} />
            <Route path="add-collection" element={<AddCollection />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
