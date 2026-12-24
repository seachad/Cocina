'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../recetas.js'),N=require('../nucleo.js'),C=require('../catalogo.js');
test('130 recetas únicas con clasificación y calorías completas',()=>{
 assert.equal(R.length,130);assert.equal(new Set(R.map(r=>r.id)).size,R.length);
 for(const r of R){
  assert.deepEqual(N.validarReceta(r),[],r.id);
  for(const k of Object.keys(C.categorias))assert.ok(C.valores(r,k).every(v=>typeof v==='string'&&v.length),r.id+': '+k);
  assert.ok(Number.isFinite(r.kcalPorRacion)&&r.kcalPorRacion>0,r.id);
  assert.ok(['Entrante','Principal','Postre'].includes(r.tipo));
 }
});
test('energía de recetas nuevas corresponde a la suma por ración',()=>{
 for(const r of require('../recetas-extra.js')){
  const kcal=r.ingredientes.filter(i=>i.cantidad!==null).reduce((sum,i)=>sum+i.gramosComestiblesBase*i.kcalPor100g/100,0);
  assert.equal(r.kcalPorRacion,Math.round(kcal/r.racionesBase/10)*10,r.id);
  for(const i of r.ingredientes.filter(i=>i.cantidad!==null))assert.equal(N.escalarValor(i,4,4),i.cantidad,r.id+': '+i.nombre);
 }
});
test('filtros OR dentro de categoría y AND entre categorías, sin tildes',()=>{
 const filtros={principal:['Pescado','Carne'],pais:['España'],region:['Bierzo']};
 assert.deepEqual(R.filter(r=>C.coincide(r,filtros)).map(r=>r.nombre).sort(),['Bacalao con pimientos','Botillo con repollo','Trucha al horno con pimientos'].sort());
 assert.ok(R.filter(r=>C.coincide(r,{},'JUDIA')).length>0);
 assert.equal(R.filter(r=>C.coincide(r,{dieta:['Vegano'],principal:['Carne']})).length,0);
 assert.equal(R.filter(r=>C.coincide(r,{})).length,R.length);
});
test('frase explica todas las selecciones y el texto',()=>{
 const frase=C.frase({principal:['Pescado','Carne'],salud:['Equilibrado'],eventos:['Navidad']},'limón');
 for(const texto of ['Pescado o Carne','Equilibrado','Navidad','limón'])assert.ok(frase.includes(texto));
 assert.equal(C.frase({}),'Estás viendo todas las recetas.');
});
test('menú completo, calorías sumadas, restricciones y falta de opciones',()=>{
 for(const dieta of ['Vegano','Vegetariano','Pescetariano','Carnívoro']){
  const menu=C.menu(R,{dieta:[dieta]},()=>0);
  assert.equal(menu.platos.length,3);assert.deepEqual(menu.platos.map(r=>r.tipo),['Entrante','Principal','Postre']);
  assert.equal(menu.kcal,menu.platos.reduce((sum,r)=>sum+r.kcalPorRacion,0));
  if(dieta==='Vegano')assert.ok(menu.platos.every(r=>r.dieta==='Vegano'));
  if(dieta==='Vegetariano')assert.ok(menu.platos.every(r=>['Vegano','Vegetariano'].includes(r.dieta)));
  if(dieta==='Pescetariano')assert.ok(menu.platos.every(r=>r.dieta!=='Carnívoro'));
  if(dieta==='Carnívoro')assert.equal(menu.platos[1].dieta,'Carnívoro');
 }
 const imposible=C.menu(R,{pais:['Grecia'],eventos:['Halloween']});
 assert.deepEqual(imposible.platos,[]);assert.equal(imposible.faltan.length,3);assert.equal(imposible.kcal,0);
 const bierzo=C.menu(R,{region:['Bierzo']},()=>0);
 assert.equal(bierzo.platos.length,3);assert.ok(bierzo.platos.every(r=>r.region==='Bierzo'));
});
test('tiempos incluyen enfriado y límites no se solapan',()=>{
 for(const [segundos,esperado] of [[1800,'Hasta 30 min'],[1801,'De 31 a 60 min'],[3600,'De 31 a 60 min'],[3601,'De 61 a 120 min'],[7201,'Más de 120 min']])assert.equal(C.tiempo({pasos:[{duracionSeg:segundos}]}),esperado);
 const flan=R.find(r=>r.id==='flan-de-huevo');assert.ok(N.duracionTotal(flan)>180*60);
});
test('recetas veganas no contienen ingredientes animales conocidos',()=>{
 for(const r of R.filter(r=>r.dieta==='Vegano'))for(const i of r.ingredientes)assert.ok(!/\b(?:huevo|mantequilla|jamón|pollo|ternera|pescado|queso|yogur|miel)\b/.test(i.nombre.replace('sin huevo','')),r.id+': '+i.nombre);
});

