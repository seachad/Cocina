(function(root){
'use strict';
const N=typeof module==='object'&&module.exports?require('./nucleo.js'):root.Nucleo;
const P=typeof module==='object'&&module.exports?require('./principiante.js'):root.Principiante;
const S=typeof module==='object'&&module.exports?require('./sustituciones.js'):root.Sustituciones;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const lista=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a.at(-1);
function adaptar(base,ids,n){
 const faltan=base.ingredientes.filter(i=>ids.includes(i.id));
 const r=JSON.parse(JSON.stringify(base));
 const avisos=[],bloqueos=[];
 r.pasos.forEach((p,k)=>{p.guia=P.detalle(base,base.pasos[k],n);});
 const cantidad=id=>{const i=base.ingredientes.find(x=>x.id===id);return N.formatearCantidad(N.escalarValor(i,n,base.racionesBase),i.unidad)+' de '+i.nombre;};
 const falta=id=>ids.includes(id);
 if(base.id==='carrilleras-de-cerdo-guisadas'&&faltan.length){
  const verduras=['ingrediente-1','ingrediente-2'].filter(id=>!falta(id));
  const ajo=!falta('ingrediente-4'),tomate=!falta('ingrediente-3'),sal=!falta('sal');
  const nombres=xs=>lista(xs.map(id=>base.ingredientes.find(i=>i.id===id).nombre));
  const medidas=xs=>lista(xs.map(cantidad));
  const cortar=verduras.concat(ajo?['ingrediente-4']:[]);
  const caldo=falta('ingrediente-6')?cantidad('ingrediente-6').replace(/caldo de pollo/,'agua'):cantidad('ingrediente-6');
  const romero=falta('ingrediente-7')?'':' y '+cantidad('ingrediente-7');
  const poner=(k,texto,acciones,fuego,listo,porque)=>{Object.assign(r.pasos[k],{texto,voz:texto,consejo:'',guia:{acciones,fuego,listo,cantidades:[],tiempo:N.formatoDuracion(N.duracionPaso(r.pasos[k])),porque}});};
  poner(0,'Seca la carne.'+(sal?' Echa una pizca de sal por cada cara.':'')+(cortar.length?' Pica '+nombres(cortar)+'.':''),
   'Seca '+cantidad('ingrediente-0')+' con papel. Retira las membranas duras que queden.'+(sal?' Reparte una pizca pequeña de sal por cada cara.':'')+(cortar.length?' Corta '+medidas(cortar)+' en trocitos de unos 5 mm.':''),'Placa apagada, 0/10.','Carne seca y verduras cortadas.','Secarla ayuda a que se tueste en vez de cocerse en su propia agua.');
  const sofrito=(verduras.length?'Echa '+medidas(verduras)+' en el aceite que ya hay. Remueve al 4/10 hasta que esté blando, unos 8 minutos. ':'')+(ajo?'Añade '+cantidad('ingrediente-4')+' picado; remueve un minuto. ':'')+(tomate?'Echa '+cantidad('ingrediente-3')+' y cocina hasta que espese, unos 7 minutos.':'');
  poner(2,sofrito||'No hay sofrito que hacer. Pasa al guiso.',sofrito||'Baja la placa al 2 y pasa al siguiente paso; no dejes la cazuela vacía al fuego.',sofrito?'4/10. Baja a 3 si se tuesta demasiado.':'2/10 mientras pasas al guiso.',sofrito?'Lo que has echado está blando, sin bordes negros.':'Pasa al guiso.','Con menos verdura, la salsa tendrá menos cuerpo. Al final puedes espesarla un poco más, sin tapa.');
  r.pasos[2].duracionSeg=sofrito?((verduras.length?8:0)+(ajo?1:0)+(tomate?7:0))*60:null;
  if(!sofrito)r.pasos[2].duracionEstimadaSeg=0;
  r.pasos[2].guia.tiempo=N.formatoDuracion(N.duracionPaso(r.pasos[2]));
  poner(3,'Devuelve la carne. Echa '+caldo+romero+'. Tapa y guisa al 2–3/10 unas 2 horas; debe quedar tierna.',
   'Devuelve la carne y sus jugos. Echa '+caldo+romero+'. Sube al 7 hasta ver burbujas; baja al 2–3 y tapa. Cada 20 minutos gira las piezas. Si se seca, añade 50 ml de agua caliente. A las 2 horas, pincha una pieza. Si sigue dura, dale otros 15 minutos y vuelve a mirar.',
   '7/10 para arrancar; después 2–3/10, con burbujitas suaves.','El tenedor entra sin esfuerzo y la carne se separa al girarlo.','El fuego suave le da tiempo a la carne para ablandarse sin secar la salsa. El reloj orienta: manda el tenedor.');
  poner(4,'Saca la carne. Espesa la salsa sin tapa al 4/10. Devuelve la carne y calienta al 2/10.'+(sal?' Prueba y ajusta la sal.':''),
   'Saca la carne a un plato. '+(verduras.length||tomate?'Si quieres la salsa fina, tritúrala sin levantar la batidora mientras gira. ':'')+'Deja la salsa sin tapa al 4/10, removiendo. Cuando cubra la cuchara, devuelve la carne y calienta al 2/10.'+(sal?' Prueba la salsa cocinada y añade una pizca de sal si hace falta.':''),
   '4/10 para espesar; 2/10 al devolver la carne.','La salsa cubre la cuchara y la carne está caliente y tierna.','Sin tapa se evapora agua y la salsa espesa. Si te pasas, añade una cucharada de agua y mezcla.');
 }
 for(const i of faltan){
  const nombre=norm(i.nombre);
  const carrillera=base.id==='carrilleras-de-cerdo-guisadas';
  const agua=/^(caldo|fumet)/.test(nombre);
  const omitible=carrillera&&!['ingrediente-0','ingrediente-5'].includes(i.id);
  if(agua){
   const re=/\b(?:caldo(?: de (?:pollo|verduras|pescado|carne|marisco))?|fumet)\b/gi;
   const convertir=v=>typeof v==='string'?v.replace(re,'agua'):Array.isArray(v)?v.map(convertir):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,convertir(x)])):v;
   r.pasos=r.pasos.map(convertir);
   const reemplazo=r.ingredientes.find(x=>x.id===i.id);reemplazo.nombre='Agua (en lugar del caldo)';
   avisos.push(i.nombre+': usamos la misma cantidad de agua.');
  }else if(omitible){r.ingredientes=r.ingredientes.filter(x=>x.id!==i.id);avisos.push(i.nombre+': fuera. La salsa tendrá otro sabor, pero puedes seguir.');}
  else {
   const a=S.alternativa(base,i,n);
   // Only automate omissions whose references form a simple coordinated list.
   // More complex cooking operations stay blocked instead of silently losing instructions.
   const candidatos=/^(perejil|romero|tomillo|laurel|albahaca|cilantro|zanahoria|cebolla|puerro|ajo|pimienta)/.test(nombre)&&!norm(base.nombre).includes(nombre.split(' ')[0]);
   const clave=i.nombre.split(' ')[0];
   const patron=clave.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'s?';
   const menciona=new RegExp('\\b'+patron+'\\b','i');
   let seguro=candidatos;
   const limpiar=t=>{
    if(typeof t!=='string')return t;
    const medida='(?:\\d+(?:[.,]\\d+)?\\s*(?:g|kg|ml|l|dientes?|ramitas?)\\s+(?:de\\s+)?)?';
    let v=t.replace(new RegExp('(?:,| y)\\s+(?:el |la |los |las )?'+medida+patron+'(?=\\s*(?:[,.;]| y | al | en |$))','gi'),'');
    v=v.replace(new RegExp('(?:el |la |los |las )?'+medida+patron+'\\s*(?:,| y)\\s+','gi'),'');
    if(menciona.test(v))seguro=false;
    return v;
   };
   const pasos=r.pasos.map(p=>({...p,texto:limpiar(p.texto),voz:limpiar(p.voz),consejo:limpiar(p.consejo),guia:{...p.guia,acciones:limpiar(p.guia.acciones),fuego:limpiar(p.guia.fuego),listo:limpiar(p.guia.listo),cantidades:p.guia.cantidades.filter(t=>!menciona.test(t))}}));
   if(seguro){r.pasos=pasos;r.ingredientes=r.ingredientes.filter(x=>x.id!==i.id);avisos.push(i.nombre+': lo saltamos.');}
   else bloqueos.push({nombre:i.nombre,texto:a.haz});
  }
 }
 if(bloqueos.length){
  r.pasos=r.pasos.map(p=>({...p,texto:'Antes de cocinar, resuelve los ingredientes que faltan arriba.',voz:'Antes de cocinar, resuelve los ingredientes que faltan arriba.',consejo:'',guia:{acciones:'Todavía no enciendas el fuego. Elige otra receta con lo que tengas o desmarca el ingrediente si lo has encontrado.',fuego:'0/10.',listo:'La receta necesita una alternativa antes de seguir.',cantidades:[],tiempo:'Sin empezar.'}}));
 }
 return {receta:r,avisos,bloqueos};
}
const api={adaptar};root.Adaptaciones=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
