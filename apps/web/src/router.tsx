import { createBrowserRouter } from 'react-router';
import { AppLayout } from '@/components/app-layout';
import { AuditLogPage } from '@/features/audit/audit-log-page';
import { AcceptInvitePage } from '@/features/auth/accept-invite-page';
import { ForgotPasswordPage } from '@/features/auth/forgot-password-page';
import { LoginPage } from '@/features/auth/login-page';
import { ResetPasswordPage } from '@/features/auth/reset-password-page';
import { GuestOnly, RequireAuth } from '@/features/auth/route-guards';
import { SignupPage } from '@/features/auth/signup-page';
import { CompaniesPage } from '@/features/companies/companies-page';
import { CompanyDetailPage } from '@/features/companies/company-detail-page';
import { ContactDetailPage } from '@/features/contacts/contact-detail-page';
import { ContactsPage } from '@/features/contacts/contacts-page';
import { DealBoardPage } from '@/features/deals/deal-board-page';
import { DealDetailPage } from '@/features/deals/deal-detail-page';
import { TasksPage } from '@/features/tasks/tasks-page';
import { TeamPage } from '@/features/team/team-page';
import { DashboardPage } from '@/pages/dashboard-page';
import { NotFoundPage } from '@/pages/not-found-page';

// Exported separately so tests can build an in-memory router from the same routes
export const routes = [
  {
    // Public pages: only for people who are not signed in
    element: <GuestOnly />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  // Opened from emailed links: work whether or not someone is signed in on this browser
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/accept-invite', element: <AcceptInvitePage /> },
  {
    // Everything else needs a signed-in user and uses the app frame
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'deals', element: <DealBoardPage /> },
          { path: 'deals/:id', element: <DealDetailPage /> },
          { path: 'contacts', element: <ContactsPage /> },
          { path: 'contacts/:id', element: <ContactDetailPage /> },
          { path: 'companies', element: <CompaniesPage /> },
          { path: 'companies/:id', element: <CompanyDetailPage /> },
          { path: 'tasks', element: <TasksPage /> },
          { path: 'team', element: <TeamPage /> },
          { path: 'audit', element: <AuditLogPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
