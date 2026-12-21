# Ujjwal Terrace Society Ledger

## Run locally with MySQL

1. Install and start a local MySQL server (MySQL 5.7.8+ or MySQL 8).
2. Copy `.env.example` to `.env`. Set `DB_NAME` to the database to use and set `DB_USER` and `DB_PASSWORD` to a MySQL account that can access it. Keep `.env` private; it is ignored by Git.
3. If your local MySQL account uses `caching_sha2_password`, set `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`. This option is honored only when `DB_HOST` is a loopback address; do not enable it for a remote database.
4. Install dependencies with `npm install`.
5. Start the frontend and API together with `npm run dev`, then open the Vite URL shown in the terminal.

For the existing `ujjwal_terrace` database, the API imports residents from `residents` (or `maintenance` if `residents` is empty) and receipts from `receipt_book` when its app-state row is first created. It saves the complete app state in a `society_app_state` table in the selected database and mirrors resident and receipt changes to those existing tables. Existing rows are not deleted. The `maintenance` summary table is updated with resident dues; the current app has no fields to map the `voucher_book` and `letter_head` image blobs, so those tables remain untouched.

The API is bound to `127.0.0.1` by default. The frontend connects through Vite's `/api` proxy; MySQL credentials stay on the backend and are never sent to the browser. The browser's previous local data is not removed.

### GitHub Pages with a hosted API

GitHub Pages cannot run this project's Express/MySQL backend. Host the backend separately (for example on Railway), set `CORS_ALLOWED_ORIGIN` on it to the exact GitHub Pages URL, and set the GitHub repository Actions variable `VITE_API_URL` to the backend base URL. For example:

- `CORS_ALLOWED_ORIGIN=https://owner.github.io`
- `VITE_API_URL=https://your-api.example.com`

The backend must use HTTPS for cross-origin login cookies. The GitHub Pages workflow passes `VITE_API_URL` into the frontend build.

Maintenance is due through the 11th. Starting on the 12th, an unpaid resident receives a one-time ₹100 late fee, shown beside their name and preselected as “Penal Interest on Arrears” in the receipt. It remains outstanding until a receipt records payment of that line. The Maintenance page's debit and credit columns include the fee in the resident's balance.

Resident profiles include a co-owner phone number. Monthly maintenance ledger debit details start blank for manual entry; saved entries are retained when editing, and empty rows can be left blank.

The app-state row also stores app fields that do not fit the existing relational tables. Sign-in requires `ADMIN_LOGIN_ID` from the private `.env` file and does not require a sign-in password; the state API is protected by an HTTP-only local session with no time-based expiry. The session remains until the browser ends it, the user signs out, or the configured login ID/session secret changes. This single-user local-development setup is not intended for concurrent users or production deployment.
