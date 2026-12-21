// Mini CRM sample data, ported from db/sql/002_seed.sql.
// Org A: Sahyadri Sales (most data). Org B: Coastal Traders (a little), for isolation tests.
import { prisma } from '../src/db.js';
import { hashPassword } from '../src/lib/password.js';

const daysFromNow = (n: number) => new Date(Date.now() + n * 86_400_000);
const todayAt = (hour: number) => new Date(new Date().setHours(hour, 0, 0, 0));

// Organizations
const SAHYADRI = 'aaaaaaaa-0000-4000-8000-000000000111';
const COASTAL = 'aaaaaaaa-0000-4000-8000-000000000222';

// Users
const NAVIN = 'bbbbbbbb-1000-4000-8000-000000000001';
const PRIYA = 'bbbbbbbb-1000-4000-8000-000000000002';
const BARUN = 'bbbbbbbb-2000-4000-8000-000000000003';
const RAVI = 'bbbbbbbb-1000-4000-8000-000000000004'; // a plain member, for role tests

// Companies
const KAVERI = 'cccccccc-1000-4000-8000-000000000001';
const PETR = 'cccccccc-1000-4000-8000-000000000002';
const PALVO = 'cccccccc-2000-4000-8000-000000000003';
const KANAK = 'cccccccc-1000-4000-8000-000000000004';
const ZWIGATO = 'cccccccc-2000-4000-8000-000000000005';

// Contacts
const RAHUL = 'dddddddd-1000-4000-8000-000000000001';
const SNEHA = 'dddddddd-1000-4000-8000-000000000002';
const AMIT = 'dddddddd-1000-4000-8000-000000000003';
const KAVYA = 'dddddddd-1000-4000-8000-000000000004';
const SURESH = 'dddddddd-1000-4000-8000-000000000005';
const DIVYA = 'dddddddd-1000-4000-8000-000000000006';
const IMRAN = 'dddddddd-1000-4000-8000-000000000007';
const ANJALI = 'dddddddd-1000-4000-8000-000000000008';
const ARNAB = 'dddddddd-2000-4000-8000-000000000009';
const FATIMA = 'dddddddd-2000-4000-8000-000000000010';

// Deals
const PACKAGING = 'eeeeeeee-1000-4000-8000-000000000001';
const AMC = 'eeeeeeee-1000-4000-8000-000000000003';
const BARCODE = 'eeeeeeee-1000-4000-8000-000000000005';
const ERP = 'eeeeeeee-1000-4000-8000-000000000006';
const PILOT = 'eeeeeeee-2000-4000-8000-000000000008';

