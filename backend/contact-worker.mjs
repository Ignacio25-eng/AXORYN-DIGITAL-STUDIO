// Cloudflare Worker: deploy separately from GitHub Pages. No secrets in source.
export default {
 async fetch(req, env) {
  const origin=req.headers.get('Origin');
  const allowed=(env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);
  const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
  if(allowed.includes(origin)) Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'});
  const reply=(status,message)=>new Response(JSON.stringify({success:status===200,message}),{status,headers});
  if(!allowed.includes(origin)) return reply(403,'Origen no autorizado');
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers});
  if(req.method!=='POST') return reply(405,'Método no permitido');
  if(!env.TURNSTILE_SECRET || !env.CONTACT_DELIVERY_URL || !env.CONTACT_DELIVERY_SECRET) return reply(503,'Servicio no configurado');
  try {
   if(!req.headers.get('Content-Type')?.startsWith('application/json')) return reply(415,'Formato no válido');
   const reader=req.body.getReader(), chunks=[]; let size=0;
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>32768){await reader.cancel();return reply(413,'Solicitud demasiado grande');}chunks.push(value);}
   const raw=new Uint8Array(size);let offset=0;for(const c of chunks){raw.set(c,offset);offset+=c.length;}
   const b=JSON.parse(new TextDecoder().decode(raw));
   if(!b || typeof b!=='object' || Array.isArray(b)) return reply(400,'Datos no válidos');
   const clean=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():'';
   const name=clean(b.Nombre,120), email=clean(b.Email,254), type=clean(b['Qué necesita'],100), message=clean(b.Mensaje,5000), token=clean(b.token,2048);
   if(!name||!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!message||!token||!['Una aplicación de gestión','Una web o reservas online','Mantenimiento o mejoras','Otro'].includes(type))return reply(400,'Datos incompletos o no válidos');
   const v=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token}),signal:AbortSignal.timeout(8000)});
   if(!v.ok)return reply(503,'Verificación no disponible');
   const check=await v.json();
   if(check.success!==true||check.hostname!==new URL(origin).hostname||check.action!=='contact')return reply(403,'Verificación rechazada');
   // The delivery endpoint must authenticate this secret and actually accept the message.
   const delivery=await fetch(env.CONTACT_DELIVERY_URL,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+env.CONTACT_DELIVERY_SECRET},body:JSON.stringify({name,email,type,message}),signal:AbortSignal.timeout(8000)});
   if(!delivery.ok)return reply(502,'Entrega no disponible');
   const result=await delivery.json();
   if(result.success!==true)return reply(502,'Entrega no confirmada');
   return reply(200,'Mensaje recibido');
  }catch{return reply(400,'No se pudo procesar la solicitud');}
 }
};
