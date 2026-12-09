# Desi Connect Cincy

An **Android-first React Native (Expo) + Supabase** community marketplace scaffold built for the Greater Cincinnati Indian community (Mason, West Chester, Blue Ash, Montgomery, Sharonville, Loveland, Clifton/UC, Hyde Park, Downtown/OTR & Northern Kentucky).

## Core v1 Capabilities

### 1. Dual Login & Seller Verification Approval Flow
- **Customer Login**: Browse local offers, filter by Greater Cincinnati neighborhood, bookmark listings, submit **Direct Order Requests**, and launch **1-tap WhatsApp chats**.
- **Verified Seller Login & Approval Flow**:
  - Sellers register with business details and submit a verification application (`unsubmitted` → `pending` → `approved` | `rejected` | `suspended`).
  - **Database-enforced gating**: Non-admin users cannot self-approve (`guard_seller_verification_fields()` trigger) and cannot insert or publish public listings until `verification_status = 'approved'` (enforced in both UI and Supabase RLS).
  - **Admin Approval Queue** (`app/admin/approvals.tsx`): Community admins can review pending seller applications, approve verified storefronts, or request changes with rejection feedback.

### 2. v1 Hybrid Model: Advertise + Direct Order Request / WhatsApp Handoff
- Every listing works as a rich local advertisement with pricing, deal badges, fulfillment modes (`pickup`, `local_delivery`, `dine_in`, `in_person_service`), and verified seller trust markers.
- **Direct Order Request**: Customers submit structured requests (quantity, preferred date/time, fulfillment type, contact info, dietary/custom notes) tracked in `order_requests` (`pending` → `accepted` → `completed` / `declined` / `cancelled`).
- **WhatsApp Handoff**: One-tap deep link (`whatsapp://send` with `https://wa.me` fallback) opens WhatsApp with a prefilled inquiry message — including the Direct Order Request reference ID — and records a `whatsapp_click` engagement event in `listing_events`.

### 3. Four Community Categories
| Category | Enum Key | Examples |
| --- | --- | --- |
| **Festive Specials** | `festive_specials` | Diwali mithai boxes, Holi snacks, Navratri thalis, Rakhi hampers, Pooja bundles |
| **Local Produce & Home Kitchen** | `produce_home_kitchen` | Fresh curry leaves, homemade dosa batter, weekly veg tiffins, pickles, paneer |
| **Local Services** | `local_services` | Bridal & festive Mehendi artists, saree draping, classical tutoring, tailoring |
| **Restaurant Offers** | `restaurant_offers` | Weekend Hyderabadi biryani packs, lunch buffet deals, chai & chaat combos |

### 4. Monetization Tiers
| Tier | Slug | Rate | Duration | Highlights |
| --- | --- | --- | --- | --- |
| **Short-Term Festive Pass** | `festive-pass-14d` | **\$49** *(higher seasonal rate)* | 14 days | Peak festival visibility, Festive Spotlight badge, up to 10 listings, zero recurring commitment |
| **Regular Monthly Seller Plan** | `monthly-seller-regular` | **\$29** | 30 days | Everyday Verified Seller storefront, up to 15 active listings, order inbox & analytics |
| **Weekend Deal Boost** | `boost-deal-3d` | **\$9** | 3 days | Per-listing add-on pinning a deal near the top of Home & Category feeds |
| **Top Spotlight Boost** | `boost-deal-7d` | **\$19** | 7 days | Highest priority ranking weight & Featured Deal visibility across Cincy |

---

## Project Structure

```text
desi-connect-cincy/
├── app/                              # Expo Router screens (Android-first)
│   ├── _layout.tsx                   # Root providers (Auth + Marketplace) & Stack
│   ├── (auth)/
│   │   ├── login.tsx                 # Dual Login (Customer vs Verified Seller)
│   │   └── register.tsx              # Dual Sign-Up with Seller verification onboarding
│   ├── (tabs)/
│   │   ├── _layout.tsx               # 5-tab Android bottom navigation
│   │   ├── index.tsx                 # Explore Feed (Neighborhood, Category & Boosted sorting)
│   │   ├── categories.tsx            # 4 Category Hubs
│   │   ├── requests.tsx              # Direct Order Requests (Customer sent & Seller incoming)
│   │   ├── seller.tsx                # Seller Studio & Verification status tracker
│   │   └── account.tsx               # Profile, Saved Deals, Admin Queue & Demo Switcher
│   ├── listing/[id].tsx              # Listing Detail + Direct Order Request + WhatsApp Handoff
│   ├── seller/
│   │   ├── verify.tsx                # Seller Verification Application form
│   │   ├── create-listing.tsx        # Verified Seller listing composer
│   │   └── plans.tsx                 # Festive Pass, Monthly Plan & Boosted Deals
│   └── admin/
│       └── approvals.tsx             # Admin Seller Verification Approval Queue
├── src/
│   ├── components/                   # ListingCard, StatusBadge, EmptyState
│   ├── constants/                    # Theme tokens, Categories, Cincy neighborhoods, Plans
│   ├── contexts/                     # AuthContext & MarketplaceContext
│   ├── data/                         # Local preview mock data (Greater Cincinnati)
│   ├── lib/                          # Supabase client & Android WhatsApp deep-linking
│   └── types/                        # TypeScript models matching PostgreSQL schema
└── supabase/
    ├── migrations/
    │   ├── 0001_initial_schema.sql   # Tables, enums, triggers, guards & marketplace_feed view
    │   └── 0002_rls_policies.sql     # Strict Row Level Security policies on every table
    └── seed.sql                      # Monetization plans seed data
```

---

## Getting Started (Android-First)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase (Optional for Local Preview Mode)
If you run the app without `.env`, it automatically starts in **Local Preview Mode** with a built-in persona switcher (**Customer**, **Verified Seller**, **Pending Seller**, and **Admin Queue**) under the **Account** tab so you can test every workflow immediately on Android.

To connect your live Supabase project:
1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Run the SQL files in the Supabase SQL Editor (or via Supabase CLI `supabase db push`) in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
   - `supabase/seed.sql`
3. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   EXPO_PUBLIC_ADMIN_WHATSAPP=15135550199
   ```
4. Promote your first admin account in the Supabase SQL Editor so you can approve sellers:
   ```sql
   update public.profiles
   set role = 'admin'
   where id = '<YOUR_AUTH_USER_UUID>';
   ```

### 3. Run on Android
```bash
# Start Metro & launch on Android Emulator / connected Android device
npm run android

# Or start Expo Go dev server
npm start

# TypeScript check
npm run typecheck
```

---

## Supabase Security & RLS Highlights
- **RLS enabled on all 9 tables**: `profiles`, `seller_profiles`, `monetization_plans`, `seller_subscriptions`, `listings`, `listing_boosts`, `order_requests`, `saved_listings`, and `listing_events`.
- **Anti-escalation trigger guards**:
  - `guard_profile_role_change()` blocks non-admins from escalating themselves to `admin`.
  - `guard_seller_verification_fields()` blocks sellers from self-approving or altering `verified_at`/`verified_by`, while allowing rejected sellers to resubmit to `pending`.
- **Public Marketplace Feed View** (`public.marketplace_feed` with `security_invoker = true`): Automatically filters to `published` listings from `approved` verified sellers and computes `is_boosted`, `boost_priority`, and `active_seller_tier` for top-of-feed deal ranking.
