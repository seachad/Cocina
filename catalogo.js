(function(root){
'use strict';
const N = typeof module==='object'&&module.exports ? require('./nucleo.js') : root.Nucleo;
const categorias = {principal:'Ingrediente principal',tipo:'Tipo de plato',dificultad:'Dificultad',tiempo:'Tiempo estimado',pais:'País',region:'Región',eventos:'Ocasión',dieta:'Alimentación',salud:'Perfil de salud'};
const normalizar = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// Comparamos formas de palabras completas; no quitamos terminaciones al texto entero.
// «tomates» admite «tomate», «salmones» admite «salmon» y «nueces» admite «nuez».
function formas(palabra){
 const formas=new Set([palabra]);
 if(palabra.length>3 && palabra.endsWith('s')) formas.add(palabra.slice(0,-1));
 if(palabra.length>4 && palabra.endsWith('es')) formas.add(palabra.slice(0,-2));
 if(palabra.length>4 && palabra.endsWith('ces')) formas.add(palabra.slice(0,-3)+'z');
 return formas;
}
function palabras(texto){return normalizar(texto).match(/[a-z0-9]+/g)||[];}
// Equivalencias culinarias concretas: no confundimos un corte con toda su carne
// ni, por ejemplo, las judías verdes con las alubias.
const sinonimos=[
 ['carrillada','carrillera'], ['lubina','robalo'], ['patata','papa'],
 ['boniato','batata'], ['guisante','arveja'], ['alubia','frijol','poroto'],
 ['cacahuete','mani'], ['calabacin','zucchini'], ['cerdo','puerco'],
 ['pavo','guajolote'], ['remolacha','betabel'], ['melocoton','durazno']
];
const equivalencias=new Map();
sinonimos.forEach((grupo,i)=>grupo.forEach(p=>formas(normalizar(p)).forEach(f=>equivalencias.set(f,'sinonimo:'+i))));
function terminos(p){
 const resultado=formas(p);
 for(const f of [...resultado])if(equivalencias.has(f))resultado.add(equivalencias.get(f));
 return resultado;
}
// Solo toleramos un error en palabras largas: no confundimos sal con salsa o pato con pavo.
function errorLeve(a,b){
 if(a.length<6||b.length<6||Math.abs(a.length-b.length)>1)return false;
 let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;
 if(i===a.length&&i===b.length)return true;
 if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
 return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
}
const enlacesConsulta=new Set(['de','del','la','las','el','los','al','con','y','un','una','unos','unas']);
const inicioConsulta=new Set([
 'quiero','quisiera','saber','busco','buscar','estoy','buscando','receta','recetas','para',
 'como','se','puedo','pueden','hacer','hago','hace','hacen','preparar','preparo','prepara',
 'preparan','cocinar','cocino','cocinan'
]);
/**
 * Descarta las fórmulas iniciales de una pregunta y conserva los términos del plato.
 * @param {string} consulta - Texto escrito en el buscador.
 * @returns {string[]} Palabras normalizadas que debe contener la receta.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
>>> consultaPalabras('¿Cómo se cocinan los redondos de Angus?')
 */
function consultaPalabras(consulta){
 const resultado=[];
 let pregunta=false;
 for(const p of palabras(consulta)){
  if(enlacesConsulta.has(p))continue;
  if(!resultado.length){
   if(p==='como')pregunta=true;
   // «Cocina casera» también es una etiqueta del catálogo.
   if(inicioConsulta.has(p)||(pregunta&&p==='cocina'))continue;
  }
  resultado.push(p);
 }
 return resultado;
}
const indices=new WeakMap();
/**
 * Separa el vocabulario de cocina de las etiquetas para corregir solo erratas culinarias.
 * @param {object} r - Receta con título, ingredientes, subtítulo y categorías.
 * @returns {object} Índice completo y formas de títulos e ingredientes para erratas.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
>>> indiceReceta(RECETAS[0])
 */
function indiceReceta(r){
 if(!indices.has(r)){
  const cocina=[r.nombre];
  for(const ingrediente of r.ingredientes)cocina.push(ingrediente.nombre);
  const etiquetas=[r.subtitulo];
  for(const k of Object.keys(categorias))etiquetas.push(...valores(r,k));
  const completo=new Set(),corregibles=new Set();
  for(const p of palabras(cocina.join(' '))){
   for(const t of terminos(p))completo.add(t);
   for(const f of formas(p))if(f.length>=6)corregibles.add(f);
  }
  for(const p of palabras(etiquetas.join(' ')))for(const t of terminos(p))completo.add(t);
  indices.set(r,{completo,corregibles});
 }
 return indices.get(r);
}
function tiempo(r){const m=N.duracionTotal(r)/60;return m<=30?'Hasta 30 min':m<=60?'De 31 a 60 min':m<=120?'De 61 a 120 min':'Más de 120 min';}
function valores(r,k){return k==='tiempo'?[tiempo(r)]:Array.isArray(r[k])?r[k]:[r[k]];}
let vocabulario;
function palabraConocida(p){
 if(!vocabulario){
  const recetas=typeof module==='object'&&module.exports?require('./recetas.js'):root.RECETAS;
  vocabulario=new Set((recetas||[]).flatMap(r=>[...indiceReceta(r).completo]));
 }
 return [...terminos(p)].some(t=>vocabulario.has(t));
}
/**
 * Comprueba las etiquetas y exige todos los términos de la búsqueda.
 * @param {object} r - Receta que se evalúa.
 * @param {object} filtros - Valores elegidos por categoría.
 * @param {string} consulta - Pregunta o palabras del buscador.
 * @returns {boolean} Si se cumplen tanto el texto como los filtros.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
>>> coincide(RECETAS[0],{},'arroz con bogavante')
 */
function coincide(r,filtros={},consulta=''){
 for(const k of Object.keys(categorias)){
  if(filtros[k]?.length&&!filtros[k].some(v=>valores(r,k).includes(v)))return false;
 }
 const {completo,corregibles}=indiceReceta(r);
 for(const p of consultaPalabras(consulta)){
  if([...terminos(p)].some(t=>completo.has(t)))continue;
  // «Costillas» no es «Castilla» y «fritos» no es la etiqueta «Frutos secos».
  if(palabraConocida(p)||![...formas(p)].some(f=>[...corregibles].some(t=>errorLeve(f,t))))return false;
 }
 return true;
}
/**
 * Explica una búsqueda vacía sin quitar los filtros elegidos por el usuario.
 * @param {object[]} recetas - Catálogo completo antes de filtrar.
 * @param {object} filtros - Etiquetas activas por categoría.
 * @param {string} consulta - Texto original del buscador.
 * @returns {string} Motivo y acción sugerida cuando no hay resultados.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
>>> sinResultados(RECETAS,{dieta:['Vegano']},'redondo de Angus')
 */
function sinResultados(recetas,filtros,consulta){
 if(Object.values(filtros).flat().length){
  if(!consultaPalabras(consulta).length)return 'Ninguna receta combina esas etiquetas. Revisa los filtros en «Encuentra tu receta».';
  for(const receta of recetas){
   if(coincide(receta,{},consulta))return 'Hay coincidencias en el catálogo, pero los filtros las ocultan. Revisa las etiquetas en «Encuentra tu receta».';
  }
 }
 return 'Ninguna receta del catálogo coincide con «'+consulta.trim()+'». Prueba con el nombre del plato o su ingrediente principal.';
}
function frase(filtros={},consulta=''){
 const partes=[];
 if(consulta.trim()) partes.push('con el texto «'+consulta.trim()+'»');
 const enlaces={principal:'de',tipo:'del tipo',dificultad:'de dificultad',tiempo:'con un tiempo de',pais:'de',region:'de la región',eventos:'para',dieta:'de alimentación',salud:'con perfil de salud'};
 for(const k of Object.keys(categorias)) if(filtros[k]?.length) partes.push(enlaces[k]+' '+filtros[k].join(' o '));
 return partes.length?'Buscas recetas '+partes.join(', ')+'.':'Estás viendo todas las recetas.';
}
function menu(recetas,filtros={},azar=Math.random){
 const filtrosMenu={...filtros};delete filtrosMenu.tipo;delete filtrosMenu.principal;
 const dietas=filtrosMenu.dieta||[];delete filtrosMenu.dieta;
 const elegible=(r,tipo)=>!dietas.length || dietas.some(d=> d==='Vegano'?r.dieta==='Vegano':d==='Vegetariano'?['Vegano','Vegetariano'].includes(r.dieta):d==='Pescetariano'?['Vegano','Vegetariano','Pescetariano'].includes(r.dieta):tipo==='Principal'?r.dieta==='Carnívoro':true);
 const faltan=[],platos=[];
 for(const tipo of ['Entrante','Principal','Postre']){
  const candidatos=recetas.filter(r=>r.tipo===tipo&&coincide(r,filtrosMenu)&&elegible(r,tipo));
  if(!candidatos.length) faltan.push(tipo);
  else platos.push(candidatos[Math.min(candidatos.length-1,Math.floor(azar()*candidatos.length))]);
 }
 return {platos:faltan.length?[]:platos,faltan,kcal:faltan.length?0:platos.reduce((s,r)=>s+r.kcalPorRacion,0),minutos:faltan.length?0:Math.ceil(platos.reduce((s,r)=>s+N.duracionTotal(r),0)/60)};
}
const api={categorias,normalizar,tiempo,valores,coincide,sinResultados,frase,menu};root.Catalogo=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
