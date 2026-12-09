# NexaOps Admin Backend - AGENTS.md

## Project Overview

Node.js ES Modules + Express REST API backend for **NexaOps Admin** (`nexusops-admin`). Uses thin controllers (`controllers/`), dedicated business-logic services (`services/`), Mongoose schemas (`models/`), centralized error middleware (`errorHandler.js`), Cloudinary media uploads, and BullMQ/Redis + Google AI background workers.

### Tech Stack
- **Runtime**: Node.js (native ES Modules, `"type": "module"`)
- **Framework**: Express `4.21.0`
- **Database**: MongoDB with Mongoose `7.7.0`
- **File Storage**: Cloudinary `2.10.0` + Multer `1.4.4`
- **Queues & AI**: BullMQ `6.7.12`, IORedis `6.1.1`, `@google/genai` `3.6.1`
- **Security & Auth**: `bcryptjs` `3.0.3`, ReDoS regex escaping (`sanitize.js`), CORS
- **Testing & Dev**: `node --test`, `morgan`, `nodemon`

## Directory Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── cloudinary.js         # Cloudinary SDK credentials
│   │   ├── env.js                # Environment variable loader (.env)
│   │   ├── googleAi.js           # GoogleGenAI client
│   │   ├── mongoose.js           # MongoDB connection handler
│   │   └── redis.js              # IORedis connection for BullMQ
│   ├── controllers/              # Thin asyncHandler HTTP controllers
│   │   ├── analyticsController.js
│   │   ├── collectionController.js
│   │   ├── customerController.js
│   │   ├── imageController.js
│   │   ├── orderController.js
│   │   ├── productController.js
│   │   └── settingsController.js
│   ├── middleware/
│   │   ├── errorHandler.js       # 404 + CastError / ValidationError / 11000 handler
│   │   └── upload.js             # Multer disk storage, image/* filter & 5MB limit
│   ├── models/
│   │   ├── collectionModel.js
│   │   ├── customerModel.js      # Storefront customer accounts (collection: users)
│   │   ├── dailyAnalyticsModel.js
│   │   ├── embeddingsModel.js    # Polymorphic 768-d vectors (Product|Collection|Order)
│   │   ├── imageModel.js
│   │   ├── orderModel.js
│   │   ├── productModel.js
│   │   ├── storeSettingsModel.js # Singleton store config (STORE_CONFIG_PRIMARY)
│   │   └── userModels.js         # Staff accounts (collection: staff_users)
│   ├── queue/
│   │   └── embeddingQueue.js     # BullMQ "embedding-generation" queue
│   ├── routes/
│   │   ├── analytics.js          # /api/analytics
│   │   ├── collections.js        # /api/collections
│   │   ├── customers.js          # /api/customers (+ /api/users compatibility alias)
│   │   ├── index.js              # Router aggregator
│   │   ├── orders.js             # /api/orders
│   │   ├── products.js           # /api/products
│   │   ├── settings.js           # /api/settings
│   │   ├── upload.js             # /api/upload
│   │   └── user.js               # Reserved (currently empty)
│   ├── services/                 # Business logic, queries & aggregations
│   │   ├── analyticsService.js
│   │   ├── collectionService.js
│   │   ├── customerService.js
│   │   ├── imageService.js
│   │   ├── orderService.js
│   │   ├── productService.js
│   │   ├── settingsService.js
│   │   └── userService.js
│   ├── utils/
│   │   ├── asyncHandler.js       # Express async wrapper
│   │   ├── cloudinaryUpload.js   # Upload & destroy helpers
│   │   ├── enqueueEmbedding.js   # Timeout-safe BullMQ producer helper
│   │   ├── googleAi.js           # gemini-embedding-2 wrapper (768 dims)
│   │   ├── logger.js             # [INFO] / [WARN] / [ERROR] console wrapper
│   │   └── sanitize.js           # escapeRegex() ReDoS guard
│   ├── workers/
│   │   ├── analyticsWorker.js    # UTC DailyAnalytics rollup scheduler
│   │   └── embeddingWorker.js    # BullMQ embedding consumer
│   ├── app.js                    # Express middleware & routes
│   └── server.js                 # DB connect, analyticsWorker & HTTP listen
├── tests/                        # node --test unit & route suites
└── package.json
```

## Database Models Summary

- **Product (`src/models/productModel.js`)**: `name`, `slug` (unique, lowercase), `description`, `price`, `comparePrice`, `category`, `brand`, `stock`, `images` (`ObjectId[]` -> `Image`), `isFeatured`, `isActive`, `tags`, `createdBy`, `createdAt`, `updatedAt`.
- **Collection (`src/models/collectionModel.js`)**: `name` (unique), `slug` (unique, auto-generated from `name` in `pre('validate')` if omitted), `description`, `image`, `thumbnail`, `products` (`ObjectId[]` -> `Product`), `isActive`, `sortOrder`, `parentCollection`, `seoDescription`, `itemCount` virtual.
- **Order (`src/models/orderModel.js`)**: `orderNumber` (unique `#VO-XXXX`), `customer`, `email`, `phone`, `product`, `items` (`orderItemSchema`), `status` (`Pending|Processing|Shipped|Delivered|Cancelled`), `subtotal`, `tax`, `shippingFee`, `discount`, `total`, `currency`, `paymentMethod`, `paymentStatus`, `shippingAddress`, `trackingNumber`, `notes`.
- **Customer (`src/models/customerModel.js`)**: Storefront customers (`name`, `email`, `password`, `tier` [`VIP|Active|New`], `location`, `ordersCount`, `totalSpent`, `addresses`, `isActive`, `initials` virtual).
- **User (`src/models/userModels.js`)**: Staff accounts stored in `staff_users` (`role`: `admin|editor`, `pre('save')` bcryptjs hashing, `comparePassword()`).
- **Image (`src/models/imageModel.js`)**: `publicId`, `url`, `altText`, `isPrimary`, `_tempId`, `createdAt`.
- **DailyAnalytics (`src/models/dailyAnalyticsModel.js`)**: UTC `dateKey` (`YYYY-MM-DD`, unique), `revenue`, `totalOrders`, `newCustomers`, `averageOrderValue`, `sales`.
- **Embeddings (`src/models/embeddingsModel.js`)**: Polymorphic `entityType` (`Product|Collection|Order`), `entityId` (`refPath: "entityType"`), `embeddings` (non-empty finite `Number[]`).
- **StoreSettings (`src/models/storeSettingsModel.js`)**: Singleton (`STORE_CONFIG_PRIMARY`) via `StoreSettings.getSettings()` with `storeProfile`, `commerce`, `payments`, `fulfillment`, and `securityAndAlerts`.

