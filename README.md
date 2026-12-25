# SIBMS Frontend Documentation

## 1. Overview

The SIBMS frontend is a **Vue 3** single-page application that provides the web dashboard for staff. It talks to the backend REST API (`/api/v1/*`) using JWT authentication.

**Responsibilities:**

- User login / logout / session refresh
- Product, inventory, order, customer, appointment management
- Dashboard analytics and reports
- AI receptionist integration page (MCP tool reference)
- API key management (admin only)

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Framework | Vue 3 (Composition API, `<script setup>`) |
| Build tool | Vite |
| HTTP client | Axios (with request/response interceptors) |
| State | Reactive stores / Pinia (where used) |
| Routing | Vue Router |
| Styling | Tailwind / CSS modules |
| Auth | JWT in `localStorage` (access + refresh) |

---

## 3. Architecture

```mermaid
flowchart TB
    subgraph Browser["Browser (SPA)"]
        ROUTER["Vue Router"]
        VIEWS["Views / Pages"]
        STORES["Stores (auth, products, orders, ...)"]
        CLIENT["client.js<br/>Axios instance"]
    end

    subgraph Backend["Backend API"]
        API["Express REST API<br/>http://3.26.215.216:5000/api/v1"]
    end

    ROUTER --> VIEWS
    VIEWS --> STORES
    VIEWS --> CLIENT
    STORES --> CLIENT
    CLIENT -->|"Authorization: Bearer <access_token>"| API
```

---

## 4. Project Structure

```
src/
├── main.js                # App bootstrap, router, Pinia
├── App.vue                # Root component
├── client.js              # Axios instance + interceptors
├── router/
│   └── index.js           # Route definitions + guards
├── stores/
│   ├── auth.js            # Login state, token, user
│   ├── products.js        # Product list, filters
│   ├── orders.js          # Order list, detail
│   └── ...
├── views/
│   ├── LoginView.vue
│   ├── DashboardView.vue
│   ├── ProductsView.vue
│   ├── InventoryView.vue
│   ├── OrdersView.vue
│   ├── OrderDetailView.vue
│   ├── CustomersView.vue
│   ├── AppointmentsView.vue
│   ├── EmployeesView.vue
│   ├── ApiKeysView.vue
│   └── McpDocsView.vue
└── components/
    ├── Navbar.vue
    ├── Sidebar.vue
    ├── DataTable.vue
    ├── Modal.vue
    └── ...
```

---

## 5. Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant V as LoginView
    participant C as client.js (Axios)
    participant API as Backend

    U->>V: enter email + password
    V->>C: POST /auth/login
    C->>API: POST /api/v1/auth/login
    API-->>C: 200 {access_token, refresh_token, user}
    C->>C: localStorage.setItem('access_token', ...)
    C->>C: localStorage.setItem('refresh_token', ...)
    C-->>V: success
    V->>V: router.push('/dashboard')

    Note over C,API: Subsequent requests
    C->>API: GET /api/v1/products<br/>Authorization: Bearer <access_token>
    alt token expired
        API-->>C: 401 UNAUTHORIZED
        C->>API: POST /auth/refresh {refresh_token}
        API-->>C: 200 {access_token}
        C->>API: retry original request
    end
```

### `client.js` — Axios interceptors

```js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://3.26.215.216:5000/api/v1',
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, try refreshing the token once
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        const r = await axios.post(
          'http://3.26.215.216:5000/api/v1/auth/refresh',
          { refresh_token: refresh }
        );
        localStorage.setItem('access_token', r.data.data.access_token);
        original.headers.Authorization = `Bearer ${r.data.data.access_token}`;
        return api(original);
      }
    }
    return Promise.reject(err);
  }
);

export default api;
```

---

## 6. Routing

```mermaid
flowchart LR
    ROOT["/"] --> LOGIN["/login"]
    ROOT --> DASH["/dashboard<br/>requireAuth"]
    DASH --> PRODUCTS["/products"]
    DASH --> INVENTORY["/inventory"]
    DASH --> ORDERS["/orders"]
    ORDERS --> DETAIL["/orders/:id"]
    DASH --> CUSTOMERS["/customers"]
    DASH --> APPOINTS["/appointments"]
    DASH --> EMPLOYEES["/employees"]
    DASH --> APIKEYS["/api-keys<br/>admin only"]
    DASH --> MCPDOCS["/mcp-docs"]
