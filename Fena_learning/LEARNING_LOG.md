# 📚 Fena Learning Log — Commands, Packages & Tools

This file tracks every command run, library installed, and file created step-by-step with a short explanation of its purpose.

---

## 🚀 Step 1: Project Root Setup (`Fenaria/`)

### 1. Root Orchestrator & Multi-Package Architecture
- **Files Created**: `package.json`
- **Command Executed**:
  ```bash
  npm install
  ```
- **Installed Packages**:
  - `concurrently` (v9.1.2)
    - **Use**: Runs multiple commands in parallel inside a single terminal with color-coded log streams.
- **Why 3 `package.json` and 3 `node_modules` folders?**
  - **Root (`package.json`)**: Acts as the project orchestrator/remote control. Its `node_modules` contains only developer orchestration tools like `concurrently`.
  - **`backend/package.json`**: Strictly defines server-side libraries (`express`, `mongoose`, `bcryptjs`, `jsonwebtoken`). Its dependencies never leak into the frontend.
  - **`frontend/package.json`**: Strictly defines client-side UI libraries (`react`, `react-router-dom`, `vite`). The Node server never bundles these.
  - **Decoupling Benefit**: Prevents dependency bloat, secures database credentials, and allows Render to host the backend as a Web Service and the frontend as a zero-cost Static Site.
- **Execution Lifecycle**:
  - `npm install` (in root): Installs `concurrently` to root `node_modules`.
  - `npm run dev` (in root): Reads root `package.json` scripts and triggers `concurrently "npm run dev --prefix backend" "npm run dev --prefix frontend"`, launching both Express (port 5000) and Vite (port 5173) in one single terminal.
  - `npm run backend`: Runs only the backend API server.
  - `npm run frontend`: Runs only the React frontend server.

---

## 🛠️ Step 2: Backend Setup (`backend/`)

### 1. Backend Dependencies Installation
- **Files Created**: `backend/package.json`, `backend/.env`, `backend/.env.example`
- **Command Executed**:
  ```bash
  cd backend
  npm install
  ```
- **Installed Packages & Purpose**:
  - `express` (v4.21.2)
    - **Use**: Core Node.js web framework to create servers, routes, and REST API endpoints.
  - `mongoose` (v8.9.2)
    - **Use**: Connects Node.js to MongoDB Atlas, enforces schemas (like `User`), and executes database queries.
  - `dotenv` (v16.4.7)
    - **Use**: Loads sensitive configuration (database URI, JWT secret, ports) from `.env` into `process.env`.
  - `cors` (v2.8.5)
    - **Use**: Cross-Origin Resource Sharing middleware that allows the frontend (`http://localhost:5173`) to call the backend (`http://localhost:5000`).
  - `bcryptjs` (v2.4.3)
    - **Use**: Hashes user passwords with random salt rounds so raw passwords are never saved in the database.
  - `jsonwebtoken` (v9.0.2)
    - **Use**: Generates signed JWT tokens upon login/signup and validates them in protected routes.

### 2. Backend Files Created
- `config/db.js`: Mongoose database connection script.
- `models/User.js`: MongoDB Customer Schema with pre-save password hashing and `comparePassword` method.
- `middleware/authMiddleware.js`: Extracts and verifies Bearer JWT token from HTTP headers.
- `controllers/authController.js`: Customer registration, login, logout, and `/me` profile logic.
- `routes/authRoutes.js`: Maps endpoints (`/register`, `/login`, `/logout`, `/me`) to controller functions.
- `server.js`: Express app initialization, CORS, JSON parsing, health check route (`/api/health`).

### 3. Cloud Database Configuration (MongoDB Atlas)
- **Configured Variable**: `MONGO_URI` in `backend/.env`
- **Cluster**: Free M0 Sandbox on AWS (Mumbai `ap-south-1`)
- **Connection Test**: Verified connection via Mongoose with TLS/SSL.
- **Use**: Stores all application data in the cloud so both your local PC and Render production can read/write data seamlessly for free.

---

## ⚛️ Step 3: Frontend Setup (`frontend/`)

