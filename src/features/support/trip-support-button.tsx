import { useState } from 'react';
import { ActionButton } from '@/components/brand/action-button';
import { useLayoutMode } from '@/hooks/use-layout-mode';
import type { CustomerTrip } from '../trips/trip-client';
import { TripComplaint } from './trip-complaint';

export function TripSupportButton({trip}:{trip:Pick<CustomerTrip,'id'|'tripCode'>}){
  const [open,setOpen]=useState(false);
  const {compact}=useLayoutMode();
  return <>
    <ActionButton label="Hỗ trợ chuyến này" icon="support" variant="secondary" onPress={()=>setOpen(true)}/>
    {open&&<TripComplaint mode="support" tripId={trip.id} page={compact} fullscreenModal={compact} onClose={()=>setOpen(false)}/>}
  </>;
}
