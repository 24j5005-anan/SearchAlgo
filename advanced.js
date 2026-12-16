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
const labels={first:"left（範囲の先頭）",middle:"Math.floor((left + right) / 2)（中央）",stop:"return index（発見して終了）",continue:"left = index + 1（探索を続ける）",next:"left = index + 1（次の位置）",right:"left = index + 1（右側）",left:"right = index - 1（左側）",stay:"何もしない",abort:"return -1（途中で終了）"};
function rulePage(p){
 el("p","色付きの命令ブロックを組み合わせて探索手順を構築します。大きなブロックの内側にある命令が、その関数・繰り返し・条件分岐の範囲です。選択欄を変更して実行し、結果から誤りを修正してください。",p);
 const kind=select(p,"アルゴリズム",[["linear","線形探索"],["binary","二分探索"]]);
 const block=el("div",undefined,p,"visual-workspace"),runArea=el("div",undefined,p,"actions"),out=el("div",undefined,p);let controls={};
 function build(){
  block.replaceChildren();out.replaceChildren();controls={};const k=kind.value;
  const legend=el("div",undefined,block,"visual-legend");
  for(const [type,label] of [["function","function 関数"],["loop","while 繰り返し"],["branch","if / else 条件分岐"],["assign","let / 代入"],["return","return 終了"]])el("span",label,legend,"visual-tag visual-"+type);
  const canvas=el("div",undefined,block,"visual-canvas");
  function title(parent,code,caption,cls){const h=el("div",undefined,parent,cls);el("code",code,h);if(caption)el("small",caption,h);return h;}
  function container(parent,type,code,caption,end){const shell=el("div",undefined,parent,"visual-scope visual-"+type);title(shell,code,caption,"visual-header");const body=el("div",undefined,shell,"visual-body");title(shell,"}",end,"visual-footer");return body;}
  function fixed(parent,type,code,caption){title(parent,code,caption,"visual-command visual-"+type);}
  function add(parent,type,key,prefix,choices,initial,help){const shell=el("div",undefined,parent,"visual-command visual-"+type+" visual-editable");el("small",help,shell);const row=el("div",undefined,shell,"visual-choice");if(prefix)el("code",prefix,row);const sel=el("select",undefined,row);sel.setAttribute("aria-label",help);for(const x of choices){const o=el("option",labels[x],sel);o.value=x;}sel.value=initial;controls[key]=sel;
   function updateType(){if(key==="equal"||key==="miss"){shell.classList.toggle("visual-return",sel.value==="stop"||sel.value==="abort");shell.classList.toggle("visual-assign",sel.value!=="stop"&&sel.value!=="abort");}}
   updateType();sel.onchange=()=>{updateType();out.replaceChildren();};
  }
  const fn=container(canvas,"function","function "+(k==="linear"?"linearSearch":"binarySearch")+"(data, target) {","関数：探索処理の全体","function の終わり");
  fixed(fn,"assign","let left = 0;","探索範囲の先頭を初期化");
  fixed(fn,"assign","let right = data.length - 1;","探索範囲の末尾を初期化");
  const loop=container(fn,"loop","while (left <= right) {","候補が残っている間、繰り返す","while の終わり");
  add(loop,"assign","pick","let index =",["first","middle"],"first","確認する位置を選ぶ");
  fixed(loop,"assign","let value = data[index];","カードの値を取得");
  const chain=el("div",undefined,loop,"visual-branch-chain");
  function branch(code,caption){const arm=el("div",undefined,chain,"visual-arm");title(arm,code,caption,"visual-header");return el("div",undefined,arm,"visual-body");}
  const equal=branch("if (value === target) {","目標値と一致した場合");
  add(equal,"assign","equal","",["stop","continue"],"continue","一致したときの命令");
  if(k==="linear"){const other=branch("} else {","一致しなかった場合");add(other,"assign","miss","",["next","stay","abort"],"stay","一致しないときの命令");}
  else{const less=branch("} else if (value < target) {","確認値が目標より小さい場合");add(less,"assign","less","",["left","right","stay"],"left","探索範囲の更新");const greater=branch("} else {","確認値が目標より大きい場合");add(greater,"assign","greater","",["left","right","stay"],"right","探索範囲の更新");}
  title(chain,"}","if / else の終わり","visual-footer");
  fixed(fn,"return","return -1;","while を抜けた後：見つからない");
 }
 kind.onchange=build;build();
 btn(runArea,"実行して検証",()=>{out.replaceChildren();const k=kind.value,rules=Object.fromEntries(Object.entries(controls).map(([key,s])=>[key,s.value]));
 const cases=[31,3,18,42,20,0,50];let pass=0;const details=el("div");
 for(const goal of cases){const t=trace(sample,goal,k,rules),ref=trace(sample,goal,k);const ok=t.valid&&t.found===ref.found&&t.steps.map(s=>s.i).join(",")===ref.steps.map(s=>s.i).join(",");if(ok)pass++;
 el("h3","目標 "+goal+"："+(ok?"正しい手順":"要修正"),details,ok?"good":"bad");cards(details,sample,t.steps,t.steps.length,goal);el("p",(t.steps.map(s=>s.v).join(" → ")||"比較なし")+" ／ "+t.status,details);if(!ok)el("p","標準手順："+ref.steps.map(s=>s.v).join(" → ")+" ／ "+ref.status,details);}
 el("h3",pass+" / "+cases.length+" ケースで標準手順と一致",out,pass===cases.length?"good":"bad");if(pass!==cases.length)el("p","確認位置・一致時の終了・大小関係による範囲の更新を見直しましょう。",out);else el("p","すべての検証ケースで正しい手順です。別のアルゴリズムも構築してみましょう。",out);out.append(details);record("build_check","","",JSON.stringify({kind:k,rules,pass,total:cases.length}));});
}
// Six matched learning objectives; one variant per objective in the post-test.
const groups=[
 {id:"linear_start",page:"practice",reason:"線形探索を先頭から順に実行する手順を確認しましょう。",items:[
 ["線形探索の開始位置",["先頭","中央","末尾"],0,"先頭から1つずつ確認します。"],
 ["[8, 2, 9, 4] から9を線形探索するとき、確認する値の順番は？",["9","8 → 2 → 9","4 → 9"],1,"先頭の8から順に比較します。"],
 ["線形探索で最初のカードが目標と異なる場合、次に何をする？",["中央へ移動","探索を終了","次のカードを確認"],2,"一致するか末尾に達するまで次の位置へ進みます。"]]},
 {id:"linear_order",page:"lesson",reason:"線形探索は整列を必要としないことを解説で確認しましょう。",items:[
 ["線形探索に整列は必要か",["必要","不要","偶数枚のみ必要"],1,"全要素を順に調べるため整列は不要です。"],
 ["[30, 5, 20, 10] のまま正しく探索できる方法は？",["線形探索","標準的な二分探索","どちらも不可"],0,"未整列データでも線形探索は実行できます。"],
 ["線形探索が昇順・降順・ランダムの全配置に対応できる理由は？",["目標値が先頭にあれば1回の比較で終了できるから","目標値が存在しなければ全要素を比較するから","大小順に依存せず順番に比較するから"],2,"値の大小順を利用して候補を除外しないためです。"]]},
 {id:"binary_order",page:"lesson",reason:"二分探索に必要な整列の条件とその理由を復習しましょう。",items:[
 ["二分探索に必要な条件",["値が全て正","データが整列済み","枚数が奇数"],1,"整列されているから大小関係で候補を除外できます。"],
 ["標準的な二分探索をそのまま実行できる配置は？",["[8, 1, 9, 3]","[9, 2, 8, 1]","[1, 3, 8, 9]"],2,"昇順の整列済みデータを選びます。"],
 ["ランダム配置で二分探索が失敗する可能性がある理由は？",["中央との大小関係だけでは候補を除外できない","比較回数が必ず0になる","カードが偶数枚になる"],0,"未整列では中央の左右の値の大小が保証されません。"]]},
 {id:"binary_branch",page:"practice",reason:"カード操作で昇順・降順の二分探索を試し、範囲が変わる理由を確認しましょう。",items:[
 ["昇順で中央の値が目標より小さい場合",["左側を探索","右側を探索","終了"],1,"昇順では中央より右に大きな値があります。"],
 ["二分探索において、昇順の [2, 6, 10, 14, 18] で目標が6。中央の10を確認した後の候補は？",["2, 6","14, 18","10, 14"],0,"目標6は10より小さいので左側だけが候補です。"],
 ["二分探索において、降順の [40, 30, 20, 10, 5] で目標が30。中央の20を確認した後の候補は？",["10, 5","20のみ","40, 30"],2,"降順では大きな値が左側にあります。"]]},
 {id:"termination",page:"build",reason:"手順構築で一致時のreturnと、範囲が空になったときのreturn -1を確認しましょう。",items:[
 ["探索対象が存在しないと判断する条件",["最初の不一致","候補範囲が空","2回比較した"],1,"候補がすべてなくなった時点で終了します。"],
 ["left = 5、right = 4 になったとき、二分探索はどうする？",["さらに中央を比較","leftを0に戻す","見つからないとして終了"],2,"left > right は候補範囲が空であることを示します。"],
 ["探索中に data[index] === target が成立した場合の命令は？",["return index","right = index - 1","left = index + 1"],0,"一致した位置を返して探索を終了します。"]]},
 {id:"efficiency",page:"race",reason:"同時比較でカード枚数と目標位置を変え、最大比較回数の違いを確認しましょう。",items:[
 ["15枚での二分探索の最大比較回数",["4回","8回","15回"],0,"15 → 7 → 3 → 1 で最大4回です。"],
 ["31枚での二分探索の最大比較回数",["31回","5回","15回"],1,"31 → 15 → 7 → 3 → 1 で最大5回です。"],
 ["7枚の整列済みカードで目標が存在しない場合、最大比較回数の組み合わせは？",["線形3回・二分7回","両方7回","線形7回・二分3回"],2,"線形探索は全7枚、二分探索は最大3枚を確認します。"]]}
];
const assessments={pre:null,post:null},assessmentAnswers={pre:[],post:[]};
const forms={pre:groups.map(g=>g.items[0]),post:groups.map(g=>g.items[1+Math.floor(Math.random()*(g.items.length-1))])};
const total=groups.length;
const reviewNames={lesson:"解説",practice:"カード操作",build:"手順構築",race:"同時比較"};
function recommendations(p,navigate){
 if(assessments.post===null)return;
 const misses=groups.map((g,i)=>({g,i})).filter(({i})=>assessmentAnswers.post[i]!==forms.post[i][2]);
 const box=el("section",undefined,p,"review-recommendations");el("h3","おすすめの復習ステップ",box);
 if(!misses.length){el("p","全問正解です！ 今回の評価で誤答した分野はありません。",box,"good");return;}
 el("p","間違えた問題に対応する学習ページをもう一度確認しましょう。",box);
 for(const page of [...new Set(misses.map(x=>x.g.page))]){
 const list=misses.filter(x=>x.g.page===page),row=el("div",undefined,box,"review-item");
 el("strong",reviewNames[page]+"（第"+list.map(x=>x.i+1).join("・")+"問）",row);
 list.forEach(x=>el("p",x.g.reason,row));
 btn(row,reviewNames[page]+"を復習する",()=>{record("review_recommended_page","","",JSON.stringify({page,objectives:list.map(x=>x.g.id)}));navigate(page);});
 }
}
function assessment(p,phase,onNext,navigate){
 const pre=phase==="pre",items=forms[phase];
 el("p",pre?"教材を見る前に、現在の理解度を確認しましょう。全6問です。提出後は正解を表示しません。":"全6問です。学習前と同じ6分野から異なる問題を出題します。提出後に正解と復習先を確認できます。",p);
 const status=el("p",undefined,p,"callout"),area=el("div",undefined,p);
 function summary(){
 area.replaceChildren();
 if(pre){status.textContent="学習前評価は提出済みです。";btn(area,"次へ：チュートリアル",onNext);return;}
 status.textContent="学習前："+(assessments.pre===null?"未回答":assessments.pre+" / "+total+" 点")+"　学習後："+assessments.post+" / "+total+" 点"+(assessments.pre===null?"　得点差：算出不可":"　得点差："+(assessments.post-assessments.pre)+" 点");
 items.forEach((q,i)=>{const row=el("div",undefined,area,"review-item");const correct=assessmentAnswers.post[i]===q[2];el("strong",(i+1)+". "+q[0]+"："+(correct?"正解":"不正解"),row,correct?"good":"bad");el("p","あなたの回答："+q[1][assessmentAnswers.post[i]]+" ／ 正解："+q[1][q[2]],row);el("p",q[3],row);});
 recommendations(area,navigate);if(missedGroups().length)btn(area,"復習後評価へ",()=>navigate("review"));el("p","前後で同じ学習目標を測定しますが、異なる設問の難易度が等しいかは未検証のため、得点差は参考値です。",area);btn(area,"次へ：学習結果",onNext);
 }
 if(!developmentMode&&!pre&&assessments.pre===null){status.textContent="先に学習前評価を受けてください。";return;}
 if(developmentMode){btn(p,"この評価をリセット",()=>{assessments[phase]=null;assessmentAnswers[phase]=[];if(!pre){forms.post=groups.map(g=>g.items[1+Math.floor(Math.random()*(g.items.length-1))]);reviewResult=null;reviewVisited.clear();}record("development_assessment_reset","","",phase);navigate(phase);});}
 if(assessments[phase]!==null){summary();return;}
 status.textContent=pre?"学習前評価（未提出）":"学習後評価（未提出）";
 const form=el("form",undefined,area);
 items.forEach((q,i)=>{const fs=el("fieldset",undefined,form,"review-item");el("legend",(i+1)+". "+q[0],fs);q[1].forEach((v,j)=>{const l=el("label",undefined,fs,"assessment-option"),input=el("input",undefined,l);input.type="radio";input.name="assessment-"+i;input.value=j;input.required=true;l.append(document.createTextNode(v));});});
 const submit=el("button","提出する",form);submit.type="submit";form.onsubmit=e=>{e.preventDefault();if(assessments[phase]!==null)return;const a=items.map((q,i)=>Number(form.querySelector('input[name="assessment-'+i+'"]:checked').value));const score=a.filter((v,i)=>v===items[i][2]).length;assessments[phase]=score;assessmentAnswers[phase]=a;record("assessment_"+phase,"","",JSON.stringify({score,total,answers:a,items:items.map((q,i)=>({objective:groups[i].id,variant:groups[i].items.indexOf(q),question:q[0],selected:a[i],correct:q[2],isCorrect:a[i]===q[2],reviewPage:groups[i].page}))}));summary();};
}

