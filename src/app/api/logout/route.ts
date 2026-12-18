import {NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {cookies} from 'next/headers';
export async function POST(){
 const supabase=await createClient(); if(supabase) await supabase.auth.signOut();
 const store=await cookies(); store.delete('prewise_demo_role');
 return NextResponse.json({ok:true});
}
