# NexusOps Admin (`nexusops-admin`) — Complete Project Documentation

> **Project**: NexusOps Admin — Full-Stack Luxury E-Commerce Operations & Storefront Administration Platform  
> **Architecture**: MERN Stack (MongoDB, Express.js v4, React 19, Node.js ES Modules, Tailwind CSS v4, Vite 8) + BullMQ/Redis + Google AI  
> **Purpose**: Single-source technical documentation, architecture reference, API guide, and live feature audit.

---

## 1. Executive Summary & Technical Highlights

**NexusOps Admin** is a full-stack e-commerce administration console built to manage products, collections, orders, customers, media assets, daily/monthly/yearly analytics, and multi-currency store settings.

* **Clean-MERN Architecture**: Thin Express controllers (`asyncHandler`), dedicated business-logic services (`backend/src/services/`), centralized error middleware (`errorHandler.js`), and decoupled React custom hooks (`frontend/src/hooks/`).
* **Dedicated Analytics Engine**: Pre-aggregated UTC `DailyAnalytics` snapshots (`analyticsWorker.js`) paired with live MongoDB aggregations for `Dashboard.jsx` (minimal Shopify-style overview) and `Analytics.jsx` (period switchers, `@tanstack/react-charts`, conversion funnel, regional demand).
* **Background AI Embeddings Pipeline**: BullMQ + Redis queue (`embeddingQueue.js`, `enqueueEmbedding.js`) and worker (`embeddingWorker.js`) generating 768-dimensional vectors via Google AI (`gemini-embedding-2`) into a polymorphic `Embeddings` collection (`Product | Collection | Order`).
* **Resilient Cloudinary Media Pipeline**: Multi-file image uploads (up to 10 files / 5MB each) using Multer + Cloudinary CDN, drag-and-drop `@dnd-kit/react` image reordering, automated temporary disk cleanup via `try...finally`, and bidirectional CDN + MongoDB deletion.
* **Customers & Staff Separation**: Dedicated Customer directory (`customerModel.js`, `Customers.jsx`, `AddCustomer.jsx`) separate from dashboard staff accounts (`userModels.js` in `staff_users`).

---

## 2. Technology Stack & Tooling

| Layer | Technologies & Libraries | Purpose |
| :--- | :--- | :--- |
| **Frontend Core** | React `19.2.7`, React Router DOM `7.18.1`, Vite `8.1.1` | SPA routing (`/login`, `/admin/*`), custom hooks, `/api` dev proxy |
| **Styling & Design** | Tailwind CSS `v4.3.3` (`@tailwindcss/vite`), Material Symbols Outlined | Tokenized design system (`Inter`, `Geist Mono` / `JetBrains Mono`, `tnum`) |
| **Charts & Interactions** | `@tanstack/charts` / `@tanstack/react-charts` (`1.5.0`), `@dnd-kit/react` (`0.5.1`), PropTypes `15.8.1` | Analytics charts, drag-and-drop media reordering, prop validation |
| **HTTP Client** | Axios `1.18.1` | Centralized `/api` client (10s standard / 120s upload timeout) |
| **Backend Core** | Node.js (native ESM), Express `4.21.0`, `bcryptjs` `3.0.3`, Morgan `1.10.0`, CORS `2.8.4` | REST API server, password hashing, logging, error middleware |
| **Database** | MongoDB with Mongoose `7.7.0` | Schema modeling, text indexes, aggregation pipelines |
| **Queues & AI** | BullMQ `6.7.12`, IORedis `6.1.1`, `@google/genai` `3.6.1` | Background embedding generation queue & worker |
| **Media Storage** | Multer `1.4.4`, Cloudinary `2.10.0` | Disk buffering, MIME/size checks, CDN upload & delete |
| **Testing & Linting** | Native `node:test`, Oxlint `1.71.0` | Unit/route tests and zero-warning static analysis |

---

## 3. Architecture & Directory Structure