### 1. Vite + React Project Scaffolding
- **Command Executed**:
  ```bash
  npx -y create-vite@latest frontend --template react --no-immediate --no-interactive
  ```
- **Purpose**: Creates a modern React 18 single-page application powered by Vite for instant hot-module-replacement (HMR) and fast production builds.

### 2. Frontend Dependencies Installation
- **Command Executed**:
  ```bash
  cd frontend
  npm install
  npm install react-router-dom axios lucide-react
  ```
- **Installed Packages & Purpose**:
  - `react-router-dom` (v7.x)
    - **Use**: Handles client-side navigation between pages (e.g., `/login`, `/register`, `/`) without reloading the browser.
  - `axios` (v1.x)
    - **Use**: Makes HTTP requests to the backend API (`GET`, `POST`, `PUT`, `DELETE`).
  - `lucide-react` (v0.x)
    - **Use**: Lightweight, beautiful icon set (Mail, Lock, Eye, EyeOff, Sparkles, MapPin, etc.).

### 3. Frontend Files Created
- `src/api/axiosClient.js`: Configured Axios instance with baseURL and automatic Bearer token interceptor.
- `src/context/AuthContext.jsx`: React Context managing user authentication state, token storage in `localStorage`, login, register, and logout.
- `src/index.css`: Complete art studio design system with dark luxury theme, custom variables, glassmorphism, and responsive inputs.
- `src/pages/customer/Login.jsx`: Customer sign-in page with ambient glow, password visibility toggle, and error alerts.
- `src/pages/customer/Register.jsx`: Customer registration page with password confirmation and optional shipping fields.
- `src/App.jsx`: Main routing setup wrapping all routes inside `AuthProvider` and `BrowserRouter`.

---

## 🔧 Step 4: MongoDB Connection & Error Handling Resilience

### 1. Issue Diagnosed
- **Error**: `MongooseError: Operation 'users.findOne()' buffering timed out after 10000ms` & `Could not connect to any servers in your MongoDB Atlas cluster`.
- **Root Cause**: MongoDB Atlas Network Access did not include the current local IP address, causing Atlas to reject connection handshakes. Meanwhile, Mongoose's default 10-second query buffering obscured the root cause with a generic 500 error.

### 2. Code Enhancements Applied
- **Fast Fail in `backend/config/db.js`**:
  - Added `serverSelectionTimeoutMS: 5000` to fail fast within 5s instead of hanging for 30s.
  - Wrapped `dns.setServers` in error safety block to retain fallback DNS servers.
- **Accurate Error Propagation in `backend/controllers/authController.js`**:
  - Catches `MongooseError` and `MongoServerSelectionError` directly.
  - Returns clear HTTP 503 response explicitly directing the user to whitelist `0.0.0.0/0` in MongoDB Atlas Network Access.

---

## 🎨 Step 5: Frontend UI Harmonization & Typography Polish

### 1. Typography & Google Fonts Integration
- **Files Modified**: `frontend/index.html`, `frontend/src/index.css`
- **Purpose**: Integrated Google Font **`Inter`** (weights 300 to 700) with `-webkit-font-smoothing` and updated the default sans-serif font stack. This eliminates awkward fallback system fonts and ensures crisp, modern text rendering across Windows and mobile browsers.

### 2. Unified Landing & Authentication Pages (`App.jsx`, `Login.jsx`, `Register.jsx`)
- **Harmonized Design**: Applied the dark glassmorphic card container (`backdrop-filter: blur(16px)`), ambient blurred background (`/images/auth.png`), and luxury gradient buttons across Home, Sign In, and Sign Up pages.
- **Simplified Terminology**: Replaced creative phrasing with direct, standard terminology:
  - Header: *"Sign In"* and *"Sign Up"*
  - Subtitles: *"Sign in to your account"* and *"Sign up for a new account"*
  - Buttons: *"Sign In"* and *"Sign Up"*
  - Footer Links: *"Already have an account? Sign In"* and *"Don’t have an account? Sign Up"*
- **Dual Proper Action Buttons**: Home screen now features dedicated, full-prominence action buttons for both **Sign In** and **Sign Up** for guests, plus a streamlined user profile card with **Sign Out** for authenticated customers.

