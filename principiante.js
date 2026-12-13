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
// Detalles vinculados a la receta y al paso actual, no consejos de palabras sueltas.
const guias=typeof module==='object'&&module.exports?require('./pasos-guiados.js'):root.PasosGuiados;
const formasPaso=s=>{const p=normal(s);return [p,p.replace(/s$/,''),p.replace(/es$/,''),p.replace(/ces$/,'z')];};
function nombreClave(i){
 return normal(i.nombre).replace(/^(filetes? de |pechuga de |corazones de |semillas de |copos de |hoja de )/,'').split(' ')[0];
}
function relacionados(r,p){
 const t=normal(p.texto+' '+p.titulo),tokens=t.match(/[a-z]+/g)||[];
 return r.ingredientes.filter(i=>{
  const clave=nombreClave(i),formas=formasPaso(clave);
  const nombre=normal(i.nombre);
  if(nombre.includes('hueso de jamon'))return /jamon/.test(t);
  if(clave==='agua'&&/anade (?:un poco de |mas |agua caliente si)|si.*agua/.test(t)&&!/con el agua|agua fria|agua medida|con agua/.test(t))return false;
  if(/^(zumo|salsa|extracto) de /.test(nombre)){const sabor=nombre.split(' de ')[1].split(' ')[0];if(tokens.some(w=>formasPaso(w).some(f=>formasPaso(sabor).includes(f))))return true;}
  if(i.alGusto)return /\bsal(?:a|pimienta)?\b/.test(t);
  if(tokens.some(w=>formasPaso(w).some(f=>formas.includes(f))))return true;
  if(/\bcarne\b/.test(t)&&/^(pollo|pavo|ternera|cerdo|cordero|conejo|carrillera|solomillo|morcillo)/.test(clave))return true;
  if(/\b(?:verduras|hortalizas)\b/.test(t)&&/^(cebolla|cebolleta|zanahoria|calabacin|pimiento|patata|calabaza|puerro|berenjena|brocoli|repollo)/.test(clave))return true;
  if(/\b(?:pescado|filetes)\b/.test(t)&&/^(lubina|dorada|trucha|salmon|merluza|rodaballo|bacalao)/.test(clave))return true;
  if(/\bcompango\b/.test(t)&&/^(chorizo|morcilla|panceta)/.test(clave))return true;
  return false;
 });
}
function cantidad(r,i,n,factor=1){
 const q=N.escalarValor(i,n,r.racionesBase);
 if(q==null)return (i.textoFijo||'una pizca al gusto')+' de '+i.nombre;
 const texto=i.unidad==='ud'?num(q*factor)+' unidad(es) de '+i.nombre:i.unidad==='ml'?num(q*factor)+' ml de '+i.nombre:N.formatearCantidad(q*factor,i.unidad)+' de '+i.nombre;
 return texto+(i.unidad==='ml'?' (≈ '+volumen(q*factor)+')':'');
}
function resolver(r,texto,n){
 return texto.replace(/\{([\w-]+)(?::([\d.]+))?\}/g,(_,id,f)=>{
  const i=r.ingredientes.find(x=>x.id===id);if(!i)throw new Error('Ingrediente inexistente: '+r.id+'/'+id);
  return cantidad(r,i,n,f?Number(f):1);
 });
}
// Fracciones por receta y paso (índices desde cero). No se repite el total cuando se divide.
const repartos={
 'natillas-de-vainilla':{'0:leche':1/6,'1:leche':5/6},
 'flan-de-huevo':{'1:azucar':1/3,'2:azucar':2/3},
 'trufas-de-datiles-y-cacao':{'1:cacao':0.5,'2:cacao':0.5},
 'calabacines-rellenos-al-horno':{'1:aceite':1/3,'2:aceite':2/3},
 'champinones-rellenos-al-horno':{'1:queso':0.5,'2:queso':0.5},
 'salmon-al-horno-con-naranja':{'1:zumo':0.5,'2:zumo':0.5},
 'rodaballo-al-horno':{'2:aceite':0.5,'3:aceite':0.5},
 'pollo-al-limon':{'2:aceite':1},
 'cocido-madrileno':{'8:agua':1/3}
};
function parte(r,p,i,indice){
 const clave=nombreClave(i),t=normal(p.texto);
 const definida=repartos[r.id]?.[indice+':'+clave];if(definida!=null)return definida;
 if(clave==='aceite'){
  if(/mitad del aceite/.test(t)&&!/resto del aceite/.test(t))return 0.5;
  if(/resto del aceite|aceite restante/.test(t)&&r.pasos.slice(0,indice).some(x=>/mitad del aceite/.test(normal(x.texto))))return 0.5;
 }
 return 1;
}
function hornoPrevio(r,indice){
 let temperatura=null;
 for(const p of r.pasos.slice(0,indice+1)){
  const m=p.texto.match(/(?:horno a|hornea a|hornea[^.]*a)\s*(\d{2,3})\s*°C/i);
  if(m)temperatura=m[1];
 }
 return temperatura;
}
const fuegosConcretos={
 'paella-valenciana':{pimenton:'2/10 durante 30 segundos. Ten el agua medida al lado y añádela inmediatamente después.',arroz:'7/10 al añadir y repartir el arroz. No remuevas después.',suave:'3/10 durante unos 10 minutos: debe burbujear suavemente hasta absorber el caldo.'},
 'lentejas-estofadas':{comprobar:'3/10 mientras compruebas. Apaga solo cuando lentejas y patatas estén tiernas.'},
 'espinacas-con-garbanzos':{'paso-3':'6/10 para saltear las espinacas; 0/10 y sartén apartada al añadir pimentón; después 3/10 durante 12 minutos con los garbanzos.'},
 'bacalao-con-garbanzos':{'paso-2':'4/10 para pochar la cebolla. Aparta la olla y pon 0/10 antes de incorporar el pimentón.'},
 'tofu-con-verduras':{'paso-4':'5/10 durante 3 minutos al devolver el tofu y añadir la soja.'},
 'risotto-de-setas':{'paso-3':'5/10: añade caldo caliente por tandas y remueve. Baja a 4 si se pega antes de absorber el caldo.'},
 'arroz-con-leche':{'paso-3':'2/10 durante 5 minutos al incorporar el azúcar; remueve para que no se pegue.'},
 'cordero-al-horno':{punto:'Saca la fuente para medir. Si falta cocción, vuelve al horno a 200 °C y revisa cada 5 minutos; si ya está tierno, apágalo.'}
};
function calor(r,p,indice){
 if(fuegosConcretos[r.id]?.[p.id])return fuegosConcretos[r.id][p.id];
 const t=normal(p.texto),titulo=normal(p.titulo),horno=hornoPrevio(r,indice);
 // La temperatura del centro de una pieza nunca es la consigna del horno.
 if(/hornea|horno a|asa |asar/.test(t)&&horno)return 'Horno a '+horno+' °C'+(/calor arriba y abajo/.test(t)?', calor arriba y abajo':'')+'. Placa apagada salvo las operaciones en sartén indicadas en este paso.';
 if(/repos|enfria|refrigera|congela|sirve|emplata/.test(titulo))return /refrigera|congela/.test(t)?'Placa 0/10. Usa el frigorífico o congelador indicado en las acciones.':'Placa 0/10; retira el recipiente de la zona caliente.';
 if(p.fase==='preparacion'&&!/calienta|cuece|pocha|sofrie|rehoga/.test(t))return horno?'Placa 0/10. El horno se está precalentando a '+horno+' °C.':'Placa 0/10: preparación en la tabla o el cuenco.';
 if(/aparta.*fuego|fuera del fuego/.test(t)&&!/devuelve|calienta|hornea|cuece|pocha|rehoga|sofrie|saltea/.test(t))return 'Placa 0/10 y recipiente apartado para esta mezcla.';
 if(/fuego medio[- ]bajo/.test(t))return 'Placa 4/10. Remueve y baja a 3 si empieza a tostarse antes de ablandar.';
 if(/fuego (?:muy )?(?:suave|bajo)|hervor (?:muy )?suave|al minimo/.test(t))return /lleva a ebullicion|hasta.*herv/.test(t)?'Placa 8/10 hasta que empiece a hervir; después 2–3/10, con burbujas pequeñas y espaciadas.':'Placa 2–3/10: burbujas pequeñas y espaciadas, sin hervor violento.';
 if(/fuego medio[- ]alto|fuego fuerte|fuego alto|hervor vivo/.test(t))return 'Placa 7/10; ajusta un punto si hace falta. No dejes que el fondo se queme.';
 if(/fuego medio/.test(t))return 'Placa 5/10; baja a 4 si el fondo se oscurece antes de acabar el tiempo.';
 if(/sofrie|pocha|rehoga/.test(t))return 'Placa 4/10 para ablandar. Remueve cada minuto; sube a 5 si apenas cocina.';
 if(/dora|saltea|sella/.test(t))return 'Placa 7/10 para dorar. Si humea el aceite, baja a 6; cocina por tandas si se amontona.';
 if(/caramelo/.test(titulo))return 'Placa 5/10; vigila sin apartarte y retira cuando tenga color ámbar.';
 if(/cuece|cocina|hierve|calienta|ebullicion|hervir|reduce/.test(t)&&!/mechero/.test(t))return 'Placa 5/10 para calentar; cuando burbujee, baja a 3–4/10 para mantener la cocción sin que se pegue.';
 return 'Placa 0/10 para '+p.titulo.toLocaleLowerCase('es')+'. Si trabajas con una preparación ya caliente, aparta el recipiente.';
}
function punto(r,p,indice){
 if(p.id==='comprobar'){
  // Recupera la comprobación culinaria, no un paso intermedio de servir.
  for(let k=indice-1;k>=0;k--)if(/hasta|comprueba|debe|tiern|cuajad|lascas/.test(normal(r.pasos[k].texto)))return punto(r,r.pasos[k],k);
 }
 const frases=p.texto.split(/(?<=[.!?])\s+/);
 const concreta=frases.filter(f=>/hasta|comprueba|debe|tiern|cuajad|lascas|sin grumos|cremos|dorado|blando/.test(normal(f))&&!/pulsa|si falta/.test(normal(f))).join(' ');
 if(concreta)return concreta;
 const t=normal(p.titulo+' '+p.texto);
 if(/pica|pela|corta|trocea|lava/.test(t)&&p.fase==='preparacion')return 'Los ingredientes de '+r.nombre+' están lavados y cortados con la forma indicada arriba, separados para incorporarlos en el orden de la receta.';
 if(/sofrie|pocha|rehoga/.test(t))return 'La verdura de '+r.nombre+' que acabas de incorporar está blanda al presionarla con la cuchara y no tiene bordes negros.';
 if(/dora|sella/.test(t))return 'La superficie tiene un color tostado uniforme. Es un dorado previo: el interior terminará de cocinarse en los pasos siguientes.';
 if(/tritura/.test(t))return 'Al pasar la cuchara por '+r.nombre+' no encuentras trozos duros ni grumos; la textura es uniforme.';
 if(/bate|mezcla|alina|incorpora/.test(t))return 'Los ingredientes indicados están repartidos de forma uniforme, sin bolsas de harina, especias o líquido sin mezclar.';
 if(/refrigera|enfria/.test(t))return r.nombre+' está frío también en el centro después del tiempo de nevera indicado; no basta con que el recipiente esté frío por fuera.';
 if(/repos/.test(t))return 'Ha transcurrido el reposo indicado fuera de la zona caliente. Continúa con '+(r.pasos[indice+1]?.titulo.toLocaleLowerCase('es')||'el servicio')+'.';
 if(/sirve|emplata/.test(t))return 'Has repartido '+r.nombre+' entre los comensales con los acompañamientos indicados en este paso.';
 if(/precalienta|enciende el horno|calienta el horno/.test(t))return 'El indicador del horno confirma que ha alcanzado '+hornoPrevio(r,indice)+' °C.';
 return 'Completa estas acciones concretas antes de avanzar: '+p.texto.replace(/Pulsa «Hecho»[^.]*\.?/g,'');
}
function detalle(r,p,n){
 if(p.guia)return p.guia;
 const indice=r.pasos.indexOf(p);if(indice<0)throw new Error('Paso ajeno a la receta');
 const manual=guias[r.id]?.[indice];
 if(manual)return {acciones:resolver(r,manual[0],n),fuego:manual[1],listo:manual[2],cantidades:[],tiempo:N.formatoDuracion(N.duracionPaso(p))};
 const ingredientes=relacionados(r,p);
 let acciones=p.texto.replace('cuatro flaneras',num(n)+' flaneras').replace('cuatro filetes',num(n)+' filetes').replace('doce bolas',num(n*3)+' bolas');
 if(r.id==='natillas-de-vainilla')acciones=acciones.replace('cien mililitros',num(N.escalarValor(r.ingredientes.find(i=>nombreClave(i)==='leche'),n,r.racionesBase)/6)+' ml');
 if(r.id==='flan-de-huevo')acciones=acciones.replace('cuarenta gramos',num(N.escalarValor(r.ingredientes.find(i=>nombreClave(i)==='azucar'),n,r.racionesBase)/3)+' g');
 return {acciones,fuego:calor(r,p,indice),listo:punto(r,p,indice),tiempo:N.formatoDuracion(N.duracionPaso(p)),cantidades:ingredientes.map(i=>{
  const f=parte(r,p,i,indice);
  return cantidad(r,i,n,f)+(f!==1?' (la parte de este paso)':'');
 })};
}
function narracion(r,p,n){const d=detalle(r,p,n);return (p.id==='flambear'?'Cocina el brandy sin flambear':p.titulo)+'. '+(d.cantidades.length?'Para este paso: '+d.cantidades.join(', ')+'. ':'')+d.acciones+' '+d.fuego+' Está listo cuando: '+d.listo;}
const vocabularioCocina=[
 {id:'sazonar',nombre:'Sazonar: echar sal',patron:/\bsazona(?:r|do|da|dos|das)?\b/,texto:'Significa poner sal para dar sabor. Coge una pizca entre el pulgar y el índice y repártela desde unos 15 cm de altura: así no cae toda en el mismo sitio. En un trozo de carne, pon una pizca pequeña por cada cara. No pruebes carne cruda; ajusta la sal al final, cuando el plato esté cocinado.',truco:'Mejor quedarse corto: puedes añadir sal después. Si el caldo ya lleva sal, usa menos.'},
 {id:'salpimentar',nombre:'Salpimentar: sal y pimienta',patron:/\bsalpimienta(?:r)?\b/,texto:'Pon una pizca pequeña de sal y un poco de pimienta molida por cada cara del alimento. Reparte con los dedos limpios o con unas pinzas; no hagas una montaña en un punto.',truco:'La pimienta es para dar aroma: empieza con una vuelta del molinillo por pieza y añade más al final si te gusta.'},
 {id:'dorar',nombre:'Dorar o sellar: tostar por fuera',patron:/\b(?:dora(?:r|do|da|dos|das)?|sella(?:r)?|marca(?:r)?)\b/,texto:'Es conseguir una superficie marrón y sabrosa, no quemarla. Seca antes el alimento con papel. Calienta el aceite al número que indica este paso; acerca un borde del alimento con pinzas. Si se oye un chisporroteo suave, apóyalo alejándolo de ti. Déjalo quieto al principio y gira cuando se desprenda con facilidad. El interior puede seguir crudo: lo cocinarás en el paso que corresponda.',truco:'Deja huecos entre las piezas. Si llenas la cazuela, sueltan agua y se cuecen en lugar de dorarse. No pruebes el aceite con agua ni con los dedos.'},
 {id:'pochar',nombre:'Pochar o rehogar: ablandar sin quemar',patron:/\b(?:pocha(?:r)?|rehoga(?:r)?|sofrie|sofreir|sofrito)\b/,texto:'Cocina la verdura con el aceite indicado y fuego moderado. Remueve pasando la cuchara por el fondo. Para pochar buscas que quede blanda y algo transparente, sin bordes negros; si se tuesta demasiado pronto, baja un punto la placa.',truco:'Prueba a aplastar un trocito de cebolla con la cuchara. Si cede, está blanda; si cruje, necesita más tiempo.'},
 {id:'reservar',nombre:'Reservar: apartar para después',patron:/\b(?:reserva(?:r|do|da|dos|das|los)?|retira(?:las|los)? a un plato)\b/,texto:'Saca el alimento a un plato o cuenco y guárdalo para volver a usarlo en otro paso. No lo tires y no lo sustituyas por otra cantidad nueva. Si la receta pide aprovechar los jugos, deja también ese líquido en el plato.',truco:'Pon el plato al lado de la cocina, en una zona estable, y deja los ingredientes crudos separados de los que ya están listos para comer.'},
 {id:'reducir',nombre:'Reducir: espesar una salsa',patron:/\b(?:reduc(?:e|ir|iendo)|espes(?:a|ar))\b/,texto:'Deja la salsa al fuego sin tapa para que parte del agua salga en forma de vapor. Remueve, especialmente por el fondo. Cuanto menos líquido queda, más espesa se vuelve y más fácil es que se pegue.',truco:'Mete una cuchara y levántala: una salsa con cuerpo la cubre y cae despacio. Si queda demasiado espesa, añade una cucharada de agua, mezcla y vuelve a mirar.'},
 {id:'picar',nombre:'Picar: cortar en trocitos',patron:/\b(?:pica(?:r|do|da|dos|das)?|trocea(?:r)?)\b/,texto:'Corta el alimento en trocitos del tamaño que indica el paso. Apoya su lado plano en la tabla para que no ruede y recoge las puntas de los dedos hacia dentro. Intenta que los trozos tengan tamaños parecidos para que se cocinen a la vez.',truco:'Medio centímetro son 5 mm. Para el ajo, cuanto más pequeños los trocitos, menos probable es encontrarte un bocado fuerte.'},
 {id:'escurrir',nombre:'Escurrir: quitar el líquido',patron:/\b(?:escurre|escurrir|escurrid[oa]s?)\b/,texto:'Vierte el contenido en un colador y espera a que deje de gotear. Si hay que guardar el caldo o el agua, coloca antes un cuenco debajo del colador.',truco:'El peso escurrido de un bote es el del alimento sin el líquido; busca esa cifra en la etiqueta.'},
 {id:'triturar',nombre:'Triturar: dejar una mezcla fina',patron:/\btritura(?:r|do|da)?\b/,texto:'Usa un recipiente alto. Introduce el cabezal de la batidora con el motor apagado y mantenlo dentro de la mezcla al encenderla. Para el motor antes de levantarlo: así no salpica. Repite hasta que no queden los trozos que quieras eliminar.',truco:'Con una salsa caliente, trabaja despacio y no llenes un recipiente cerrado que pueda acumular presión.'},
 {id:'hervir',nombre:'Hervir suave: burbujitas, no un volcán',patron:/\b(?:hervor|hierva|hervir|burbuje\w*|ebullicion)\b/,texto:'Cuando el líquido se calienta aparecen burbujas que suben a la superficie. Un hervor suave tiene burbujas pequeñas y tranquilas. Si salpica o mueve la comida con fuerza, baja la placa un punto y espera a ver cómo responde.',truco:'La olla conserva calor: tras bajar el fuego puede tardar un poco en calmarse. En una placa con calor residual, aparta brevemente la olla si amenaza con desbordarse.'},
 {id:'nacarar',nombre:'Nacarar el arroz: cubrirlo con el sofrito',patron:/\bnacara(?:r)?\b/,texto:'Echa el arroz crudo al sofrito y remueve el tiempo indicado. Todos los granos deben quedar cubiertos de aceite y los bordes algo transparentes. El arroz aún estará duro; se ablandará cuando añadas el caldo.',truco:'No esperes a que el grano quede tierno en este paso: sin el caldo se acabaría quemando.'},
 {id:'bano-maria',nombre:'Baño maría: un recipiente dentro de otro',patron:/bano maria/,texto:'Pon el molde de la mezcla dentro de una fuente más grande. Echa agua caliente en la fuente exterior hasta la altura indicada, sin que entre en el molde. Esa agua ayuda a calentar la mezcla con suavidad.',truco:'Coloca la fuente cerca de su posición final antes de verter el agua para mover menos peso caliente.'},
 {id:'al-dente',nombre:'Al dente: tierno, pero con cuerpo',patron:/al dente/,texto:'Saca un grano de arroz o un trocito de pasta, déjalo enfriar y pruébalo. Tiene que poder masticarse, sin un centro crudo o crujiente, pero sin deshacerse como una papilla.',truco:'Comprueba de nuevo al cabo de un minuto si sigue duro: al final de la cocción cambia deprisa.'}
];
function terminosPaso(p,acciones=''){
 const t=normal(p.titulo+' '+p.texto+' '+acciones);
 return vocabularioCocina.filter(x=>x.patron.test(t)).map(({id,nombre,texto,truco})=>({id,nombre,texto,truco}));
}
const api={medida,ayudas,volumen,detalle,narracion,terminosPaso};root.Principiante=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
