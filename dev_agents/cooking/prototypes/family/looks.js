// The four comparison frames run on the local example server only.
const look=new URL(location.href).searchParams.get('look');
function decorateFamily(){
  const form=document.querySelector('#family-form');
  if(!form||form.dataset.look)return;
  form.dataset.look=look;
  delete form.dataset.layout;
  form.querySelector('.family-cooking').open=true;
  form.querySelector('.family-cooking summary').hidden=true;
  form.querySelector('.family-view')?.remove();
  const editing=form.querySelector('.member-fields:not([hidden])');
  const roster=form.querySelector('.family-cast');
  const members=[...roster.querySelectorAll('.member-toggle')];
  if(look==='b'||look==='c'){
    members.forEach((button,i)=>{
      const status=button.querySelector('small');
      const label=status.textContent.replace(/ 수정$/,'').split(' · ');
      const kind=document.querySelector('#member-kind-'+i).value;
      const note=document.querySelector('#member-note-'+i).value.trim();
      const sub=document.createElement('span');
      sub.className='profile-line';
      const summary=label.at(-1);
      sub.textContent=look==='b'?label.slice(0,-1).join(' · '):
        summary.endsWith('제외')?[summary,note].filter(Boolean).join(' · '):note||summary;
      button.querySelector('strong').after(sub);
      if(look==='c'){
        const group=document.createElement('span');
        group.className='kind';
        group.textContent=kind==='child'?'아이':'어른';
        button.querySelector('.icon').before(group);
      }
    });
  }
  if(look==='c'&&!editing&&members.length){
    form.querySelector('.family-overview').remove();
    const options=document.createElement('details');
    options.className='meal-options';
    options.open=Boolean(form.querySelector('.registration-footer'));
    const line=document.createElement('summary');
    line.innerHTML='요리 시간과 도구<span></span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
    line.querySelector('span').textContent=[...form.querySelectorAll('.family-choice input:checked')].map(s=>s.nextElementSibling.textContent).join(' · ');
    options.append(line,...form.querySelectorAll('.family-choice'));
    form.querySelector('.family-cooking').remove();
    form.querySelector('.registration-footer,.family-first')?.before(options);
    if(!options.parentElement)form.append(options);
  }
  if(editing&&form.querySelector('.member-toggle:focus')){
    form.querySelector('[aria-expanded=true]').scrollIntoView({block:'start',behavior:'instant'});
  }
  if(look==='d'&&members.length&&!editing){
    roster.classList.add('at-table');
    if(members.length>4)roster.classList.add('two-tables');
    for(const button of members){
      const place=document.createElement('span');
      place.className='place';
      place.setAttribute('aria-hidden','true');
      place.innerHTML='<svg width="58" height="25" viewBox="0 0 58 25" fill="none" stroke="#336359" stroke-linecap="round" stroke-width="1.45"><ellipse cx="28" cy="19" rx="15" ry="3" fill="#a8d8c9" stroke="none"/><path fill="white" d="M17 10Q16 6 20 6Q23 0 28 4Q35 2 37 8L38 11Z"/><path fill="#fff" d="M15 10H40Q38 19 28 19Q17 19 15 10Z"/><path d="M18 13h19" stroke="#6ca4c4"/><path d="M43 6l-1 13m4-13-1 13M10 10l1 9"/><ellipse cx="10" cy="7" rx="2.4" ry="3.6" fill="white"/></svg>';
      button.querySelector('strong').parentElement.before(place);
    }
  }
}
new MutationObserver(decorateFamily).observe(document.getElementById('main'),{childList:true});
decorateFamily();
