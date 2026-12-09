# HaulHaven Moving Co. - Booking & Quote Management System

An internal demo and portfolio web application built for the HaulHaven brand. This project extends the existing HaulHaven website with a fully functional customer booking system and a secure admin dashboard.

## Features

### Customer Interface
- Quote Request Form: A validated form capturing essential move details including addresses, preferred date, service type, and property size.
- Database Integration: Submissions are securely saved to a Supabase PostgreSQL database.
- Reference ID: Automatically generates and returns a unique HH-XXXX reference ID upon successful submission.

### Admin Interface
- Secure Authentication: A protected dashboard utilizing Supabase Auth.
- Management Dashboard: View all incoming moving requests with live statistics (Total, New, Confirmed, Completed).
- Search and Filter: Quickly locate requests by name, phone, email, reference ID, status, or date.
- Status Updates: Open any request to view full details and update its status (New, Pending, Confirmed, Completed, Cancelled).

## Technology Stack
- Frontend: React (Vite), Tailwind CSS, React Router
- Backend and Database: Supabase (PostgreSQL, Auth, Row Level Security)
- Icons: Lucide React

## Setup and Local Development

To run this project locally, follow these steps.

### 1. Clone the Repository
```bash
git clone https://github.com/samia-imrann/haulhaven-moving.git
cd haulhaven-moving
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variables
You will need a Supabase project. Create a `.env.local` file in the root directory and add your Supabase credentials:
```env
VITE_SUPABASE_URL=https://ijewuwywttscuxtitoro.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_L4pl27gNMT8L6P5twR2Hsg_ZDq6HZ_G
```

### 4. Database Setup
Run the following SQL in your Supabase SQL Editor to create the table, sequence, and security policies:

```sql
create sequence public.booking_ref_seq start 1049;

create table public.bookings (
  id bigint primary key generated always as identity,
  ref_id text unique not null default 'HH-' || lpad(nextval('public.booking_ref_seq')::text, 4, '0'),
  full_name text not null,
  email text not null,
  phone text not null,
  pickup_address text not null,
  destination_address text not null,
  move_date date not null,
  service_type text not null,
  property_size text,
  notes text,
  status text not null default 'New' check (status in ('New', 'Pending', 'Confirmed', 'Completed', 'Cancelled')),
  created_at timestamptz not null default now()
);

grant usage on sequence public.booking_ref_seq to anon, authenticated;
grant insert on public.bookings to anon;
grant select, update on public.bookings to authenticated;

alter table public.bookings enable row level security;

create policy "Allow public insert" on public.bookings for insert to anon with check (true);
create policy "Allow authenticated full access" on public.bookings for all to authenticated using (true) with check (true);

create or replace function public.create_booking(
  p_full_name text, p_email text, p_phone text, p_pickup_address text, 
  p_destination_address text, p_move_date date, p_service_type text, 
  p_property_size text, p_notes text
) returns text language plpgsql security definer as $$
declare v_ref_id text;
begin
  insert into public.bookings (full_name, email, phone, pickup_address, destination_address, move_date, service_type, property_size, notes)
  values (p_full_name, p_email, p_phone, p_pickup_address, p_destination_address, p_move_date, p_service_type, p_property_size, p_notes)
  returning ref_id into v_ref_id;
  return v_ref_id;
end; $$;
```

### 5. Create an Admin User
Navigate to your Supabase Dashboard, go to Authentication, select Users, and click Add User. Create an email and password to use for logging into the `/admin` route.

### 6. Run the Application
```bash
npm run dev
```

## Screenshots

### Customer Booking Form
![Booking Form](./screenshots/booking-form.png)

### Confirmation Screen
![Success Screen](./screenshots/success-screen.png)

### Admin Dashboard
![Admin Dashboard](./screenshots/admin-dashboard.png)

### Admin Request Details & Status Update
![Admin Modal](./screenshots/admin-modal.png)

## Security Notes
- Row Level Security (RLS): Customers can only insert new bookings. They cannot read, update, or delete any data.
- Admin Access: Only authenticated users can read and update bookings.
- Hidden URL: The admin dashboard is accessible only at `/admin` and is not linked in the public navigation.
- Secret Keys: The `service_role` key is never exposed to the frontend.

Created as part of the HaulHaven Moving Co. portfolio project.