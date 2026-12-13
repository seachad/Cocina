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
