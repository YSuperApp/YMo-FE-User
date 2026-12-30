import {createD012Server} from '../../../integrations/superapp/server';
const handle=createD012Server();
export const POST=(request:Request)=>handle(request,'bootstrap');
