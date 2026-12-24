window.CracktroDeck.slide({ id:'comparison', scope:true, build:({h})=>{
 const slider=h('input',{id:'setup-burden',type:'range',min:'0',max:'4',step:'1',value:'3'});
 const value=h('output',{for:'setup-burden'});
 const result=h('p',{class:'readout','aria-live':'polite'});
 const reduce=h('button',{type:'button'},'Try a smaller first step');
 const reset=h('button',{type:'button'},'Reset comparison');
 const levels=['very low','low','moderate','high','very high'];
 function update(){ const n=Number(slider.value); value.textContent=levels[n]; slider.setAttribute('aria-valuetext',levels[n]); result.textContent=n>2?'Setup feels harder than the moderate cost of staying.':n===2?'The two illustrated burdens feel similar.':'Setup feels easier than the moderate cost of staying.'; }
 slider.addEventListener('input',update);
 slider.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key)) e.stopPropagation();});
 reduce.addEventListener('click',()=>{slider.value='1';update();}); reset.addEventListener('click',()=>{slider.value='3';update();}); update();
 return {group:'story',notes:'What: A fictional reader compares moderate status quo pain with editable setup burden.\nWhy: A smaller trial can lower perceived friction without changing the status quo.\nWhen: Adjust the control; these synthetic levels are not a prediction.',el:h('section',{class:'slide switch-slide'},h('p',{class:'eyebrow'},'04 / Fictional comparison'),h('h2',{},'Make the switch easier to try'),h('div',{class:'cf-stage'},h('div',{class:'panel warm'},h('strong',{},'Staying · moderate'),h('p',{},'The calendar needs regular checking and copying.')),h('div',{class:'panel cool'},h('strong',{},'Switching · ',value),h('label',{for:'setup-burden'},'Perceived setup burden'),slider,h('p',{class:'small'},'Use arrow keys to adjust.'),result)),h('div',{style:'display:flex;gap:18px;margin-top:24px'},reduce,reset),h('p',{class:'small',style:'margin-top:18px'},'Smaller first step: move one week, not the whole calendar. Fictional levels are illustrative, not measurements or predictions.'))};
} });
