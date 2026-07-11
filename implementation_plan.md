# Implementation Plan - KittyBook Phase 1 (Revised)

This document outlines the revised technical design, architecture, and step-by-step development plan for Phase 1 of KittyBook, incorporating feedback on abstractions, schemas, soft deletes, and branding.

---

## 1. Development Philosophy
We adhere to the following core engineering principle:
> *Build only what is required for the current phase while keeping the architecture extensible. Avoid introducing complexity solely for hypothetical future requirements. If a design significantly increases implementation complexity without delivering immediate user value, document it and discuss it before implementation.*

---

## 2. Folder Structure

We will initialize a React + TypeScript + Vite project with TailwindCSS. The folder structure is designed to decouple UI from backend logic.

```
kittybook/
├── public/                   # Static assets, PWA icons, manifest.json
│   ├── favicon.ico
│   ├── icon-192.png
│   ├── icon-512.png
│   └── screenshot-mobile.png
├── src/
│   ├── assets/               # Local UI assets (logos, placeholder graphics)
│   ├── components/           # Reusable, global UI components
│   │   ├── ui/               # Base controls (Button, Input, Card, Modal, SearchBar)
│   │   └── layout/           # App containers (Header, BottomNav, MobileContainer)
│   ├── config/               # Configuration (supabaseClient.ts, constants.ts)
│   ├── db/                   # Database migrations & schemas
│   │   └── schema.sql
│   ├── hooks/                # Custom React hooks (React Query integrations)
│   │   ├── useAuth.ts        # UI-facing auth state hooks
│   │   ├── useGroups.ts      # Group query & mutation hooks
│   │   └── useMembers.ts     # Member query & mutation hooks
│   ├── pages/                # Page components
│   │   ├── auth/             # Login, Register
│   │   ├── dashboard/        # Dashboard with quick actions & metrics
│   │   ├── groups/           # Group List, Detail View, Group Create/Edit Form
│   │   └── members/          # Member List, Add/Edit Member Form
│   ├── routes/               # Routing configuration & guards
│   │   ├── AppRoutes.tsx
│   │   └── ProtectedRoute.tsx
│   ├── services/             # Abstraction services (decouples Supabase from UI)
│   │   ├── authService.ts    # AuthService interface & Supabase implementation
│   │   └── dbService.ts      # Database communication wrapper
│   ├── types/                # TypeScript type definitions
│   │   └── index.ts
│   ├── utils/                # Utilities
│   │   ├── phone.ts          # Phone number normalization logic
│   │   └── formatters.ts     # Currency/Date formatters
│   ├── App.tsx               # Entry provider wrappers (QueryClient, AuthProvider)
│   ├── index.css             # Tailwind setup and theme variables
│   ├── main.tsx              # React mounting root
│   ├── registerSW.ts         # Service worker setup
│   └── vite-env.d.ts
├── DECISIONS.md              # Architectural decisions log
├── tailwind.config.js        # Theme colors and touch target spacing
├── tsconfig.json             # TS compiler configuration
├── vite.config.ts            # Vite bundler with VitePWA setup
└── package.json
```

---

## 3. Database Schema (PostgreSQL on Supabase)

To eliminate member duplication across groups managed by the same organizer and to ease future customer magic links, we transition from direct nesting to a **normalized member model** using a join table.

```mermaid
erDiagram
    auth_users {
        uuid id PK
        string email
    }
    Organisers {
        uuid id PK "FK references auth.users"
        string name
        string phone "unique"
        timestamp_tz created_at
        timestamp_tz updated_at
    }
    Groups {
        uuid id PK
        uuid organiser_id FK "references Organisers.id"
        string name
        numeric monthly_amount
        int duration
        string group_type "'fixed' | 'variable'"
        string status "'active' | 'completed' | 'archived'"
        date start_date
        timestamp_tz created_at
        timestamp_tz updated_at
        timestamp_tz deleted_at
    }
    Members {
        uuid id PK
        uuid organiser_id FK "references Organisers.id"
        string name
        string phone
        boolean active
        timestamp_tz created_at
        timestamp_tz updated_at
        timestamp_tz deleted_at
    }
    GroupMembers {
        uuid id PK
        uuid group_id FK "references Groups.id"
        uuid member_id FK "references Members.id"
        timestamp_tz created_at
        timestamp_tz updated_at
        timestamp_tz deleted_at
    }

    auth_users ||--|| Organisers : "1:1 profile"
    Organisers ||--o{ Groups : "manages"
    Organisers ||--o{ Members : "manages"
    Groups ||--o{ GroupMembers : "contains"
    Members ||--o{ GroupMembers : "joins"
```