---

## 🏠 Step 6: Home Page (Art Gallery)

### 1. Flow
1. User signs in / signs up → `navigate('/')`.
2. `App.jsx` → `RequireAuth` checks `isAuthenticated`. Guest → redirect to `/login` (returns to `/` after sign in).
3. `Home.jsx` mounts → `axiosClient.get('/arts')` → token auto-attached as `Authorization: Bearer <token>`.
4. Backend: `server.js` → `/api/arts` → `artRoutes.js` → `verifyToken` (JWT check) → `artController.getArts` → `Art.find()` → `{ success, arts }`.
5. Frontend shuffles arts (Fisher-Yates) → **random order on every load**, same as old app → renders one `ArtCard` per art.
6. States: spinner while loading → error text if API fails → "No artworks yet." if empty.

### 2. Files Used
- **Frontend**
  - `index.html`: Bootstrap 5.3.3 CSS + JS, Bootstrap Icons, Caveat font (CDN, same as old EJS).
  - `src/App.jsx`: `/` route wrapped in `RequireAuth`.
  - `src/pages/customer/Home.jsx`: hero section, art grid, `ArtCard` (image carousel, Sold Out badge, price, rating).
  - `src/pages/customer/Home.css`: old `Art/user/public/css/style.css` + navbar styles.
  - `src/components/Navbar.jsx`, `src/components/Footer.jsx`: shared layout (reused by next pages).
  - `public/images/arts/`: sample art images.
- **Backend**
  - `models/Art.js`: Art schema (old MySQL `arts` + `art_images` → `images: [String]`).
  - `controllers/artController.js`: `getArts`.
  - `routes/artRoutes.js`: `GET /` protected by `verifyToken`.
  - `server.js`: mounts `/api/arts`.
  - `seedArts.js`: inserts 5 sample arts if collection empty → `npm run seed --prefix backend`. Temporary data source until the admin portal is ported (old app used MySQL, so nothing to migrate).

### 3. Theory (short)
- **Bootstrap `data-bs-*` in React**: Bootstrap JS listens on `document`, so carousel/dropdown/collapse work on React-rendered markup without extra code.
- **`NavLink`**: adds `active` class automatically for the current route (old app did it with manual JS).

### 4. Auth Fix: Sign Up → Sign In → Home
- **Flow**: Sign up → `POST /api/auth/register` returns **no token** → `Register.jsx` redirects to `/login` with a success banner → Sign in → token saved → `/`.
- **Route guard**: `RequireAuth` in `App.jsx` waits for `loading` (the `/auth/me` check in `AuthContext.jsx`) before deciding. No valid token → typing `/` in the URL redirects to `/login`.
- **Files**: `backend/controllers/authController.js` (`registerCustomer`), `frontend/src/context/AuthContext.jsx` (`register`), `frontend/src/pages/customer/Register.jsx`, `frontend/src/pages/customer/Login.jsx`, `frontend/src/App.jsx`.

### 5. Pending (comes with later pages)
- Add To Basket + cart badge → Cart module.
- Card click → Art Details page.
- Reviews section, support chat, review popup.

---

## 🛡️ Step 7: Admin Portal — Login, Layout & Dashboard

### 1. Flow
1. Create the admin once (no admin sign up page): `npm run seed:admin --prefix backend -- <email> <password> [name]` → `seedAdmin.js` saves a `User` with `role: 'admin'` (password hashed by the pre-save hook).
2. `/admin/login` → same `Login.jsx` as customers with `admin` prop → extra **Login as Admin / Artist** select, no Sign Up link.
3. `POST /api/auth/login` with `{ email, password, role }` → `loginCustomer` rejects if `user.role !== role` → a customer can't open the admin panel, and an admin can't sign in on the shop.
4. Token saved → redirect to `/admin/dashboard`.
5. `App.jsx` → `RequireAuth roles={['admin','artist']} loginPath="/admin/login"` → `AdminLayout` (top navbar + sidebar + footer) → `<Outlet />` renders the page.
6. `Dashboard.jsx` → `GET /api/admin/dashboard/stats` → `verifyToken` → `requireRole('admin')` → `adminController.getDashboardStats` → counts arts, out-of-stock arts, customers, customers online.

