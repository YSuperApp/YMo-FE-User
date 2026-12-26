const actors=['customer','driver','system','admin'] as const;
export type TripCancellation={actor:typeof actors[number]|null;cancelledAt:string|null};
export const cancellationActorLabel:Record<typeof actors[number],string>={customer:'Khách hàng',driver:'Tài xế',system:'Hệ thống',admin:'Quản trị viên'};
export function decodeCancellation(value:unknown,createdAt:string):TripCancellation|null {
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const x=value as Record<string,unknown>;
  if(x.actor!==null&&!actors.includes(x.actor as typeof actors[number]))return null;
  if(x.cancelledAt!==null&&(typeof x.cancelledAt!=='string'||!Number.isFinite(Date.parse(x.cancelledAt))||Date.parse(x.cancelledAt)<Date.parse(createdAt)))return null;
  return {actor:x.actor as TripCancellation['actor'],cancelledAt:x.cancelledAt as string|null};
}