## API Endpoints (`/api`)

- **Health**: `GET /health`, `GET /api`
- **Products (`/api/products`)**: `GET /` (filters: `search`, `status`, `category`, `collection`, `sortBy`, `isActive`), `POST /` (create or upsert via `id`/`_id`), `GET /:id`, `PUT /:id`, `DELETE /:id`
- **Collections (`/api/collections`)**: `GET /` (filters: `search`, `status`, `sortBy`, `isActive`), `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`
- **Orders (`/api/orders`)**: `GET /stats`, `GET /` (`status`, `search`, `sortBy`, `page`, `limit`), `POST /`, `GET /:id` (ObjectId or `#VO-XXXX`), `PUT /:id`, `PATCH /:id/status`, `DELETE /:id`
- **Customers (`/api/customers` & `/api/users`)**: `GET /stats`, `GET /` (`search`, `tier`, `sortBy`, `page`, `limit`), `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Analytics (`/api/analytics`)**: `GET /?range=7D|30D|90D|12M|today`, `GET /details?period=today|this_month|this_year`, `POST /rollup`
- **Upload (`/api/upload`)**: `GET /?limit=N`, `POST /` (`multipart/form-data`, field `images`, max 10 files / 5MB each), `DELETE /:id`
- **Settings (`/api/settings`)**: `GET /`, `PUT / PATCH /`, `GET /payment`, `PUT /payment`, `POST /reset`

## Environment Variables (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/ecommerce
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
GOOGLE_AI_API_KEY=your-google-ai-key
REDIS_URL=redis://127.0.0.1:6379
```

## Development & Test Commands

```bash
npm run dev    # Nodemon hot reload (src/server.js)
npm start      # Production start
npm test       # node --test tests/**/*.test.js
```

## Patterns & Conventions
- Wrap all route handlers in `asyncHandler` and throw errors with `error.statusCode` for `errorHandler.js`.
- Escape user search queries with `escapeRegex()` (`src/utils/sanitize.js`) before building `RegExp`s.
- Validate MongoDB ObjectIds (`mongoose.Types.ObjectId.isValid`) before querying.
- Always unlink local temporary files in `try/finally` after Cloudinary upload (`imageService.js`).
- Keep Redis/BullMQ enqueue calls non-blocking/fault-tolerant (`enqueueEmbedding.js`) so Redis outages don't break product CRUD.
