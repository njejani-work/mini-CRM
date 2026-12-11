-- Mini CRM sample data. Org A: Sahyadri Sales (most data). Org B: Coastal Traders (a little).
-- Empties every table that depends on organizations, so this file can be re-run.
TRUNCATE organizations CASCADE;

-- Organizations ------------------------------------------------------------
INSERT INTO organizations (id, name) VALUES
  ('aaaaaaaa-0000-4000-8000-000000000111', 'Sahyadri Sales Pvt Ltd'),
  ('aaaaaaaa-0000-4000-8000-000000000222', 'Coastal Traders');

-- Users: 2 in org A, 1 in org B ---------------------------------------------
INSERT INTO users (id, organization_id, email, name, phone, password_hash, role) VALUES
  ('bbbbbbbb-1000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000111',
   'navin@sahyadri.example', 'Navin Kulkarni', '+919820000001', 'not-a-real-hash', 'owner'),
  ('bbbbbbbb-1000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000111',
   'priya@sahyadri.example', 'Priya Kulkarni', '+919820000002', 'not-a-real-hash', 'admin'),
  ('bbbbbbbb-2000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000222',
   'barun@coastal.example', 'Barun Kulkarni', '+919820000003', 'not-a-real-hash', 'owner');

-- Companies: 3 in org A, 2 in org B (GSTIN starts with the state code) ------
INSERT INTO companies (id, organization_id, name, industry, gstin, city, state) VALUES
  ('cccccccc-1000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000111',
   'Kaveri Agro Foods', 'Food processing', '27AAACK1234A1Z5', 'Pune', 'Maharashtra'),
  ('cccccccc-1000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000111',
   'Petr Industries', 'Petrochemicals', '07AAACP1234A3Z5', 'Delhi', 'Delhi'),
  ('cccccccc-2000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000222',
   'palvo.ai', 'Artificial Intelligence', '19AAACL1234A1Z5', 'Kolkata', 'West Bengal'),
  ('cccccccc-1000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000111',
   'Kanak Agro', 'Food processing', '29AAACJ1234A1Z5', 'Bengaluru', 'Karnataka'),
  ('cccccccc-2000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000222',
   'Zwigato', 'Food delivery', '27AAACZ1274A1Z8', 'Mumbai', 'Maharashtra');

-- Contacts: 8 in org A (one with no company), 2 in org B --------------------
INSERT INTO contacts (id, organization_id, company_id, first_name, last_name, email, phone, owner_id) VALUES
  ('dddddddd-1000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000001',
   'Rahul', 'Deshpande', 'rahul@kaveri.example', '+919820000101', 'bbbbbbbb-1000-4000-8000-000000000001'),
  ('dddddddd-1000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000001',
   'Sneha', 'Patil', 'sneha@kaveri.example', '+919820000102', 'bbbbbbbb-1000-4000-8000-000000000002'),
  ('dddddddd-1000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000002',
   'Amit', 'Verma', 'amit@petr.example', '+919820000103', 'bbbbbbbb-1000-4000-8000-000000000001'),
  ('dddddddd-1000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000002',
   'Kavya', 'Iyer', 'kavya@petr.example', '+919820000104', 'bbbbbbbb-1000-4000-8000-000000000002'),
  ('dddddddd-1000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000004',
   'Suresh', 'Gowda', 'suresh@kanak.example', '+919820000105', 'bbbbbbbb-1000-4000-8000-000000000002'),
  ('dddddddd-1000-4000-8000-000000000006', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000004',
   'Divya', 'Rao', 'divya@kanak.example', '+919820000106', 'bbbbbbbb-1000-4000-8000-000000000001'),
  ('dddddddd-1000-4000-8000-000000000007', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000001',
   'Imran', 'Shaikh', 'imran@kaveri.example', '+919820000107', 'bbbbbbbb-1000-4000-8000-000000000001'),
  ('dddddddd-1000-4000-8000-000000000008', 'aaaaaaaa-0000-4000-8000-000000000111', NULL,
   'Anjali', 'Mehta', 'anjali@consultant.example', '+919820000108', 'bbbbbbbb-1000-4000-8000-000000000002'),
  ('dddddddd-2000-4000-8000-000000000009', 'aaaaaaaa-0000-4000-8000-000000000222', 'cccccccc-2000-4000-8000-000000000003',
   'Arnab', 'Banerjee', 'arnab@palvo.example', '+919820000109', 'bbbbbbbb-2000-4000-8000-000000000003'),
  ('dddddddd-2000-4000-8000-000000000010', 'aaaaaaaa-0000-4000-8000-000000000222', 'cccccccc-2000-4000-8000-000000000005',
   'Fatima', 'Khan', 'fatima@zwigato.example', '+919820000110', 'bbbbbbbb-2000-4000-8000-000000000003');

