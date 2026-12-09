# nexusops-admin (NexaOps Admin) Frontend - AGENTS.md

## Project Overview

**nexusops-admin** (NexaOps Admin) is a luxury commerce admin console built with React 19 + Vite 8 + Tailwind CSS v4. It provides full-stack CRUD and operational dashboards for products, collections, orders, customers, media assets, analytics, and store settings.

### Tech Stack
- **Framework**: React `19.2.7` with React Router DOM `7.18.1`
- **Build Tool**: Vite `8.1.1`
- **Styling**: Tailwind CSS `v4.3.3` (`@tailwindcss/vite`) with NexaOps design tokens (`tailwind.config.js`, `src/index.css`)
- **Charts & DnD**: `@tanstack/charts` / `@tanstack/react-charts` (`1.5.0`), `@dnd-kit/react` (`0.5.1`)
- **Linting & Testing**: Oxlint `1.71.0` (`0` warnings/errors), native `node --test`
- **Icons**: Google Material Symbols Outlined (`.icons-loaded` FOIT guard)
- **API Client**: Axios `1.18.1` (`/api` baseURL)

## Directory Structure

```
frontend/
├── src/
│   ├── api/                        # Axios API modules
│   │   ├── axios.js                # Base /api client (10s timeout)
│   │   ├── analytics.js            # /analytics & /analytics/details
│   │   ├── collections.js          # Collection CRUD
│   │   ├── image.js                # Media upload, list & delete
│   │   ├── orders.js               # Orders CRUD, stats & status updates
│   │   ├── products.js             # Product CRUD
│   │   ├── settings.js             # Store settings & payment config
│   │   └── users.js                # Customer endpoints (/users alias)
│   ├── components/                 # Reusable UI components
│   │   ├── common/                 # StatusBadge, ConfirmModal, ShimmerImage
│   │   ├── product/                # ProductImagesManager
│   │   ├── GalleryDialog.jsx       # Asset selector modal
│   │   ├── ImagePreview.jsx        # Lightbox preview modal
│   │   ├── ListFilterToolbar.jsx   # Search, tabs & ToolbarSelect controls
│   │   ├── NexaOpsLogo.jsx         # Brand mark & responsive wordmark
│   │   ├── PageHeader.jsx          # Sticky header with action CTAs & nav trigger
│   │   ├── UploadDialog.jsx        # Drag-and-drop upload modal
│   │   └── VaultOSLogo.jsx         # Re-export of NexaOpsLogo
│   ├── constants/                  # Navigation, statuses, & UI constants
│   │   ├── analytics.js
│   │   ├── customers.js
│   │   ├── dashboard.js
│   │   ├── index.js
│   │   ├── navigation.js           # Sidebar NAV_ITEMS (/admin/*)
│   │   ├── orders.js
│   │   └── settings.js
│   ├── hooks/                      # Data fetching & state orchestration hooks
│   │   ├── index.js
│   │   ├── useCustomers.js         # Debounced search, tier tabs, pagination & delete
│   │   ├── useDashboard.js         # Overview KPIs & recent orders
│   │   ├── useImageLoader.js       # Image load status tracker
│   │   ├── useOrders.js            # Paginated orders, filters & optimistic status
│   │   └── useProducts.js          # Product catalog filtering & tab counts
│   ├── pages/
│   │   ├── About.jsx               # /admin/about
│   │   ├── AddCollection.jsx       # /admin/collections/add-collection
│   │   ├── AddCustomer.jsx         # /admin/customers/add-customer
│   │   ├── AddProduct.jsx          # /admin/inventory/add-product
│   │   ├── Analytics.jsx           # /admin/analytics
│   │   ├── Collection.jsx          # /admin/collections
│   │   ├── CreateOrder.jsx         # /admin/orders/create-order
│   │   ├── Customers.jsx           # /admin/customers
│   │   ├── Dashboard.jsx           # /admin (minimal stat overview & recent orders)
│   │   ├── EditOrder.jsx           # /admin/orders/:id/edit
│   │   ├── Home.jsx                # Legacy starter page (unmounted)
│   │   ├── Inventory.jsx           # /admin/inventory (sidebar label: Products)
│   │   ├── Login.jsx               # /login
│   │   ├── MediaGallery.jsx        # /admin/media-gallery
│   │   ├── Orders.jsx              # /admin/orders
│   │   ├── Settings.jsx            # /admin/settings (5 tabs)
│   │   └── UploadImages.jsx        # Standalone uploader (unmounted)
│   ├── utils/
│   │   ├── customerForm.js
│   │   ├── formatters.js           # formatCurrency, formatNumber, formatDate, slugify
│   │   ├── index.js
│   │   └── __tests__/              # node --test suites
│   ├── App.jsx                     # Router (/ -> /admin, /login, /admin/*)
│   ├── main.jsx
│   └── index.css
├── DESIGN_SYSTEM.md                # Visual tokens, component & layout spec
├── package.json
├── tailwind.config.js
├── vite.config.js
└── .oxlintrc.json
```

## Navigation Structure (`src/constants/navigation.js`)

```
/login                              -> Login
/admin                              -> Dashboard
/admin/inventory                    -> Products (Inventory.jsx)
  └── /admin/inventory/add-product  -> AddProduct
/admin/collections                  -> Collections (Collection.jsx)
  └── /admin/collections/add-collection -> AddCollection
/admin/media-gallery                -> Media Gallery
/admin/orders                       -> Orders
  ├── /admin/orders/create-order    -> CreateOrder
  └── /admin/orders/:id/edit        -> EditOrder
/admin/customers                    -> Customers
  └── /admin/customers/add-customer -> AddCustomer
/admin/analytics                    -> Analytics
/admin/settings                     -> Settings
```

## Development Commands

```bash
npm run dev      # Vite dev server (http://localhost:5173)
npm run lint     # Oxlint (must pass with 0 warnings & 0 errors)
npm test         # node --test src/**/__tests__/*.test.js
npm run build    # Production build
npm run preview  # Preview production build
```

## Best Practices
1. Always reference `DESIGN_SYSTEM.md` before building new pages or components.
2. Strictly use Tailwind design tokens (`bg-background`, `bg-surface-container/70`, `text-on-surface`, `bg-primary`, `border-outline-variant`) — never hardcode raw hex colors.
3. Export only React components from `.jsx` files (`react/only-export-components`).
4. Route all HTTP calls through `src/api/*.js` and use `AbortController` signals inside hooks/effects.
