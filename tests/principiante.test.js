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

test('cada receta produce instrucciones concretas para cada paso y comensales',()=>{
 for(const r of R)for(const n of [1,4,12])for(const p of r.pasos){
  const d=P.detalle(r,p,n);
  for(const k of ['acciones','fuego','listo','tiempo']){assert.ok(d[k].length,r.id+'/'+p.id+'/'+k);assert.doesNotMatch(d[k],/undefined|NaN|Infinity|\{[\w-]+\}/,r.id+'/'+p.id);}
  assert.ok(P.narracion(r,p,n).includes(d.acciones));
 }
});
test('bogavante reparte el caldo y reutiliza aceite, con narración sin flambear',()=>{
 const r=R.find(r=>r.id==='arroz-con-bogavante');
 const d=P.detalle(r,r.pasos[12],4);assert.match(d.acciones,/1750 ml/);assert.match(d.acciones,/250 ml/);
 const mitad=P.detalle(r,r.pasos[12],2);assert.match(mitad.acciones,/875 ml/);assert.match(mitad.acciones,/125 ml/);
 assert.match(P.detalle(r,r.pasos[6],4).acciones,/no añadas otros/);
 assert.match(P.narracion(r,r.pasos[10],4),/no se prende fuego/);
});
test('carrilleras, lubina y natillas tienen dosis y comprobación propias',()=>{
 const r=R.find(r=>r.id==='carrilleras-de-cerdo-guisadas');
 assert.match(P.detalle(r,r.pasos[3],2).acciones,/350 ml/);assert.match(P.detalle(r,r.pasos[3],2).listo,/tenedor/);
 const l=R.find(r=>r.id==='lubina-al-horno');assert.match(P.detalle(l,l.pasos[1],4).acciones,/15 ml de aceite/);assert.match(P.detalle(l,l.pasos[2],4).acciones,/15 ml de aceite/);assert.match(P.detalle(l,l.pasos[2],4).listo,/63 °C/);
 const n=R.find(r=>r.id==='natillas-de-vainilla');assert.match(P.detalle(n,n.pasos[0],4).acciones,/100 ml/);assert.match(P.detalle(n,n.pasos[1],4).acciones,/500 ml/);assert.match(P.detalle(n,n.pasos[2],4).listo,/cuchara/);
});


test('la ayuda explica los términos del paso concreto con palabras llanas',()=>{
 const r=R.find(r=>r.id==='carrilleras-de-cerdo-guisadas');
 const preparacion=P.detalle(r,r.pasos[0],4),dorado=P.detalle(r,r.pasos[1],4);
 assert.match(preparacion.acciones,/Sazonar significa echar sal/);
 assert.match(preparacion.acciones,/pulgar e índice/);
 assert.match(dorado.acciones,/6\/10/);
 assert.match(dorado.acciones,/borde de una carrillera/);
 assert.match(dorado.acciones,/chisporrotea suavemente/);
 const terminos=P.terminosPaso(r.pasos[0],preparacion.acciones);
 assert.ok(terminos.some(t=>t.id==='sazonar'&&t.truco));
 assert.ok(P.terminosPaso(r.pasos[1],dorado.acciones).some(t=>t.id==='dorar'));
 assert.equal(P.terminosPaso({titulo:'Sirve',texto:'Reparte en platos.'}).some(t=>t.id==='sazonar'),false);
});

/**
 * Verifica el escalado del asado y que el reloj espere la medición de cada pieza.
 * Sin parámetros. Simula el paso de comprobación y el reposo del redondo.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
>>> node --test tests/principiante.test.js
 */
test('el redondo de Angus espera confirmación del termómetro antes del reposo',()=>{
 const r=R.find(r=>r.id==='redondo-de-angus-al-horno');
 assert.match(P.detalle(r,r.pasos[0],2).acciones,/500 g de redondo/);
 assert.match(P.detalle(r,r.pasos[2],8).acciones,/500 ml de caldo/);
 let estado=N.cocinaInicial(r,0,1).estado;
 for(let i=0;i<4;i++)estado=N.cocinaReducir(estado,{tipo:'SIGUIENTE',ahora:0}).estado;
 const paso=r.pasos[estado.indice];
 assert.equal(paso.id,'punto');
 assert.equal(estado.estado,'esperandoManual');
 assert.match(paso.texto,/63 °C/);
 assert.match(P.detalle(r,paso,4).fuego,/180 °C/);
 assert.match(P.narracion(r,paso,4),/cada pieza por separado.*63 °C/);
 estado=N.cocinaReducir(estado,{tipo:'TICK',ahora:3600000}).estado;
 assert.equal(r.pasos[estado.indice].id,'punto');
 estado=N.cocinaReducir(estado,{tipo:'HECHO',ahora:3600000}).estado;
 assert.match(r.pasos[estado.indice].titulo,/reposar/);
 assert.equal(estado.finMs,3600000+10*60*1000);
});
