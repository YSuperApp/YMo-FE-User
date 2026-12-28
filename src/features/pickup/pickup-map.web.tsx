import {useCallback,useEffect,useState} from 'react';
import {GoogleSdkCanvas} from '@/features/maps/map-canvas-sdk.web';
import {AppIcon} from '@/components/brand/app-icon';
import type {MapStatus} from '@/features/maps/map-model';
import type {PickupMapProps} from './pickup-map';

/** Pickup always uses the SDK; errors stay explicit instead of restoring an iframe. */
export function PickupMap({onInteractiveChange,onStatus,...props}:PickupMapProps){
  const [failed,setFailed]=useState(false);
  const update=useCallback((status:MapStatus)=>{
    setFailed(status==='error');
    onInteractiveChange(status==='ready');
    onStatus(status);
  },[onInteractiveChange,onStatus]);
  useEffect(()=>onInteractiveChange(false),[onInteractiveChange]);
  if(failed)return <div role="alert" style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12,padding:24,textAlign:'center',background:'#F1F6FC',color:'#4E6C91'}}>
    <AppIcon name="alert" size={30} color="#5277A3"/>
    <span style={{fontSize:13,lineHeight:'22px'}}>Chưa tải được Google Maps SDK. Vui lòng kiểm tra quyền Maps JavaScript API và Billing của project.</span>
    <button type="button" onClick={()=>window.location.reload()} style={{minHeight:44,padding:'8px 16px',border:'1px solid #CCE0FA',borderRadius:10,background:'#FFFFFF',color:'#0065EF',font:'inherit',cursor:'pointer'}}>Tải lại trang</button>
  </div>;
  return <div style={{position:'absolute',inset:0}}>
    <GoogleSdkCanvas {...props} centerPinSelection onStatus={update}/>
    <div style={{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-100%)',pointerEvents:'none'}}>
      <AppIcon name="pin" size={44} color={props.point?'#0075FF':'#7892B0'}/>
    </div>
  </div>;
}
