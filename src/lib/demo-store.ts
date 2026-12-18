import type { ChangeRequest, UserRole } from '@/types/request';
const g=globalThis as typeof globalThis & {__prewiseRequests?:ChangeRequest[]};
const seed:ChangeRequest[]=[
 {id:'PR-1001',title:'Update customer onboarding flow',description:'Revise the onboarding steps to reduce friction for new customers and add an email verification checkpoint.',status:'Submitted',createdBy:'demo-creator',createdByEmail:'creator@prewise.demo',createdAt:new Date(Date.now()-86400000).toISOString(),updatedAt:new Date(Date.now()-86400000).toISOString()},
 {id:'PR-1002',title:'Add export to CSV',description:'Allow users to export the filtered request list as a CSV file for offline reporting.',status:'Draft',createdBy:'demo-creator',createdByEmail:'creator@prewise.demo',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()},
 {id:'PR-1003',title:'Improve dashboard load time',description:'Optimize dashboard queries and defer non-critical visualizations to improve initial load time.',status:'Approved',createdBy:'demo-creator',createdByEmail:'creator@prewise.demo',createdAt:new Date(Date.now()-3*86400000).toISOString(),updatedAt:new Date(Date.now()-2*86400000).toISOString()}
];
export function allRequests(){ if(!g.__prewiseRequests) g.__prewiseRequests=seed; return g.__prewiseRequests; }
export function createDemoRequest(data:{title:string;description:string},user:{id:string;email:string}){const now=new Date().toISOString();const item:ChangeRequest={id:`PR-${Date.now().toString().slice(-6)}`,...data,status:'Draft',createdBy:user.id,createdByEmail:user.email,createdAt:now,updatedAt:now};allRequests().unshift(item);return item;}
export function currentDemoUser(role:UserRole){return role==='Reviewer'?{id:'demo-reviewer',email:'reviewer@prewise.demo',role}:{id:'demo-creator',email:'creator@prewise.demo',role};}
