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
function consultaPalabras(consulta){
 const texto=normalizar(consulta).replace(/^(?:(?:quiero|quisiera|busco|buscar|recetas?|para|hacer|preparar|cocinar)(?:\s+|$))+/,'');
 return palabras(texto).filter(p=>!['de','del','la','las','el','los','al','con','y'].includes(p));
}
const indices=new WeakMap();
function indiceReceta(r){
 if(!indices.has(r)){
  const texto=[r.nombre,r.subtitulo,...r.ingredientes.map(i=>i.nombre),...Object.keys(categorias).flatMap(k=>valores(r,k))].join(' ');
  indices.set(r,new Set(palabras(texto).flatMap(p=>[...terminos(p)])));
 }
 return indices.get(r);
}
function tiempo(r){const m=N.duracionTotal(r)/60;return m<=30?'Hasta 30 min':m<=60?'De 31 a 60 min':m<=120?'De 61 a 120 min':'Más de 120 min';}
function valores(r,k){return k==='tiempo'?[tiempo(r)]:Array.isArray(r[k])?r[k]:[r[k]];}
let vocabulario;
function palabraConocida(p){
 if(!vocabulario){
  const recetas=typeof module==='object'&&module.exports?require('./recetas.js'):root.RECETAS;
  vocabulario=new Set((recetas||[]).flatMap(r=>[...indiceReceta(r)]));
 }
 return [...terminos(p)].some(t=>vocabulario.has(t));
}
function coincide(r,filtros={},consulta=''){
 const indice=indiceReceta(r);
 return consultaPalabras(consulta).every(p=>[...terminos(p)].some(f=>indice.has(f))||!palabraConocida(p)&&[...formas(p)].some(f=>[...indice].some(t=>!t.startsWith('sinonimo:')&&errorLeve(f,t)))) && Object.keys(categorias).every(k=>!filtros[k]?.length||filtros[k].some(v=>valores(r,k).includes(v)));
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
const api={categorias,normalizar,tiempo,valores,coincide,frase,menu};root.Catalogo=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