### Table DDL (including Soft Delete & Auditing)

We implement **Option A** (`deleted_at` timestamp) for soft deletes and standard auditing fields (`created_at`, `updated_at`). An automated database trigger handles setting `updated_at`.

```sql
-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Automated updated_at function
create or replace function update_modified_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

-- 1. ORGANISERS TABLE
create table public.organisers (
    id uuid references auth.users on delete cascade primary key,
    name text not null,
    phone text not null unique,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create trigger update_organisers_modtime 
before update on public.organisers 
for each row execute function update_modified_column();

-- 2. GROUPS TABLE
create table public.groups (
    id uuid default gen_random_uuid() primary key,
    organiser_id uuid references public.organisers(id) on delete cascade not null,
    name text not null,
    monthly_amount numeric(12, 2) not null check (monthly_amount > 0),
    duration integer not null check (duration > 0),
    group_type text not null check (group_type in ('fixed', 'variable')),
    status text not null default 'active' check (status in ('active', 'completed', 'archived')),
    start_date date not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone -- Soft delete column
);

create trigger update_groups_modtime 
before update on public.groups 
for each row execute function update_modified_column();

-- 3. MEMBERS TABLE (Unique to Organizer)
create table public.members (
    id uuid default gen_random_uuid() primary key,
    organiser_id uuid references public.organisers(id) on delete cascade not null,
    name text not null,
    phone text, -- Optional member phone, unique per organiser if provided
    active boolean default true not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone
);

create trigger update_members_modtime 
before update on public.members 
for each row execute function update_modified_column();

-- 4. GROUP MEMBERS (Join table linking Members to Groups)
create table public.group_members (
    id uuid default gen_random_uuid() primary key,
    group_id uuid references public.groups(id) on delete cascade not null,
    member_id uuid references public.members(id) on delete cascade not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone,
    
    constraint unique_group_member unique(group_id, member_id)
);

create trigger update_group_members_modtime 
before update on public.group_members 
for each row execute function update_modified_column();
```

### Performance & Soft-Delete Filter Indexes
```sql
create index idx_groups_organiser_active on public.groups(organiser_id) where (deleted_at is null);
create index idx_members_organiser_active on public.members(organiser_id) where (deleted_at is null);
create index idx_group_members_group_active on public.group_members(group_id) where (deleted_at is null);
```

---

## 4. Authentication Layer Abstraction

To decouple the UI from Supabase Auth implementation, we introduce an `AuthService` interface. The React UI and hooks will strictly call `AuthService` methods.

### AuthService Interface (`src/services/authService.ts`)

```typescript
export interface UserSession {
  uid: string;
  phone: string;
  name?: string;
}

export interface IAuthService {
  login(phone: string, pin: string): Promise<UserSession>;
  register(name: string, phone: string, pin: string): Promise<UserSession>;
  logout(): Promise<void>;
  getCurrentSession(): Promise<UserSession | null>;
  onSessionChange(callback: (session: UserSession | null) => void): () => void;
}
```
* **Supabase Implementation Details:** Under the hood, `SupabaseAuthService` will map `phone` input to `[normalized_phone]@kittybook.app` and `pin` to `password` internally, concealing email logic from the frontend application entirely.

---

## 5. Phone Number Handling

We introduce a normalization utility to clean Indian input formats before database operations.

### Normalization Logic (`src/utils/phone.ts`)
```typescript
export function normalizePhoneNumber(input: string): string {
  // Strip non-numeric characters (except plus sign)
  let cleaned = input.replace(/[^\d+]/g, '');
  
  // If it starts with +91 and has 12 trailing digits, return as-is
  if (cleaned.startsWith('+91') && cleaned.length === 13) {
    return cleaned;
  }
  
  // If it starts with 91 and has 12 digits, prepend plus
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return `+${cleaned}`;
  }
  
  // If it is 10 digits, prepend +91 (Standard Indian format fallback)
  if (cleaned.length === 10) {
    return `+91${cleaned}`;
  }
  
  // Return the cleaned string and let backend/zod schema validation run if invalid
  return cleaned;
}
```

---

## 6. Dashboard & Search Integration

### Dashboard Layout & Metrics
* **Key Metrics Cards:**
  1. **Active Groups:** Count of groups with `status = 'active'` and `deleted_at is null`.
  2. **Completed Groups:** Count of groups with `status = 'completed'` and `deleted_at is null`.
  3. **Total Members:** Unique count of members with `active = true` and `deleted_at is null`.