```
nexusops-admin/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── cloudinary.js         # Cloudinary SDK credentials
│   │   │   ├── env.js                # Environment variable loader (.env)
│   │   │   ├── googleAi.js           # GoogleGenAI client
│   │   │   ├── mongoose.js           # MongoDB connection handler
│   │   │   └── redis.js              # IORedis connection (maxRetriesPerRequest: null)
│   │   ├── middleware/
│   │   │   ├── errorHandler.js       # 404, CastError, ValidationError & 11000 handler
│   │   │   └── upload.js             # Multer image/* filter & 5MB limit
│   │   ├── models/                   # 9 Mongoose Models
│   │   │   ├── productModel.js
│   │   │   ├── collectionModel.js
│   │   │   ├── orderModel.js
│   │   │   ├── customerModel.js      # Storefront customers (collection: users)
│   │   │   ├── userModels.js         # Staff accounts (collection: staff_users)
│   │   │   ├── imageModel.js
│   │   │   ├── dailyAnalyticsModel.js
│   │   │   ├── embeddingsModel.js
│   │   │   └── storeSettingsModel.js
│   │   ├── queue/
│   │   │   └── embeddingQueue.js     # BullMQ "embedding-generation" queue
│   │   ├── workers/
│   │   │   ├── analyticsWorker.js    # DailyAnalytics UTC rollup scheduler
│   │   │   └── embeddingWorker.js    # BullMQ embedding consumer
│   │   ├── services/                 # Business Logic & Aggregation Layer
│   │   │   ├── analyticsService.js
│   │   │   ├── collectionService.js
│   │   │   ├── customerService.js
│   │   │   ├── imageService.js
│   │   │   ├── orderService.js
│   │   │   ├── productService.js
│   │   │   ├── settingsService.js
│   │   │   └── userService.js
│   │   ├── controllers/              # Thin asyncHandler Controllers
│   │   │   ├── analyticsController.js
│   │   │   ├── collectionController.js
│   │   │   ├── customerController.js
│   │   │   ├── imageController.js
│   │   │   ├── orderController.js
│   │   │   ├── productController.js
│   │   │   └── settingsController.js
│   │   ├── routes/                   # Modular Express Routers mounted under /api
│   │   │   ├── index.js
│   │   │   ├── analytics.js
│   │   │   ├── collections.js
│   │   │   ├── customers.js          # Mounted at /api/customers & /api/users alias
│   │   │   ├── orders.js
│   │   │   ├── products.js
│   │   │   ├── settings.js
│   │   │   ├── upload.js
│   │   │   └── user.js               # Reserved (currently empty)
│   │   ├── utils/
│   │   │   ├── asyncHandler.js
│   │   │   ├── cloudinaryUpload.js
│   │   │   ├── enqueueEmbedding.js
│   │   │   ├── googleAi.js
│   │   │   ├── logger.js
│   │   │   └── sanitize.js
│   │   ├── app.js
│   │   └── server.js
│   └── tests/                        # Native node:test suites across models, routes, services & utils
├── frontend/
│   ├── src/
│   │   ├── api/                      # axios.js, analytics.js, collections.js, image.js, orders.js, products.js, settings.js, users.js
│   │   ├── hooks/                    # useCustomers.js, useDashboard.js, useImageLoader.js, useOrders.js, useProducts.js
│   │   ├── components/               # common/*, product/*, PageHeader, ListFilterToolbar, GalleryDialog, UploadDialog, ImagePreview, NexaOpsLogo
│   │   ├── pages/                    # Login, Dashboard, Inventory, AddProduct, Collection, AddCollection, Orders, CreateOrder, EditOrder, Customers, AddCustomer, MediaGallery, UploadImages, Analytics, Settings, About, Home
│   │   ├── constants/                # analytics, customers, dashboard, navigation, orders, settings
│   │   ├── utils/                    # customerForm.js, formatters.js + __tests__/ (23 tests)
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── DESIGN_SYSTEM.md
│   ├── tailwind.config.js
│   └── vite.config.js
├── .agents/skills/
└── README.md
```

---

## 4. Database Schemas (MongoDB / Mongoose)

1. **Product (`productModel.js`)**: `name`, `slug` (unique, lowercase), `description`, `price`, `comparePrice`, `category`, `brand`, `stock`, `images` (`ObjectId[]` → `Image`), `isFeatured`, `isActive`, `tags`, `createdBy`, `createdAt`, `updatedAt`.
2. **Collection (`collectionModel.js`)**: `name` (unique), `slug` (unique, auto-generated on `validate`), `description`, `parentCollection`, `image`, `thumbnail`, `products` (`ObjectId[]` → `Product`), `isActive`, `sortOrder`, `seoDescription`, `itemCount` virtual.
3. **Order (`orderModel.js`)**: `orderNumber` (`#VO-XXXX`), `customer`, `email`, `phone`, `product`, `items` (`orderItemSchema`), `subtotal`, `tax`, `shippingFee`, `discount`, `total`, `currency`, `status` (`Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`), `paymentMethod`, `paymentStatus`, `shippingAddress`, `trackingNumber`, `notes`.
4. **Customer (`customerModel.js`)**: Stored in `users` collection. `name`, `email` (unique), `password` (`select: false`), `avatar`, `phone`, `tier` (`VIP`, `Active`, `New`), `location`, `ordersCount`, `totalSpent`, `addresses`, `isActive`, `isEmailVerified`, `lastLogin`, `initials` virtual.
5. **User (`userModels.js`)**: Staff accounts stored in `staff_users` collection. `name`, `email` (unique), `password` (`select: false`, `pre('save')` `bcryptjs` salt 12, `comparePassword()`), `role` (`admin`, `editor`), `isActive`, `initials` virtual.
6. **Image (`imageModel.js`)**: `publicId`, `url`, `altText`, `isPrimary`, `_tempId`, `createdAt`.
7. **DailyAnalytics (`dailyAnalyticsModel.js`)**: `dateKey` (`YYYY-MM-DD`, unique), `date`, `currency`, `revenue`, `totalOrders`, `newCustomers`, `averageOrderValue`, `sales`, `lastAggregatedAt`.
8. **Embeddings (`embeddingsModel.js`)**: `entityType` (`Product | Collection | Order`), `entityId` (`refPath: "entityType"`), `embeddings` (validated non-empty `Number[]`), compound index `{ entityType: 1, entityId: 1 }`.
9. **StoreSettings (`storeSettingsModel.js`)**: Singleton (`STORE_CONFIG_PRIMARY`) via `StoreSettings.getSettings()` containing `storeProfile`, `commerce`, `payments`, `fulfillment`, and `securityAndAlerts`.

