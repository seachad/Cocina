'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../principiante.js'),R=require('../recetas.js'),N=require('../nucleo.js');
test('medidas se escalan para todos los ingredientes y comensales sin valores inválidos',()=>{
 for(const r of R)for(const n of [1,4,7,12])for(const i of r.ingredientes){
  const ayuda=P.medida(i,n,r.racionesBase);
  assert.ok(ayuda.length>20,r.id+': '+i.nombre);
  assert.doesNotMatch(ayuda,/NaN|undefined|Infinity/,r.id+': '+i.nombre);
 }
});
test('volumen, peso, unidades y sal no se confunden',()=>{
 const arroz=R.find(r=>r.id==='arroz-con-bogavante');
 assert.match(P.medida(arroz.ingredientes.find(i=>i.id==='fumet'),4,4),/8 vaso/);
 assert.match(P.medida(arroz.ingredientes.find(i=>i.id==='fumet'),2,4),/4 vaso/);
 assert.match(P.medida(arroz.ingredientes.find(i=>i.id==='arroz'),4,4),/2 vaso/);
 assert.match(P.medida(arroz.ingredientes.find(i=>i.id==='arroz'),2,4),/1 vaso/);
 assert.match(P.medida(arroz.ingredientes.find(i=>i.id==='ajo'),4,4),/no cabezas/);
 assert.match(P.medida(arroz.ingredientes.find(i=>i.id==='sal'),4,4),/pizca/);
 assert.match(P.medida(arroz.ingredientes.find(i=>i.id==='aceite'),4,4),/5 cucharada.*1 cucharadita/);
 const ing={nombre:'Carne de cerdo',cantidad:500,unidad:'g',escala:'lineal'};
 assert.doesNotMatch(P.medida(ing,4,4),/vaso/);
 assert.match(P.medida({...ing,nombre:'Garbanzos cocidos'},4,4),/peso escurrido/);
 assert.notEqual(P.medida({...ing,nombre:'Harina de trigo'},4,4),P.medida({...ing,nombre:'Azúcar'},4,4));
});
test('potencias orientativas respetan intensidad y no convierten grados de horno en niveles',()=>{
 const ayuda=texto=>P.ayudas({titulo:'Paso',texto}).join(' ');
 assert.match(ayuda('Cocina a fuego suave.'),/2–3 de 10/);
 assert.match(ayuda('Cocina a fuego medio-bajo.'),/3–4 de 10/);
 assert.doesNotMatch(ayuda('Cocina a fuego medio-bajo.'),/empieza en 5/);
 assert.match(ayuda('Cocina a fuego medio.'),/5 de 10/);
 assert.match(ayuda('Calienta el horno a 180 °C.'),/180 °C/);
 assert.doesNotMatch(ayuda('Calienta el horno a 180 °C.'),/empieza en [0-9]/);
 assert.match(ayuda('Lleva el agua a ebullición, cuando hierva baja a fuego suave.'),/2–3 de 10/);
 assert.match(ayuda('Reserva el caldo.'),/guardar para un paso/);
});
test('cada paso tiene ayuda sin modificar recetas ni tiempos',()=>{
 for(const r of R){
  const antes=JSON.stringify(r),duracion=N.duracionTotal(r);
  for(const p of r.pasos){assert.ok(P.ayudas(p).length);assert.ok(P.ayudas(p).every(x=>typeof x==='string'&&x.length>20));}
  assert.equal(JSON.stringify(r),antes);assert.equal(N.duracionTotal(r),duracion);
 }
});
