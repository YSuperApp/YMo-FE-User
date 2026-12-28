import type {CustomerTrip} from '../trips/trip-client.ts';
import {cancellationActorLabel} from '../trips/trip-cancellation.ts';
import {historyStatusLabel,historyTime,type HistoryStatus} from './history-model.ts';
import {historyDayKey} from './history-calendar.ts';

export const detailTimestamp=(iso:string|null|undefined)=>iso?historyTime(iso)+' · '+historyDayKey(iso).split('-').reverse().join('/'):'Chưa có thông tin';
export function historyDetailPresentation(trip:CustomerTrip){
  if(!['completed','cancelled','unmatched'].includes(trip.status))throw new Error('INVALID_HISTORY_DETAIL_STATE');
  const completed=trip.status==='completed',cancelled=trip.status==='cancelled',paid=trip.paymentStatus==='paid';
  const receipt=completed?trip.receipt??null:null;
  const rating=paid&&receipt?.paidAt?receipt.rating??null:null;
  const paymentLabel=paid?(cancelled?'Đã ghi nhận thu tiền':'Đã thanh toán'):trip.paymentStatus==='cancelled'?'Đã hủy':trip.paymentStatus==='failed'?'Thanh toán chưa thành công':'Chưa xác nhận thu tiền';
  return {
    completed,cancelled,paid,paymentLabel,statusLabel:historyStatusLabel[trip.status as HistoryStatus],
    statusColor:completed?'#07833E':cancelled?'#E33E46':'#88601D',statusBackground:completed?'#E4F9E9':cancelled?'#FFF0F0':'#FFF5DF',
    canViewReceipt:!!receipt,canRate:!!(paid&&receipt?.paidAt&&receipt.canRate&&!rating),
    rating,driver:receipt?.driver??null,completedAt:receipt?.completedAt??null,
    cancelledAt:cancelled?trip.cancellation?.cancelledAt??null:null,
    cancellationActor:cancelled&&trip.cancellation?.actor?cancellationActorLabel[trip.cancellation.actor]:null,
  };
}
