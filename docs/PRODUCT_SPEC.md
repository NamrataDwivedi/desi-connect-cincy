# Desi Connect Cincy — Product & Architecture Specification (v1)

## 1. Problem & Community Wedge
Hyper-local trust + seasonal demand in the Greater Cincinnati Indian community (**Mason, West Chester, Blue Ash, Montgomery, Sharonville, Loveland, Clifton/UC, Hyde Park/Oakley, Downtown/OTR, Northern Kentucky**). Existing Facebook groups and WhatsApp forwards are noisy, unsearchable, and unverified. **Desi Connect Cincy** provides a curated, verified, Android-first local marketplace and discovery app.

## 2. v1 Business Model: Advertise + Direct Order Request / Contact Hybrid
- **Chosen Model for v1**: Verified local discovery & advertising platform with **Direct Order Request / Booking / Claim Offer** forms plus **1-tap WhatsApp & Phone Call handoff** — **not** full in-app e-commerce checkout.
- **Why (including Ohio Cottage Food considerations)**:
  - Fits all 4 categories cleanly (shelf-stable festive sweets, fresh produce, home kitchens, Mehendi bookings, and dine-in restaurant offers).
  - Avoids Stripe Connect payout splits, refund disputes, sales tax remittance, and marketplace food liability during v1 validation.
  - Home-made snacks in Ohio fall under **Ohio Cottage Food rules** (shelf-stable items have different rules than perishable cooked food); acting as a verified discovery & inquiry layer keeps operational and legal overhead low while validating demand.
  - Sellers acknowledge Ohio Cottage Food / local compliance responsibility during verification onboarding.

## 3. Monetization Tiers
| Tier | Rate | Window | Target Seller Persona |
| --- | --- | --- | --- |
| **Festive / Pop-Up Pass** | **\$35** *(higher per-day seasonal rate, within \$20–\$40 range)* | 10 days | Seasonal sellers (Diwali, Holi, Rakhi, Navratri, Eid) who sell 1–2x/year with high buyer intent |
| **Regular Local Seller Plan** | **\$19 / month** *(within \$15–\$25/mo range)* | 30 days | Year-round produce growers, tiffin/home bakers, Mehendi artists, tailors, tutors |
| **Cincinnati Weekend Deals Boost** | **\$9** | 3 days | Flash restaurant offers, weekend biryani drops, fresh Saturday produce batches (pinned top of feed + Weekend Deals banner) |
| **Top Spotlight Boost** | **\$19** | 7 days | Maximum visibility across Greater Cincinnati neighborhoods with highest feed ranking weight |

## 4. MVP Scope (2 App Faces + Lightweight Admin)
### Customer View
- Browse by 4 categories: **Festive Specials**, **Local Produce & Home Kitchen**, **Local Services** (Mehendi, decor, tailoring, tutoring), **Restaurant Offers**.
- Filter by **Cincinnati neighborhood** & **active dates** (All Active, Ending Soon / This Weekend, Festive Pre-Orders).
- **Verified Seller** badge on every live listing.
- Category-aware 1-tap action: **Request Order** / **Book Service** / **Claim Offer** (structured in-app request) + **WhatsApp** / **Call Seller** handoff.

### Seller View
- Dual login & onboarding with **Seller Verification Approval Flow** (phone + WhatsApp + private ID & local Cincinnati address check, plus Ohio Cottage Food acknowledgment).
- Post listings with pricing, photos, pickup/delivery/service area, deal badges, and **expiry date** (`available_until`).
- Select a monetization plan (Festive Pass, Monthly Plan, or Visibility Boost) and view metrics (views, WhatsApp taps, direct inquiries).

### Admin View (In-App Queue + Supabase Dashboard)
- Approve/reject seller verification requests with feedback.
- Manage **Cincinnati Weekend Deals** & **Festive Featured Banners** (`featured_banners` table).
- Moderate listings and activate v1 subscriptions/boosts (with Stripe Edge Function upgrade path for v2).

## 5. Technical Architecture
- **Mobile**: React Native (Expo SDK 58 + Expo Router + TypeScript), Android-first with iOS parity from the same codebase.
- **Backend**: Supabase (PostgreSQL + Auth + Storage + Row Level Security + Realtime + Edge Functions ready):
  - **Auth**: Customer, Seller, and Admin roles.
  - **Database**: 11 tables + `marketplace_feed` view with boost/festive priority ranking and expiry filtering.
  - **Storage**:
    - `listing-photos` (public read, Verified Sellers upload to own folder).
    - `seller-verification-docs` (private bucket — strictly Seller-own + Admin-only for ID & local address proof).
  - **Security**: Strict RLS on every table + PostgreSQL triggers preventing non-admin self-approval or role escalation; private verification documents & street addresses stored in a dedicated private table (`seller_verification_submissions`).
