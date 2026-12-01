import { app } from '@azure/functions';
import { createHandler } from './handler.js';

const handle=createHandler();
app.http('academy',{
  route:'academy/{action}/{doc?}',
  methods:['GET','POST','PUT','DELETE','OPTIONS'],
  authLevel:'anonymous',
  async handler(request){
    if(request.params.action==='handoff'&&!request.params.doc) {
      const {handoff}=await import('./handoff.js');
      return handoff(request);
    }
    return handle(request);
  },
});
