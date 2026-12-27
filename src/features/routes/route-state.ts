import { ApiError } from '../../services/api/errors.ts';
import type { VehicleId } from '../booking/booking-model.ts';
import type { FareQuote, FareStatus } from '../quotes/quote-model.ts';
import type { JourneyRoute } from './route-model.ts';

export type RouteState =
  | { kind:'idle'|'loading'|'no-route'|'limited'|'unconfirmed'|'mismatch' }
  | { kind:'unavailable'; reason?: RouteFailureReason }
  | { kind:'ready'; route:JourneyRoute; quotes:FareQuote[]; fareStatus:FareStatus; minimumBillableDistanceMeters?:number };

export type VehicleFare =
  | { status:'available'; quote:FareQuote }
  | { status:'loading'|'unavailable'|'expired' };
export type VehicleFares = Record<VehicleId, VehicleFare>;

function fareFor(state:RouteState, serviceId:VehicleId):VehicleFare {
  if (state.kind === 'loading') return {status:'loading'};
  if (state.kind !== 'ready') return {status:'unavailable'};
  // Never present a fare from the wrong travel mode, even if a malformed state reaches this layer.
  if (state.route.travelMode !== (serviceId === 'motorbike' ? 'TWO_WHEELER' : 'DRIVE')) return {status:'unavailable'};
  const quote = state.quotes.find(item => item.serviceId === serviceId);
  if (quote) return {status:'available', quote};
  return {status:state.fareStatus === 'expired' || state.fareStatus === 'available' ? 'expired' : 'unavailable'};
}

/** Car4 and Car7 use the same DRIVE response but preserve their own server-issued fare/token. */
export function vehicleFares(bike:RouteState, car:RouteState):VehicleFares {
  return {motorbike:fareFor(bike,'motorbike'), car4:fareFor(car,'car4'), car7:fareFor(car,'car7')};
}

export type RouteFailureReason = 'timeout'|'network'|'service'|'invalid-response'|'invalid-journey'|'session'|'configuration'|'other';
export function routeFailure(error: unknown): RouteState {
  if (!(error instanceof ApiError)) return {kind:'unavailable',reason:'other'};
  if (error.status === 429) return {kind:'limited'};
  if (error.status === 400 || error.status === 422) return {kind:'unavailable',reason:'invalid-journey'};
  if (error.status === 401 || error.status === 403) return {kind:'unavailable',reason:'session'};
  if (error.kind === 'http') return {kind:'unavailable',reason:'service'};
  if (error.kind === 'timeout' || error.kind === 'network' || error.kind === 'invalid-response' || error.kind === 'configuration')
    return {kind:'unavailable',reason:error.kind};
  return {kind:'unavailable',reason:'other'};
}

export function routeFailureMessage(state: RouteState): string {
  if(state.kind==='unconfirmed')return 'Cần xác nhận chính xác điểm đón và điểm đến. Hãy chỉnh sửa hành trình và chọn địa điểm từ gợi ý, GPS hoặc bản đồ.';
  if(state.kind==='mismatch')return 'Tuyến đường trả về không khớp điểm đã chọn. Hãy kiểm tra địa chỉ hoặc thử lại; chưa thể báo giá an toàn.';
  if(state.kind==='limited')return 'Dịch vụ tuyến đường đang tạm giới hạn.';
  if(state.kind==='no-route')return 'Chưa tìm thấy tuyến đường phù hợp. Bạn có thể sửa địa chỉ.';
  if(state.kind!=='unavailable')return 'Chưa tính được khoảng cách và thời gian di chuyển.';
  switch(state.reason){
    case 'timeout': return 'Dịch vụ báo giá phản hồi quá lâu. Vui lòng thử lại.';
    case 'network': return 'Chưa kết nối được dịch vụ báo giá. Vui lòng kiểm tra mạng và thử lại.';
    case 'service': return 'Dịch vụ báo giá đang tạm thời gián đoạn. Vui lòng thử lại.';
    case 'invalid-response': return 'Dữ liệu báo giá không hợp lệ. Vui lòng thử lại sau.';
    case 'invalid-journey': return 'Hành trình chưa hợp lệ. Vui lòng kiểm tra điểm đón và điểm đến.';
    case 'session': return 'Phiên làm việc chưa hợp lệ. Vui lòng kiểm tra tài khoản.';
    case 'configuration': return 'Dịch vụ báo giá chưa được cấu hình.';
    default: return 'Chưa tính được khoảng cách và thời gian di chuyển.';
  }
}
