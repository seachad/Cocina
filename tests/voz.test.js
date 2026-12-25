'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const V=require('../voz');
const en={name:'English',lang:'en-US',voiceURI:'en'},es={name:'Español',lang:'es-ES',voiceURI:'es'},mx={name:'México',lang:'es-MX',voiceURI:'mx'};
const esperar=()=>new Promise(r=>setTimeout(r,15));
function entorno(voces){const eventos={},emitidas=[];let lista=voces;return {eventos,emitidas,s:{getVoices:()=>lista,cancel(){},speak:u=>emitidas.push(u),addEventListener:(k,fn)=>eventos[k]=fn},cambiar(v){lista=v;eventos.voiceschanged?.();}};}
class Frase{constructor(texto){this.text=texto;}}
test('prefiere España, permite otra voz española y nunca elige inglés',()=>{
 assert.equal(V.elegir([en,mx,es]),es);assert.equal(V.elegir([en,es,mx],'mx'),mx);assert.equal(V.elegir([en]),null);assert.equal(V.elegir([en,mx],'en'),mx);
});
test('arranca dentro del toque y pide español aunque el móvil no enumere las voces',()=>{
 const e=entorno([]),v=V.crear(e.s,Frase);v.decir('Añade treinta mililitros');
 assert.equal(e.emitidas.length,1);assert.equal(e.emitidas[0].lang,'es-ES');assert.equal(e.emitidas[0].voice,undefined);
 e.cambiar([en,es]);assert.equal(e.emitidas.length,1);v.decir('Otra frase');assert.equal(e.emitidas[1].voice,es);v.callar();
});
test('una voz española aparece tarde y permite recuperar la lectura pendiente',()=>{
 const e=entorno([en]),v=V.crear(e.s,Frase);v.decir('Prueba');assert.equal(e.emitidas.length,0);
 e.cambiar([es]);assert.equal(e.emitidas.length,1);assert.equal(e.emitidas[0].voice,es);v.callar();
});
test('si solo existe voz inglesa no lee con esa voz; cancelar evita lectura tardía',async()=>{
 const e=entorno([en]),mensajes=[],v=V.crear(e.s,Frase,x=>mensajes.push(x));v.decir('Prueba');await esperar();assert.equal(e.emitidas.length,0);assert.ok(mensajes.some(x=>/español/.test(x)));
 v.callar();e.cambiar([es]);assert.equal(e.emitidas.length,0);
});
test('repetir cancela frases pendientes y conserva la selección española',async()=>{
 const e=entorno([en,es,mx]),v=V.crear(e.s,Frase);v.seleccionar('mx');v.decir('Vieja',100);v.decir('Nueva');await esperar();assert.equal(e.emitidas.length,1);assert.equal(e.emitidas[0].text,'Nueva');assert.equal(e.emitidas[0].voice,mx);v.callar();
});
test('reanuda la síntesis pausada y muestra errores sin mezclar lecturas canceladas',()=>{
 const e=entorno([es]),mensajes=[];let reanudadas=0;e.s.paused=true;e.s.resume=()=>reanudadas++;
 const v=V.crear(e.s,Frase,t=>mensajes.push(t));v.decir('Uno');assert.equal(reanudadas,1);
 const anterior=e.emitidas[0];v.decir('Dos');anterior.onerror({error:'canceled'});
 assert.equal(mensajes.at(-1),'Preparando la lectura en español…');
 e.emitidas[1].onerror({error:'not-allowed'});assert.match(mensajes.at(-1),/Toca «Cuéntamelo»/);v.callar();
});
test('la recuperación reintenta el último texto y comunica estados de voz',()=>{
 const e=entorno([en]),estados=[],v=V.crear(e.s,Frase,(t,tipo)=>estados.push(tipo));
 v.decir('Mi receta');assert.equal(estados.at(-1),'sin-voz');v.callar();
 e.cambiar([es]);v.reintentar();assert.equal(e.emitidas.at(-1).text,'Mi receta');assert.equal(e.emitidas.at(-1).volume,1);
 e.emitidas.at(-1).onstart();assert.equal(estados.at(-1),'leyendo');v.callar();
});
test('la primera lectura no cancela un sintetizador inactivo; repetir sí detiene la anterior',()=>{
 const e=entorno([es]);let cancelaciones=0;e.s.cancel=()=>cancelaciones++;
 const v=V.crear(e.s,Frase);v.decir('Primera');assert.equal(cancelaciones,0);
 v.decir('Segunda');assert.equal(cancelaciones,1);v.callar();assert.equal(cancelaciones,2);
});

