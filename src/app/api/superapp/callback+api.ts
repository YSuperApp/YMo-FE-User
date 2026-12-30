import {createD012Server} from '../../../integrations/superapp/server';
const handle=createD012Server();
export const GET=(request:Request)=>handle(request,'callback');