### 2. Files Used
- **Frontend**
  - `src/App.jsx`: `RequireAuth` now takes `roles` + `loginPath`; nested `/admin` routes. Unknown `/admin/*` → dashboard.
  - `src/pages/customer/Login.jsx`: `admin` prop (role select, title "Art Office").
  - `src/context/AuthContext.jsx`: `login(email, password, role)`.
  - `src/components/admin/AdminLayout.jsx`: navbar, sidebar (`MenuGroup` dropdowns, role-based menus like the old EJS), footer.
  - `src/pages/admin/Dashboard.jsx`: stat cards + Sync button.
  - `src/pages/admin/Admin.css`: old admin CSS, **blue `#1E3A5F` → black/grey `#212529`**, scoped under `.admin-page`.
- **Backend**
  - `controllers/authController.js`: role check in login.
  - `middleware/authMiddleware.js`: new `requireRole(...roles)`.
  - `controllers/adminController.js`, `routes/adminRoutes.js`: dashboard stats.
  - `server.js`: mounts `/api/admin`.
  - `seedAdmin.js` + `package.json` script `seed:admin`.

### 3. Theory (short)
- **Nested routes + `<Outlet />`**: the layout renders once; only the page inside `<Outlet />` changes when you click a sidebar link.
- **401 vs 403**: 401 = not logged in / bad token. 403 = logged in but wrong role.
- **Scoped CSS**: Vite bundles every CSS file globally, so admin styles are prefixed with `.admin-page` to avoid changing customer pages.

### 4. Pending
- Artist accounts + artist dashboard → Artist module.
- Dashboard stats for orders, custom requests, reviews, chart → with their modules.
- Sidebar badges (new orders/returns/reviews counts).

---

## 🧩 Step 8: Full Admin Portal (all modules)

### 1. Common Flow (every admin page)
`Sidebar link` → `App.jsx` nested route inside `/admin` (`RequireAuth roles={['admin','artist']}`) → page component → `axiosClient` call `/api/admin/<module>/...` (token auto-attached) → `server.js` mount → `routes/<module>Routes.js` (`verifyToken` + `requireRole(...)`) → `controllers/<module>Controller.js` → Mongoose model → JSON → page renders table/form.

### 2. Modules → Files
| Module | Frontend (`frontend/src/pages/admin/`) | Backend route → controller | API base |
|---|---|---|---|
| Dashboard | `Dashboard.jsx`, `Dashboard.css` | `adminRoutes.js` → `adminController.js` | `/api/admin/dashboard/stats?filter=` |
| Artists | `artist/AddArtist.jsx`, `EditArtist.jsx`, `ViewArtist.jsx` | `artistRoutes.js` → `artistController.js` | `/api/admin/artists` |
| Profile | `Profile.jsx` | `profileRoutes.js` → `profileController.js` | `/api/admin/profile` |
| Arts | `art/AddArt.jsx`, `EditArt.jsx`, `ViewArt.jsx` | `artAdminRoutes.js` → `artAdminController.js` | `/api/admin/arts` |
| Art Images | `artImage/AddArtImage.jsx`, `EditArtImage.jsx`, `ViewArtImage.jsx` | `artImageRoutes.js` → `artImageController.js` | `/api/admin/art-images` |
| Orders | `Orders.jsx` | `orderAdminRoutes.js` → `orderAdminController.js` | `/api/admin/orders` |
| Returns | `Returns.jsx` | `returnRoutes.js` → `returnController.js` | `/api/admin/returns` |
| Reviews | `Reviews.jsx` | `reviewAdminRoutes.js` → `reviewAdminController.js` | `/api/admin/reviews` |
| Custom Art | `CustomRequests.jsx` | `customRequestAdminRoutes.js` → `customRequestAdminController.js` | `/api/admin/custom-requests` |
| Notifications | `components/admin/NotificationBell.jsx` | `notificationRoutes.js` → `notificationController.js` | `/api/admin/notifications` |
| Attendance | `Attendance.jsx`, `components/admin/AttendanceBadge.jsx` | `attendanceRoutes.js` → `attendanceController.js` | `/api/admin/attendance` |
| Locations | `States.jsx`, `Cities.jsx` | `locationRoutes.js` → `locationController.js` (mounted inside `adminRoutes.js`) | `/api/admin/locations` |

