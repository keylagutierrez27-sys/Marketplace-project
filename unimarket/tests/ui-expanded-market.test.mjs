import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSyntheticRuntime,demoProductId} from '../test-results/web/infrastructure/synthetic-runtime.js';
import {filterOffers} from '../test-results/web/features/experience/local-market.js';
import {destination,isPrivate,parseRoute,routePath} from '../test-results/web/app/navigation.js';
let fetchBefore;before(()=>{fetchBefore=globalThis.fetch;globalThis.fetch=()=>{throw new Error('NETWORK_FORBIDDEN');};});after(()=>{globalThis.fetch=fetchBefore;});
const seller='vendedor@demo.invalid',buyer='comprador@demo.invalid',service='40000000-0000-4000-8000-000000000001',tutoring='40000000-0000-4000-8000-000000000003';
const filters={query:'',category:'',modality:'',faculty:'',min:'',max:'',rating:''};
const login=(r,who)=>r.auth.login(who,'demo-local');
async function setup(kind='service'){
 const r=createSyntheticRuntime(),m=r.local;await login(r,buyer);const o=m.offer(kind==='tutoring'?tutoring:service),s=o.slots[0];const q=m.request(o.id,crypto.randomUUID(),s?.start,s?.end,o.modality);await login(r,seller);m.decide(q.id,'accepted');const a=m.agreements()[0];return {r,m,id:a.id,q};
}
async function accepted(x){x.m.terms(x.id,'Condiciones sintéticas','25.00','2026-12-10');x.m.accept(x.id);x.m.setPaymentDetails('Yape','Receptor de ensayo','DESTINO_DEMO_NO_USAR');await login(x.r,buyer);x.m.accept(x.id);}
const payment={amount:'25.00',date:'2026-12-03',method:'Yape',reference:'Referencia de demo',note:'',file:null};

