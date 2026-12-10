# Caribbean Cargo Compass

You are a senior product designer and React engineer. Build a modern, responsive web application prototype called "ShipMajor", a shipment management platform for freight consolidators and NVOCCs shipping cargo from the USA to the Caribbean (Guyana, Jamaica, Trinidad and Tobago). Several shipping companies (tenants) use the platform, each with its own staff, agents and customers.

TECH STACK (strict)

- React 18 with TypeScript, Vite, Tailwind CSS, shadcn/ui components, lucide-react icons.

- React Router for routing, TanStack Query for data, React Hook Form with Zod for forms, Recharts for charts, TanStack Table for data tables.

- No real backend. Put all data behind a typed API layer in src/api (one file per domain, for example orders.ts, customers.ts) that returns mock data from src/mocks. Keep the function names REST-like (getOrders, createOrder, updateOrder) so a Node.js REST API can replace the mocks later without touching the screens.

- Include light and dark mode, English text in one i18n file (so Spanish can be added later), keyboard accessibility and WCAG AA contrast.

BRAND AND DESIGN SYSTEM

Keep ShipMajor's current look recognisable but modernise it: a dark charcoal sidebar, a light grey page background, white rounded cards, and coloured section accents.

- Sidebar and header ink: #343A40 (charcoal). Page background: #F4F6F9. Cards: white with 12px radius and a soft shadow. Body text: #212529.

- Primary (actions, links, active menu item): #007BFF.

- Info and card headers (teal): #17A2B8.

- Success (green): #28A745. Warning (amber): #FFC107. Danger (red): #DC3545. Neutral grey: #6C757D.

- Define these as CSS variables and Tailwind theme tokens (brand-primary, brand-info, brand-success, brand-warning, brand-danger, brand-ink). Generate hover, light-tint and dark-mode variants.

- Typeface: Poppins (headings 600, body 400). Base size 14px, generous spacing, 8px grid.

- Logo: the ShipMajor logo (a black captain silhouette above the words SHIP MAJOR) sits in the footer and the login screen. The sidebar top shows the tenant company logo, as in the current product. Create a Logo component with placeholders for both and use the uploaded images.

- Status badges, always the same colours: Pending / Scheduled = amber, Picked Up = blue, In Warehouse = teal, In Container = indigo, Shipped = purple, Arrived = dark grey, Pending Delivery = orange, Delivered = green, Cancelled = red, Paid = green, Partial = amber, Unpaid = red.

- Form sections use a coloured header strip, as the current product does: Pick Information = teal, Shipper = green, Consignee = amber, Items = red, Amounts and Freight = grey. Keep this idea but make the strips subtle (a coloured left border and a tinted header) rather than solid blocks.

APP SHELL

- Collapsible left sidebar with grouped menus, a top bar with a global search (BOL number, container, customer, tracking number), a notifications bell, a theme toggle and a user menu showing name and role. A footer reads "Powered by ShipMajor" with the logo.

- Breadcrumbs and a page title on every screen. Mobile: sidebar becomes a drawer, tables become stacked cards, and primary actions stay reachable.

- A role switcher in the user menu (for the prototype only) with four roles: Super Admin, Company Staff, Agent, Customer. Each role sees its own menu:

  - Super Admin: Dashboard, Companies, Company Payments, Packages, Pricing Management, WhatsApp Terms, System Status, Ports, Users.

  - Company Staff: Dashboard, Requests and Orders (Request a Pickup, Scheduled Orders), Deliveries (New Delivery, Deliveries List), Warehouse (Receipt, Receipt List, Tally, Tally List, Inventory Scanner), Manifest (Prepare Container, Container List, Raw Manifest, Digital Manifest), Payments (Collect Payment, Payment History), Ledger, Invoices, Rates and Quotes, Customers, Agents, Users, Ports, Reports, Settings.

  - Agent: Dashboard, Containers shared with me, Orders, Manifest, Documents.

  - Customer: My Shipments, Track, Documents, Invoices and Payments, Request a Pickup, Profile.

DELIVERABLE FOR THIS STEP

Build the design system page (/design-system) showing colours, typography, buttons, inputs, selects, date pickers, toggles, tables, badges, cards, modals, toasts, empty states and loading skeletons, then the app shell with working routing, the role switcher and placeholder pages for every menu item. Do not build the screens yet. Continue building ShipMajor using the design system and shell already created. Build these screens with realistic fictional mock data. Every list uses a shared DataTable component with search, column filters, saved filters, column chooser, pagination (10, 25, 50), bulk selection, and export to Excel and PDF buttons.

1. COMPANY STAFF DASHBOARD (/dashboard)

- Search bar with a category selector (BOL ID, Shipper, Consignee, Container, Tracking number).

- Today's overview: KPI cards (pickups today, in warehouse, containers preparing, deliveries today, payments collected today, outstanding balance), each with a small trend line.

- A month calendar showing pickups, deliveries and container ETD/ETA dates as coloured dots; clicking a day opens that day's list.