async function main() {
  // Every seeded user signs in with this password. Development and tests only.
  const passwordHash = await hashPassword('minicrm-dev-pass');

  // Deleting the organizations cascades to every other table, so the seed can be re-run
  await prisma.organization.deleteMany();

  await prisma.organization.createMany({
    data: [
      { id: SAHYADRI, name: 'Sahyadri Sales Pvt Ltd' },
      { id: COASTAL, name: 'Coastal Traders' },
    ],
  });

  await prisma.user.createMany({
    data: [
      {
        id: NAVIN,
        organizationId: SAHYADRI,
        email: 'navin@sahyadri.example',
        name: 'Navin Kulkarni',
        phone: '+919820000001',
        passwordHash: passwordHash,
        role: 'owner',
      },
      {
        id: PRIYA,
        organizationId: SAHYADRI,
        email: 'priya@sahyadri.example',
        name: 'Priya Kulkarni',
        phone: '+919820000002',
        passwordHash: passwordHash,
        role: 'admin',
      },
      {
        id: BARUN,
        organizationId: COASTAL,
        email: 'barun@coastal.example',
        name: 'Barun Kulkarni',
        phone: '+919820000003',
        passwordHash: passwordHash,
        role: 'owner',
      },
      {
        id: RAVI,
        organizationId: SAHYADRI,
        email: 'ravi@sahyadri.example',
        name: 'Ravi Deshpande',
        phone: '+919820000004',
        passwordHash: passwordHash,
        role: 'member',
      },
    ],
  });

  await prisma.company.createMany({
    data: [
      {
        id: KAVERI,
        organizationId: SAHYADRI,
        name: 'Kaveri Agro Foods',
        industry: 'Food processing',
        gstin: '27AAACK1234A1Z5',
        city: 'Pune',
        state: 'Maharashtra',
      },
      {
        id: PETR,
        organizationId: SAHYADRI,
        name: 'Petr Industries',
        industry: 'Petrochemicals',
        gstin: '07AAACP1234A3Z5',
        city: 'Delhi',
        state: 'Delhi',
      },
      {
        id: PALVO,
        organizationId: COASTAL,
        name: 'palvo.ai',
        industry: 'Artificial Intelligence',
        gstin: '19AAACL1234A1Z5',
        city: 'Kolkata',
        state: 'West Bengal',
      },
      {
        id: KANAK,
        organizationId: SAHYADRI,
        name: 'Kanak Agro',
        industry: 'Food processing',
        gstin: '29AAACJ1234A1Z5',
        city: 'Bengaluru',
        state: 'Karnataka',
      },
      {
        id: ZWIGATO,
        organizationId: COASTAL,
        name: 'Zwigato',
        industry: 'Food delivery',
        gstin: '27AAACZ1274A1Z8',
        city: 'Mumbai',
        state: 'Maharashtra',
      },
    ],
  });

  await prisma.contact.createMany({
    data: [
      {
        id: RAHUL,
        organizationId: SAHYADRI,
        companyId: KAVERI,
        firstName: 'Rahul',
        lastName: 'Deshpande',
        email: 'rahul@kaveri.example',
        phone: '+919820000101',
        ownerId: NAVIN,
      },
      {
        id: SNEHA,
        organizationId: SAHYADRI,
        companyId: KAVERI,
        firstName: 'Sneha',
        lastName: 'Patil',
        email: 'sneha@kaveri.example',
        phone: '+919820000102',
        ownerId: PRIYA,
      },
      {
        id: AMIT,
        organizationId: SAHYADRI,
        companyId: PETR,
        firstName: 'Amit',
        lastName: 'Verma',
        email: 'amit@petr.example',
        phone: '+919820000103',
        ownerId: NAVIN,
      },
      {
        id: KAVYA,
        organizationId: SAHYADRI,
        companyId: PETR,
        firstName: 'Kavya',
        lastName: 'Iyer',
        email: 'kavya@petr.example',
        phone: '+919820000104',
        ownerId: PRIYA,
      },
      {
        id: SURESH,
        organizationId: SAHYADRI,
        companyId: KANAK,
        firstName: 'Suresh',
        lastName: 'Gowda',
        email: 'suresh@kanak.example',
        phone: '+919820000105',
        ownerId: PRIYA,
      },
      {
        id: DIVYA,
        organizationId: SAHYADRI,
        companyId: KANAK,
        firstName: 'Divya',
        lastName: 'Rao',
        email: 'divya@kanak.example',
        phone: '+919820000106',
        ownerId: NAVIN,
      },
      {
        id: IMRAN,
        organizationId: SAHYADRI,
        companyId: KAVERI,
        firstName: 'Imran',
        lastName: 'Shaikh',
        email: 'imran@kaveri.example',
        phone: '+919820000107',
        ownerId: NAVIN,
      },
      {
        id: ANJALI,
        organizationId: SAHYADRI,
        companyId: null,
        firstName: 'Anjali',
        lastName: 'Mehta',
        email: 'anjali@consultant.example',
        phone: '+919820000108',
        ownerId: PRIYA,
      },
      {
        id: ARNAB,
        organizationId: COASTAL,
        companyId: PALVO,
        firstName: 'Arnab',
        lastName: 'Banerjee',
        email: 'arnab@palvo.example',
        phone: '+919820000109',
        ownerId: BARUN,
      },
      {
        id: FATIMA,
        organizationId: COASTAL,
        companyId: ZWIGATO,
        firstName: 'Fatima',
        lastName: 'Khan',
        email: 'fatima@zwigato.example',
        phone: '+919820000110',
        ownerId: BARUN,
      },
    ],
  });

  // valuePaise is a BigInt: the trailing n. ₹2,50,000 = 2,50,000 × 100 paise = 25000000n
  await prisma.deal.createMany({
    data: [
      {
        id: PACKAGING,
        organizationId: SAHYADRI,
        companyId: KAVERI,
        contactId: RAHUL,
        ownerId: NAVIN,
        title: 'Packaging line upgrade',
        valuePaise: 25000000n,
        stage: 'proposal',
        expectedClose: daysFromNow(30),
      }, // ₹2,50,000
      {
        id: 'eeeeeeee-1000-4000-8000-000000000002',
        organizationId: SAHYADRI,
        companyId: KAVERI,
        contactId: SNEHA,
        ownerId: PRIYA,
        title: 'Cold storage sensors',
        valuePaise: 8500000n,
        stage: 'lead',
        expectedClose: daysFromNow(60),
      }, // ₹85,000
      {
        id: AMC,
        organizationId: SAHYADRI,
        companyId: PETR,
        contactId: AMIT,
        ownerId: NAVIN,
        title: 'Annual maintenance contract',
        valuePaise: 120000000n,
        stage: 'qualified',
        expectedClose: daysFromNow(45),
      }, // ₹12,00,000
      {
        id: 'eeeeeeee-1000-4000-8000-000000000004',
        organizationId: SAHYADRI,
        companyId: PETR,
        contactId: KAVYA,
        ownerId: PRIYA,
        title: 'Safety audit software',
        valuePaise: 34000000n,
        stage: 'qualified',
        expectedClose: daysFromNow(20),
      }, // ₹3,40,000
      {
        id: BARCODE,
        organizationId: SAHYADRI,
        companyId: KANAK,
        contactId: SURESH,
        ownerId: PRIYA,
        title: 'Warehouse barcode system',
        valuePaise: 56000000n,
        stage: 'proposal',
        expectedClose: daysFromNow(15),
      }, // ₹5,60,000
      {
        id: ERP,
        organizationId: SAHYADRI,
        companyId: KANAK,
        contactId: DIVYA,
        ownerId: NAVIN,
        title: 'ERP integration',
        valuePaise: 210000000n,
        stage: 'won',
        expectedClose: daysFromNow(-10),
      }, // ₹21,00,000
      {
        id: 'eeeeeeee-1000-4000-8000-000000000007',
        organizationId: SAHYADRI,
        companyId: KAVERI,
        contactId: IMRAN,
        ownerId: NAVIN,
        title: 'Fleet GPS trackers',
        valuePaise: 15000000n,
        stage: 'lost',
        expectedClose: daysFromNow(-5),
      }, // ₹1,50,000
      {
        id: PILOT,
        organizationId: COASTAL,
        companyId: PALVO,
        contactId: ARNAB,
        ownerId: BARUN,
        title: 'Data labelling pilot',
        valuePaise: 40000000n,
        stage: 'proposal',
        expectedClose: daysFromNow(25),
      }, // ₹4,00,000
    ],
  });

  // Sahyadri: 2 overdue (Navin), 1 due today and 1 future (Priya), 1 done. Coastal: 1 overdue (Barun).
  await prisma.task.createMany({
    data: [
      {
        id: 'ffffffff-1000-4000-8000-000000000001',
        organizationId: SAHYADRI,
        title: 'Call Rahul about the quote',
        dueAt: daysFromNow(-2),
        assigneeId: NAVIN,
        contactId: RAHUL,
        dealId: PACKAGING,
      },
      {
        id: 'ffffffff-1000-4000-8000-000000000002',
        organizationId: SAHYADRI,
        title: 'Send revised AMC terms to Amit',
        dueAt: daysFromNow(-1),
        assigneeId: NAVIN,
        contactId: AMIT,
        dealId: AMC,
      },
      {
        id: 'ffffffff-1000-4000-8000-000000000003',
        organizationId: SAHYADRI,
        title: 'Demo the barcode scanner to Suresh',
        dueAt: todayAt(23),
        assigneeId: PRIYA,
        contactId: SURESH,
        dealId: BARCODE,
      },
      {
        id: 'ffffffff-1000-4000-8000-000000000004',
        organizationId: SAHYADRI,
        title: 'Prepare the Kanak onboarding plan',
        description: 'Kick-off agenda, contacts and first-month milestones',
        dueAt: daysFromNow(5),
        assigneeId: PRIYA,
        dealId: ERP,
      },
      {
        id: 'ffffffff-1000-4000-8000-000000000005',
        organizationId: SAHYADRI,
        title: 'Send a thank-you note to Divya',
        dueAt: daysFromNow(-3),
        doneAt: daysFromNow(-2),
        assigneeId: PRIYA,
        contactId: DIVYA,
      },
      {
        id: 'ffffffff-2000-4000-8000-000000000006',
        organizationId: COASTAL,
        title: 'Follow up with Arnab on pilot scope',
        dueAt: daysFromNow(-1),
        assigneeId: BARUN,
        contactId: ARNAB,
        dealId: PILOT,
      },
    ],
  });

  // Activities: a timeline for contacts and deals. Coastal gets one, for isolation tests.
  await prisma.activity.createMany({
    data: [
      {
        id: 'abababab-1000-4000-8000-000000000001',
        organizationId: SAHYADRI,
        type: 'call',
        authorId: NAVIN,
        contactId: RAHUL,
        dealId: PACKAGING,
        occurredAt: daysFromNow(-12),
        body: 'Intro call. Rahul wants to replace two manual packing stations before the Diwali rush.',
      },
      {
        id: 'abababab-1000-4000-8000-000000000002',
        organizationId: SAHYADRI,
        type: 'meeting',
        authorId: NAVIN,
        contactId: RAHUL,
        dealId: PACKAGING,
        occurredAt: daysFromNow(-8),
        body: 'Site visit at the Pune plant. Measured the line and agreed on a phased upgrade.',
      },
      {
        id: 'abababab-1000-4000-8000-000000000003',
        organizationId: SAHYADRI,
        type: 'email',
        authorId: NAVIN,
        contactId: RAHUL,
        dealId: PACKAGING,
        occurredAt: daysFromNow(-5),
        body: 'Sent the proposal for Rs 2,50,000 with a 30-day validity.',
      },
      {
        id: 'abababab-1000-4000-8000-000000000004',
        organizationId: SAHYADRI,
        type: 'note',
        authorId: PRIYA,
        contactId: SNEHA,
        dealId: 'eeeeeeee-1000-4000-8000-000000000002',
        occurredAt: daysFromNow(-3),
        body: 'Prefers calls after 4 pm. Budget approval expected next quarter.',
      },
      {
        id: 'abababab-1000-4000-8000-000000000005',
        organizationId: SAHYADRI,
        type: 'call',
        authorId: NAVIN,
        contactId: AMIT,
        dealId: AMC,
        occurredAt: daysFromNow(-4),
        body: 'Amit asked for a quarterly payment option on the AMC.',
      },
      {
        id: 'abababab-1000-4000-8000-000000000006',
        organizationId: SAHYADRI,
        type: 'meeting',
        authorId: PRIYA,
        contactId: DIVYA,
        dealId: ERP,
        occurredAt: daysFromNow(-11),
        body: 'Final negotiation. Signed the purchase order for the ERP integration.',
      },
      {
        id: 'abababab-1000-4000-8000-000000000007',
        organizationId: SAHYADRI,
        type: 'note',
        authorId: PRIYA,
        contactId: ANJALI,
        occurredAt: daysFromNow(-1),
        body: 'Independent consultant; can refer us to two food-processing firms in Nashik.',
      },
      {
        id: 'abababab-2000-4000-8000-000000000008',
        organizationId: COASTAL,
        type: 'email',
        authorId: BARUN,
        contactId: ARNAB,
        dealId: PILOT,
        occurredAt: daysFromNow(-6),
        body: 'Shared sample datasets and a pilot timeline of four weeks.',
      },
    ],
  });

  // Audit log: who changed what. entityId points at the changed record.
  await prisma.auditLog.createMany({
    data: [
      {
        organizationId: SAHYADRI,
        actorId: NAVIN,
        action: 'create',
        entity: 'deal',
        entityId: PACKAGING,
        changes: { title: 'Packaging line upgrade', stage: 'lead' },
        createdAt: daysFromNow(-12),
      },
      {
        organizationId: SAHYADRI,
        actorId: NAVIN,
        action: 'update',
        entity: 'deal',
        entityId: PACKAGING,
        changes: { stage: { from: 'qualified', to: 'proposal' } },
        createdAt: daysFromNow(-5),
      },
      {
        organizationId: SAHYADRI,
        actorId: PRIYA,
        action: 'update',
        entity: 'deal',
        entityId: ERP,
        changes: { stage: { from: 'proposal', to: 'won' } },
        createdAt: daysFromNow(-10),
      },
      {
        organizationId: SAHYADRI,
        actorId: PRIYA,
        action: 'create',
        entity: 'contact',
        entityId: ANJALI,
        changes: { firstName: 'Anjali', lastName: 'Mehta' },
        createdAt: daysFromNow(-2),
      },
      {
        organizationId: SAHYADRI,
        actorId: NAVIN,
        action: 'update',
        entity: 'contact',
        entityId: RAHUL,
        changes: { phone: { from: '+919820000199', to: '+919820000101' } },
        createdAt: daysFromNow(-7),
      },
      {
        organizationId: COASTAL,
        actorId: BARUN,
        action: 'create',
        entity: 'deal',
        entityId: PILOT,
        changes: { title: 'Data labelling pilot', stage: 'lead' },
        createdAt: daysFromNow(-9),
      },
    ],
  });

  // Count what actually landed, so a missing table shows up immediately
  const counts = {
    organizations: await prisma.organization.count(),
    users: await prisma.user.count(),
    companies: await prisma.company.count(),
    contacts: await prisma.contact.count(),
    deals: await prisma.deal.count(),
    tasks: await prisma.task.count(),
    activities: await prisma.activity.count(),
    auditLogs: await prisma.auditLog.count(),
  };
  console.table(counts);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