---

## 5. REST API Reference (`/api`)

- **Health**: `GET /health`, `GET /api`
- **Products (`/api/products`)**: `GET /` (`search`, `status`, `category`, `collection`, `sortBy`, `isActive`), `GET /:id`, `POST /` (create or upsert via `id`/`_id` + enqueue embedding), `PUT /:id` (+ enqueue embedding on semantic changes), `DELETE /:id` (pulls from `Collection` & deletes `Embeddings`).
- **Collections (`/api/collections`)**: `GET /` (`search`, `status`, `sortBy`, `isActive`), `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`.
- **Orders (`/api/orders`)**: `GET /stats`, `GET /` (`status`, `search`, `sortBy`, `page`, `limit` + `statusCounts` & `pagination`), `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id`.
- **Customers (`/api/customers` & `/api/users`)**: `GET /stats`, `GET /` (`search`, `tier`, `sortBy`, `page`, `limit` + `tierCounts` & `pagination`), `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`.
- **Analytics (`/api/analytics`)**: `GET /?range=7D|30D|90D|12M|today`, `GET /details?period=today|this_month|this_year`, `POST /rollup`.
- **Media Uploads (`/api/upload`)**: `GET /?limit=N`, `POST /` (up to 10 images / 5MB each), `DELETE /:id` (Cloudinary + MongoDB).
- **Settings (`/api/settings`)**: `GET /` (masked secrets + `summaryCards` + `transitNodes`), `PUT / PATCH /`, `GET /payment`, `PUT /payment`, `POST /reset`.

---

## 6. Feature Status: Completed vs. Pending

### ✅ Completed
- Clean-MERN backend & frontend refactor (`services/`, `hooks/`, `api/`, `errorHandler.js`, `sanitize.js`).
- Products CRUD, Collections CRUD, Orders CRUD + Pagination + `EditOrder.jsx`, Customers Directory + `AddCustomer.jsx`, Cloudinary Media Gallery, 5-Tab Store Settings.
- Dedicated `Analytics` backend (`DailyAnalytics`, `analyticsWorker.js`, `/api/analytics`) and frontend (`Analytics.jsx` + minimal `Dashboard.jsx`).
- Frontend `Login.jsx` page and `/admin/*` routing layout (`App.jsx`).
- Frontend tests (`23/23` passing via `node --test`) and Oxlint (`0` warnings, `0` errors).

### ⏳ Pending / Next Engineering Work
1. **Backend Auth Routes & Route Protection**: Wire `userModels.js` / `userService.js` to `/api/auth/login` (JWT / session) and protect `/admin` routes + mutating `/api/*` endpoints.
2. **Finish & Activate `embeddingWorker.js`**: Add `UnrecoverableError` import + `.lean()` / `JSON.stringify()` in `embeddingWorker.js`, add `{ unique: true }` to `embeddingsModel.js` index, and start `embeddingWorker` in `server.js` (or standalone process) + build semantic search endpoint.
3. **Auto Inventory & Customer Spend Sync on Order Creation**: Decrement `Product.stock` and increment `Customer.ordersCount` / `totalSpent` when orders are created or cancelled via API.
4. **Lock Down Production CORS & Clean Mongoose Options**: Configure explicit `CORS` origin allowlist in `app.js` and remove legacy `useNewUrlParser`/`useUnifiedTopology` options in `mongoose.js`.
5. **Code Splitting & Dead-Code Cleanup**: Lazy-load heavy frontend routes in `App.jsx` and remove unused legacy files (`Home.jsx`, `UploadImages.jsx`, `VaultOSLogo.jsx`).
