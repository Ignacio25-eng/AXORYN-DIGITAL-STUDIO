/* Analytics remains disabled until a real measurement ID is supplied and the
 privacy/cookie information has been reviewed. No external script on rejection. */
(() => {
 const measurementId = '';
 const key = 'axoryn-analytics-choice-v1';
 const valid = /^G-[A-Z0-9]+$/.test(measurementId);
 let choice = null;
 try { choice = localStorage.getItem(key); } catch {}
 const dialog = document.createElement('dialog');
 dialog.setAttribute('aria-labelledby','analytics-consent-title');
 dialog.innerHTML = '<h2 id="analytics-consent-title">Preferencias de privacidad</h2><p>La medición de visitas es opcional. Puedes aceptar o rechazar la analítica y cambiar tu decisión en cualquier momento.</p><p data-consent-status></p><div class="consent-actions"><button type="button" data-choice="no">Rechazar analítica</button><button type="button" data-choice="yes">Aceptar analítica</button><button type="button" data-close>Cerrar</button></div>';
 document.body.append(dialog);
 const status=dialog.querySelector('[data-consent-status]');
 function apply(value) {
   choice=value;
   try { localStorage.setItem(key,value); } catch {}
   if(!valid) return;
   window['ga-disable-'+measurementId]=value!=='yes';
   if(value!=='yes'){
      window.AxorynAnalytics?.disable();
      for(const cookie of document.cookie.split(';')){
        const name=cookie.split('=')[0].trim();
        if(/^_ga(?:_|$)/.test(name)){
          for(const domain of ['',location.hostname,'.'+location.hostname]){
            document.cookie=name+'=; Max-Age=0; path=/'+(domain?'; domain='+domain:'');
          }
        }
      }
      return;
   }
   if(!window.gtag){
     window.dataLayer=window.dataLayer||[];
     window.gtag=function(){window.dataLayer.push(arguments)};
     window.gtag('js',new Date());
     window.gtag('config',measurementId,{allow_google_signals:false,allow_ad_personalization_signals:false,send_page_view:false});
     window.gtag('event','page_view',{page_location:location.origin+location.pathname,page_referrer:''});
     const script=document.createElement('script');
     script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(measurementId);
     document.head.append(script);
   }
   window.AxorynAnalytics?.enable();
 }
 function open(){
   status.textContent=valid?'Preferencia actual: '+(choice==='yes'?'aceptada':choice==='no'?'rechazada':'sin decidir'):'La analítica todavía no está activada.';
   dialog.querySelector('[data-choice="yes"]').disabled=!valid;
   if(!dialog.open) dialog.showModal();
 }
 dialog.addEventListener('click', e=>{
   const value=e.target.dataset.choice;
   if(value){apply(value);dialog.close();}
   else if(e.target.hasAttribute('data-close'))dialog.close();
 });
 document.querySelectorAll('[data-analytics-preferences]').forEach(b=>b.addEventListener('click',open));
 if(valid){if(choice==='yes'||choice==='no')apply(choice);else open();}
})();