const applicationItems=[
 ["unsorted_once","順番がばらばらの100件のデータから、目的の値を1回だけ探します。整列の準備を省きたい場合、どの方法が適切？",["線形探索","二分探索をそのまま実行","必ず整列してから二分探索"],0,"線形探索は整列不要です。1回だけなら整列の準備を省けます。"],
 ["sorted_many","昇順に整列済みの1万件の配列から、何度も異なる値を探します。最悪時の比較回数を抑えたい場合は？",["線形探索","二分探索","どちらも最大比較回数は同じ"],1,"整列済み配列では二分探索の最大比較回数は対数的に増加します。"],
 ["unsorted_many","未整列の大量のデータを繰り返し探索する予定です。方法を決めるときに考慮すべきことは？",["常に線形探索が最速","整列の費用と探索回数を比較する","整列せず二分探索すればよい"],1,"整列の準備費用を複数回の探索で補えるかを考えます。"],
 ["first_match","整列済み配列で、目標が先頭にあると分かっています。先頭からの線形探索は何回で発見できる？",["1回","配列の長さと同じ回数","必ず二分探索より多い"],0,"先頭で一致すれば線形探索は1回で終了します。"],
 ["descending","降順に整列済みの配列から探索します。二分探索を使うには？",["降順に合わせて左右の範囲更新を変更する","昇順とまったく同じ分岐を使う","降順では二分探索は不可能"],0,"降順の大小関係に合わせれば二分探索が可能です。"]
];
let applicationResult=null,reviewResult=null,reviewVisited=new Set();
function formQuestions(p,items,onSubmit){
 const form=el("form",undefined,p);
 items.forEach((q,i)=>{const fs=el("fieldset",undefined,form,"review-item");el("legend",(i+1)+". "+q[0],fs);q[1].forEach((v,j)=>{const l=el("label",undefined,fs,"assessment-option"),input=el("input",undefined,l);input.type="radio";input.name="extra-"+i;input.value=j;input.required=true;l.append(document.createTextNode(v));});});
 const submit=el("button","提出する",form);submit.type="submit";form.onsubmit=e=>{e.preventDefault();const selected=items.map((q,i)=>form.querySelector('input[name="extra-'+i+'"]:checked'));if(selected.some(x=>!x))return;onSubmit(selected.map(x=>Number(x.value)));};
}
function feedback(p,items,answers){
 const score=answers.filter((v,i)=>v===items[i][2]).length;el("h3",score+" / "+items.length+" 点",p);
 items.forEach((q,i)=>{const row=el("div",undefined,p,"review-item"),ok=answers[i]===q[2];el("strong",(i+1)+". "+q[0]+"："+(ok?"正解":"不正解"),row,ok?"good":"bad");el("p","回答："+q[1][answers[i]]+" ／ 正解："+q[1][q[2]],row);el("p",q[3],row);});return score;
}
function application(p){
 el("p","データの整列状態・探索回数・目的に応じて、適切な探索方法や判断を選びましょう。全5問です。",p);
 const area=el("div",undefined,p),items=applicationItems.map(q=>q.slice(1));
 function paint(){area.replaceChildren();if(applicationResult){feedback(area,items,applicationResult);btn(area,"もう一度取り組む",()=>{applicationResult=null;paint();});return;}
 formQuestions(area,items,a=>{applicationResult=a;record("application_complete","","",JSON.stringify({score:a.filter((v,i)=>v===items[i][2]).length,total:items.length,items:applicationItems.map((q,i)=>({id:q[0],selected:a[i],correct:q[3]}))}));paint();});}paint();
}
function missedGroups(){return assessments.post===null?[]:groups.map((g,i)=>({g,i})).filter(({i})=>assessmentAnswers.post[i]!==forms.post[i][2]);}
function reviewAssessment(p,navigate){
 el("p","学習後評価で誤答した分野だけを、まだ出題されていない別の問題で確認します。最初の学習後評価の得点は変更しません。",p);
 if(assessments.post===null){el("p","先に学習後評価を提出してください。",p);btn(p,"学習後評価へ",()=>navigate("post"));return;}
 const misses=missedGroups();if(!misses.length){el("p","学習後評価は全問正解です。再評価の対象はありません。",p,"good");btn(p,"学習結果へ",()=>navigate("results"));return;}
 const items=misses.map(({g,i})=>g.items.find((q,j)=>j>0&&q!==forms.post[i]));
 if(reviewResult){feedback(p,items,reviewResult.answers);el("p","初回の誤答 "+misses.length+" 問のうち、"+reviewResult.score+" 問に正解しました。",p);for(const page of [...new Set(misses.filter((x,i)=>reviewResult.answers[i]!==items[i][2]).map(x=>x.g.page))])btn(p,reviewNames[page]+"を再確認する",()=>navigate(page));btn(p,"学習結果へ",()=>navigate("results"));return;}
 const pages=[...new Set(misses.map(x=>x.g.page))];const pending=pages.filter(page=>!reviewVisited.has(page));
 if(pending.length&&!developmentMode){el("p","再評価の前に、以下の復習ページを確認してください。",p,"callout");for(const page of pending)btn(p,reviewNames[page]+"を復習する",()=>{record("review_recommended_page","","",JSON.stringify({page,source:"reassessment"}));navigate(page);});return;}
 formQuestions(p,items,a=>{if(reviewResult)return;const score=a.filter((v,i)=>v===items[i][2]).length;reviewResult={answers:a,score,total:items.length};record("review_assessment_complete","","",JSON.stringify({score,total:items.length,items:misses.map(({g},i)=>({objective:g.id,question:items[i][0],variant:g.items.indexOf(items[i]),selected:a[i],correct:items[i][2],isCorrect:a[i]===items[i][2]}))}));navigate("review");});
}
function markReview(page){if(assessments.post!==null&&missedGroups().some(x=>x.g.page===page)&&!reviewVisited.has(page)){reviewVisited.add(page);record("review_page_visited","","",page);}}

