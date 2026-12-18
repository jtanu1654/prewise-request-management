import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
export async function POST(req:NextRequest){
 if(process.env.NODE_ENV==='production' && process.env.ALLOW_DEMO_AUTH!=='true') return NextResponse.json({error:{message:'Demo authentication is disabled. Configure Supabase Auth.'}},{status:403});
 try { const body=await req.json(); const parsed=z.object({role:z.enum(['Creator','Reviewer'])}).safeParse(body); if(!parsed.success)return NextResponse.json({error:{message:'Invalid role.'}},{status:400}); const response=NextResponse.json({ok:true}); response.cookies.set('prewise_demo_role',parsed.data.role,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:60*60*8}); return response; } catch { return NextResponse.json({error:{message:'Invalid JSON body.'}},{status:400}); }
}
