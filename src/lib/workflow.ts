import type { RequestStatus, UserRole } from '@/types/request';
export type Action = 'submit'|'approve'|'reject'|'cancel';
type Rule = { from: RequestStatus[]; to: RequestStatus; role: UserRole };
const transitions: Record<Action,Rule> = {
 submit:{from:['Draft'],to:'Submitted',role:'Creator'},
 approve:{from:['Submitted'],to:'Approved',role:'Reviewer'},
 reject:{from:['Submitted'],to:'Rejected',role:'Reviewer'},
 cancel:{from:['Draft','Submitted'],to:'Cancelled',role:'Creator'}
};
export function validateTransition(status:RequestStatus,role:UserRole,action:Action):{ok:true;next:RequestStatus}|{ok:false;status:403|409;message:string}{
 const rule=transitions[action];
 if(role!==rule.role)return {ok:false,status:403,message:`Only ${rule.role}s can ${action} requests.`};
 if(!rule.from.includes(status))return {ok:false,status:409,message:`Cannot ${action} a request in ${status} status.`};
 return {ok:true,next:rule.to};
}