- "Today's deliveries" table with BOL, Shipper, Item, Status, Quantity and buttons Print All BOLs, Print All Deliveries, Print All Labels.

- A system status banner with three levels (Operational, Degraded or maintenance, Outage) and a message set by the Super Admin.

- Charts: shipments by week, revenue by port, container fill rate.

2. SUPER ADMIN DASHBOARD

- KPI cards (active companies, total orders this month, platform revenue, open support issues), a companies table with plan, usage and status, a system status control (radio group of the three levels plus a message box and Save), and a recent activity feed.

3. COMPANIES, PACKAGES, PRICING, COMPANY PAYMENTS, WHATSAPP TERMS

- Companies list and a company onboarding wizard (details, logo upload, package, ports served, first admin user, WhatsApp settings).

- Packages: cards for each plan with limits and price, plus an Add Package form.

- Pricing Management: editable table of pricing rules per company.

- Company Payments: list of payments with status and invoice download.

- WhatsApp Terms: a rich-text editor for the terms and message templates with a live preview.

4. CUSTOMERS (/customers)

- List with code, name, phone, email, status, country and number of addresses. A customer has many addresses (shown as a tab), a shipment history tab, an invoices tab and a notes tab. Include an Import from CSV dialog, a Merge Duplicates tool that compares two records side by side, and an Add Customer form.

5. AGENTS (/agents) and USERS (/users)

- Agent form: auto code, name, email, contact, address, city, state, zip, country, status, ports served (multi-select), service type (Ocean, Air), access level (Basic, Standard, Full) and three toggles: Agent can print and view BOL, Hide shipper information, Hide ratings on BOL.

- User form: name, email, password and confirm password with strength meter, status, role (Supervisor, Warehouse, Driver, Accountant, Admin), address, phone, country. Add a Roles and Permissions matrix page with a table of modules against actions (view, create, edit, delete, print, export) and a toggle per cell.

6. PORTS (/ports)

- Table of ports (name, code, country) with add, edit and delete in a side drawer. Seed with Georgetown (GEO, Guyana), Kingston (KIN, Jamaica) and Piarco (POS, Trinidad and Tobago). Continue building ShipMajor. Build the operational screens below. Use the coloured section strips from the design system, sticky action bars, autosave indicators ("Saved just now") and inline validation. All data is mock.

1. REQUEST A PICKUP / ORDER (BOL) EDIT (/orders/new and /orders/:id)

Header chips: BOL number (NEW for unsaved), Book date, Status badge. Buttons: Print BOLs, Print Labels, Clone BOL, Save, New Order. Show a horizontal status timeline under the header (Pending, Picked Up, In Warehouse, In Container, Shipped, Arrived, Delivered) with timestamps.

Sections:

- Pick Information (teal): pick date, start time, end time, pickup instructions, received by (read-only), drop at (read-only).

- Shipper (green): shipper name with a customer lookup, Import Customer and New buttons, address 1 and 2 with address autocomplete and map pin button, city, state, zip, country, phone with country-code selector, alternate phone, email, Notify button.

- Consignee (amber): name, address 1 and 2, city, state, zip, country, phone with country code and a WhatsApp checkbox, alternate phone, email, port, agent, delivery type (Port to Port, Door to Port, Port to Door, Door to Door), service type (Ocean, Air).

- Handling (read-only, filled later): container number, seal or lock number, ship and voyage, strip on, ship date, ETA.

- Items: table of quantity, commodity, weight, cubic feet, amount with add, edit and delete, plus Add Item and Add Tally buttons, and a cargo photo uploader.

- Freight panel: freight, pickup, handling, insurance, discount, collect checkbox, total, paid, balance, auto-calculated.

2. SCHEDULED ORDERS LIST (/orders)

Table with cargo thumbnail, BOL, shipper name, phone, status, city, ship date, container number, consignee, port, agent, delivery type. Filter chips by status, a view toggle between table and card grid, bulk Print BOLs and Print Labels, and a clear "Not assigned yet" text instead of empty or null values.

3. DELIVERIES (/deliveries/new, /deliveries)

Delivery edit screen: pick date and time window, delivery instructions, received by, drop at, customer block (consignee, address with map pin, phone, alternate phone, email), item lines (quantity, commodity, amount), amounts (item totals, drop-off fee, discount, total, paid, balance), buttons Clone Delivery, Create Pick Up, Print Delivery. Deliveries list with recent deliveries filter, BOL, shipper, status, delivery date, total, paid.

4. WAREHOUSE RECEIPT, TALLY, INVENTORY SCANNER

- Warehouse Receipt: account lookup, hazardous cargo select, port of loading, notes, shipper and consignee blocks, handling block (container, ETA, BOL, tally, status), package table (tracking number, description, measurements, gross weight) with a Scan Packages button that opens a camera scanner dialog (mock), photo capture per package and a damage-note field. Print Receipt and Print Labels buttons. A receipt list and a Tally screen with tally list.

