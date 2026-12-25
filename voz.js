/**
 * Publica el lector del navegador y su API para las pruebas de Node.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @param {Window|object} root - Entorno donde se publica VozEspanola.
 >>> VozEspanola.crear(window.speechSynthesis, window.SpeechSynthesisUtterance)
 */
(function(root){
'use strict';
const SISTEMA='socarrat:sistema';

/**
 * Filtra las voces españolas que enumera el navegador.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @param {SpeechSynthesisVoice[]} voces - Voces disponibles en el dispositivo.
 * @returns {SpeechSynthesisVoice[]} Voces de cualquier variante del español.
 >>> VozEspanola.espanolas(speechSynthesis.getVoices())
 */
function espanolas(voces){return voces.filter(v=>/^es(?:[-_]|$)/i.test(v.lang));}

/**
 * Elige una voz española sin asignar voces de otros idiomas.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @param {SpeechSynthesisVoice[]} voces - Voces enumeradas por el navegador.
 * @param {string} preferida - URI elegida por el usuario, si existe.
 * @returns {SpeechSynthesisVoice|null} Voz elegida o null si falta español.
 >>> VozEspanola.elegir(speechSynthesis.getVoices(), '')
 */
function elegir(voces,preferida){
 const disponibles=espanolas(voces);
 return disponibles.find(v=>v.voiceURI===preferida)||disponibles.find(v=>/^es[-_]ES$/i.test(v.lang))||disponibles[0]||null;
}

/**
 * Crea un lector con cancelación y recuperación explícita desde un toque.
 * Generado por ChatGPT. Owner: Seachad - (FGV).
 * @param {SpeechSynthesis|null} sintesis - Motor del navegador, si está disponible.
 * @param {typeof SpeechSynthesisUtterance|null} Utterance - Constructor de locuciones.
 * @param {Function} estado - Recibe el mensaje visible y el estado de la lectura.
 * @returns {object} Controles de selección, lectura, recuperación y parada.
 >>> const lector = VozEspanola.crear(speechSynthesis, SpeechSynthesisUtterance)
 >>> lector.decir('Añade una cucharada de aceite.')
 */
function crear(sintesis,Utterance,estado=()=>{}){
 let ultimaLectura='';
 let preferida='',pendiente=null,espera=0,retraso=0,vigilancia=0,actual=null;

 /**
  * Obtiene las voces sin impedir una prueba por idioma si falla su enumeración.
  * Generado por ChatGPT. Owner: Seachad - (FGV).
  * @returns {SpeechSynthesisVoice[]} Lista disponible, o vacía si no puede obtenerse.
  >>> vocesDisponibles()
  */
 function vocesDisponibles(){try{return sintesis?.getVoices()||[];}catch(e){return [];}}

 /**
  * Invalida eventos antiguos y detiene únicamente una síntesis ocupada.
  * Generado por ChatGPT. Owner: Seachad - (FGV).
  * @returns {void} Limpia temporizadores y la locución actual.
  >>> cancelar()
  */
 function cancelar(){
  const ocupada=actual||sintesis?.speaking||sintesis?.pending;
  clearTimeout(vigilancia);clearTimeout(espera);clearTimeout(retraso);
  pendiente=null;actual=null;
  if(sintesis&&ocupada){try{sintesis.cancel();}catch(e){/* La referencia ya está invalidada. */}}
 }

 /**
  * Solicita la lectura inmediatamente, sin perder el gesto del botón.
  * Generado por ChatGPT. Owner: Seachad - (FGV).
  * @param {string} texto - Instrucción que debe leerse en español.
  * @returns {void} Publica preparación, inicio, fin o error; no confirma audio audible.
  >>> emitir('Pon el fuego al cinco.')
  */
 function emitir(texto){
  const disponibles=vocesDisponibles(),sistema=preferida===SISTEMA;
  const voz=sistema?null:elegir(disponibles,preferida);
  if(!sistema&&!voz&&disponibles.length){
   pendiente=texto;
   estado('El navegador no muestra una voz en español. Pulsa «Probar voz alternativa».','sin-voz');
   clearTimeout(espera);
   espera=setTimeout(()=>{pendiente=null;estado('No aparece una voz española. Prueba la voz alternativa o abre «¿No se oye?».','sin-voz');},2000);
   return;
  }
  pendiente=null;clearTimeout(espera);
  const lectura=texto.replace(/unidad\(es\)/g,'unidades').replace(/\(s\)/g,'s').replace(/(\d)\/10/g,'$1 sobre diez').replace(/\bml\b/g,'mililitros').replace(/\bkg\b/g,'kilogramos').replace(/\bg\b/g,'gramos').replace(/°C/g,'grados Celsius');
  try{
   const u=new Utterance(lectura);actual=u;
   if(voz)u.voice=voz;
   u.lang=voz?voz.lang.replace('_','-'):'es-ES';u.rate=0.95;u.pitch=1;u.volume=1;
   u.onerror=(e)=>{
    if(actual!==u)return;
    clearTimeout(vigilancia);actual=null;
    estado(e.error==='not-allowed'?'Toca «Cuéntamelo» o «Probar voz alternativa» para activar el sonido.':'No se ha podido leer. Pulsa «Probar voz alternativa»; si sigue sin oírse, abre «¿No se oye?».','error');
   };
   u.onstart=()=>{
    if(actual!==u)return;
    clearTimeout(vigilancia);
    estado('El navegador ha iniciado la lectura. Si no la oyes, prueba la voz alternativa o abre «¿No se oye?».','leyendo');
   };
   u.onend=()=>{
    if(actual!==u)return;
    clearTimeout(vigilancia);actual=null;
    estado('Lectura terminada. Si no la has oído, pulsa «Probar voz alternativa».','terminado');
   };
   estado('Preparando la lectura en español…','preparando');
   vigilancia=setTimeout(()=>{
    if(actual!==u)return;
    cancelar();
    estado('La voz no ha arrancado. Pulsa «Probar voz alternativa» para recuperarla.','error');
   },8000);
   if(sintesis.paused&&sintesis.resume)sintesis.resume();
   sintesis.speak(u);
  }catch(e){
   cancelar();
   estado('No arranca el sonido. Pulsa «Probar voz alternativa» para intentarlo otra vez.','error');
  }
 }

 /**
  * Recupera una petición pendiente cuando aparecen voces españolas.
  * Generado por ChatGPT. Owner: Seachad - (FGV).
  * @returns {void} La recuperación conserva los errores de autorización del navegador.
  >>> actualizar()
  */
 function actualizar(){if(sintesis&&pendiente&&elegir(vocesDisponibles(),preferida))emitir(pendiente);}

 /**
  * Devuelve las voces españolas para el selector de la interfaz.
  * Generado por ChatGPT. Owner: Seachad - (FGV).
  * @returns {SpeechSynthesisVoice[]} Voces españolas disponibles.
  >>> lector.listar()
  */
 function listar(){return espanolas(vocesDisponibles());}

 /**
  * Guarda la selección para las lecturas siguientes de este lector.
  * Generado por ChatGPT. Owner: Seachad - (FGV).
  * @param {string} id - URI española, cadena vacía para automático o SISTEMA para alternativa.
  * @returns {void} No inicia sonido hasta una petición de lectura.
  >>> lector.seleccionar(VozEspanola.SISTEMA)
  */
 function seleccionar(id){preferida=id||'';}

 /**
  * Cancela la petición anterior y programa o inicia la nueva.
  * Generado por ChatGPT. Owner: Seachad - (FGV).
  * @param {string} texto - Texto que se leerá y se conservará para reintentar.
  * @param {number} ms - Demora opcional para avisos automáticos; cero en botones.
  * @returns {void} Solicita la lectura o informa de falta de soporte.
  >>> lector.decir('Añade treinta mililitros de agua.', 0)
  */
 function decir(texto,ms=0){
  ultimaLectura=texto;cancelar();
  if(!sintesis||!Utterance){estado('Este navegador no ofrece lectura en voz alta.','error');return;}
  if(ms>0)retraso=setTimeout(()=>emitir(texto),ms);else emitir(texto);
 }

 /**
  * Repite desde el toque usando español del sistema, sin fijar la voz que falló.
  * Generado por ChatGPT. Owner: Seachad - (FGV).
  * @returns {void} Usa la última instrucción o una frase de prueba y conserva la alternativa.
  >>> lector.reintentar()
  */
 function reintentar(){preferida=SISTEMA;decir(ultimaLectura||'Hola. Esta es la prueba de voz de Socarrat.');}

 /**
  * Para la lectura y sincroniza el estado visible sin olvidar el texto.
  * Generado por ChatGPT. Owner: Seachad - (FGV).
  * @returns {void} No deja pendientes lecturas, eventos ni avisos de arranque.
  >>> lector.callar()
  */
 function callar(){cancelar();estado('Lectura parada.','parado');}

 if(sintesis&&sintesis.addEventListener)sintesis.addEventListener('voiceschanged',actualizar);
 return {listar,seleccionar,reintentar,decir,callar};
}
const api={SISTEMA,elegir,espanolas,crear};root.VozEspanola=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
