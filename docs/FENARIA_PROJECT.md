# Fenaria Art Studio — Complete Project Document

> Purpose: single knowledge source for the Fenaria website (for people and for a RAG / AI assistant).
> Each `##` section is written to stand on its own, so it can be split into chunks.
> Currency is Indian Rupees (₹). Payment is Cash on Delivery only.

---

## 1. What is Fenaria?

Fenaria (Fenaria Art Studio) is an online art studio and shop. Customers can:

- browse and buy ready-made artworks (paintings, sketches, religious art and more),
- order **custom art** made from their own reference photo (portraits, couples, families),
- track, cancel and return orders,
- rate and review what they bought.

The studio's artists create the custom artwork. The admin runs the shop, the orders and the artists.
Instagram: https://www.instagram.com/fena_the_artist01/

---

## 2. Portals at a glance

Fenaria has **3 portals** in one website:

| Portal | Who uses it | Login page | Theme |
|---|---|---|---|
| Customer portal (shop) | Guests and customers | `/login` | Black / grey |
| Admin portal | Shop owner (role `admin`) | `/admin/login` | Black / grey |
| Artist portal | Studio artists (role `artist`) | `/admin/login` (same as admin) | Black / grey |

- Admin and artist share the admin panel. The sidebar and pages change by role.
- Each account signs in only through its own portal. A customer can't log in at `/admin/login`, and an admin can't log in at `/login`.
- The customer session and the admin/artist session are stored separately in the browser, so both can stay open in the same browser.

---

## 3. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite, React Router 7, Bootstrap 5.3 + Bootstrap Icons, Axios |
| Backend | Node.js + Express |
| Database | MongoDB Atlas (cloud), Mongoose models, database name `fenaria` |
| Auth | JWT (7-day token) + bcrypt password hashing |
| Images | ImageKit (cloud image storage and CDN), folder `/fenaria` |
| Hosting target | Render (backend), static hosting for the frontend |

Project folders:

- `backend/` — Express API (`server.js`, `models/`, `controllers/`, `routes/`, `middleware/`, `utils/`, `services/`)
- `frontend/` — React app (`src/pages/customer`, `src/pages/admin`, `src/components`)
- `Art/` — old Node + EJS + MySQL version, kept only as a reference
- `Fena_learning/LEARNING_LOG.md` — module-by-module build notes

---

## 4. Customer portal — guest vs logged-in

Guests (not logged in) **can** open:

- Home (`/`) — all artworks
- Art details (`/art/:id`)
- Artists (`/artists`)
- Happy Customers (`/happy-customers`)
- Support panel (help and FAQ)

Login **is required** for:

- Cart / Bag (`/cart`)
- Checkout (`/checkout`, `/checkout/success`)
- My Orders (`/orders`)
- Custom Art request (`/custom-art`)
- Add to Bag, and the support assistant chat

When a guest tries a login-only action, a **login card pops up at the bottom right** with "Login Now", "Not now" and "Create account". After login, the customer returns to the page they wanted.
A welcome login card also appears once per visit, about 2.5 seconds after a guest opens the site.

---

## 5. Customer: sign up and login

- **Sign up** (`/register`): name, email, password (min 6 characters), plus optional phone, address, city, state and zip code. After sign up, the customer is sent to the **login page**. Sign up doesn't log in automatically.
- **Login** (`/login`): email + password. Wrong details show "Invalid email or password."
- One email = one account.
- Logout clears the session from the browser.

---

## 6. Customer: Home page and artworks

- The Home page shows **all artworks in random order** (shuffled on every visit).
- Each card shows the image, title, category, price and stock state.
- Out-of-stock artworks are shown greyed out with a red top border and can't be added to the bag.
- Artwork fields: title, description, category (for example Religious), art type, artist name, price, size, rating, number of reviews, stock.

---

## 7. Customer: Art details page

`/art/:id` shows:

- all photos of the artwork (gallery),
- title, artist, category, type, size, price,
- star rating and review count (average of approved reviews only),
- **Add to Bag** (needs login; disabled when out of stock),
- approved customer reviews with name, stars and comment.

---

## 8. Customer: Cart (Bag)

- Add artworks, change quantity, remove items.
- The navbar bag icon shows the item count.
- **Shipping rule (store orders):** ₹100 shipping when the subtotal is ₹1,000 or less. **Free shipping above ₹1,000.**
- Total = subtotal + shipping.

---

## 9. Customer: Checkout and payment