- **Layout**: `components/admin/AdminLayout.jsx` → navbar (bell, artist attendance pill), sidebar with red "new" badges (polls every 30s `.../check-new` → `{ success, new_count }`), footer.
- **Models** (`backend/models/`): `User` (artists = `role: 'artist'` + gender/description/salary/join_date), `Art`, `ArtImage`, `Order` (items embedded), `Return`, `Review`, `CustomRequest`, `Notification`, `Attendance`, `Location` (State + City).
- **Helpers**: `backend/utils/imagekit.js` (upload/delete via ImageKit REST), `backend/utils/notify.js` (create notification), `frontend/src/utils/fileToDataUrl.js`.

### 3. Roles
- **Admin**: everything.
- **Artist**: Dashboard (own numbers), Attendance (check-in / break / leave), Custom Art (only requests assigned to them), Profile, notifications.
- Enforced on the **backend** (`requireRole` + "assigned to me" checks), the sidebar only hides links.

### 4. Theory (short)
- **Image upload without multer**: browser reads the file as a base64 data URL (`FileReader`) → JSON → backend sends it to ImageKit → saves `url` + `file_id` (needed to delete later). That is why `express.json({ limit: '25mb' })`.
- **Embedded vs referenced**: order items are embedded in the order (always read together); art images are a separate collection (managed on their own page, like old `art_images`).
- **Unique index for attendance**: `{ artist, date }` unique → two fast check-in clicks can't create two records.

### 5. Pending
- Emails (order delivered, custom art delivered) → needs `nodemailer`.
- Customer side of orders, returns, reviews, custom art → admin pages are empty until those are ported.

---

## 🛍️ Step 9: Full Customer Portal

### 1. Common Flow
`CustomerLayout.jsx` (Navbar + page `<Outlet />` + Footer + SupportChat + ReviewPrompt) wraps every signed-in customer page → page calls `axiosClient` `/api/<module>` → `routes/<module>Routes.js` (`verifyToken` + `requireRole('customer')`) → controller → model. Every query uses `req.user._id`, so a customer only ever sees their own data.

### 2. Shopping Flow (step by step)
1. **Home** → `GET /api/arts` (random order) → **Add To Basket** → `POST /api/cart` → `window` event `cart:changed` → Navbar badge refetches `GET /api/cart/count`.
2. **Art Details** `/art/:id` → `GET /api/arts/:id` (all images + approved reviews).
3. **Cart** `/cart` → change quantity / remove → `PUT`/`DELETE /api/cart/...`.
4. **Checkout** `/checkout` → states/cities from `GET /api/locations` (only states/cities the admin added and enabled) → `POST /api/checkout/process`:
   - price read from DB (client price ignored)
   - stock reduced with `Art.updateOne({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })` → can't oversell; rolls back if any item fails
   - Order created, cart cleared, admin notified → `/checkout/success`.
5. **My Orders** `/orders` → cancel (stock given back) / return (Delivered only, once) → admin sees it in Orders / Return Orders.
6. **Review**: delivered item → `ReviewPrompt` popup (polls `GET /api/reviews/pending`) → `POST /api/reviews` → admin approves → shows on Home "Voices of Our Arts" (`GET /api/reviews/approved`) and art rating updates.

