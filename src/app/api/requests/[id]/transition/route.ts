import {NextRequest,NextResponse} from 'next/server';
import {getCurrentUser} from '@/lib/auth';
import {apiError} from '@/lib/errors';
import {transitionSchema} from '@/lib/validation';
import {getRequest,transitionRequest} from '@/lib/request-service';
import {validateTransition} from '@/lib/workflow';
export async function POST(req:NextRequest,{params}:{params:Promise<{id:string}>}){
 try {
  const user=await getCurrentUser(); const {id}=await params; let body;
  try { body=await req.json(); } catch { return apiError('Request body must be valid JSON.',400); }
  const parsed=transitionSchema.safeParse(body); if(!parsed.success)return apiError('Validation failed.',400,parsed.error.flatten());
  const item=await getRequest(id); if(!item)return apiError('Request not found.',404);
  if(user.role!=='Reviewer'&&item.createdBy!==user.id)return apiError('You cannot modify this request.',403);
  const check=validateTransition(item.status,user.role,parsed.data.action); if(!check.ok)return apiError(check.message,check.status);
  try { const updated=await transitionRequest(id,parsed.data.action,parsed.data.reviewerNote,user); if(!updated)return apiError('Request changed or no longer exists. Refresh and try again.',409); return NextResponse.json({data:updated}); }
  catch(e) { if(e instanceof Error&&e.message==='FORBIDDEN')return apiError('You are not permitted to perform this action.',403); if(e instanceof Error&&e.message==='INVALID_TRANSITION')return apiError('The request status changed. Refresh and try again.',409); throw e; }
 } catch(e) { const unauth=e instanceof Error&&e.message==='UNAUTHENTICATED'; return apiError(unauth?'Please sign in.':'Unable to update request.',unauth?401:500); }
}