* **Quick Actions Panel:** Large, touch-friendly buttons for:
  - "Create New Group" (`/groups/new`)
  - "Add New Member" (`/groups/:id/members/new` or global members drawer)
* **Recent Activity Feed:** Scrollable history list showing events such as:
  - "Group 'July Gold Circle' created"
  - "Member 'Amit Kumar' added"

### Lightweight Search Implementation
* A search bar will be available on the **Dashboard** and **Groups List** page.
* Operates client-side or as a simple database query matching:
  - Groups whose name contains the search term.
  - Members whose name or phone number contains the search term.
* Displays distinct search result lists (Groups and Members) with immediate tap routes.

---

## 7. Branding & PWA Foundation

Phase 1 establishes the mobile branding and progressive install architecture:
* **App Name:** KittyBook
* **Theme Color:** Deep Indigo (`#312E81`) and Warm Gold (`#D97706`), conveying secure financial bookkeeping and community savings circles.
* **Manifest & Assets:** Setup `public/manifest.json` referencing standardized icons (`icon-192.png`, `icon-512.png`) and support splash screen layout configurations for iOS and Android.
* **Install Banner / Prompt:** Capture the browser's `beforeinstallprompt` event and expose a clean, floating "Add to Home Screen" card on the dashboard if the app is not already installed.
* **UI styling:** High contrast, minimal typing, and touch targets sizing minimum of **48px x 48px** to guarantee mobile comfort.

---

## 8. Row Level Security (RLS) Policies

All queries include checks on `deleted_at is null` alongside organizer ownership.

1. **`organisers` Table:**
   ```sql
   alter table public.organisers enable row level security;
   create policy "Organisers can view their own profile" on public.organisers for select using (auth.uid() = id);
   create policy "Organisers can update their own profile" on public.organisers for update using (auth.uid() = id);
   ```

2. **`groups` Table:**
   ```sql
   alter table public.groups enable row level security;
   create policy "Organisers can manage their own groups" on public.groups for all 
   using (auth.uid() = organiser_id and deleted_at is null);
   ```

3. **`members` Table:**
   ```sql
   alter table public.members enable row level security;
   create policy "Organisers can manage their members" on public.members for all 
   using (auth.uid() = organiser_id and deleted_at is null);
   ```

4. **`group_members` Table:**
   ```sql
   alter table public.group_members enable row level security;
   create policy "Organisers can manage connections in their groups" on public.group_members for all 
   using (
       exists (
           select 1 from public.groups 
           where public.groups.id = public.group_members.group_id 
           and public.groups.organiser_id = auth.uid()
       )
       and deleted_at is null
   );
   ```

---

## 9. Customer Experience & Future Roadmap

To ensure alignment across development cycles, our roadmap places the customer dashboard in later stages as a friction-free experience.

* **Phase 1: Organiser Portal:** Registration, Login, Dashboard, Group CRUD, and Member Management with soft deletes and search.
* **Phase 2: Cycle Management & Calculations:** Cycle entries, offline auctions results recording, dividend and contribution calculation engine.
* **Phase 3: WhatsApp Message Generator:** Direct template copy-paste and single-tap `wa.me` chat redirect (no API backend dependency).
* **Phase 4: Payment Tracking:** Per-member payment collection statuses for individual cycles, history logs, and notes.
* **Phase 5: Read-Only Customer Portal (Magic Link):** 
  - Members receive a secure URL (`https://kittybook.app/m/<cryptographic-token>`).
  - Opens a read-only passbook.
  - Zero login or app installation required.
  - Show member's active groups, dues, and payment histories.
* **Phase 6: Advanced Reports & Multi-lingual:** Search, exports, regional languages, and advanced reports.

---

## 10. Verification Plan

### Automated Checks
- **Typing & Compilation:** Run `tsc --noEmit` and Vite build check.
- **Form Normalization Verification:** Unit tests for `normalizePhoneNumber` outputs.

### Manual Checks
- **Auth Layer Decoupling:** Simulate changing auth providers by verifying that UI pages only consume `AuthService`.
- **Soft Delete Validation:** Delete a group, then verify via Supabase dashboard that `deleted_at` is populated and that the group no longer appears on the dashboard or search results.
- **Search Verification:** Test searching for members by partial name or phone digits, verifying rapid dashboard lookup.
