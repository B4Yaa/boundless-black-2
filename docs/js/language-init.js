BB2_applyLanguage();
window.BB2Lazy.onMount("trainers",function(){
 const heading=document.getElementById('bb2-treehollow-heading');
 if(!heading)return;
 if(BB2_I18N.usesEnglishData)heading.textContent=BB2_I18N.domain('locations','White Treehollow',heading.textContent);
 const group=heading.closest('.place');
 group.querySelectorAll(':scope > .trainer > .who').forEach((who,i)=>{
  const area=document.createElement('span');
  area.className='cap';
  area.textContent=(BB2_I18N.t("navigation.area"))+(i+1);
  who.append(area);
 });
});