-- Deals: 7 in org A covering every stage, 1 in org B (value in paise) -------
INSERT INTO deals (id, organization_id, company_id, contact_id, title, value_paise, stage, expected_close, owner_id) VALUES
  ('eeeeeeee-1000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000001', 'dddddddd-1000-4000-8000-000000000001',
   'Packaging line upgrade', 25000000, 'proposal', CURRENT_DATE + 30, 'bbbbbbbb-1000-4000-8000-000000000001'),    -- ₹2,50,000
  ('eeeeeeee-1000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000001', 'dddddddd-1000-4000-8000-000000000002',
   'Cold storage sensors', 8500000, 'lead', CURRENT_DATE + 60, 'bbbbbbbb-1000-4000-8000-000000000002'),             -- ₹85,000
  ('eeeeeeee-1000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000002', 'dddddddd-1000-4000-8000-000000000003',
   'Annual maintenance contract', 120000000, 'qualified', CURRENT_DATE + 45, 'bbbbbbbb-1000-4000-8000-000000000001'), -- ₹12,00,000
  ('eeeeeeee-1000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000002', 'dddddddd-1000-4000-8000-000000000004',
   'Safety audit software', 34000000, 'qualified', CURRENT_DATE + 20, 'bbbbbbbb-1000-4000-8000-000000000002'),       -- ₹3,40,000
  ('eeeeeeee-1000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000004', 'dddddddd-1000-4000-8000-000000000005',
   'Warehouse barcode system', 56000000, 'proposal', CURRENT_DATE + 15, 'bbbbbbbb-1000-4000-8000-000000000002'),     -- ₹5,60,000
  ('eeeeeeee-1000-4000-8000-000000000006', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000004', 'dddddddd-1000-4000-8000-000000000006',
   'ERP integration', 210000000, 'won', CURRENT_DATE - 10, 'bbbbbbbb-1000-4000-8000-000000000001'),                  -- ₹21,00,000
  ('eeeeeeee-1000-4000-8000-000000000007', 'aaaaaaaa-0000-4000-8000-000000000111', 'cccccccc-1000-4000-8000-000000000001', 'dddddddd-1000-4000-8000-000000000007',
   'Fleet GPS trackers', 15000000, 'lost', CURRENT_DATE - 5, 'bbbbbbbb-1000-4000-8000-000000000001'),                -- ₹1,50,000
  ('eeeeeeee-2000-4000-8000-000000000008', 'aaaaaaaa-0000-4000-8000-000000000222', 'cccccccc-2000-4000-8000-000000000003', 'dddddddd-2000-4000-8000-000000000009',
   'Data labelling pilot', 40000000, 'proposal', CURRENT_DATE + 25, 'bbbbbbbb-2000-4000-8000-000000000003');         -- ₹4,00,000

-- Tasks: org A has 2 overdue, 1 due today, 1 future, 1 done; org B has 1 overdue
INSERT INTO tasks (id, organization_id, title, due_at, done_at, assignee_id, contact_id, deal_id) VALUES
  ('ffffffff-1000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000111', 'Call Rahul about the quote',
   now() - interval '2 days', NULL, 'bbbbbbbb-1000-4000-8000-000000000001', 'dddddddd-1000-4000-8000-000000000001', 'eeeeeeee-1000-4000-8000-000000000001'),
  ('ffffffff-1000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000111', 'Send revised AMC terms to Amit',
   now() - interval '1 day', NULL, 'bbbbbbbb-1000-4000-8000-000000000001', 'dddddddd-1000-4000-8000-000000000003', 'eeeeeeee-1000-4000-8000-000000000003'),
  ('ffffffff-1000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000111', 'Demo the barcode scanner to Suresh',
   date_trunc('day', now()) + interval '23 hours', NULL, 'bbbbbbbb-1000-4000-8000-000000000002', 'dddddddd-1000-4000-8000-000000000005', 'eeeeeeee-1000-4000-8000-000000000005'),
  ('ffffffff-1000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000111', 'Prepare the Kanak onboarding plan',
   now() + interval '5 days', NULL, 'bbbbbbbb-1000-4000-8000-000000000002', NULL, 'eeeeeeee-1000-4000-8000-000000000006'),
  ('ffffffff-1000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000111', 'Send a thank-you note to Divya',
   now() - interval '3 days', now() - interval '2 days', 'bbbbbbbb-1000-4000-8000-000000000002', 'dddddddd-1000-4000-8000-000000000006', NULL),
  ('ffffffff-2000-4000-8000-000000000006', 'aaaaaaaa-0000-4000-8000-000000000222', 'Follow up with Arnab on pilot scope',
   now() - interval '1 day', NULL, 'bbbbbbbb-2000-4000-8000-000000000003', 'dddddddd-2000-4000-8000-000000000009', 'eeeeeeee-2000-4000-8000-000000000008');