test('la recuperación pide español del sistema en el mismo toque aunque solo se enumere inglés',()=>{
 const e=entorno([en]),v=V.crear(e.s,Frase);
 v.decir('Mi receta');assert.equal(e.emitidas.length,0);
 v.reintentar();
 assert.equal(e.emitidas.length,1);
 assert.equal(e.emitidas[0].text,'Mi receta');
 assert.equal(e.emitidas[0].lang,'es-ES');
 assert.equal(e.emitidas[0].voice,undefined);
 e.cambiar([en,es]);assert.equal(e.emitidas.length,1);
 v.callar();
});

test('la alternativa sustituye la voz fallida y se mantiene hasta cambiar la selección',()=>{
 const e=entorno([en,es,mx]),v=V.crear(e.s,Frase);
 v.seleccionar('mx');v.decir('Añade agua');assert.equal(e.emitidas[0].voice,mx);
 e.emitidas[0].onerror({error:'voice-unavailable'});
 v.reintentar();assert.equal(e.emitidas[1].text,'Añade agua');assert.equal(e.emitidas[1].voice,undefined);
 v.decir('Ahora remueve');assert.equal(e.emitidas[2].voice,undefined);assert.equal(e.emitidas[2].lang,'es-ES');
 v.seleccionar('es');v.decir('Siguiente paso');assert.equal(e.emitidas[3].voice,es);
 v.callar();
});

test('se puede restaurar la selección del sistema sin asignar una voz concreta',()=>{
 const e=entorno([en,es]),v=V.crear(e.s,Frase);
 v.seleccionar(V.SISTEMA);v.decir('Prueba guardada');
 assert.equal(e.emitidas.length,1);assert.equal(e.emitidas[0].voice,undefined);assert.equal(e.emitidas[0].lang,'es-ES');
 v.callar();
});

test('la primera alternativa solicita una frase de prueba sin lectura anterior',()=>{
 const e=entorno([]),v=V.crear(e.s,Frase);v.reintentar();
 assert.equal(e.emitidas.length,1);assert.match(e.emitidas[0].text,/prueba de voz de Socarrat/);
 assert.equal(e.emitidas[0].volume,1);v.callar();
});

test('un inicio antiguo no oculta el bloqueo de la nueva lectura ni la revive después',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const e=entorno([es]),estados=[];let cancelaciones=0;e.s.cancel=()=>cancelaciones++;
 const v=V.crear(e.s,Frase,(texto,tipo)=>estados.push({texto,tipo}));
 v.decir('Anterior');const anterior=e.emitidas[0];
 v.decir('Actual');const actual=e.emitidas[1];
 anterior.onstart();anterior.onend();anterior.onerror({error:'canceled'});
 assert.equal(estados.at(-1).tipo,'preparando');
 t.mock.timers.tick(8000);
 assert.equal(estados.at(-1).tipo,'error');assert.match(estados.at(-1).texto,/no ha arrancado/);
 assert.equal(cancelaciones,2);
 const total=estados.length;actual.onstart();actual.onend();
 assert.equal(estados.length,total);
 v.reintentar();assert.equal(e.emitidas.length,3);assert.equal(e.emitidas[2].text,'Actual');v.callar();
});

test('parar actualiza el estado y anula tanto la demora como las voces que llegan tarde',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const e=entorno([en]),estados=[],v=V.crear(e.s,Frase,(texto,tipo)=>estados.push(tipo));
 v.decir('Pendiente');v.callar();e.cambiar([es]);
 t.mock.timers.tick(10000);assert.equal(e.emitidas.length,0);assert.equal(estados.at(-1),'parado');
 v.decir('Demorada',900);v.callar();t.mock.timers.tick(10000);
 assert.equal(e.emitidas.length,0);assert.equal(estados.at(-1),'parado');
});

test('un error al enumerar voces permite la prueba del sistema sin romper la interfaz',()=>{
 const e=entorno([]),v=V.crear(e.s,Frase);e.s.getVoices=()=>{throw new Error('Voces no disponibles');};
 assert.deepEqual(v.listar(),[]);v.reintentar();
 assert.equal(e.emitidas.length,1);assert.equal(e.emitidas[0].lang,'es-ES');v.callar();
});

test('una denegación del navegador solicita un nuevo toque y nunca entra en un bucle',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const e=entorno([es]),estados=[],v=V.crear(e.s,Frase,(texto,tipo)=>estados.push({texto,tipo}));
 v.decir('Receta');e.emitidas[0].onerror({error:'not-allowed'});t.mock.timers.tick(20000);
 assert.equal(e.emitidas.length,1);assert.equal(estados.at(-1).tipo,'error');assert.match(estados.at(-1).texto,/Toca/);
 v.reintentar();assert.equal(e.emitidas.length,2);v.callar();
});
