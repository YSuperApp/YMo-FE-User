import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { isMapPoint, type MapPoint } from './map-model';

export function useMapLocation(onLocated: (point: MapPoint) => void, successMessage = 'Đã lấy được vị trí. Điểm đón chưa thay đổi.',
  onApproximate?: (point: MapPoint) => void) {
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef(false);
  const pending = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  async function locate() {
    if (pending.current) return;
    pending.current = true; setLocating(true); setMessage('');
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const deadline = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('LOCATION_TIMEOUT')), 15000); });
      const permission = await Promise.race([Location.requestForegroundPermissionsAsync(), deadline]);
      if (!active.current) return;
      if (!permission.granted) {
        setMessage('Chưa có quyền vị trí. Bạn vẫn có thể chọn trên bản đồ hoặc nhập địa chỉ.'); return;
      }
      const result = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        deadline,
      ]);
      if (!active.current) return;
      if (!isMapPoint(result.coords)) throw new Error('LOCATION_INVALID');
      // The platform estimate can remain coarse even after requesting high accuracy.
      const accuracy = result.coords.accuracy;
      if (accuracy == null || !Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) {
        onApproximate?.({latitude: result.coords.latitude, longitude: result.coords.longitude});
        return;
      }
      onLocated({ latitude: result.coords.latitude, longitude: result.coords.longitude });
      setMessage(successMessage);
    } catch {
      if (active.current) setMessage('Chưa lấy được vị trí. Bạn có thể thử lại hoặc nhập địa chỉ.');
    } finally {
      if (timer) clearTimeout(timer);
      pending.current = false;
      if (active.current) setLocating(false);
    }
  }
  return { locating, message, locate };
}
