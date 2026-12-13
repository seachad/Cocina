const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../adaptaciones'),R=require('../recetas'),P=require('../principiante'),N=require('../nucleo');
const r=R.find(r=>r.id==='carrilleras-de-cerdo-guisadas');
test('sin zanahoria cambia pasos, ayuda, voz y lista sin mutar el original',()=>{
 const antes=JSON.stringify(r),a=A.adaptar(r,['ingrediente-2'],4);
 assert.equal(a.bloqueos.length,0);assert.ok(!a.receta.ingredientes.some(i=>i.id==='ingrediente-2'));
 for(const p of a.receta.pasos){assert.doesNotMatch(p.texto,/zanahoria/i);assert.doesNotMatch(P.narracion(a.receta,p,4),/zanahoria/i);}
 assert.match(a.receta.pasos[2].texto,/cebolla/);assert.match(a.receta.pasos[4].texto,/4\/10/);
 assert.equal(JSON.stringify(r),antes);assert.match(A.adaptar(r,[],4).receta.pasos[0].texto,/zanahoria/);
});
test('faltas combinadas, caldo por agua y cantidades para dos personas',()=>{
 const a=A.adaptar(r,['ingrediente-1','ingrediente-2','ingrediente-3','ingrediente-4','ingrediente-6','ingrediente-7','sal'],2);
 assert.equal(a.bloqueos.length,0);
 const t=a.receta.pasos.map(p=>P.narracion(a.receta,p,2)).join(' ');
 assert.doesNotMatch(t,/zanahoria|cebolla|tomate|ajo|romero|caldo|\bsal\b/i);
 assert.match(t,/350 ml de agua/);assert.equal(a.receta.pasos[2].duracionSeg,null);
 assert.match(A.adaptar(r,['ingrediente-2'],2).receta.pasos[2].texto,/100 g de cebolla/);
});
test('sin base no da instrucciones incompatibles y permite recuperar la receta',()=>{
 const a=A.adaptar(r,['ingrediente-0'],4);assert.equal(a.bloqueos.length,1);
 for(const p of a.receta.pasos)assert.match(p.texto,/Antes de cocinar/);
 assert.equal(A.adaptar(r,[],4).bloqueos.length,0);
});
test('todas las recetas admiten faltas individuales sin errores ni datos inválidos',()=>{
 for(const r of R)for(const i of r.ingredientes){
  const a=A.adaptar(r,[i.id],4);assert.ok(a.receta.pasos.length);assert.doesNotMatch(JSON.stringify(a),/NaN|undefined/);
  for(const p of a.receta.pasos)assert.ok(P.narracion(a.receta,p,4));
 }
});
test('reiniciar conserva el paso, arranca desde ahora y limpia pausa y tiempo extra',()=>{
 for(const estado of ['corriendo','pausado','terminado']){
  const inicial=N.cocinaInicial(r,1000,1).estado;
  const x=N.cocinaReducir({...inicial,indice:3,estado,restanteMs:2000},{tipo:'REINICIAR_PASO',ahora:50000}).estado;
  assert.equal(x.indice,3);assert.equal(x.estado,'corriendo');assert.equal(x.finMs,50000+r.pasos[3].duracionSeg*1000);assert.equal(x.restanteMs,null);assert.equal(x.ultimoTic,11);
 }
 const x=N.cocinaReducir({...N.cocinaInicial(r,1000,1).estado,indice:r.pasos.length-1},{tipo:'REINICIAR_PASO',ahora:50000}).estado;
 assert.equal(x.estado,'esperandoManual');assert.equal(x.inicioPasoMs,50000);
});
