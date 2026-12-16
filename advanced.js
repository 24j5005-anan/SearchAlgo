"use strict";
const Advanced=(()=>{
const el=(tag,txt,parent,cls)=>{const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;if(parent)parent.append(x);return x;};
const btn=(p,t,fn)=>{const b=el("button",t,p);b.type="button";b.onclick=fn;return b;};
const select=(p,label,opts)=>{const l=el("label",label,p),s=el("select",undefined,l);for(const [v,t] of opts){const o=el("option",t,s);o.value=v;}return s;};
const sample=[3,7,12,18,25,31,42];
let clock=null;
function stopAdvanced(){clearInterval(clock);clock=null;}
function trace(data,goal,kind,rules={}) {
 let l=0,h=data.length-1,steps=[],seen=new Set();
 while(l<=h){
 const key=l+":"+h;if(seen.has(key))return {steps,status:"同じ範囲を繰り返し、終了できません",found:false,valid:false};seen.add(key);
 const i=(rules.pick|| (kind==="linear"?"first":"middle"))==="first"?l:Math.floor((l+h)/2);
 const v=data[i];steps.push({i,v,l,h});
 if(v===goal){if(rules.equal==="continue"){l=i+1;continue;}return {steps,status:"発見",found:true,valid:true};}
 const move=kind==="linear"?(rules.miss||"next"):(v<goal?(rules.less||"right"):(rules.greater||"left"));
 if(move==="next"||move==="right")l=i+1;else if(move==="left")h=i-1;else if(move==="stay"){}else return {steps,status:"途中で探索を終了しました",found:false,valid:false};
 }
 return {steps,status:"見つからない",found:false,valid:true};
}
function cards(p,data,steps,n,goal){const row=el("div",undefined,p,"advanced-cards");const viewed=new Set(steps.slice(0,n).map(s=>s.i));data.forEach((v,i)=>{const b=el("span",viewed.has(i)?String(v):"?",row,"advanced-card"+(viewed.has(i)?" opened":"")+(viewed.has(i)&&v===goal?" hit":""));b.setAttribute("aria-label",(i+1)+"番 "+(viewed.has(i)?v:"未確認"));});}
function race(p){
 el("p","同じ整列済みデータ・同じ目標を同時に探索し、比較回数を比べます。1ステップは各探索の1回の比較です。",p);
 const cfg=el("div",undefined,p,"actions"),size=select(cfg,"枚数",[["7","7"],["15","15"],["31","31"]]),goalType=select(cfg,"目標の位置",[["last","最後"],["middle","中央"],["first","先頭"],["random","ランダム"],["absent","存在しない"]]),speed=select(cfg,"速度",[["850","標準"],["350","速い"],["1600","ゆっくり"]]);
 const board=el("div",undefined,p),a=el("div",undefined,p,"actions");let n=0,data=[],goal,traces=[];
 function paint(){board.replaceChildren();el("h3","探す数字："+goal,board);traces.forEach((t,k)=>{el("h3",(k===0?"線形探索":"二分探索")+"："+Math.min(n,t.steps.length)+"回",board);cards(board,data,t.steps,n,goal);el("p",n>=t.steps.length?t.status:"探索中",board);});const max=Math.max(...traces.map(t=>t.steps.length));back.disabled=n===0;next.disabled=n>=max;play.disabled=n>=max||clock!==null;pause.disabled=clock===null;}
 function advance(){n++;if(n>=Math.max(...traces.map(t=>t.steps.length))){stopAdvanced();record("race_complete","","",JSON.stringify({data,goal,linear:traces[0].steps.length,binary:traces[1].steps.length}));}paint();}
 const back=btn(a,"戻る",()=>{stopAdvanced();n=Math.max(0,n-1);paint();}),next=btn(a,"進む",()=>{stopAdvanced();advance();}),play=btn(a,"自動再生",()=>{stopAdvanced();clock=setInterval(advance,Number(speed.value));paint();}),pause=btn(a,"停止",()=>{stopAdvanced();paint();});
 function resetRace(keepGoal=false){stopAdvanced();n=0;data=Array.from({length:Number(size.value)},(_,i)=>3*i+2);if(!keepGoal)goal=goalType.value==="random"?data[Math.floor(Math.random()*data.length)]:goalType.value==="absent"?data.at(-1)+1:goalType.value==="first"?data[0]:goalType.value==="middle"?data[Math.floor(data.length/2)]:data.at(-1);traces=["linear","binary"].map(k=>trace(data,goal,k));paint();}
 btn(a,"最初から",()=>resetRace(true));btn(a,"新しい目標",()=>resetRace());size.onchange=goalType.onchange=()=>resetRace();speed.onchange=()=>{if(clock!==null){stopAdvanced();clock=setInterval(advance,Number(speed.value));paint();}};resetRace();
}
const labels={first:"left  （範囲の先頭）",middle:"floor((left + right) / 2)  （中央）",stop:"return index  （発見して終了）",continue:"left = index + 1  （探索を続ける）",next:"left = index + 1  （次の位置）",right:"left = index + 1  （右側）",left:"right = index - 1  （左側）",stay:"何もしない",abort:"return -1  （途中で終了）"};
function rulePage(p){
 el("p","プログラムの形をした命令ブロックを選択して探索手順を構築します。間違った命令を選ぶと探索結果も変化します。実行結果から原因を考え、修正してください。",p);
 const kind=select(p,"アルゴリズム",[["linear","線形探索"],["binary","二分探索"]]);
 const block=el("div",undefined,p,"rule-blocks code-editor"),runArea=el("div",undefined,p,"actions"),out=el("div",undefined,p);let controls={};
 function build(){
  block.replaceChildren();out.replaceChildren();controls={};let line=0;const k=kind.value;
  el("div",k==="linear"?"linearSearch(data, target)":"binarySearch(data, target)",block,"code-editor-title");
  function row(depth,cls){const r=el("div",undefined,block,"code-row "+(cls||""));el("span",String(++line),r,"code-line-no");const code=el("div",undefined,r,"code-line");code.style.paddingLeft=(depth*1.2)+"em";return code;}
  function fixed(depth,code,cls){el("code",code,row(depth,cls));}
  function add(depth,key,prefix,choices,initial,help){const r=row(depth,"code-editable");if(prefix)el("code",prefix,r);const sel=el("select",undefined,r);sel.setAttribute("aria-label",help);for(const x of choices){const o=el("option",labels[x],sel);o.value=x;}sel.value=initial;controls[key]=sel;sel.onchange=()=>out.replaceChildren();}
  fixed(0,"function "+(k==="linear"?"linearSearch":"binarySearch")+"(data, target) {","code-keyword");
  fixed(1,"let left = 0;");
  fixed(1,"let right = data.length - 1;");
  fixed(1,"while (left <= right) {","code-keyword");
  add(2,"pick","let index = ",["first","middle"],"first","確認する位置");
  fixed(2,"let value = data[index];");
  fixed(2,"if (value === target) {","code-keyword");
  add(3,"equal","",["stop","continue"],"continue","目標と一致した場合");
  if(k==="linear"){fixed(2,"} else {","code-keyword");add(3,"miss","",["next","stay","abort"],"stay","一致しない場合");}
  else{fixed(2,"} else if (value < target) {","code-keyword");add(3,"less","",["left","right","stay"],"left","確認値が目標より小さい場合");fixed(2,"} else {","code-keyword");add(3,"greater","",["left","right","stay"],"right","確認値が目標より大きい場合");}
  fixed(2,"}");fixed(1,"}");fixed(1,"return -1;  // 見つからない","code-return");fixed(0,"}");
 }
 kind.onchange=build;build();
 btn(runArea,"実行して検証",()=>{out.replaceChildren();const k=kind.value,rules=Object.fromEntries(Object.entries(controls).map(([key,s])=>[key,s.value]));
 const cases=[31,3,18,42,20,0,50];let pass=0;const details=el("div");
 for(const goal of cases){const t=trace(sample,goal,k,rules),ref=trace(sample,goal,k);const ok=t.valid&&t.found===ref.found&&t.steps.map(s=>s.i).join(",")===ref.steps.map(s=>s.i).join(",");if(ok)pass++;
 el("h3","目標 "+goal+"："+(ok?"正しい手順":"要修正"),details,ok?"good":"bad");cards(details,sample,t.steps,t.steps.length,goal);el("p",(t.steps.map(s=>s.v).join(" → ")||"比較なし")+" ／ "+t.status,details);if(!ok)el("p","標準手順："+ref.steps.map(s=>s.v).join(" → ")+" ／ "+ref.status,details);}
 el("h3",pass+" / "+cases.length+" ケースで標準手順と一致",out,pass===cases.length?"good":"bad");if(pass!==cases.length)el("p","確認位置・一致時の終了・大小関係による範囲の更新を見直しましょう。",out);else el("p","すべての検証ケースで正しい手順です。別のアルゴリズムも構築してみましょう。",out);out.append(details);record("build_check","","",JSON.stringify({kind:k,rules,pass,total:cases.length}));});
}
const assessmentItems=[
["線形探索の開始位置",["先頭","中央","末尾"],0],
["線形探索に整列は必要か",["必要","不要","偶数枚のみ必要"],1],
["二分探索に必要な条件",["値が全て正","データが整列済み","枚数が奇数"],1],
["昇順で中央の値が目標より小さい場合",["左側を探索","右側を探索","終了"],1],
["探索対象が存在しないと判断する条件",["最初の不一致","候補範囲が空","2回比較した"],1],
["15枚での二分探索の最大比較回数",["4回","8回","15回"],0]
];
const assessments={pre:null,post:null},assessmentAnswers={pre:[],post:[]};
function assessment(p,phase,onNext){
 const pre=phase==="pre";
 el("p",pre?"教材を見る前に、現在の理解度を確認しましょう。全6問です。提出後は正解を表示せず、チュートリアルへ進みます。":"すべての学習を終えたら、理解度を確認しましょう。全6問です。提出後に正解と学習前後の得点差を確認できます。",p);
 const status=el("p",undefined,p,"callout"),area=el("div",undefined,p);
 function summary(){
  area.replaceChildren();
  if(pre){status.textContent="学習前評価は提出済みです。";btn(area,"次へ：チュートリアル",onNext);return;}
  status.textContent="学習前："+assessments.pre+" / 6 点　学習後："+assessments.post+" / 6 点　得点差："+(assessments.post-assessments.pre)+" 点";
  assessmentItems.forEach((q,i)=>{const row=el("div",undefined,area,"review-item");const correct=assessmentAnswers.post[i]===q[2];el("strong",(i+1)+". "+q[0]+"："+(correct?"正解":"不正解"),row,correct?"good":"bad");el("p","あなたの回答："+q[1][assessmentAnswers.post[i]]+" ／ 正解："+q[1][q[2]],row);});
  el("p","同一設問による比較のため、記憶による影響を含む参考値です。",area);btn(area,"次へ：学習結果",onNext);
 }
 if(!pre&&assessments.pre===null){status.textContent="先に学習前評価を受けてください。";return;}
 if(assessments[phase]!==null){summary();return;}
 status.textContent=pre?"学習前評価（未提出）":"学習後評価（未提出）";
 const form=el("form",undefined,area);
 assessmentItems.forEach((q,i)=>{const fs=el("fieldset",undefined,form,"review-item");el("legend",(i+1)+". "+q[0],fs);q[1].forEach((v,j)=>{const l=el("label",undefined,fs,"assessment-option"),input=el("input",undefined,l);input.type="radio";input.name="assessment-"+i;input.value=j;input.required=true;l.append(document.createTextNode(v));});});
 const submit=el("button","提出する",form);submit.type="submit";form.onsubmit=e=>{e.preventDefault();if(assessments[phase]!==null)return;const a=assessmentItems.map((q,i)=>Number(form.querySelector('input[name="assessment-'+i+'"]:checked').value));const score=a.filter((v,i)=>v===assessmentItems[i][2]).length;assessments[phase]=score;assessmentAnswers[phase]=a;record("assessment_"+phase,"","",JSON.stringify({score,total:6,answers:a}));summary();};
}
function explanation(p){el("h3","説明の自己評価",p);el("p","保存済みの自由記述を読み直し、以下の観点を自分で確認します。自動採点ではありません。",p);const saved=logs.filter(r=>r[6]==="explanation").at(-1);el("p",saved?saved[12]:"自由記述はまだ保存されていません。カード操作ページで記述してください。",p,"callout");const checks=["最初に確認する位置を書いた","一致しないときの処理を書いた","探索の終了条件を書いた","整列の必要性や理由を書いた"].map(t=>{const l=el("label",undefined,p,"assessment-option"),x=el("input",undefined,l);x.type="checkbox";l.append(document.createTextNode(t));return x;});const b=btn(p,"自己評価を保存",()=>{const answers=checks.map(x=>x.checked);record("explanation_review","","",JSON.stringify({answers,score:answers.filter(Boolean).length,total:4,explanation:saved[12]}));msg.textContent="自己評価を記録しました。";});b.disabled=!saved;const msg=el("p",undefined,p);}
function renderPage(name,p,onNext){if(name==="race")race(p);if(name==="build")rulePage(p,false);if(name==="debug")rulePage(p,true);if(name==="pre"||name==="post")assessment(p,name,onNext);}
function results(p){el("h3","発展学習の記録",p);for(const [key,label] of [["race_complete","同時比較の完了"],["build_check","手順構築の検証"],["debug_check","誤り修正の検証"],["explanation_review","説明の自己評価"]])el("p",label+"："+logs.filter(r=>r[6]===key).length+"回",p);el("p","学習前："+(assessments.pre===null?"未回答":assessments.pre+"/6")+"　学習後："+(assessments.post===null?"未回答":assessments.post+"/6")+(assessments.post!==null?"　得点差："+(assessments.post-assessments.pre):""),p);explanation(p);}
return {renderPage,stop:stopAdvanced,results,trace,hasPre:()=>assessments.pre!==null,hasPost:()=>assessments.post!==null};
})();