```

**Route guard** — most routes require `localStorage.getItem('access_token')`. If absent → redirect to `/login`.

---

## 7. Main Views

### 7.1 Dashboard

| Section | Data source |
|---|---|
| Product count | `GET /dashboard` → `total_products` |
| Customer count | `total_customers` |
| Order count + pending | `total_orders`, `pending_orders` |
| Low-stock alerts | `low_stock_products` |
| Total revenue | `total_revenue` |
| Today's appointments | `today_appointments` |

### 7.2 Products

- List with pagination, search, category filter
- Create / edit / delete via modal
- POST `/products` (with `name`, `sku`, `price`, `initial_stock`, etc.)

### 7.3 Inventory

- Current stock per product
- Low-stock highlight (stock ≤ min_stock)
- Stock-in / stock-out forms → POST `/inventory/stock-in`, `/inventory/stock-out`

### 7.4 Orders

- Order list with filters (status, customer, date range)
- Order detail page with line items, **unit_price snapshot**, total
- Create order → POST `/orders`
- Update status → PATCH `/orders/:id/status`
- Cancel → DELETE `/orders/:id` (backend reverses stock)

### 7.5 Appointments

- List + calendar view
- Availability check → GET `/appointments/availability`
- Book → POST `/appointments`
- Reschedule / cancel buttons

### 7.6 API Keys (admin only)

- List keys (name, scopes, active, last_used_at)
- Create key → shows raw key **once** (copy to clipboard)
- Revoke key → DELETE `/api-keys/:id`

### 7.7 MCP Docs

- Fetches `GET /mcp` and renders the 13 tools, their `inputSchema`, descriptions, and examples
- Copy-paste curl snippets for each tool

---

## 8. Key API Interactions

| User action | HTTP call |
|---|---|
| Login | `POST /auth/login` |
| Load dashboard | `GET /dashboard` |
| List products | `GET /products?page=1&limit=20&search=...` |
| Create product | `POST /products` |
| Stock-in | `POST /inventory/stock-in` |
| Create order | `POST /orders` |
| Order detail | `GET /orders/:id` |
| Update order status | `PATCH /orders/:id/status` |
| Book appointment | `POST /appointments` |
| Create API key | `POST /api-keys` |
| Fetch MCP docs | `GET /mcp` (public, no auth) |

---

## 9. Error Handling

- **401** → attempt refresh → if refresh fails, redirect to `/login`
- **403** → show "Permission denied" toast
- **404** → show "Not found"
- **422** → show validation error details from `error.details.fieldErrors`
- **500** → show generic "Server error" toast, log the response

Response shape from backend:

```json
// success
{ "success": true, "message": "...", "data": { ... } }

// error
{ "success": false, "message": "...", "error": { "code": "...", "details": ... } }
```

---

## 10. Testing the Frontend

| Test | How |
|---|---|
| Login | Valid credentials → dashboard loads; invalid → error toast |
| Token refresh | Wait > 1 hour (or manually clear access_token) → next request triggers refresh |
| Create product | Form → new product appears in list; verify via `curl /products` |
| Create order | Form → order appears; product stock decreased; order detail shows price snapshot |
| Cancel order | Status → cancelled; product stock restored |
| Book appointment | Slot saved; double-booking same slot → 409 error toast |
| API key create | Raw key shown once; reload page → key no longer visible |
| MCP docs page | Fetches `GET /mcp`; renders 13 tools with inputSchema |

---

## 11. Screenshots

| # | View | What it shows |
|---|---|---|
| 1 | Dashboard | Product/order/customer counts, low-stock alerts, revenue |
| 2 | Products list | Catalogue with search, price, stock status |
| 3 | Inventory view | Current stock, low-stock highlights, stock-in form |
| 4 | Order detail | Line items, price snapshot, stock deduction |
| 5 | Appointments | Calendar / list with booked slots |
| 6 | MCP docs page | 13 tools with descriptions and inputSchema |
| 7 | API keys page | Scoped keys, active status, last_used_at |
| 8 | Login page | Auth form |
| 9 | Create product modal | Form fields |
| 10 | Error toast | 409 DOUBLE_BOOKING or 422 validation error |

---

## 12. Environment Variables (build time)

If using Vite, `vite.config.js` or `.env`:

```
VITE_API_BASE_URL=http://3.26.215.216:5000/api/v1
```

Referenced in `client.js` as `import.meta.env.VITE_API_BASE_URL`.

---

## 13. Build & Deploy

```bash
npm install
npm run dev       # local dev at http://localhost:5173
npm run build     # production bundle in dist/
npm run preview   # preview production build
```

Deploy `dist/` to any static host (Vercel, Netlify, Nginx). Point `VITE_API_BASE_URL` to your deployed backend URL.
