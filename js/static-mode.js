/* FIREMEN: interface estática sem Flask/SQL. */
(()=>{
  const target = document.querySelector('body');
  if (!target) return;
  function alertInfo(){
    let n=document.getElementById('static-mode-notice');
    if(!n){n=document.createElement('div');n.id='static-mode-notice';Object.assign(n.style,{position:'fixed',bottom:'15px',left:'15px',right:'15px',margin:'auto',maxWidth:'670px',padding:'14px 18px',background:'#202020',color:'white',border:'1px solid #d7a24e',borderRadius:'9px',zIndex:'2147483647',font:'14px sans-serif',boxShadow:'0 6px 22px #0007'});document.body.append(n)}
    n.textContent='Esta versão é somente HTML, CSS e JavaScript. Envio, login, pagamentos e gravação compartilhada precisam de um serviço externo. Os dados preenchidos não foram enviados.';
    n.onclick=()=>n.remove();
  }
  document.addEventListener('submit', e=>{e.preventDefault();alertInfo()},true);
  const oldFetch=window.fetch;
  window.fetch=function(url,...args){
    if(typeof url==='string' && (/^\/(?:api|admin|area-aluno|login|logout|curso|notificacoes|push|estagios|avisos)/.test(url))) {
      alertInfo();return Promise.resolve(new Response(JSON.stringify({erro:'Recurso exige backend.'}),{status:501,headers:{'Content-Type':'application/json'}}));
    }
    return oldFetch.call(this,url,...args);
  };
  document.addEventListener('click',e=>{const a=e.target.closest('a[href="#"]');if(a){e.preventDefault();alertInfo()}},true);
})();
