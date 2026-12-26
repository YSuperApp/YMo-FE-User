import { useState } from 'react';
import { ActionButton } from '@/components/brand/action-button';
import { DetailModal } from '@/components/brand/detail-modal';
import type { CustomerTrip } from '../trips/trip-client';
import { SupportPanel } from './support-panel';

export function TripSupportButton({trip}:{trip:Pick<CustomerTrip,'id'|'tripCode'>}){
  const [open,setOpen]=useState(false);
  return <>
    <ActionButton label="Hỗ trợ chuyến này" icon="support" variant="secondary" onPress={()=>setOpen(true)}/>
    {open&&<DetailModal visible title="Hỗ trợ chuyến đi" onClose={()=>setOpen(false)}><SupportPanel trip={trip}/></DetailModal>}
  </>;
}
