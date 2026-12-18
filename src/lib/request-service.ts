
import { allRequests, createDemoRequest } from '@/lib/demo-store';
import { createAdminClient } from '@/lib/supabase/admin';
import type {
  AppUser,
  ChangeRequest,
  RequestStatus,
  RequestPriority
} from '@/types/request';

type RequestRow = {
  id: string;
  title: string;
  description: string;
  category: string | null;
  priority: RequestPriority | null;
  status: RequestStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  reviewer_note: string | null;
  creator_email?: string | null;
  profiles?:
    | { email: string | null }
    | { email: string | null }[]
    | null;
};

function logSupabaseError(
  operation: string,
  error: {
    code?: string;
    message: string;
    details?: string;
    hint?: string;
  }
) {
  console.error(
    `${operation} ERROR: ${JSON.stringify({
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint
    })}`
  );
}

export async function listRequests(
  user: AppUser
): Promise<ChangeRequest[]> {
  const supabase = createAdminClient();

  if (!supabase) {
    return allRequests().filter(
      r => user.role === 'Reviewer' || r.createdBy === user.id
    );
  }

  let query = supabase
    .from('requests')
    .select('*, profiles!requests_created_by_fkey(email)')
    .order('created_at', { ascending: false });

  if (user.role !== 'Reviewer') {
    query = query.eq('created_by', user.id);
  }

  const { data, error } = await query;

  if (error) {
    logSupabaseError('LIST REQUESTS', error);
    throw new Error(`LIST_REQUESTS_FAILED: ${error.message}`);
  }

  return (data ?? []).map((r: RequestRow) => mapRow(r));
}

export async function insertRequest(
  data: {
    title: string;
    description: string;
    category?: string;
    priority?: RequestPriority;
  },
  user: AppUser
): Promise<ChangeRequest> {
  const supabase = createAdminClient();

  const requestData = {
    title: data.title,
    description: data.description,
    category: data.category ?? 'General',
    priority: data.priority ?? 'Medium'
  };

  if (!supabase) {
    return createDemoRequest(requestData, user);
  }

  const { data: row, error } = await supabase
    .from('requests')
    .insert({
      ...requestData,
      created_by: user.id,
      status: 'Draft'
    })
    .select('*, profiles!requests_created_by_fkey(email)')
    .single();

  if (error) {
    logSupabaseError('INSERT REQUEST', error);
    throw new Error(`INSERT_REQUEST_FAILED: ${error.message}`);
  }

  return mapRow(row as RequestRow);
}

export async function getRequest(
  id: string
): Promise<ChangeRequest | null> {
  const supabase = createAdminClient();

  if (!supabase) {
    return allRequests().find(r => r.id === id) ?? null;
  }

  const { data, error } = await supabase
    .from('requests')
    .select('*, profiles!requests_created_by_fkey(email)')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    logSupabaseError('GET REQUEST', error);
    throw new Error(`GET_REQUEST_FAILED: ${error.message}`);
  }

  return data ? mapRow(data as RequestRow) : null;
}

export async function transitionRequest(
  id: string,
  action: 'submit' | 'approve' | 'reject' | 'cancel',
  note: string | undefined,
  user: AppUser
): Promise<ChangeRequest | null> {
  const supabase = createAdminClient();

  if (!supabase) {
    const item = allRequests().find(r => r.id === id);

    if (!item) return null;

    const allowed: Record<
      string,
      { from: RequestStatus[]; to: RequestStatus }
    > = {
      submit: { from: ['Draft'], to: 'Submitted' },
      approve: { from: ['Submitted'], to: 'Approved' },
      reject: { from: ['Submitted'], to: 'Rejected' },
      cancel: { from: ['Draft', 'Submitted'], to: 'Cancelled' }
    };

    if (!allowed[action].from.includes(item.status)) {
      return null;
    }

    item.status = allowed[action].to;
    item.updatedAt = new Date().toISOString();

    if (note !== undefined) {
      item.reviewerNote = note;
    }

    return item;
  }

  const { data, error } = await supabase.rpc('transition_request', {
    p_request_id: id,
    p_action: action,
    p_actor_id: user.id,
    p_reviewer_note: note ?? null
  });

  if (error) {
    logSupabaseError('TRANSITION REQUEST', error);

    if (error.message.includes('NOT_FOUND')) return null;

    if (error.message.includes('FORBIDDEN')) {
      throw new Error('FORBIDDEN');
    }

    if (error.message.includes('INVALID_TRANSITION')) {
      throw new Error('INVALID_TRANSITION');
    }

    throw new Error(`TRANSITION_REQUEST_FAILED: ${error.message}`);
  }

  return data ? mapRow(data as RequestRow) : null;
}

function mapRow(r: RequestRow): ChangeRequest {
  const profile = Array.isArray(r.profiles)
    ? r.profiles[0]
    : r.profiles;

  return {
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category ?? 'General',
    priority: r.priority ?? 'Medium',
    status: r.status,
    createdBy: r.created_by,
    createdByEmail: profile?.email ?? r.creator_email ?? '',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    reviewerNote: r.reviewer_note
  };
}
