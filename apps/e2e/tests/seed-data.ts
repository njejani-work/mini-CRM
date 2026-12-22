// The people prisma/seed.ts creates. Every seeded user has the same development password.
const password = 'minicrm-dev-pass';

export const seed = {
  owner: { email: 'navin@sahyadri.example', name: 'Navin Kulkarni', password },
  admin: { email: 'priya@sahyadri.example', name: 'Priya Kulkarni', password },
  member: { email: 'ravi@sahyadri.example', name: 'Ravi Deshpande', password },
  otherWorkspaceOwner: { email: 'barun@coastal.example', name: 'Barun Kulkarni', password },
} as const;

// A different value every run, so re-running never collides with data from the last run
export const unique = (label: string) => `${label} ${Date.now().toString(36)}`;