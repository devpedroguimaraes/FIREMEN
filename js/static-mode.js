/* FIREMEN: interface estática sem Flask/SQL. */
(()=>{
  const target = document.querySelector('body');
  if (!target) return;
  function alertInfo(){}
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