- Inventory Scanner: full-screen mobile-first scanner page with a camera viewfinder placeholder, a scanned-barcodes list (thumbnail, code, time), a toggle for continuous scan mode, and success and error sounds indicated by toasts.

5. MANIFEST AND CONTAINERS

- Prepare Container: container number, ship-to country, port, ETD, ETA, ship voyage, strip on, seal or lock number, marks and numbers; toggles Agent View, Partner Share, Send WhatsApp arrival alert, Allow KG, Allow XML download; buttons Save/Update, Print, Save PDF, Scanner Items.

- Below it, two panels, Unpacked BOLs and Packed BOLs, with drag and drop between them. Show a capacity bar for weight and cubic feet that turns amber at 85 percent and red above 100 percent.

- Container list with status and ETA, Raw Manifest table, and a Digital Manifest view with a document-style preview and download as PDF, CSV or XML. Continue building ShipMajor. Build the finance area with mock data and Recharts.

1. COLLECT PAYMENT (/payments/collect)

Two-column screen. Left card "BOL Information": BOL number lookup, balance, total freight, shipper, consignee, country, paid, port, agent, status. Right card "Payment": pay date, payment type (Cash, Card, Bank Transfer, Cheque, Mobile Money), current payment, remaining balance. Buttons Update and Return to BOL, New Payment. Show a receipt preview drawer after saving.

2. PAYMENT HISTORY (/payments)

Table with payment ID, date, amount, BOL, type, user, delivery ID, and a Refund or Credit action.

3. LEDGER (/ledger)

Date-range picker with presets, country and port filters. A big "Payments collected" figure, a daily payment totals chart, a day-of-week chart and an hour-of-day chart. A Summary card with total freight, freight charges, pickup charges, handling charges, insurance, discounts, number of BOLs, cancelled BOLs, payments collected, paid, outstanding balance, weight in kg and cubic feet. Tables below: Cancelled BOL details, Payments, BOL details. Make sure the numbers reconcile visibly (total equals the sum of its parts) and use skeleton loaders instead of "Loading" text.

4. INVOICES (new)

Invoice list with status (Draft, Sent, Partial, Paid, Overdue), invoice detail with line items, taxes, credit notes, a Send by email and WhatsApp button, a Pay Online link preview, and a receivables aging summary (current, 30, 60, 90 days).

5. RATES AND QUOTES (new)

Rate table editor by port, service type and weight or volume bands with surcharges; a quote builder that picks origin, destination, cargo lines and shows the price breakdown; a Convert Quote to Booking button that opens the order form prefilled.

6. REPORTS (new)

Analytics dashboard: shipments by port, revenue trend, container utilisation, agent performance, top customers, on-time delivery rate, with date filters and Schedule Report and Export buttons. Continue building ShipMajor. Add the customer-facing and new features. Keep the same design system, and make these pages polished and mobile-first because customers use phones.

1. PUBLIC TRACKING PAGE (/track)

A clean page with the tenant logo, a tracking or BOL number field, and a result view with a vertical timeline (Pickup requested, Picked up, Received in warehouse, Loaded in container, Departed, Arrived, Out for delivery, Delivered), a map strip showing the route Florida to the destination port, the container ETA, and a share link button.

2. CUSTOMER PORTAL

- Login screen with ShipMajor branding and email and password plus multi-factor code step.

- My Shipments list with status chips and a detail page (timeline, items, documents, charges, payments).

- Request a Pickup form (simplified version of the order form with address autocomplete and a photo upload).

- Documents: BOL, receipt, arrival notice, delivery receipt, with Download and Sign buttons (an e-signature dialog with a drawn signature pad).

- Invoices and Payments: balances, Pay Now (card payment dialog mock), receipts.

3. NOTIFICATIONS CENTER (staff)

Template manager for WhatsApp, SMS and email notifications per status, with variables like {customer}, {bol}, {eta}, a live preview, and a delivery log table (sent, delivered, failed).

4. DOCUMENT GENERATOR

Template-based BOL, arrival notice, delivery receipt and manifest preview pages that look like printable documents, with a template editor (logo, footer text, field visibility) and a Print or Download PDF button.

5. MOBILE WAREHOUSE AND DRIVER APP (PWA)

Installable mobile layout under /app with a bottom tab bar: Scan, Receiving, Deliveries, Profile. Receiving flow: scan package, capture photo, enter weight and measurements, flag damage, confirm. Driver flow: today's route list, stop details with navigate button, proof of delivery with photo and signature, mark delivered.

6. ROLES, AUDIT LOG AND SETTINGS

Audit log table (time, user, action, record, before and after), security settings (multi-factor, password rules, sessions), API keys page with webhook endpoints for partners, and integrations cards (WhatsApp Business, payment gateway, maps, tracking data, accounting software) with Connect buttons and status.

7. EXTRAS

A global command palette (Ctrl or Cmd + K) to jump to any screen or BOL, an onboarding checklist for new companies, empty states with helpful illustrations, error pages, and a loading state for every list.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://caribbean-cargo-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/632e056b-62e4-45ce-b75b-f9bf388addc9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
