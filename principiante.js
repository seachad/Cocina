(function(root){
'use strict';
const N=typeof module==='object'&&module.exports?require('./nucleo.js'):root.Nucleo;
const normal=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const num=n=>N.formatearNumero(Math.round(n*100)/100);
function volumen(ml){
 if(ml<5)return num(ml/5)+' cucharadita(s) de 5 ml';
 if(ml<250){
  const cucharadas=Math.floor(ml/15),resto=ml-cucharadas*15;
  return (cucharadas?num(cucharadas)+' cucharada(s) soperas de 15 ml':'')+(resto?(cucharadas?' + ':'')+num(resto/5)+' cucharadita(s) de 5 ml':'');
 }
 const vasos=Math.floor(ml/250),resto=ml-vasos*250;
 const partes=[];
 if(vasos)partes.push(num(vasos)+' vaso(s) de 250 ml');
 if(resto)partes.push(num(resto/250)+' de vaso de 250 ml');
 return partes.join(' + ');
}
function medida(i,personas,base){
 const q=N.escalarValor(i,personas,base),nombre=normal(i.nombre);
 if(i.alGusto)return /sal/.test(nombre)?'Añade una pizca pequeña, mezcla y prueba cuando el plato ya esté cocinado. Si lleva caldo o salsa de soja, prueba antes de salar.':'Empieza con una pizca; prueba el plato cocinado antes de añadir más.';
 if(q==null)return 'Se mantiene la indicación «'+(i.textoFijo||i.nota||'al gusto')+'»; deja este ingrediente preparado antes de encender el fuego.';
 if(i.unidad==='ml'||i.unidad==='l'){
  const ml=i.unidad==='l'?q*1000:q;
  return '≈ '+volumen(ml)+(ml>=500?' · '+num(ml/500)+' botella(s) de 500 ml de volumen.':'')+' Mide en frío con estas referencias.';
 }
 if(i.unidad==='cdta')return num(q)+' cucharadita(s) rasas de 5 ml: nivela el contenido, sin montañita.';
 if(i.unidad==='cda')return num(q)+' cucharada(s) rasas de 15 ml, sin montañita.';
 if(i.unidad==='g'||i.unidad==='kg'){
  const g=i.unidad==='kg'?q*1000:q;
  let porVaso=null;
  if(/^harina de trigo/.test(nombre)||nombre==='harina')porVaso=125;
  else if(/^azucar(?: blanco)?$/.test(nombre))porVaso=210;
  else if(/^arroz (bomba|redondo|largo|basmati|arborio|integral)/.test(nombre)&&!/(cocid|harina)/.test(nombre))porVaso=200;
  if(porVaso)return '≈ '+num(g/porVaso)+' vaso(s) de 250 ml, rasos y sin apretar (aprox. '+porVaso+' g por vaso de este ingrediente). En repostería, una báscula da más precisión.';
  if(/cocid|conserva|escurrid/.test(nombre))return 'Usa '+num(g)+' g según el peso escurrido del bote, sin contar el líquido. Por ejemplo, '+num(g/400)+' bote(s) si cada uno indica 400 g escurridos; comprueba tu etiqueta.';
  return 'Necesitas '+num(g)+' g. Puedes pedir esa cantidad en la tienda o dividir un envase: equivale a '+num(g/500)+' paquete(s) de 500 g. Reparte en porciones iguales; la comparación depende del peso real del envase.';
 }
 if(i.unidad==='diente')return 'Cuenta '+num(q)+' diente(s) de ajo, no cabezas enteras. Pela la piel fina antes de usarlos.';
 if(i.unidad==='ud')return 'Cuenta '+num(q)+' unidad(es). Si aparece una fracción, corta la pieza en partes iguales; respeta el tamaño indicado en la receta.';
 return 'Prepara '+N.formatearCantidad(q,i.unidad)+' y sepáralo en un cuenco para no perder la cuenta durante la cocción.';
}
const fuegos=[
 [/fuego (?:muy )?(?:bajo|suave)|al minimo/,'Cuando el paso pida fuego suave o mínimo, prueba con 2–3 de 10. En un guiso busca burbujas pequeñas y espaciadas; baja si hierve con fuerza.'],
 [/fuego medio(?:-bajo| bajo)/,'Cuando el paso pida fuego medio-bajo, prueba con 3–4 de 10 y ajusta para que se cocine sin tostarse deprisa.'],
 [/fuego medio(?![- ](?:bajo|alto))/,'Cuando el paso pida fuego medio, prueba con 5 de 10. Debe oírse un chisporroteo suave; si se oscurece deprisa, baja un punto.'],
 [/fuego (?:fuerte|alto)|fuego medio[- ]alto/,'Cuando el paso pida fuego fuerte o medio-alto, prueba con 7–8 de 10. Vigila continuamente y baja si el aceite humea. No uses el modo boost para calentar aceite.']
];
function ayudas(p){
 const t=normal(p.titulo+' '+p.texto),a=[];
 for(const [patron,texto] of fuegos)if(patron.test(t))a.push(texto);
 if(!/fuego|al minimo/.test(t)&&/sofr|poch|rehog/.test(t))a.push('Para este sofrito, empieza en 4 de 10; remueve aproximadamente cada minuto. Busca verdura blanda, sin bordes negros. Si se pega, baja un punto.');
 if(!/fuego|al minimo/.test(t)&&/saltea|dora|sella/.test(t))a.push('Para dorar o saltear, empieza en 7 de 10. Pon los alimentos sin amontonarlos; trabaja por tandas si no caben. Si el aceite humea, baja el fuego.');
 if(/herv|hierva|hirvi/.test(t)&&!a.length)a.push('Para llevar agua o caldo a ebullición, empieza en 8–9 de 10. Cuando burbujee de forma continua, ajusta a la intensidad que pide el paso; no mantengas el máximo por costumbre.');
 const temp=p.texto.match(/(\d{2,3})\s*°C/);
 if(temp&&/horno|hornea|calienta/.test(t))a.push('Horno: selecciona '+temp[1]+' °C y espera a que el indicador confirme que ha alcanzado la temperatura. Es temperatura del horno, no un número de la placa. Usa la altura central salvo que el paso indique otra.');
 else if(/hornea/.test(t))a.push('Usa la temperatura indicada en la preparación de esta receta; el tiempo empieza al meter la bandeja en el horno ya caliente. No inventes una temperatura si tu horno no la indica.');
 if(/\b(?:pica|picar)\b/.test(t)&&!/(milimetr|\bmm\b)/.test(t))a.push('Picar: corta en trocitos pequeños, de unos 5 mm (aproximadamente medio centímetro), salvo que aquí se pida otro tamaño. Apoya la cara plana del alimento en la tabla.');
 if(/bate|batir/.test(t))a.push('Bate con un tenedor o unas varillas hasta que la mezcla sea uniforme, sin partes separadas; si pide montar, continúa hasta obtener la textura indicada.');
 if(/tritura/.test(t))a.push('Introduce la batidora con el motor parado. Tritura en un recipiente alto, con el cabezal sumergido para evitar salpicaduras; apágala antes de sacarla. Con mezclas calientes, evita recipientes cerrados que acumulen presión.');
 if(/\b(?:reserva|reservar|reservalos)\b/.test(t))a.push('Reservar significa sacar a un plato o cuenco y guardar para un paso posterior; conserva los jugos si la receta los utiliza.');
 if(/escurre|escurrid/.test(t))a.push('Escurrir: vierte en un colador y deja salir el líquido. Si el paso pide guardar caldo o agua, coloca antes un cuenco debajo.');
 if(/\b(?:cuece|cocer|cocina|guisa)\b/.test(t)&&!/mechero|flambe/.test(t)&&!a.some(x=>/de 10/.test(x))&&!/horno|hornea/.test(t))a.push('Si este paso se cocina en agua, caldo o salsa, mantén un hervor suave: empieza en 3–4 de 10 una vez caliente. Si no salen burbujas, sube un punto; si salpica mucho, baja. No dejes que se quede sin líquido.');
 if(/remoj/.test(t))a.push('Remojar significa dejar el alimento cubierto de agua durante el tiempo indicado; no es lo mismo que cocerlo.');
 if(/reduc/.test(t)&&/salsa|vino|caldo/.test(t))a.push('Reducir: deja evaporar líquido con la olla destapada. Remueve y observa la textura; si se pega antes de espesar, baja el fuego.');
 if(/flambe/.test(t))a.push('Para empezar, evita flambear: con el fuego apagado añade el alcohol ya medido, apartando la botella. Después cocina suavemente sin prenderlo.');
 if(/bano maria/.test(t))a.push('Baño maría: coloca el molde dentro de otro recipiente con agua caliente alrededor. El agua no debe entrar en la mezcla; mueve los recipientes con cuidado.');
 if(/sal|sala|salpimienta/.test(t))a.push('Prueba la sal solo cuando la preparación esté cocinada. Añade poco cada vez: es más fácil añadir que quitar.');
 if(/corta.*bogavante/.test(t))a.push('Si no tienes experiencia, pide en la pescadería el bogavante preparado para esta receta, con las pinzas partidas y los jugos aparte. Así evitas manejar el cuchillo sobre una pieza dura.');
 if(/nacara/.test(t))a.push('Nacarar: remueve el arroz crudo con el sofrito para cubrir los granos. Busca bordes algo transparentes; no esperes a que quede tierno, eso ocurre después con el caldo.');
 if(/reposo|reposar/.test(t))a.push('Apaga la placa y aparta la cazuela de la zona caliente, sobre una superficie resistente al calor. El reposo se hace sin seguir cocinando sobre el fuego.');
 if(!a.length)a.push('Deja a mano los ingredientes de este paso y sigue las acciones en el orden escrito. Si falta alcanzar la textura que se pide, continúa vigilando: el reloj es una guía, no una prueba de que esté listo.');
 return a;
}
const api={medida,ayudas,volumen};root.Principiante=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