### 3. Pages → Files
| Page | Frontend | Backend route → controller | API |
|---|---|---|---|
| Home | `pages/customer/Home.jsx`, `components/ReviewsSection.jsx` | `artRoutes.js` → `artController.js` | `/api/arts` |
| Art Details | `pages/customer/ArtDetails.jsx` | `artRoutes.js` → `artController.getArtById` | `/api/arts/:id` |
| Cart | `pages/customer/Cart.jsx` (also exports `ShopToast`) | `cartRoutes.js` → `cartController.js` (model `Cart.js`) | `/api/cart` |
| Checkout + Success | `Checkout.jsx`, `CheckoutSuccess.jsx` | `checkoutRoutes.js` → `checkoutController.js`; `locationPublicRoutes.js` | `/api/checkout`, `/api/locations` |
| My Orders | `pages/customer/Orders.jsx` | `orderRoutes.js` → `orderController.js` | `/api/orders` |
| Reviews popup | `components/ReviewPrompt.jsx` | `reviewRoutes.js` → `reviewController.js` | `/api/reviews` |
| Custom Art | `pages/customer/CustomArt.jsx` | `customArtRoutes.js` → `customArtController.js` (ImageKit upload, price on server) | `/api/custom-art` |
| Artists | `pages/customer/Artists.jsx` | `artistPublicRoutes.js` → `artistPublicController.js` | `/api/artists` |
| Happy Customers | `pages/customer/HappyCustomers.jsx` | `galleryRoutes.js` → `galleryController.js` | `/api/happy-customers` |
| Ask Fenaria chat | `components/SupportChat.jsx` | `chatRoutes.js` → `chatController.js` → `services/chatEngine.js`, `services/chatOrderActions.js` | `/api/chat` |

### 4. Theory (short)
- **Atomic conditional update** (`stock: { $gte: qty }` + `$inc`): check and change happen in one DB operation, so two buyers can't both take the last piece.
- **Never trust the client**: price, total and user id come from the DB / JWT, not from the request body.
- **Window events** (`cart:changed`, `open-review`, `review-submitted`): simple way for unrelated components (Navbar, pages, popup) to tell each other "refresh".
- **Separate logins per portal** (`frontend/src/api/authStorage.js`): URL starts with `/admin` → `fenaria_admin_token` / `fenaria_admin_user`, otherwise `fenaria_token` / `fenaria_user`. Before this, signing in to admin overwrote the customer token, so shop calls got 403 "Access denied" (e.g. Add To Basket).
- **Chat over HTTP instead of socket.io**: `POST /api/chat { text }` → `{ reply }`. Same bot, no extra package.

### 5. Demo Data
- `backend/seedDemo.js` → `npm run seed:demo --prefix backend` (safe to re-run): 3 artists, 2 customers, 4 states + 12 cities, last 5 days of artist attendance, sample arts linked to artists via `artist_name`. Password for all: `demo@123`.

### 6. Notification Bell (sound, blink, colours)
- **Backend**: `models/Notification.js` has `type` (`order | cancel | stock | return | custom | review | info`). `utils/notify.js` → `notify({ role, type, title, message })` + `notify.outOfStock(artIds)`.
  - New Order (`order`) + Out of Stock (`stock`, when checkout takes an art to 0) → `checkoutController.js`
  - Order Cancelled (`cancel`) + Return Requested (`return`) → `orderController.js` and `services/chatOrderActions.js`
  - Custom art (`custom`) → `customArtController.js`, `customRequestAdminController.js`; review (`review`) → `reviewController.js`
- **Frontend**: `components/admin/NotificationBell.jsx` polls every 15s. An id not seen before → chime (Web Audio API, no sound file) + bell shakes/glows 2.5s (`.bell-ringing` in `Admin.css`). While 1+ unread notifications exist, the bell repeats a 2.5s shake/glow every 10s (`.bell-reminder`, pure CSS keyframes, no timer, no sound). Popup 440px wide; each item gets the colour/icon of its type (green order, red cancel/stock, orange return, purple custom, yellow review).
- **Theory**: browsers block sound until the user has clicked the page once (autoplay policy), so the first chime only plays after any click on the admin panel.

