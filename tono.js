(function(root){
'use strict';
const normal=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const elegir=(lista,clave)=>lista[[...clave].reduce((n,c)=>n+c.charCodeAt(0),0)%lista.length];
const frases={
 'arroz-con-bogavante':'Pa sorprender a tu suegra. El bogavante pone la presencia; tú te llevas los aplausos.',
 'cocido-madrileno':'Aquí el cuñado repite plato antes de terminar de explicarte cómo lo hace él.',
 'paella-valenciana':'Pa quedar como el rey del domingo. La discusión sobre la paella la dejamos fuera de la cocina.',
 'fabada-asturiana':'Vas a flipar: una olla con más poder de convocatoria que el grupo de la familia.',
 'carrilleras-de-cerdo-guisadas':'Pa dejar a tu suegra sin palabras y al cuñado pidiendo pan pa la salsa.',
 'lubina-al-horno':'Parece cena de restaurante. El delantal manchado será nuestro pequeño secreto.',
 'natillas-de-vainilla':'Pa que rasquen el cuenco. Si alguien pregunta, llevas toda la vida haciéndolas.',
 'tortilla-de-patatas':'Pa ganar puntos en casa. Lo de la cebolla se negocia antes de encender el fuego.',
 'croquetas-de-jamon':'Pa que te inviten a todas las cenas con una condición: que lleves las croquetas.',
 'gazpacho-andaluz':'Pa refrescar al personal y presumir de huerta, aunque la tuya sea el cajón de la nevera.',
 'salmorejo':'Pa mojar pan con tanta dignidad como permita el mantel.',
 'lentejas-estofadas':'Las de toda la vida, pero esta vez el mérito es tuyo. La abuela puede supervisar.'
};
function gancho(r){
 if(frases[r.id])return frases[r.id];
 const opciones=r.tipo==='Postre'?[
  'Pa cerrar la comida por todo lo alto. El café puede esperar: aquí hay asunto.',
  'Pa que tu cuñado pregunte en qué pastelería lo has comprado. Tú sonríe.',
  'Tu suegra trae el café; tú, el motivo para repetir postre.',
  'Vas a flipar con el final de fiesta. Guarda una ración antes de que llegue la familia.'
 ]:/horno/.test(r.id)?[
  'El horno trabaja y tú recoges los aplausos. Eso sí: el temporizador no se pone solo.',
  'Pa lucirte sin montar un restaurante en casa. El horno hace equipo contigo.',
  'Pa sacar la fuente con cara de «esto lo hago yo todos los días».',
  'Pa quedar como el mejor cuñado: esta vez traes la comida, no solo la opinión.'
 ]:r.tipo==='Entrante'?[
  'Pa abrir boca y cerrar algún pico. El tuyo, solo mientras masticas.',
  'Pa empezar fuerte: que la suegra pregunte ya qué viene después.',
  'Un entrante pa ganarte al personal antes de sacar la artillería.',
  'Pa que nadie pregunte dónde están las patatas de bolsa.'
 ]:[
  'Pa sorprender a tu suegra sin tener que pedir comida a escondidas.',
  'Pa quedar como el mejor cuñado. Hoy te toca cocinar, no dar consejos desde el sofá.',
  'Vas a flipar: tú pones las ganas y aquí vamos contigo paso a paso.',
  'Pa que pidan la receta. Puedes confesar lo de SOCARRAT después del aplauso.',
  'Pa sentarte a la mesa con cara de chef. La pose es gratis; el punto te lo explicamos.',
  'Pa subir de «yo pongo la mesa» a «hoy cocino yo». Sin examen de acceso.',
  'Pa lucirte el domingo. El crítico de la familia tendrá que buscarse otra afición.',
  'Pa que sobre conversación y falte comida. Cuenta bien los comensales, artista.'
 ];return elegir(opciones,r.id);
}
function llano(texto){return String(texto||'').replace(/A continuación/g,'Ahora').replace(/a continuación/g,'ahora').replace(/Incorpora\b/g,'Echa').replace(/incorpora\b/g,'echa').replace(/incorporar\b/g,'echar').replace(/Rectifica la sal/g,'Prueba y ajusta la sal').replace(/rectifica la sal/g,'prueba y ajusta la sal').replace(/recipiente/g,'cacharro').replace(/aproximadamente/g,'más o menos');}
function remate(texto){
 const t=normal(texto);
 if(/no pruebes|cruda|termometro|63 °|74 °|flambe/.test(t))return ' Aquí el punto importa más que la pose de chef.';
 if(/dora|dorado|sella|tostad/.test(t))return ' Buscamos morenito de playa, no carbón para la barbacoa.';
 if(/pica|trocea|pela|corta/.test(t))return ' Sin competir con los chefs de la tele: los dedos se quedan contigo.';
 if(/reduce|espes|sin tapa|destapad/.test(t))return ' La salsa tiene que abrazar la comida, no darle clases de natación.';
 if(/remueve|sofrie|rehoga|pocha/.test(t))return ' La cuchara trabaja; el móvil puede esperar un ratito.';
 if(/hornea|horno/.test(t))return ' El horno hace su parte; tú no te vayas a vivir al sofá.';
 if(/reposa|reposo|enfria|nevera|frigorifico/.test(t))return ' Parece que no haces nada, pero también estás cocinando. Disfruta ese mérito.';
 if(/tritura|batidora/.test(t))return ' La salsa, dentro del cacharro. El salpicado artístico en la pared lo dejamos para otro día.';
 if(/sirve|emplata|reparte/.test(t))return ' Ahora sí: saca pecho, lleva los platos y acepta los piropos.';
 if(/herv|burbu|guis|cuece/.test(t))return ' Esto va de cocinar, no de recrear un volcán en la encimera.';
 return elegir([' Sin prisas de concurso: aquí queremos comer bien.',' Tú paso a paso; el discurso de agradecimiento, al final.',' No hace falta gorro de chef. Con fijarte en el punto vamos sobrados.'],t);
}
function explicar(texto,tipo='paso'){
 if(!texto)return '';
 const base=llano(texto);
 const extra=tipo==='paso'?remate(texto):tipo==='medida'?' A ojo de buen cubero lo dejamos para cuando haya más rodaje.':tipo==='falta'?' Abrir la nevera y descubrir el drama también cuenta como experiencia en cocina.':tipo==='especia'?' La idea es dar alegría al plato, no perfumar el barrio.':'';
 return base+extra;
}
const api={gancho,llano,explicar};root.TonoSocarrat=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
