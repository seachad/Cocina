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
function tiempo(r){const m=N.duracionTotal(r)/60;return m<=30?'Hasta 30 min':m<=60?'De 31 a 60 min':m<=120?'De 61 a 120 min':'Más de 120 min';}
function valores(r,k){return k==='tiempo'?[tiempo(r)]:Array.isArray(r[k])?r[k]:[r[k]];}
function coincide(r,filtros={},consulta=''){
 const texto=normalizar([r.nombre,r.subtitulo,...r.ingredientes.map(i=>i.nombre),...Object.keys(categorias).flatMap(k=>valores(r,k))].join(' '));
 const indice=new Set(palabras(texto).flatMap(p=>[...terminos(p)]));
 return palabras(consulta).every(p=>[...terminos(p)].some(f=>indice.has(f))) && Object.keys(categorias).every(k=>!filtros[k]?.length||filtros[k].some(v=>valores(r,k).includes(v)));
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