test('singulares y plurales encuentran las mismas recetas',()=>{
 const buscar=q=>R.filter(r=>C.coincide(r,{},q)).map(r=>r.id);
 for(const [singular,plural] of [['lubina','lubinas'],['tomate','tomates'],['pimiento','pimientos'],['salmón','salmones'],['champiñón','champiñones'],['nuez','nueces'],['patata','patatas'],['lenteja','lentejas'],['arroz','arroces']]){
  assert.ok(buscar(singular).length>0,singular);
  assert.deepEqual(buscar(singular),buscar(plural),plural);
 }
 assert.deepEqual(buscar('LUBINAS AL HORNO'),buscar('lubina al horno'));
 assert.ok(buscar('lubinas al horno').includes('lubina-al-horno'));
 assert.equal(C.coincide(R.find(r=>r.id==='lubina-al-horno'),{dieta:['Vegano']},'lubinas'),false);
 assert.equal(C.coincide(R.find(r=>r.id==='flan-de-huevo'),{},'flanes'),true);
});

test('20 recetas nuevas al horno con instrucciones y nutrición completas',()=>{
 const nuevas=require('../recetas-extra.js').slice(100,120);
 assert.equal(nuevas.length,20);
 for(const r of nuevas){
  assert.match(r.nombre,/horno/);
  assert.deepEqual(N.validarReceta(r),[],r.id);
  assert.ok(r.pasos.some(p=>/\d+ °C/.test(p.texto)),r.id);
  assert.ok(r.pasos.some(p=>/hornea/i.test(p.texto)),r.id);
  assert.ok(r.kcalPorRacion>0,r.id);
 }
});

test('guía de especias: grupos, explicaciones, dosis y recetas enlazadas',()=>{
 const grupos=require('../especias.js');
 assert.equal(grupos.length,8);
 assert.equal(new Set(grupos.map(g=>g.id)).size,grupos.length);
 for(const id of ['carnes','pescados','sopas'])assert.ok(grupos.some(g=>g.id===id));
 for(const g of grupos){
  assert.ok(R.some(r=>r.id===g.receta),g.receta);
  assert.equal(g.especias.length,4);
  for(const e of g.especias){assert.equal(e.length,4);assert.ok(e.every(t=>typeof t==='string'&&t.trim().length>0));}
 }
});

test('sinónimos culinarios, plurales y tildes encuentran los mismos platos',()=>{
 const buscar=q=>R.filter(r=>C.coincide(r,{},q)).map(r=>r.id);
 for(const grupo of [['carrillada','carrilladas','carrillera','carrilleras'],['lubina','róbalo','róbalos'],['patata','papas'],['boniato','batatas'],['guisante','arvejas'],['alubia','frijoles'],['melocotón','duraznos']]){
  assert.ok(buscar(grupo[0]).length>0,grupo[0]);
  for(const consulta of grupo.slice(1))assert.deepEqual(buscar(consulta),buscar(grupo[0]),consulta);
 }
 assert.deepEqual(buscar('carrillada de cerdo'),['carrilleras-de-cerdo-guisadas']);
 assert.deepEqual(buscar('carrilladas de puerco'),['carrilleras-de-cerdo-guisadas']);
});

test('los sinónimos respetan filtros y no inventan equivalencias de cortes',()=>{
 const carrilleras=R.find(r=>r.id==='carrilleras-de-cerdo-guisadas');
 assert.equal(C.coincide(carrilleras,{dieta:['Vegano']},'carrillada'),false);
 assert.equal(C.coincide(carrilleras,{principal:['Carne']},'carrilladas'),true);
 assert.equal(C.coincide(R.find(r=>r.id==='solomillo-de-cerdo-al-horno'),{},'carrillada'),false);
 assert.equal(C.coincide(R.find(r=>r.id==='judias-verdes-con-tomate'),{},'frijoles'),false);
});