### 7. App-wide Popup (no browser alert/confirm)
- **File**: `frontend/src/components/DialogProvider.jsx` + `Dialog.css`, wrapped around all routes in `App.jsx` (shop, admin and artist use it).
- **Use**: `const dialog = useDialog();` then `if (!(await dialog.confirm({ title, message, confirmText }))) return;` or `dialog.alert({ title, message, variant: 'success' })`. Variants: `danger`, `success`, `warning`, `info`, `dark` (colour + icon).
- **Theory**: `confirm()` returns a **Promise** that resolves `true`/`false` when a button is clicked, so code reads like the old `window.confirm` but with `await`. Esc / clicking outside = Cancel.
- Replaced every `alert()`/`window.confirm()` (28) in: ViewArtist (login-as, delete), ViewArt, ViewArtImage, States, Cities, Attendance (leave), Cart (remove), Orders (cancel, return), ReviewPrompt, SupportChat (clear chat).

### 8. Full UI Check (all 3 portals)
- Every page opened in headless Chrome (puppeteer-core, test servers on ports 5099/4173) as guest, customer, admin and artist at 1280px, 768px and 390px: 34 pages, no JS errors, no failed API calls, no sideways scrolling.
- Fixed from the check: wide admin tables (cell padding 16px → 14px 12px), sidebar badge wrapping (`text-nowrap`), review stars wrapping, blue toggles → black (`.form-check-input:checked`), Art "N Out" badge (`outOfStock` back in `adminController.getDashboardStats`), past-day attendance break time (only today counts running time), Edit Art losing a category not in the list, art details rating 0.0 vs card rating, white strip above the customer footer (`.footer-section` margin-top 0), phone top bar overflow (`.nav-user-name` hidden < 576px), popup backdrop not dimming navbar/sidebar (z-index 1030/1020).

### 9. Guest Browsing + Login Popup
- **Flow**: anyone opens `/` → sees arts, art details, artists, happy customers **without login**. After 2.5s a bottom-right card says "Welcome to Fenaria" with **Not Now** / **Login Now** (Not Now = hidden for this browser session via `sessionStorage`).
- Guest clicks **Add To Basket** → `askLogin('...')` → same card again with red "Login required" (shows even after Not Now). **Login Now** → `/login` → after login returns to the same page.
- Guest clicks any link to `/cart`, `/checkout`, `/orders`, `/custom-art` (navbar, footer, buttons, support panel) → **stays on the page, login card shows** (document click listener in `LoginPrompt.jsx`, messages in `utils/askLogin.js` `LOGIN_PAGES`). Typing such a URL → `CustomerOnly` in `App.jsx` sends them to `/` with the same card. **Login Now** → `/login` → back to the page they wanted.
- **Backend**: `GET /api/arts`, `/api/arts/:id`, `/api/reviews/approved`, `/api/artists`, `/api/happy-customers` no longer need a token (`verifyToken` removed). Cart, checkout, orders, reviews submit, custom art, chat still need a customer token.
- **Frontend files**: `App.jsx` (public routes + nested `RequireAuth` with `<Outlet />`), `components/CustomerLayout.jsx` (chat + review popup only for customers), `components/LoginPrompt.jsx` + `.css`, `utils/askLogin.js` (fires `login:required` window event), `components/Navbar.jsx` (guests see **Login** / **Sign Up**, no cart count call), `pages/customer/Home.jsx` + `ArtDetails.jsx` (no cart calls for guests).

### 10. Support Panel (Home / Messages / Help)
- **File**: `frontend/src/components/SupportChat.jsx` (+ `SupportChat.css`), shown on every customer page by `CustomerLayout.jsx`, also for guests.
- **Home tab**: greeting with the customer's first name + artist initials (`GET /api/artists`), latest order card (`GET /api/orders` → active order first), custom art progress steps (Requested → Assigned → In Progress → Delivered), "Rate your …" card (`GET /api/reviews/pending`), FAQ search, "Ask a question".
- **Messages tab**: the existing assistant chat (`POST /api/chat`), with quick-start buttons when empty. Guests → `askLogin()` login card.
- **Help tab**: FAQ accordion grouped (Orders, Returns & Refunds, Custom Art, Payment, Account) + "Still need help?" (assistant, My Orders, Instagram). FAQ text is a constant in the component (no backend).
- No backend changes: only existing APIs are reused.

### 11. Pending (last step)
- Emails (order placed / delivered / delivery reminder) → `nodemailer`.
- Telegram bot.

---

*(This log will be updated whenever a new package is installed, tool is configured, or feature command is executed).*
