import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { isMapPoint, type MapPoint } from './map-model';

const validAccuracy = (accuracy: number | null) => accuracy !== null && Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= 100;

export function useMapLocation(onLocated: (point: MapPoint) => void, successMessage = 'Đã lấy được vị trí. Điểm đón chưa thay đổi.') {
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef(false);
  const pending = useRef(false);
  const generation = useRef(0);
  const clearMessage = useCallback(() => { generation.current++; setMessage(''); }, []);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  async function locate() {
    if (pending.current) return;
    const epoch=++generation.current;
    const current=()=>active.current && epoch===generation.current;
    pending.current = true; setLocating(true); setMessage('');
    let timer: ReturnType<typeof setTimeout> | undefined;
    let coarse: number|null|undefined;
    const reportCoarse=()=>setMessage('Vị trí GPS chưa đủ chính xác'+(typeof coarse==='number'&&Number.isFinite(coarse)?' (sai số khoảng '+Math.ceil(coarse)+' m)':'')+'. Hãy bật định vị chính xác, thử lại hoặc chọn địa điểm từ gợi ý.');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!current()) return;
      if (!permission.granted) {
        setMessage('Chưa có quyền vị trí. Bạn vẫn có thể chọn trên bản đồ hoặc tìm địa điểm.'); return;
      }
      // A second high-accuracy attempt is useful when the first fix is coarse.
      // Both requests share one 15-second deadline and no background tracking.
      const deadline = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('LOCATION_TIMEOUT')), 15000); });
      const read = () => Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest }),deadline]);
      let result = await read();
      if (!current()) return;
      if (!isMapPoint(result.coords)) throw new Error('LOCATION_INVALID');
      if (!validAccuracy(result.coords.accuracy)) {
        coarse=result.coords.accuracy;
        result=await read();
        if (!current()) return;
        if (!isMapPoint(result.coords)) throw new Error('LOCATION_INVALID');
        if (!validAccuracy(result.coords.accuracy)) {
          coarse=result.coords.accuracy;reportCoarse();return;
        }
      }
      if (!current()) return;
      onLocated({ latitude: result.coords.latitude, longitude: result.coords.longitude });
      if(current())setMessage(successMessage);
    } catch {
      if (current()) {
        if(coarse !== undefined)reportCoarse();
        else setMessage('Chưa lấy được vị trí. Bạn có thể thử lại hoặc tìm địa điểm.');
      }
    } finally {
      if (timer) clearTimeout(timer);
      pending.current = false;
      if (active.current) setLocating(false);
    }
  }
  return { locating, message, locate, clearMessage };
}
