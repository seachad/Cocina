const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../tono'),R=require('../recetas'),P=require('../principiante');
const numeros=s=>s.match(/\d+(?:[.,]\d+)?/g)||[];
test('cada receta tiene un gancho estable y las carrilleras uno propio',()=>{
 for(const r of R){assert.ok(T.gancho(r).length>35);assert.equal(T.gancho(r),T.gancho(r));}
 assert.match(T.gancho(R.find(r=>r.id==='carrilleras-de-cerdo-guisadas')),/suegra.*cuñado/);
});
test('el humor conserva todas las cantidades, temperaturas y tiempos de cada paso y guía',()=>{
 const original=JSON.stringify(R);
 for(const r of R)for(const p of r.pasos){
  const d=P.detalle(r,p,4);
  for(const texto of [p.texto,d.acciones,d.fuego,d.listo])assert.deepEqual(numeros(T.explicar(texto)),numeros(texto),r.id+' '+p.id);
 }
 assert.equal(JSON.stringify(R),original);
});
test('las comprobaciones de seguridad no se sustituyen por una broma',()=>{
 const texto='No pruebes carne cruda. Comprueba 74 °C con un termómetro.';
 assert.ok(T.explicar(texto).startsWith(texto));
 assert.match(T.explicar('Dora hasta que tenga color tostado.'),/carbón/);
 assert.equal(T.explicar(''),'');
});