- Checkout shows the bag, totals and a shipping form: address, state, city (from the admin's active States and Cities list), zip code and phone.
- **Payment method: Cash on Delivery (COD) only.** Online payment isn't available.
- When the order is placed:
  - stock is reduced safely (an item that sold out meanwhile stops the order with "<title> is out of stock"),
  - the shipping details are saved as the customer's default for next time,
  - the bag is emptied,
  - the admin gets a "New Order" notification,
  - the customer sees the success page (`/checkout/success`).

---

## 10. Customer: My Orders, tracking, cancel and return

`/orders` lists every store order and every custom art request.
Filters: All, Pending, Processing, Shipped, Delivered, Cancelled.

**Order statuses:** Pending → Processing → Shipped → Delivered. Other statuses: Cancelled, Return Requested, Returned.
Order numbers look like `#ORD-1A2B3C` (the last 6 characters of the order id).

**Cancel order**
- Allowed only while the order is **Pending or Processing**.
- After it is Shipped it can't be cancelled.
- Admin is notified.

**Return order**
- Allowed only when the order is **Delivered**, and only **once per order**.
- Reasons: Different Art, Defective product, Not Like, Other (Other needs a written reason).
- Estimated pickup = **3 days** after the request.
- Order status becomes "Return Requested". Admin is notified.
- Return statuses (set by admin): Pending, Approved, Picked Up, Refunded, Rejected.

---

## 11. Customer: Custom Art request

`/custom-art` — order artwork made from your own photo.

Steps:
1. Upload a reference image.
2. Choose the size: A4, A3, A2.
3. Choose the style: Black & White or Color.
4. Number of subjects (people): 1 to 10.
5. Write special instructions.
6. Fill in shipping details and phone. Payment is Cash on Delivery.

**Pricing**

| Style | A4 | A3 (1.5×) | A2 (2×) |
|---|---|---|---|
| Black & White | ₹1,000 | ₹1,500 | ₹2,000 |
| Color | ₹2,000 | ₹3,000 | ₹4,000 |

- These prices are **per subject**. Price = style price × size multiplier × number of subjects.
- Shipping: ₹100 when the subtotal is ₹1,000 or less, free above ₹1,000.
- Example: Color, A3, 2 subjects = 2000 × 1.5 × 2 = ₹6,000, with free shipping.

**After submitting**
- Admin is notified and assigns an artist.
- Request number looks like `#REQ-1A2B3C`.
- Request statuses (admin): Pending, Processing, Shipped, Delivered, Cancelled.
- Artist work statuses: Pending, Assigned, In Progress, Completed.
- The customer follows progress in My Orders → Custom Art.

---

## 12. Customer: Reviews and ratings

- After an order or custom request is **Delivered**, a review popup asks the customer to rate it (1–5 stars + comment).
- Store-order reviews are **not public until the admin approves them**.
- On approval, the artwork's rating and review count are recalculated from approved reviews only.
- Custom art reviews appear on Happy Customers when the admin shows that request in the gallery.

---

## 13. Customer: Artists and Happy Customers pages

- **Artists** (`/artists`): public list of the studio's artists with name, gender and a short description. Salary, email and other private data aren't shown.
- **Happy Customers** (`/happy-customers`): gallery of finished custom artworks the admin chose to show, with size, style, rating and the customer's review.

---

## 14. Customer: Support panel and assistant

A support button at the bottom right opens a panel with 3 tabs:

- **Home:** greeting, team avatars, latest order status, custom art steps, "Rate your order" card, FAQ search and **Ask a question**.
- **Messages:** chat with the Fenaria assistant (logged-in customers only, max 500 characters per message). The assistant can:
  - track an order (by `ORD-xxxxxx` or "track my order"),
  - track a custom art request ("track custom art"),
  - cancel an order (Pending/Processing only, asks for confirmation),
  - start a return with a reason (Delivered orders only),
  - report an issue with an order,
  - answer greetings ("hi", "hello", "start").
- **Help:** FAQ by topic and contact details.

---

## 15. Frequently asked questions (FAQ)

**How do I track my order?** Open My Orders to see every order with its status and estimated delivery, or ask the assistant "Track my order".

**Can I cancel my order?** Yes, while it is Pending or Processing. Go to My Orders → Cancel Order, or ask the assistant. Once shipped, it can't be cancelled.

**How do returns work?** Delivered orders can be returned once. Choose a reason in My Orders (Return Order) or through the assistant. Pickup happens in about 3 days.

**Which return reasons are accepted?** Different art than ordered, defective product, not liking the piece, or any other reason you describe.

**How do I order custom art?** Open Custom Art, upload a reference photo, pick size (A4, A3, A2), style (Black & White or Color) and number of subjects, then add shipping details.

**How much does custom art cost?** Black & White starts at ₹1,000 and Color at ₹2,000 for A4. A3 is 1.5× and A2 is 2×, per subject. Orders up to ₹1,000 add ₹100 shipping.

**How do I follow my custom art?** My Orders → Custom Art shows each request and whether an artist is working on it. The assistant can also "Track custom art".

**Which payment methods do you accept?** Cash on Delivery only. You pay when the artwork arrives.

**Is shipping free?** Free above ₹1,000. Orders of ₹1,000 or less pay ₹100 shipping.

**How do I update my address?** Enter the new address at checkout. It is saved as your default.

**Do I need an account to browse?** No. Home, art details, Artists and Happy Customers are open to everyone. You need an account to add to bag, order, request custom art or see orders.

---

## 16. Admin portal — overview

URL: `/admin/login` → `/admin/dashboard`. Role: `admin`.

Sidebar:
- Dashboard
- Attendance (all artists)
- Artist → Add Artist, View Artist
- Art Images → Add Images, View Images
- Art → Add Art, View Art (badge shows how many are out of stock)
- Orders → View Orders (badge = new orders)
- Return Orders → View Returns (badge = new returns)
- Custom Art → View Requests (badge = new requests)
- Reviews → View Reviews (badge = reviews waiting for approval)
- Locations → Manage States, Manage Cities
- Profile

The top bar has the **notification bell** and logout.

---

## 17. Admin: Dashboard

Shows counts such as:
- total artworks and **out-of-stock** artworks,
- orders: total, pending, delivered,
- reviews,
- custom requests: total, pending, completed,
- number of artists,
- today's attendance: working, on break, on leave/absent, half day.

---

## 18. Admin: Artists management

- **Add Artist:** name, email, password, gender, description, salary, join date. The artist logs in at `/admin/login`.
- **View Artist:** list with edit and delete.
- **Edit Artist:** update details.
- **Login as artist:** the admin can open the artist portal as that artist (after a confirmation popup).

---

## 19. Admin: Art and Art Images

- **Add / Edit / View Art:** title, description, category, art type, artist, price, size, stock.
- **Art Images:** upload one or more photos for an artwork (category "Art") or for a finished custom request (category "Custom Art", used in Happy Customers).
- Images are stored on **ImageKit**. Deleting an image also deletes it from ImageKit.

---

## 20. Admin: Orders and Returns

- **View Orders:** all store orders with customer, items, total, address, phone and status. Opening the page marks orders as seen.
- Admin can set any order status: Pending, Processing, Shipped, Delivered, Return Requested, Returned, Cancelled. Delivered saves the delivery time.
- **View Returns:** return requests with reason and pickup date. Statuses: Pending, Approved, Picked Up, Refunded, Rejected.

---

## 21. Admin: Custom Requests

- See every custom art request with the reference image, size, style, subjects, price, address and phone.
- **Assign an artist.** The artist gets a notification and the artist status becomes "Assigned".
- Change the request status: Pending, Processing, Shipped, Delivered, Cancelled.
- **Show in gallery** toggle: shows the finished work on Happy Customers.

---

## 22. Admin: Reviews

- List of all reviews. New ones wait for approval.
- Approve or hide a review. Only approved reviews show on the website and count toward an artwork's rating.

---

## 23. Admin: Locations (States and Cities)

- Add, enable/disable and delete **States** and **Cities** (each city belongs to a state).
- Only active states and cities appear in the checkout address form.

---

## 24. Admin: Attendance

- Daily view of every artist: status, first check-in, worked time, break time and the check-in/break log.
- Admin can set an artist's status for a date: Present, Absent, Half Day, Leave.

---

## 25. Admin and artist: Notifications

The bell in the top bar polls for new notifications every 15 seconds.

- A new notification plays a short chime, and the bell blinks for a few seconds.
- While there are unread notifications, the bell reminds you with a blink every 10 seconds.
- Colours by type: order = green, cancel = red, stock (out of stock) = red, return, custom, review and info each have their own colour.
- Mark one or all as read.

What triggers a notification:
- **Admin:** new order, order cancelled, return requested, artwork out of stock, new custom request, artist updated a custom request's work status.
- **Artist:** assigned to a custom request; a customer reviewed one of their artworks ("Congratulations!").

---

## 26. Admin and artist: Profile

- See and edit your own name, email and password.
- For artists, salary and join date are shown read-only.

---

## 27. Artist portal

URL: `/admin/login` (artist account) → `/admin/dashboard`. Role: `artist`.

Artists see:
- **Dashboard:** their own custom requests (total, pending/assigned, in progress, completed) and reviews.
- **Attendance:** Check In, Break / Check Out, and mark Leave or Half Day. They see live worked and break time, plus a weekly view. A badge in the top bar shows their current state.
- **Custom Requests:** only requests **assigned to them**. They update their work status: Assigned → In Progress → Completed. The admin is notified on each change.
- **Profile** and **notifications**.

Artists can't manage art, orders, returns, reviews, locations or other artists.

---

## 28. Popups and messages

- Every confirmation and message on all 3 portals uses a styled in-page popup (dialog). The website never uses browser `alert()` / `confirm()` boxes.
- Examples: "Cancel this order?", "Delete this artist?", "Login as this artist?"

---

## 29. API reference (backend routes)

All routes start with `/api`. 🔓 = public, 👤 = customer, 🛠 = admin, 🎨 = artist.

**Auth**
- `POST /auth/register` 🔓, `POST /auth/login` 🔓 (body has `role`), `POST /auth/logout`, `GET /auth/me`

**Shop (public)**
- `GET /arts`, `GET /arts/:id` 🔓
- `GET /artists` 🔓
- `GET /happy-customers` 🔓
- `GET /reviews/approved` 🔓

**Customer** 👤
- Cart: `GET /cart`, `POST /cart`, `GET /cart/count`, `GET /cart/items`, `PUT /cart/:id/quantity`, `DELETE /cart/:id`
- Checkout: `GET /checkout`, `POST /checkout/process`
- Orders: `GET /orders`, `PUT /orders/:id/cancel`, `POST /orders/:id/return`, `GET /orders/:id/track`
- Custom art: `GET /custom-art/price-table`, `POST /custom-art`
- Reviews: `GET /reviews/pending`, `POST /reviews`
- Chat: `POST /chat`
- Locations: `GET /locations`

**Admin panel**
- `GET /admin/dashboard/stats` 🛠🎨
- `/admin/artists` 🛠 (CRUD + `POST /:id/login-as`)
- `/admin/arts` 🛠 (CRUD), `/admin/art-images` 🛠 (CRUD)
- `/admin/orders` 🛠 (`GET /`, `GET /check-new`, `GET /:id/items`, `PUT /:id/status`)
- `/admin/returns` 🛠 (`GET /`, `GET /check-new`, `PUT /:id/status`)
- `/admin/reviews` 🛠 (`GET /`, `GET /check-new`, `PUT /:id/approve`)
- `/admin/custom-requests` 🛠🎨 (`GET /`, `GET /check-new`, `PUT /:id/status` 🛠, `PUT /:id/assign` 🛠, `PUT /:id/toggle-gallery` 🛠, `PUT /:id/artist-status` 🎨)
- `/admin/attendance` (`check-in`, `check-out`, `leave`, `live-status`, `weekly` 🎨; `daily`, `update-status` 🛠)
- `/admin/notifications` 🛠🎨 (`GET /`, `POST /read-all`, `POST /:id/read`)
- `/admin/profile` 🛠🎨 (`GET /`, `PUT /`)
- `/admin/locations` 🛠 (states and cities CRUD + toggle)

---

## 30. Database collections (MongoDB)

| Collection | Main fields |
|---|---|
| User | name, email, password (hashed), phone_number, address, city, state, zip_code, role (customer/admin/artist), is_online; artist-only: gender, description, salary, join_date |
| Art | title, description, category, art_type, artist_name, price, art_size, rating, total_reviews, stock |
| ArtImage | category (Art / Custom Art), art or custom_request, url, file_id (ImageKit) |
| Cart | user, art, quantity |
| Order | user, items (art, title, quantity, price), total_amount, status, shipping address, phone, payment_method (COD), payment_status, delivered_at |
| Return | order, user, reason, other_reason, status, estimated_pickup |
| CustomRequest | user, reference_image, description, size, format, qty, estimated_price, shipping details, status, artist_status, assigned_artist, show_in_gallery, rating, customer_review |
| Review | order/art or custom_request, user, rating (1–5), comment, is_approved |
| Notification | user, role (admin/artist), type, title, message, is_read |
| State / City | state_name / city_name + state, is_active |
| Attendance | artist, date, status, first_check_in, worked/break seconds, log of actions |

---

## 31. Planned / not yet built

- Telegram bot notifications.
- Email notifications (order delivered, custom art delivered).
- Phone / WhatsApp login (idea: "Login with WhatsApp", where the customer sends a code to the studio's WhatsApp number).
- Online payment (only Cash on Delivery today).