function explanation(p){el("h3","説明の自己評価",p);el("p","保存済みの自由記述を読み直し、以下の観点を自分で確認します。自動採点ではありません。",p);const saved=logs.filter(r=>r[6]==="explanation").at(-1);el("p",saved?saved[12]:"自由記述はまだ保存されていません。カード操作ページで記述してください。",p,"callout");const checks=["最初に確認する位置を書いた","一致しないときの処理を書いた","探索の終了条件を書いた","整列の必要性や理由を書いた"].map(t=>{const l=el("label",undefined,p,"assessment-option"),x=el("input",undefined,l);x.type="checkbox";l.append(document.createTextNode(t));return x;});const b=btn(p,"自己評価を保存",()=>{const answers=checks.map(x=>x.checked);record("explanation_review","","",JSON.stringify({answers,score:answers.filter(Boolean).length,total:4,explanation:saved[12]}));msg.textContent="自己評価を記録しました。";});b.disabled=!saved;const msg=el("p",undefined,p);}
function renderPage(name,p,onNext,navigate){if(name==="choice")application(p);if(name==="review")reviewAssessment(p,navigate);if(name==="race")race(p);if(name==="build")rulePage(p);if(name==="pre"||name==="post")assessment(p,name,onNext,navigate);}
function results(p,navigate){el("h3","発展学習の記録",p);for(const [key,label] of [["race_complete","同時比較の完了"],["build_check","手順構築の検証"],["explanation_review","説明の自己評価"]])el("p",label+"："+logs.filter(r=>r[6]===key).length+"回",p);el("p","学習前："+(assessments.pre===null?"未回答":assessments.pre+"/6")+"　学習後："+(assessments.post===null?"未回答":assessments.post+"/6")+(assessments.post!==null&&assessments.pre!==null?"　得点差："+(assessments.post-assessments.pre):""),p);if(applicationResult)el("p","探索方法の選択："+applicationResult.filter((v,i)=>v===applicationItems[i][3]).length+" / "+applicationItems.length+" 点",p);if(reviewResult)el("p","復習後評価："+reviewResult.score+" / "+reviewResult.total+" 点",p);recommendations(p,navigate);if(missedGroups().length)btn(p,"復習後評価へ",()=>navigate("review"));explanation(p);}
return {renderPage,stop:stopAdvanced,results,trace,markReview,hasPre:()=>assessments.pre!==null,hasPost:()=>assessments.post!==null};
})();
