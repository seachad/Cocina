'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../sustituciones'),R=require('../recetas');
test('cada ingrediente tiene una respuesta sin cantidades inválidas',()=>{
 for(const r of R)for(const i of r.ingredientes)for(const n of [1,4,12]){
  const a=S.alternativa(r,i,n);
  for(const k of ['opcion','haz','cambia','pasos']){assert.ok(a[k].length>5,r.id+'/'+i.id);assert.doesNotMatch(a[k],/undefined|NaN|Infinity/);}
 }
});
test('carrilleras sin zanahoria: omitir, cebolla opcional escalada y cambios en sofrito y salsa',()=>{
 const r=R.find(r=>r.id==='carrilleras-de-cerdo-guisadas'),i=r.ingredientes.find(i=>i.nombre==='zanahoria');
 const a=S.alternativa(r,i,4);assert.match(a.opcion,/omitir/);assert.match(a.haz,/100 g de cebolla extra/);assert.match(a.haz,/opcional/);assert.match(a.pasos,/no piques zanahoria/);assert.match(a.pasos,/4\/10/);
 assert.match(S.alternativa(r,i,2).haz,/50 g/);
});
test('no convierte automáticamente ingredientes esenciales ni legumbres secas en cocidas',()=>{
 const flan=R.find(r=>r.id==='flan-de-huevo'),huevo=flan.ingredientes.find(i=>i.nombre==='huevo');assert.match(S.alternativa(flan,huevo,4).opcion,/base/);
 const ensalada=R.find(r=>r.id==='ensalada-de-garbanzos'),garbanzos=ensalada.ingredientes.find(i=>/garbanzos/.test(i.nombre));assert.match(S.alternativa(ensalada,garbanzos,4).pasos,/No sustituyas.*seca/);
 const zanahorias=R.find(r=>r.id==='zanahorias-al-horno-con-comino'),zanahoria=zanahorias.ingredientes.find(i=>i.nombre==='zanahoria');assert.doesNotMatch(S.alternativa(zanahorias,zanahoria,4).opcion,/sofrito/);
});
test('el caldo conserva volumen, las especias son opcionales y no se cambia la receta',()=>{
 const r=R.find(r=>r.id==='carrilleras-de-cerdo-guisadas'),antes=JSON.stringify(r);
 assert.match(S.alternativa(r,r.ingredientes.find(i=>/caldo/.test(i.nombre)),4).haz,/700 ml de agua/);
 assert.match(S.alternativa(r,r.ingredientes.find(i=>i.nombre==='romero'),4).opcion,/omitir/);
 assert.equal(JSON.stringify(r),antes);
});
