
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { apiError } from '@/lib/errors';
import { createRequestSchema } from '@/lib/validation';
import {
  insertRequest,
  listRequests
} from '@/lib/request-service';

export async function GET() {
  try {
    const user = await getCurrentUser();

    const data = await listRequests(user);

    return NextResponse.json({ data });
  } catch (e) {
    const unauth =
      e instanceof Error && e.message === 'UNAUTHENTICATED';

    return apiError(
      unauth ? 'Please sign in.' : 'Unable to load requests.',
      unauth ? 401 : 500
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    // Authenticate user
    const user = await getCurrentUser();

    // Only Creators can create requests
    if (user.role !== 'Creator') {
      return apiError(
        'Only Creators can create requests.',
        403
      );
    }

    // Parse JSON body
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return apiError(
        'Request body must be valid JSON.',
        400
      );
    }

    // Validate request fields
    const parsed = createRequestSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        'Validation failed.',
        400,
        parsed.error.flatten()
      );
    }

    // Insert request into database
    const data = await insertRequest(parsed.data, user);

    return NextResponse.json(
      { data },
      { status: 201 }
    );

  } catch (e) {
    const unauth =
      e instanceof Error && e.message === 'UNAUTHENTICATED';

    return apiError(
      unauth
        ? 'Please sign in.'
        : 'Unable to create request.',
      unauth ? 401 : 500
    );
  }
}
