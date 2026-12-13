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
test('espera voiceschanged y fija voz e idioma españoles en cada lectura',async()=>{
 const e=entorno([]),v=V.crear(e.s,Frase);v.decir('Añade treinta mililitros');await esperar();assert.equal(e.emitidas.length,0);
 e.cambiar([en,es]);assert.equal(e.emitidas.length,1);assert.equal(e.emitidas[0].voice,es);assert.equal(e.emitidas[0].lang,'es-ES');v.callar();
});
test('si solo existe voz inglesa no lee con esa voz; cancelar evita lectura tardía',async()=>{
 const e=entorno([en]),mensajes=[],v=V.crear(e.s,Frase,x=>mensajes.push(x));v.decir('Prueba');await esperar();assert.equal(e.emitidas.length,0);assert.ok(mensajes.some(x=>/español/.test(x)));
 v.callar();e.cambiar([es]);assert.equal(e.emitidas.length,0);
});
test('repetir cancela frases pendientes y conserva la selección española',async()=>{
 const e=entorno([en,es,mx]),v=V.crear(e.s,Frase);v.seleccionar('mx');v.decir('Vieja',100);v.decir('Nueva');await esperar();assert.equal(e.emitidas.length,1);assert.equal(e.emitidas[0].text,'Nueva');assert.equal(e.emitidas[0].voice,mx);v.callar();
});
