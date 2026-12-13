(function(root){
'use strict';
function espanolas(voces){return voces.filter(v=>/^es(?:[-_]|$)/i.test(v.lang));}
function elegir(voces,preferida){
 const disponibles=espanolas(voces);
 return disponibles.find(v=>v.voiceURI===preferida)||disponibles.find(v=>/^es[-_]ES$/i.test(v.lang))||disponibles[0]||null;
}
function crear(sintesis,Utterance,estado=()=>{}){
 let ultimaLectura='';
 let preferida='',pendiente=null,espera=0,retraso=0,vigilancia=0,actual=null;
 function cancelar(){const ocupada=actual||sintesis?.speaking||sintesis?.pending;clearTimeout(vigilancia);clearTimeout(espera);clearTimeout(retraso);pendiente=null;actual=null;if(sintesis&&ocupada)sintesis.cancel();}
 function emitir(texto){
  const disponibles=sintesis.getVoices();
  const voz=elegir(disponibles,preferida);
  if(!voz&&disponibles.length){pendiente=texto;estado('El navegador aún no encuentra una voz en español. Abre «¿No se oye?» para configurarla.','sin-voz');clearTimeout(espera);espera=setTimeout(()=>{pendiente=null;estado('No hay una voz española disponible. Abre «¿No se oye?» y sigue los pasos para iPhone o Windows.','sin-voz');},2000);return;}
  pendiente=null;clearTimeout(espera);
  const lectura=texto.replace(/unidad\(es\)/g,'unidades').replace(/\(s\)/g,'s').replace(/(\d)\/10/g,'$1 sobre diez').replace(/\bml\b/g,'mililitros').replace(/\bkg\b/g,'kilogramos').replace(/\bg\b/g,'gramos').replace(/°C/g,'grados Celsius');
  const u=new Utterance(lectura);actual=u;if(voz)u.voice=voz;u.lang=voz?voz.lang.replace('_','-'):'es-ES';u.rate=0.95;u.pitch=1;u.volume=1;
  u.onerror=(e)=>{if(actual!==u)return;clearTimeout(vigilancia);actual=null;estado(e.error==='not-allowed'?'Toca «Cuéntamelo» otra vez para activar el sonido.':'No se ha podido leer. Sube el volumen multimedia y comprueba que tienes una voz en español en tu dispositivo.');};
  u.onstart=()=>{clearTimeout(vigilancia);if(actual===u)estado('El navegador ha iniciado la lectura. Si no la oyes, abre «¿No se oye?».','leyendo');};
  u.onend=()=>{if(actual!==u)return;clearTimeout(vigilancia);actual=null;estado('Listo. Puedes volver a escucharlo.');};
  estado('Preparando la lectura en español…','preparando');vigilancia=setTimeout(()=>{if(actual===u)estado('La voz no ha arrancado. Toca «Cuéntamelo» otra vez; revisa el volumen multimedia y la voz española de tu dispositivo.');},8000);try { if(sintesis.paused&&sintesis.resume)sintesis.resume();sintesis.speak(u); } catch(e) {clearTimeout(vigilancia);actual=null;estado('No arranca el sonido. Toca «Cuéntamelo» para intentarlo otra vez.');}
 }
 function actualizar(){if(!sintesis)return;if(pendiente&&elegir(sintesis.getVoices(),preferida))emitir(pendiente);}
 if(sintesis&&sintesis.addEventListener)sintesis.addEventListener('voiceschanged',actualizar);
 return {
  listar:()=>sintesis?espanolas(sintesis.getVoices()):[],
  seleccionar:id=>{preferida=id||'';},
  reintentar(){if(ultimaLectura)this.decir(ultimaLectura);else this.decir('Hola. Esta es la prueba de voz de Socarrat.');},
  decir(texto,ms=0){ultimaLectura=texto;cancelar();if(!sintesis||!Utterance){estado('Este navegador no ofrece lectura en voz alta.');return;}if(ms>0)retraso=setTimeout(()=>emitir(texto),ms);else emitir(texto);},
  callar:cancelar
 };
}
const api={elegir,espanolas,crear};root.VozEspanola=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
