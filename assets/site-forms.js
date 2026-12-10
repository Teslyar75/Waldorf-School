(function(){
  function msg(form,text,ok){var el=form.querySelector(".form-msg");if(!el){el=document.createElement("p");el.className="form-msg";form.appendChild(el)}el.textContent=text;el.style.color=ok?"#2e7d32":"#c62828"}
  function revealTuition(html){
    if(!html||document.querySelector("[data-tuition]"))return null;
    var holder=document.createElement("div");
    holder.innerHTML=html;
    return holder.firstElementChild;
  }
  function placeTuition(node, form){
    if(!node||!form)return;
    var card=form.closest(".st-formcard");
    if(card){card.insertBefore(node, card.firstChild);return;}
    if(form.parentNode)form.parentNode.insertBefore(node, form);
  }
  document.addEventListener("submit",function(e){var form=e.target;if(!form.matches("form[data-site-form]"))return;e.preventDefault();e.stopImmediatePropagation();
    var data={};new FormData(form).forEach(function(v,k){if(k.charAt(0)!=="_")data[k]=v});
    var application=form.getAttribute("data-site-form")==="application";
    if(application){
      var box=form.querySelector("input[name=\"consent\"]");
      if(!box||!box.checked){msg(form,"\u041f\u043e\u0442\u0440\u0456\u0431\u043d\u0430 \u0437\u0433\u043e\u0434\u0430 \u0437 \u043f\u043e\u043b\u0456\u0442\u0438\u043a\u043e\u044e \u043a\u043e\u043d\u0444\u0456\u0434\u0435\u043d\u0446\u0456\u0439\u043d\u043e\u0441\u0442\u0456 \u0442\u0430 \u043e\u0431\u0440\u043e\u0431\u043a\u043e\u044e \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d\u0438\u0445 \u0434\u0430\u043d\u0438\u0445.",false);return}
      data.consent="yes";
    }
    var btn=form.querySelector("[type=submit]");if(btn)btn.disabled=true;
    fetch(form.getAttribute("action"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})
      .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})})
      .then(function(x){
        if(!x.ok){msg(form,x.j.error||"\u041f\u043e\u043c\u0438\u043b\u043a\u0430. \u0421\u043f\u0440\u043e\u0431\u0443\u0439\u0442\u0435 \u0449\u0435 \u0440\u0430\u0437.",false);return}
        if(application){
          placeTuition(revealTuition(x.j.tuitionHtml), form);
          if(x.j.alert)window.alert(x.j.alert);
          return;
        }
        msg(form,x.j.message||"\u0414\u044f\u043a\u0443\u0454\u043c\u043e! \u041c\u0438 \u0437\u0432\u2019\u044f\u0436\u0435\u043c\u043e\u0441\u044f \u0437 \u0432\u0430\u043c\u0438.",true);
        form.reset();
      })
      .catch(function(){msg(form,"\u041d\u0435\u043c\u0430\u0454 \u0437\u0432\u2019\u044f\u0437\u043a\u0443 \u0456\u0437 \u0441\u0435\u0440\u0432\u0435\u0440\u043e\u043c. \u0421\u043f\u0440\u043e\u0431\u0443\u0439\u0442\u0435 \u043f\u0456\u0437\u043d\u0456\u0448\u0435.",false)})
      .finally(function(){if(btn)btn.disabled=false})},true);
})();