test('matriz conserva cada RF/HU/CA original, sin renumerar ni omitir administración',()=>{
 const s=readFileSync('docs/testing/ui-sprint2-matriz-ampliada.md','utf8');assert.equal((s.match(/^\| RF-\d+/gm)||[]).length,54);for(let n=1;n<=54;n++)assert.match(s,new RegExp(`RF-${String(n).padStart(2,'0')}.*CA-${String(n).padStart(2,'0')}`));
});
test('búsqueda y filtros combinados, sin convertir cotización en cero',()=>{
 const m=createSyntheticRuntime().local,rows=m.offers();assert.equal(filterOffers(rows,{...filters,query:'cÁlCuLo'}).length,2);
 assert.equal(filterOffers(rows,{...filters,category:'Diseño',modality:'Virtual',faculty:'Ingeniería',min:'25',max:'30',rating:'4.5'}).length,1);
 assert.equal(filterOffers(rows,{...filters,min:'0',max:'0'}).some(o=>o.price===null),false);
 assert.throws(()=>filterOffers(rows,{...filters,min:'30',max:'20'}),/mínimo/);assert.throws(()=>filterOffers(rows,{...filters,min:'1.231'}),/centavos/);
 assert.equal(filterOffers(rows,{...filters,query:'inexistente'}).length,0);
});
test('rutas ampliadas conservan acción y destino internos; páginas privadas están protegidas',()=>{
 for(const path of ['/inicio','/servicios','/tutorias','/perfil','/mis-publicaciones','/acuerdos','/notificaciones','/incidencias','/registro','/verificar','/recuperar',`/ofertas/${tutoring}?accion=reservar`,`/acuerdos/${service}`,`/editar-publicacion/${service}`]){const d=destination(path);assert.ok(d);assert.equal(routePath(d),path);assert.deepEqual(parseRoute('#'+routePath({page:'access',returnTo:d})).returnTo,d);}
 for(const page of ['profile','own','agreements','agreement','notifications','incidents','editOffer','publishOffer'])assert.equal(isPrivate({page}),true);
 for(const path of ['/ofertas/not-id','/perfil?user=other',`/ofertas/${tutoring}?accion=grant`])assert.equal(destination(path),null);
});
test('sin sesión o habilitación no hay perfil, gestión, solicitudes, pagos o avisos privados',async()=>{
 const r=createSyntheticRuntime(),m=r.local;for(const fn of [()=>m.profile(),()=>m.ownOffers(),()=>m.agreements(),()=>m.notices(),()=>m.incidents(),()=>m.request(service,crypto.randomUUID()),()=>m.setPaymentDetails('x','x','x')])assert.throws(fn,/habilitado/);
 await login(r,'deshabilitado@demo.invalid');assert.throws(()=>m.profile(),/habilitado/);assert.throws(()=>m.request(service,crypto.randomUUID()),/habilitado/);
});
test('registro/verificación/recuperación solo sintéticos, duplicados y tokens de uso único',async()=>{
 const r=createSyntheticRuntime(),m=r.local;assert.throws(()=>m.register('Demo','real@example.org','synthetic-password'),/demo.invalid/);
 const token=m.register('Nueva cuenta','nueva@demo.invalid','synthetic-password');assert.throws(()=>m.register('Otra','nueva@demo.invalid','synthetic-password'),/registrada/);
 await assert.rejects(r.auth.login('nueva@demo.invalid','synthetic-password'),/Verifica/);m.completeChallenge(token,'verify');assert.throws(()=>m.completeChallenge(token,'verify'),/Código/);
 await r.auth.login('nueva@demo.invalid','synthetic-password');assert.equal((await r.api.session()).enabled,true);
 const code=m.challenge('nueva@demo.invalid','recover');assert.throws(()=>m.completeChallenge(code,'verify'),/Código/);m.completeChallenge(code,'recover','new-synthetic-password');await assert.rejects(r.auth.login('nueva@demo.invalid','synthetic-password'),/Credenciales/);await r.auth.login('nueva@demo.invalid','new-synthetic-password');
});
test('código vencido y código ajeno no verifican ni restablecen una cuenta',()=>{
 const m=createSyntheticRuntime().local,token=m.register('Demo','caduca@demo.invalid','synthetic-password'),now=Date.now;try{Date.now=()=>now()+600001;assert.throws(()=>m.completeChallenge(token,'verify'),/vencido/);}finally{Date.now=now;}
 assert.throws(()=>m.completeChallenge('invalid','recover','synthetic-password'),/Código/);
});
test('perfil, publicaciones e incidencias permanecen por titular; pausar conserva solicitudes',async()=>{
 const r=createSyntheticRuntime(),m=r.local;await login(r,buyer);m.saveProfile('Comprador nuevo','Ciencias','Descripción');assert.equal(m.profile().name,'Comprador nuevo');assert.throws(()=>m.availability(demoProductId,false),/propietario/);m.incident(demoProductId,'Motivo sintético',null);assert.equal(m.incidents().length,1);
 await login(r,seller);assert.equal(m.incidents().length,0);m.availability(demoProductId,false);assert.throws(()=>m.offer(demoProductId),/disponible/);assert.equal((await r.api.requests('received')).items.length,2);m.availability(demoProductId,true);assert.ok(m.offer(demoProductId));
});
test('publicar servicio/tutoría valida precio, modalidad y horarios sin crear inválidos',async()=>{
 const r=createSyntheticRuntime(),m=r.local;await login(r,seller);const input={kind:'service',title:'Servicio de ensayo',description:'Descripción',category:'Diseño',price:null,modality:'Virtual',condition:'Por encargo',course:'',duration:60,slots:[]};const before=m.ownOffers().length;
 assert.throws(()=>m.saveOffer({...input,title:' '}),/Revisa/);assert.throws(()=>m.saveOffer({...input,price:'1.231'}),/Revisa/);assert.equal(m.ownOffers().length,before);const id=m.saveOffer(input);assert.equal(m.offer(id).price,null);
 assert.throws(()=>m.saveOffer({...input,kind:'tutoring',course:'Curso',price:'1',slots:[{start:'2026-12-10T11:00',end:'2026-12-10T10:00'}]}),/inicio/);
});
test('solicitud de tutoría conserva horario/intención, exige sesión válida y evita autocompra',async()=>{
 const r=createSyntheticRuntime(),m=r.local;m.saveSessionDraft(tutoring,'1');assert.equal(m.sessionDraft(tutoring),'1');await login(r,buyer);assert.equal(m.sessionDraft(tutoring),'1');assert.throws(()=>m.request(tutoring,crypto.randomUUID()),/Selecciona/);const o=m.offer(tutoring),s=o.slots[1],key=crypto.randomUUID(),q=m.request(tutoring,key,s.start,s.end,o.modality);assert.equal(m.request(tutoring,key,s.start,s.end,o.modality).id,q.id);assert.throws(()=>m.decide(q.id,'accepted'),/disponible/);await login(r,seller);assert.throws(()=>m.request(tutoring,crypto.randomUUID(),s.start,s.end,o.modality),/propia/);
});
test('acuerdo, versiones y aceptaciones; una aceptación o versiones diferentes no permiten pago',async()=>{
 const x=await setup();assert.throws(()=>x.m.accept(x.id),/condiciones/);x.m.terms(x.id,'Primera versión','25','Fecha acordada');x.m.accept(x.id);assert.throws(()=>x.m.paymentDetails(x.id),/Ambos/);x.m.terms(x.id,'Versión siguiente','30','Nueva fecha');assert.deepEqual(x.m.agreement(x.id).approvals,[]);assert.equal(x.m.agreement(x.id).versions.length,1);assert.equal(x.m.agreement(x.id).versions[0].approvals.length,1);await login(x.r,buyer);x.m.accept(x.id);assert.throws(()=>x.m.reportPayment(x.id,payment),/aceptado/);
});
test('receptor autorizado, reportes/observación/aclaración preservados y estados separados',async()=>{
 const x=await setup();await accepted(x);assert.throws(()=>x.m.reviewPayment(x.id,true,''),/receptor/);x.m.reportPayment(x.id,payment);assert.equal(x.m.agreement(x.id).reservation,false);await login(x.r,seller);x.m.reviewPayment(x.id,false,'Motivo sintético');await login(x.r,buyer);x.m.reportPayment(x.id,{...payment,note:'Aclaración sintética'});await login(x.r,seller);x.m.reviewPayment(x.id,true,'');const a=x.m.agreement(x.id);assert.equal(a.payments.length,2);assert.equal(a.payment,'received');assert.equal(a.received,false);assert.equal(x.m.completed(a),false);
});
test('cumplimiento del vendedor no sustituye recepción del comprador; valoración única al completar',async()=>{
 const x=await setup();await accepted(x);assert.throws(()=>x.m.review(x.id,5,'Muy bien'),/completados/);assert.throws(()=>x.m.receive(x.id),/cumplimiento/);x.m.reportPayment(x.id,payment);await login(x.r,seller);x.m.reviewPayment(x.id,true,'');x.m.fulfill(x.id);assert.throws(()=>x.m.receive(x.id),/comprador/);await login(x.r,buyer);x.m.receive(x.id);assert.ok(x.m.completed(x.m.agreement(x.id)));x.m.review(x.id,5,'Comentario sintético');assert.throws(()=>x.m.review(x.id,5,'Duplicado'),/valoraste/);
});
test('reserva y acceso privado: aceptar o adjuntar reporte no confirma; receptor confirma tras pago',async()=>{
 const x=await setup('tutoring');x.m.access(x.id,'Referencia de reunión sintética');assert.equal(x.m.agreement(x.id).access,'');assert.throws(()=>x.m.readAccess(x.id),/reserva/);await accepted(x);x.m.reportPayment(x.id,payment);assert.equal(x.m.agreement(x.id).reservation,false);await login(x.r,seller);x.m.reviewPayment(x.id,true,'');assert.equal(x.m.agreement(x.id).reservation,true);assert.equal(x.m.readAccess(x.id),'Referencia de reunión sintética');await x.r.auth.logout();assert.throws(()=>x.m.readAccess(x.id),/habilitado/);
});
test('cancelación/reprogramación/devolución solo registran pendientes y no cambian estados ni dinero',async()=>{
 const x=await setup('tutoring');const before=x.m.agreement(x.id);x.m.cancellation(x.id,'Motivo');x.m.reschedule(x.id,'Propuesta');x.m.refund(x.id,'Seguimiento');const after=x.m.agreement(x.id);assert.equal(after.start,before.start);assert.equal(after.payment,before.payment);assert.equal(after.reservation,false);assert.ok(after.cancellation&&after.reschedule&&after.refund);
});
test('dos confirmaciones secuenciales incompatibles no confirman ambas reservas; conservan recepción del dinero',async()=>{
 const x=await setup('tutoring');await accepted(x);x.m.reportPayment(x.id,payment);await login(x.r,seller);x.m.reviewPayment(x.id,true,'');
 await login(x.r,buyer);const o=x.m.offer(tutoring),s=o.slots[0],q=x.m.request(tutoring,crypto.randomUUID(),s.start,s.end,o.modality);await login(x.r,seller);x.m.decide(q.id,'accepted');const other=x.m.agreements().find(a=>a.request===q.id);x.m.terms(other.id,'Condiciones','25','Fecha');x.m.accept(other.id);await login(x.r,buyer);x.m.accept(other.id);x.m.reportPayment(other.id,payment);await login(x.r,seller);assert.throws(()=>x.m.reviewPayment(other.id,true,''),/conflicto/);assert.equal(x.m.agreement(other.id).payment,'received');assert.equal(x.m.agreement(other.id).reservation,false);assert.equal(x.m.agreements().filter(a=>a.reservation).length,1);
});
test('reprogramación sin cambio económico espera a la contraparte y conserva el precio y pago',async()=>{
 const x=await setup('tutoring'),offer=x.m.offer(tutoring),slot=offer.slots[1],before=x.m.agreement(x.id);x.m.reschedule(x.id,'Mover a otro horario publicado',slot.start,slot.end);assert.equal(x.m.agreement(x.id).start,before.start);assert.throws(()=>x.m.resolveReschedule(x.id,true),/contraparte/);await login(x.r,buyer);x.m.resolveReschedule(x.id,true);const after=x.m.agreement(x.id);assert.equal(after.start,slot.start);assert.equal(after.amount,before.amount);assert.equal(after.payment,before.payment);assert.equal(after.rescheduleProposal,null);
});
test('fotografías son referencias locales por propietario; no permiten acceder a publicaciones pausadas',async()=>{
 const r=createSyntheticRuntime(),m=r.local,png=new File([new Uint8Array([1])],'synthetic.png',{type:'image/png'});await login(r,buyer);assert.throws(()=>m.setPictures(demoProductId,[png]),/propia/);await login(r,seller);m.setPictures(demoProductId,[png]);assert.equal(m.pictures(demoProductId)[0].name,'synthetic.png');assert.throws(()=>m.setPictures(demoProductId,[new File(['x'],'synthetic.html',{type:'text/html'})]),/PNG/);m.setAvatar(png);assert.equal(m.avatar().name,'synthetic.png');m.availability(demoProductId,false);assert.throws(()=>m.pictures(demoProductId),/disponible/);await login(r,buyer);assert.equal(m.avatar(),undefined);
});
test('avisos por destinatario y sin datos de pago/adjuntos/acceso; no se pueden leer avisos ajenos',async()=>{
 const x=await setup();const notices=x.m.notices();assert.ok(notices.length);await login(x.r,buyer);assert.throws(()=>x.m.readNotice(notices[0].id),/disponible/);const own=x.m.notices();assert.ok(own.length);x.m.readNotice(own[0].id);assert.equal(x.m.notices()[0].read,true);assert.doesNotMatch(JSON.stringify(own),/password|receipt|reuni[oó]n|destination/);
});
test('modelo ampliado y demo no contienen transporte ni persistencia ni claves privilegiadas',()=>{
 const code=readFileSync('apps/web/src/features/experience/local-market.ts','utf8');assert.doesNotMatch(code,/\bfetch\(|createClient|localStorage|sessionStorage|service_role|sb_secret_|process\.env/);
});
