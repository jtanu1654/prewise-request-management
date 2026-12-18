
export const STATUSES = [
  'Draft',
  'Submitted',
  'Approved',
  'Rejected',
  'Cancelled'
] as const;

export type RequestStatus = typeof STATUSES[number];
export type UserRole = 'Creator' | 'Reviewer';
export type RequestPriority = 'Low' | 'Medium' | 'High';

export type AppUser = {
  id: string;
  email: string;
  role: UserRole;
};

export type ChangeRequest = {
  id: string;
  title: string;
  description: string;
  category?: string;
  priority?: RequestPriority;
  status: RequestStatus;
  createdBy: string;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
  reviewerNote?: string | null;
};
