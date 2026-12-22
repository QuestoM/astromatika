// The frame shared by the six labs and by their real-life stories.
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Numbers are kept with a keyboard hyphen. On the screen they carry the same
// minus sign as the equation around them.
export const signed=v=>String(v??'').replace(/-(?=\d)/g,'−');
// A long equation may continue on a second line, but only from its equals sign.
export const math=s=>'<bdi dir="ltr">'+esc(signed(s)).split(/(\s+)(?=[=⇒])/).map((part,i)=>i%2?part:'<span class="fl-run">'+part+'</span>').join('')+'</bdi>';
// Inside a Hebrew sentence a bare minus sign jumps to the far side of its number,
// and a line that ends in the middle of 6 ÷ 2 = 3 reads out of order. Whole
// expressions, and a number with its unit, therefore stay on one line.
const term='(?:\\d+(?:[.,]\\d+)*x?²?|x²?)';
const runs=new RegExp('\\u2066[^\\u2069]*\\u2069|'+term+'(?:(?: [+−×÷=] |·)'+term+')+|'+
  '(\\d+(?:[.,]\\d+)*) (?:₪|ק״מ|ק״ג|ס״מ|סמ״ר|סמ״ק|מ״מ|מ״ר|מ״ל|מ׳|יח׳|שנ׳)|(^|[^\\d)])(−\\d+(?:\\.\\d+)?)','g');
export const prose=v=>esc(signed(v)).replace(runs,(all,amount,before,number)=>number?before+math(number):
  amount?'<span class="fl-run">'+all+'</span>':'<bdi dir="ltr" class="fl-run">'+all+'</bdi>');

// Every screen shares one arrangement. Words and controls sit together, the
// picture keeps its place beside them, and on a phone the picture moves
// between the question and the controls.
export function stage({ask,act='',foot,scene,card='',label='',cls='',attrs=''}) {
  return '<div class="fl-stage'+cls+'"'+attrs+'><div class="fl-side"><section class="fl-ask'+card+'"'+(label?' aria-labelledby="'+label+'"':'')+'>'+ask+'</section>'+
    (act?'<div class="fl-act">'+act+'</div>':'')+'<footer class="fl-foot">'+foot+'</footer></div>'+
    '<div class="fl-scene">'+scene+'</div></div>';
}

export const track=(steps,at)=>'<ol class="fl-track" aria-hidden="true">'+steps.map((name,i)=>
  '<li data-state="'+(i<at?'done':i===at?'now':'next')+'">'+name+'</li>').join('')+'</ol>';

// What her last action did, or the hint she asked for. It takes the focus,
// because it is the new thing to read.
export function noteCard({kind,title,text,subject='',line='',more=''}) {
  return '<section class="fl-note" data-kind="'+kind+'" aria-labelledby="fl-note-title"><h3 id="fl-note-title" aria-describedby="fl-note-text" tabindex="-1" data-five-focus'+
    (kind==='retry'?' data-five-verdict="retry"':'')+'>'+(subject?math(subject)+' ':'')+esc(title)+'</h3>'+
    '<p id="fl-note-text">'+prose(text)+'</p>'+(line?'<div class="fl-line">'+math(line)+'</div>':'')+more+'</section>';
}

// A picture painted before the site's font has arrived keeps the letters of
// another font. It is painted once more when the font is here.
export function whenFontArrives(paint) {
  const fonts=document.fonts, sample=['600 14px Rubik','אx'];
  if(fonts?.check&&!fonts.check(...sample))fonts.load(...sample).then(paint,()=>{});
}

// A slider for the long way and two buttons for one exact step.
export function knob({key,id='fl-knob-'+key,label,min,max,step=1,value}) {
  const nudge=(by,sign,word)=>'<button type="button" tabindex="-1" class="fl-nudge" data-five-nudge="'+by+'" data-five-for="'+key+
    '" aria-label="'+word+': '+esc(label)+'">'+sign+'</button>';
  return '<div class="fl-knob"><label for="'+id+'"><span>'+esc(label)+'</span> <output dir="ltr" data-five-output="'+key+'">'+signed(value)+'</output></label>'+
    '<div class="fl-dial" dir="ltr">'+nudge(-step,'−','פחות')+
    '<input id="'+id+'" data-five-knob="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'">'+nudge(step,'+','יותר')+'</div></div>';
}