test('búsqueda tolera erratas y frases sin alterar ingredientes conocidos ni filtros',()=>{
 const buscar=(q,f={})=>R.filter(r=>C.coincide(r,f,q)).map(r=>r.id);
 for(const q of ['carrileras','carrilera','para hacer carrileras','quiero preparar carrileras de cerdo','receta de carrilleras','carrilelras']){
  assert.deepEqual(buscar(q),['carrilleras-de-cerdo-guisadas'],q);
 }
 assert.deepEqual(buscar('carrileras',{dieta:['Vegano']}),[]);
 assert.deepEqual(buscar('batatas'),buscar('boniato'));
 assert.deepEqual(buscar('lubnia al horno'),buscar('lubina al horno'));
 assert.deepEqual(buscar('xyzabcdef'),[]);
 assert.deepEqual(buscar('para hacer'),buscar(''));
});

/**
 * Comprueba que las preguntas conservan el corte, la preparación y los filtros.
 * Sin parámetros. Usa el catálogo completo.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
>>> node --test tests/catalogo.test.js
 */
test('preguntas de cocina, cortes concretos y filtros de catálogo',()=>{
 for(const [consulta,id] of [
  ['redondos de angus','redondo-de-angus-al-horno'],
  ['como se cocinan redondos de angus','redondo-de-angus-al-horno'],
  ['  ¿Cómo se cocina un redondo de ternera?','redondo-de-angus-al-horno'],
  ['Estoy buscando cómo se cocinan los redondos de Angus','redondo-de-angus-al-horno'],
  ['¿Cómo puedo preparar el redondo de Angus al horno?','redondo-de-angus-al-horno'],
  ['ANGUS','redondo-de-angus-al-horno'],
  ['¿Cómo se hacen las carrilleras de cerdo?','carrilleras-de-cerdo-guisadas'],
  ['Quiero saber cómo cocinar una lubina al horno','lubina-al-horno'],
  ['receta de redondo de cerdo',null],
  ['cómo cocinar solomillo de Angus',null],
  ['redondo de angus a la plancha',null],
  ['costillas',null],
  ['huevos fritos',null],
  ['redondos de angus sin cebolla',null]
 ]){
  const encontrados=[];
  for(const r of R)if(C.coincide(r,{},consulta))encontrados.push(r.id);
  assert.deepEqual(encontrados,id?[id]:[],consulta);
 }
 const redondo=R.find(r=>r.id==='redondo-de-angus-al-horno');
 assert.equal(C.coincide(redondo,{dieta:['Vegano']},'cómo se cocinan redondos de Angus'),false);
 assert.equal(C.coincide(redondo,{principal:['Carne']},'redondos de Angus'),true);
 assert.equal(C.coincide(redondo,{},'cocina casera'),true);
 assert.equal(C.coincide(redondo,{},'cocina italiana'),false);
 assert.ok(C.coincide(R.find(r=>r.id==='cordero-al-horno'),{},'Castilla y León'));
 assert.ok(C.coincide(R.find(r=>r.id==='ajoblanco'),{},'frutos secos'));
});

/**
 * Distingue los filtros incompatibles de una consulta sin coincidencias.
 * Sin parámetros. Comprueba los avisos con y sin texto.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
>>> node --test tests/catalogo.test.js
 */
test('el mensaje de búsqueda vacía explica si la receta está oculta por filtros',()=>{
 const filtros={dieta:['Vegano']};
 assert.match(C.sinResultados(R,filtros,'¿Cómo se cocina un redondo de Angus?'),/filtros las ocultan/);
 assert.match(C.sinResultados(R,filtros,'solomillo de Angus'),/Ninguna receta del catálogo/);
 assert.match(C.sinResultados(R,{dieta:[]},'solomillo de Angus'),/«solomillo de Angus»/);
 assert.match(C.sinResultados(R,{...filtros,principal:['Carne']},''),/combina esas etiquetas/);
 assert.deepEqual(filtros,{dieta:['Vegano']});
});
