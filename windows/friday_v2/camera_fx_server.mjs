import http from 'node:http';
import crypto from 'node:crypto';

const json=(res,status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data));};
const sameToken=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y);};
async function body(req){let bytes=0,text='';for await(const chunk of req){bytes+=chunk.length;if(bytes>16384)throw Error('Anfrage zu groß');text+=chunk;}return text?JSON.parse(text):{};}
export function startCameraFxServer(fx,{port=17303,loona=null}={}){
 const server=http.createServer(async(req,res)=>{
  try{
   const host=req.headers.host?.split(':')[0],origin=req.headers.origin;
   let allowed=false;
   if(origin){const u=new URL(origin);allowed=u.protocol==='http:'&&u.port==='8080'&&u.hostname===host;}
   if(allowed){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type,X-KM-FX-Token');}
   if(req.method==='OPTIONS'){res.statusCode=allowed?204:403;res.end();return;}
   if(origin&&!allowed){json(res,403,{error:'Origin nicht erlaubt'});return;}
   if(req.method==='GET'&&req.url==='/fx/status'){json(res,200,fx.status());return;}
   if(req.method==='GET'&&req.url==='/show/loona'&&loona){json(res,200,await loona.status());return;}
   if(!sameToken(req.headers['x-km-fx-token'],fx.token)){json(res,401,{error:'FX-Zugangscode fehlt oder ist falsch'});return;}
   if(req.method==='POST'&&req.url==='/show/loona'&&loona){json(res,200,await loona.command(await body(req)));return;}
   if(req.method==='GET'&&req.url==='/fx/setup'){json(res,200,await fx.setupOptions());return;}
   if(req.method==='POST'&&req.url==='/fx/command'){await fx.dispatch(await body(req));json(res,200,fx.status());return;}
   if(req.method==='POST'&&req.url==='/fx/setup'){json(res,200,await fx.updateSetup(await body(req)));return;}
   json(res,404,{error:'Unbekannter Endpunkt'});
  }catch(e){json(res,400,{error:e.message});}
 });
 server.listen(port,'0.0.0.0');return server;
}
