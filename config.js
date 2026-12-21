window.CARTERA_CONFIG={supabaseUrl:'https://layqqdkatatutmexoqrl.supabase.co',supabaseKey:'sb_publishable_mob6Bya5CJ5AyzBNJd_TvA_VFIGyWc8'};

(function(){
  const start=()=>{
    const client=window.supabase.createClient(window.CARTERA_CONFIG.supabaseUrl,window.CARTERA_CONFIG.supabaseKey,{
      auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
    });
    window.CARTERA_AUTH_CLIENT=client;
    const app=document.getElementById('app');
    if(!app)return;
    app.style.display='none';

    const topbar=app.querySelector('.topbar');
    const logoutControl=document.createElement('button');
    logoutControl.id='cartLogout';
    logoutControl.type='button';
    logoutControl.textContent='Cerrar sesión';
    logoutControl.style.cssText='padding:9px 14px;border:1px solid #b8cdb8;border-radius:7px;background:#fff;color:#176b3a;font-weight:700;cursor:pointer;white-space:nowrap;';
    if(topbar)topbar.appendChild(logoutControl);
    logoutControl.addEventListener('click',async()=>{
      logoutControl.disabled=true;
      logoutControl.textContent='Cerrando…';
      try{
        const {error}=await client.auth.signOut();
        if(error)throw error;
        open('Sesión cerrada.');
      }catch(error){
        console.error('Cierre de sesión:',error);
        logoutControl.disabled=false;
        logoutControl.textContent='Cerrar sesión';
        alert('No se pudo cerrar la sesión. Intente nuevamente.');
      }
    });

    const gate=document.createElement('div');
    gate.id='authGate';
    gate.innerHTML='<div class="auth-box"><div class="auth-brand">CARTERA DE CRÉDITO</div><div class="auth-sub">Acceso restringido · Ingrese su correo registrado</div><form id="authForm"><input id="authEmail" type="email" autocomplete="email" placeholder="Correo electrónico" required><button type="submit">ENVIAR ENLACE DE ACCESO</button><div id="authMsg" role="status" aria-live="polite"></div></form><button id="logoutBtn" type="button" class="auth-link" style="display:none">Cerrar sesión</button></div>';
    const style=document.createElement('style');
    style.textContent='#authGate{position:fixed;inset:0;z-index:99999;background:#f5f8f4;display:flex;align-items:center;justify-content:center;font-family:Arial,sans-serif}.auth-box{width:360px;max-width:calc(100vw - 40px);background:#fff;border:1px solid #dbe6d7;border-radius:12px;padding:32px;box-shadow:0 8px 30px rgba(0,0,0,.08)}.auth-brand{font-size:24px;font-weight:800;color:#176b3a}.auth-sub{margin:6px 0 24px;color:#68746b;font-size:14px;line-height:1.5}.auth-box input{box-sizing:border-box;width:100%;padding:12px 13px;margin:0 0 12px;border:1px solid #cfd8cf;border-radius:7px;font-size:14px}.auth-box button{width:100%;padding:12px;border:0;border-radius:7px;background:#176b3a;color:#fff;font-weight:700;cursor:pointer}.auth-box button:disabled{opacity:.6}.auth-box .auth-link{margin-top:10px;background:transparent;color:#176b3a;text-decoration:underline;padding:7px;font-weight:400}.auth-box #authMsg{min-height:36px;margin-top:12px;text-align:center;color:#b42318;font-size:13px;line-height:1.45}';
    document.head.appendChild(style);
    document.body.appendChild(gate);

    const form=document.getElementById('authForm');
    const msg=document.getElementById('authMsg');
    const btn=form.querySelector('button[type="submit"]');
    const logoutBtn=document.getElementById('logoutBtn');
    let validationInProgress=false;
    let allowed=false;

    const open=(message='')=>{
      allowed=false;
      gate.style.display='flex';
      app.style.display='none';
      logoutBtn.style.display='none';
      logoutControl.style.display='none';
      if(message)msg.textContent=message;
    };
    const close=()=>{
      allowed=true;
      gate.style.display='none';
      app.style.display='';
      logoutControl.style.display='inline-block';
      logoutControl.disabled=false;
      logoutControl.textContent='Cerrar sesión';
    };

    async function validateSession(){
      if(validationInProgress)return;
      validationInProgress=true;
      try{
        const {data,error}=await client.auth.getSession();
        if(error)throw error;
        if(!data.session){open();return;}
        const {data:active,error:checkError}=await client.rpc('es_usuario_activo');
        if(checkError)throw checkError;
        if(active!==true){
          await client.auth.signOut();
          open('Su usuario no está habilitado para acceder. Contacte al administrador.');
          return;
        }
        close();
      }catch(error){
        console.error('Validación de acceso:',error);
        open('No se pudo validar el acceso. Verifique su conexión e intente nuevamente.');
      }finally{
        validationInProgress=false;
      }
    }

    form.addEventListener('submit',async e=>{
      e.preventDefault();
      const email=document.getElementById('authEmail').value.trim().toLowerCase();
      if(!email)return;
      btn.disabled=true;
      msg.style.color='#176b3a';
      msg.textContent='Solicitando enlace seguro…';
      try{
        const {error}=await client.auth.signInWithOtp({
          email,
          options:{
            shouldCreateUser:false,
            emailRedirectTo:window.location.origin+window.location.pathname
          }
        });
        if(error)throw error;
        msg.style.color='#176b3a';
        msg.textContent='Si el correo está registrado y habilitado, recibirá un enlace de acceso. Revise también correo no deseado.';
      }catch(error){
        console.error('Solicitud de enlace:',error);
        msg.style.color='#b42318';
        msg.textContent='No se pudo enviar el enlace. Verifique el correo o intente nuevamente más tarde.';
      }finally{
        btn.disabled=false;
      }
    });

    logoutBtn.addEventListener('click',async()=>{
      logoutBtn.disabled=true;
      try{await client.auth.signOut();open('Sesión cerrada.');}
      finally{logoutBtn.disabled=false;}
    });

    client.auth.onAuthStateChange((event)=>{
      if(event==='SIGNED_OUT'){open('Sesión cerrada.');return;}
      if(event==='SIGNED_IN'||event==='TOKEN_REFRESHED'||event==='USER_UPDATED'){
        setTimeout(()=>{validateSession();},0);
      }
    });

    window.CARTERA_AUTH={
      client,
      logout:async()=>{
        await client.auth.signOut();
        open('Sesión cerrada.');
      },
      validate:validateSession
    };
    validateSession();
  };

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);
  else start();
})();
