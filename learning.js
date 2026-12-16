"use strict";
(() => {
const root=$("learning-page"), practice=$("practice-page");
let page="home", tutorialStep=0, tutorialDone=false, lessonDone=new Set(), quizIndex=0, answers=[], attempts=[], quizStarted=0;
const questions=[
["線形探索","線形探索では最初にどのカードを確認する？",["先頭","中央","最後"],0,"先頭から順に1枚ずつ確認する。"],
["線形探索","未整列のデータでも線形探索は使える？",["使えない","使える","偶数枚なら使える"],1,"順番に全要素を確認できるため、整列は不要。"],
["二分探索","標準的な二分探索に必要な条件は？",["枚数が偶数","値が正数","データが整列済み"],2,"大小関係から候補を除外するため、整列が必要。"],
["二分探索","昇順データの中央が25、目標が31。次の探索範囲は？",["中央より左","中央より右","全体"],1,"左側は25以下なので31は存在しない。中央自身も除外する。"],
["二分探索","昇順データの中央が40、目標が31。次の探索範囲は？",["中央より左","中央より右","中央のみ"],0,"右側は40以上なので候補から除外する。"],
["終了条件","二分探索で対象が存在しないと判断する条件は？",["最初の比較で不一致","比較が2回","探索範囲が空"],2,"候補がなくなったとき探索を終了する。"],
["効率","31枚のカードを線形探索する最悪時の比較回数は？",["5回","31回","15回"],1,"最後の要素が対象、または対象が存在しない場合は全31枚を確認する。"],
["効率","31枚の整列済みカードを二分探索する最悪時の比較回数は？",["5回","15回","31回"],0,"候補数は31→15→7→3→1と減少するため最大5回。"],
["応用","昇順の [3, 7, 12, 18, 25, 31, 42] から31を二分探索する。比較する値の順番は？",["3→7→12→18→25→31","18→31","18→25→31"],1,"最初は18。右側の3要素の中央が31。"],
["応用","対象が存在しない場合、7枚の線形探索に必要な比較回数は？",["0回","3回","7回"],2,"存在しないことを確認するには全要素を比較する。"]
];
const button=(label,fn,parent)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;parent.append(b);return b;};
function panel(title,html=""){root.replaceChildren();const s=document.createElement("section");s.className="panel";const h=document.createElement("h2");h.textContent=title;s.append(h);if(html){const body=document.createElement("div");body.innerHTML=html;s.append(body);}root.append(s);return s;}
function actions(s){const d=document.createElement("div");d.className="learning-actions";s.append(d);return d;}
function navigate(next){Advanced.stop();if(tourIndex>=0)closeTour();if(page==="practice"&&next!=="practice"){stop();render();}page=next;practice.hidden=next!=="practice";root.hidden=next==="practice";document.querySelectorAll("#navigation button").forEach(b=>{if(b.dataset.page===next)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});if(next==="home")home();if(next==="tutorial")tutorial();if(next==="lesson")lesson();if(next==="quiz")quiz();if(next==="results")results();if(["race","build","debug","assessment"].includes(next)){const titles={race:"探索アルゴリズムの同時比較",build:"アルゴリズム構築",debug:"誤り修正",assessment:"学習前後の理解度評価"};Advanced.renderPage(next,panel(titles[next]));}window.scrollTo(0,0);}
function home(){const s=panel("探索アルゴリズムを学ぼう","<p>カードを使って探索の仕組みを知り、操作で体験し、確認テストで理解を確かめましょう。</p>");const grid=document.createElement("div");grid.className="menu-grid";s.append(grid);for(const [n,t,d] of [["tutorial","STEP 1　使い方","カードや探索範囲の見方を実際に操作して確認"],["lesson","STEP 2　仕組みを知る","線形探索・二分探索の解説"],["practice","STEP 3　操作して学ぶ","自動実演・練習・手順テスト"],["race","STEP 4　違いを理解する","同時比較・効率の体験"],["build","STEP 5　手順を組み立てる","命令ブロックで探索を構築"],["debug","STEP 5　誤りを修正する","誤った探索手順を検証"],["quiz","STEP 6　確認テスト","知識・手順・効率を10問で確認"],["assessment","学習前後の評価","学習開始前と終了後に受験"],["results","学習結果","得点・操作記録・CSV出力"]]){const item=document.createElement("article");item.className="menu-item";const h=document.createElement("h3");h.textContent=t;const p=document.createElement("p");p.textContent=d;item.append(h,p);button("開く",()=>navigate(n),item);grid.append(item);}}
const tutorialData=[3,7,12,18,25,31,42];
function tutorial(){const s=panel("使い方チュートリアル");const descriptions=["目標値は31です。まず中央の4番カードをクリックしてください。","18は31より小さいため、左側を除外します。残った右側の中央、6番カードをクリックしてください。","31を発見しました！ 緑色は発見、薄い色は探索対象外です。2回の比較で終了しました。","続いて、実際のカード操作画面で設定・表示・ボタンの意味を一つずつ確認しましょう。"];
const p=document.createElement("p");p.className="callout";p.textContent="STEP "+(tutorialStep+1)+" / 4　"+descriptions[tutorialStep];s.append(p);
if(tutorialStep<3){const metric=document.createElement("p");metric.textContent="探す数字：31　比較回数："+Math.min(tutorialStep,2);s.append(metric);const cards=document.createElement("div");cards.className="tutorial-cards";s.append(cards);const status=document.createElement("p");status.setAttribute("role","status");tutorialData.forEach((v,i)=>{const opened=(tutorialStep>=1&&i===3)||(tutorialStep>=2&&i===5);const b=button(opened?String(v):"?",()=>{if(i===(tutorialStep===0?3:5)){tutorialStep++;tutorial();}else status.textContent="強調されたカードを選んでください。";},cards);b.setAttribute("aria-label",(i+1)+"番カード "+(opened?v:"未確認"));if(opened)b.classList.add("revealed");if(tutorialStep===2&&i===5)b.classList.add("correct");if(tutorialStep>=1&&i<3)b.classList.add("excluded");if(tutorialStep===0&&i===3||tutorialStep===1&&i===5)b.classList.add("tutorial-focus");b.disabled=opened||tutorialStep===2;});s.append(status);}
const a=actions(s);button("最初から",()=>{tutorialStep=0;tutorial();},a);if(tutorialStep===2)button("次へ",()=>{tutorialStep=3;tutorial();},a);if(tutorialStep===3)button("カード操作画面の説明へ",()=>startTour("tutorial"),a);}
function lesson(){const s=panel("探索アルゴリズムの解説",`<p>探索とは、データの中から目的の値を探す処理です。</p><h3>線形探索</h3><p>先頭から1つずつ確認し、一致すれば終了します。最後まで一致しなければ存在しません。整列は不要です。</p><div class="lesson-example"><span>3</span><span>7</span><span>12</span><span>18</span><span>25</span><span>31</span><span>42</span></div><p>31を探す場合：3 → 7 → 12 → 18 → 25 → 31（6回）</p><h3>二分探索</h3><p>昇順に整列したデータの中央を確認します。目標より小さければ右、大きければ左に範囲を絞ります。一致または範囲が空になったら終了します。</p><div class="lesson-example"><span>18</span><span>31</span></div><p>同じ問題では18 → 31（2回）。</p><table class="lesson-table"><thead><tr><th>項目</th><th>線形探索</th><th>二分探索</th></tr></thead><tbody><tr><td>整列</td><td>不要</td><td>必要</td></tr><tr><td>最悪時の計算量</td><td>O(n)</td><td>O(log n)</td></tr><tr><td>31枚の最大比較回数</td><td>31回</td><td>5回</td></tr></tbody></table>`);const a=actions(s);for(const [kind,label] of [["linear","線形探索を実演"],["binary","二分探索を実演"]])button(label,()=>{lessonDone.add(kind);record("lesson_demo","","",kind);$("algorithm").value=kind;$("mode").value="demo";reset();navigate("practice");},a);button("確認テストへ",()=>navigate("quiz"),a);}
function quiz(){const s=panel("確認テスト");if(answers.length===questions.length){const score=answers.filter((v,i)=>v===questions[i][3]).length;const p=document.createElement("p");p.textContent="結果："+score+" / "+questions.length+" 点";s.append(p);questions.forEach((q,i)=>{const d=document.createElement("div");d.className="review-item";const h=document.createElement("strong");h.className=answers[i]===q[3]?"good":"bad";h.textContent=(i+1)+". "+(answers[i]===q[3]?"正解":"不正解")+"　"+q[1];const p=document.createElement("p");p.textContent="あなたの回答："+q[2][answers[i]]+"／正解："+q[2][q[3]]+"。"+q[4];d.append(h,p);s.append(d);});const a=actions(s);button("再挑戦",()=>{answers=[];quizIndex=0;quizStarted=0;quiz();},a);button("学習結果へ",()=>navigate("results"),a);return;}
if(!quizStarted)quizStarted=performance.now();const q=questions[quizIndex];const p=document.createElement("p");p.textContent="第 "+(quizIndex+1)+" 問 / "+questions.length+"　"+q[0];s.append(p);const progress=document.createElement("div");progress.className="progress-track";const fill=document.createElement("span");fill.style.width=(100*quizIndex/questions.length)+"%";progress.append(fill);s.append(progress);const h=document.createElement("h3");h.textContent=q[1];s.append(h);const form=document.createElement("form");const opts=document.createElement("div");opts.className="quiz-options";q[2].forEach((v,i)=>{const l=document.createElement("label"),input=document.createElement("input");input.type="radio";input.name="answer";input.value=String(i);input.required=true;l.append(input,document.createTextNode(v));opts.append(l);});form.append(opts);const submit=document.createElement("button");submit.type="submit";submit.textContent=quizIndex===questions.length-1?"採点する":"次の問題";form.append(submit);form.onsubmit=e=>{e.preventDefault();const selected=form.querySelector("input:checked");if(!selected)return;const v=Number(selected.value);answers.push(v);record("quiz_answer",quizIndex+1,v+1,JSON.stringify({category:q[0],correct:v===q[3],elapsed_seconds:Math.round((performance.now()-quizStarted)/1000)}));quizIndex++;if(answers.length===questions.length){const score=answers.filter((v,i)=>v===questions[i][3]).length;attempts.push({score,answers:[...answers],seconds:Math.round((performance.now()-quizStarted)/1000)});record("quiz_complete","","",score+"/"+questions.length);}quiz();};s.append(form);}
function results(){const s=panel("学習結果");const last=attempts.at(-1);const entries=[["チュートリアル",tutorialDone?"完了":"未完了"],["解説からの実演選択",lessonDone.size+" / 2 種類"],["カード操作の終了回数",logs.filter(r=>r[6]==="success"||r[6]==="failure").length+" 回"],["自由記述の保存",logs.filter(r=>r[6]==="explanation").length+" 件"],["確認テスト受験",attempts.length+" 回"],["最新得点",last?last.score+" / "+questions.length+" 点":"未受験"],["最高得点",last?Math.max(...attempts.map(a=>a.score))+" / "+questions.length+" 点":"未受験"]];const table=document.createElement("table");table.className="lesson-table";entries.forEach(([k,v])=>{const tr=table.insertRow();tr.insertCell().textContent=k;tr.insertCell().textContent=v;});s.append(table);if(last){const h=document.createElement("h3");h.textContent="分野別正答数（最新の受験）";s.append(h);for(const kind of new Set(questions.map(q=>q[0]))){const ids=questions.map((q,i)=>q[0]===kind?i:-1).filter(i=>i>=0);const p=document.createElement("p");p.textContent=kind+"："+ids.filter(i=>last.answers[i]===questions[i][3]).length+" / "+ids.length;s.append(p);}}Advanced.results(s);const a=actions(s);button("CSVを保存",()=>$("export").click(),a);button("確認テストへ",()=>navigate("quiz"),a);const note=document.createElement("p");note.textContent="記録はこのページを開いている間のみ保持します。再読み込み・終了前にCSVを保存してください。";s.append(note);}

// The tour is read-only: it highlights the real controls without changing the exercise.
const tourItems=[
["#algorithm","アルゴリズム","線形探索は先頭から順番に確認し、二分探索は整列済みデータの中央から範囲を絞ります。切り替えると同じ問題を最初から始めます。ランダム配置から二分探索に切り替える場合は昇順に整列します。"],
["#mode","操作モード","練習：自分でカードを選び、誤操作への助言やヒントを利用します。\n自動実演：システムが正しい手順を実行します。\n手順テスト：範囲・ヒントを非表示にして操作を評価し、手順を誤ると終了します。\n\n切り替えると同じ問題を最初から始めます。"],
["#count","カード枚数","7・15・31枚から選べます。枚数を増やすと比較回数の違いを確認できます。変更すると新しい問題が生成されます。"],
["#arrangement","配置","昇順・降順・ランダムを選びます。線形探索はすべての配置に対応します。二分探索は整列が必要なのでランダムを選べません。配置を変更すると同じ値を並べ替えて最初から始めます。"],
["#new","新しい問題","カードの値と目標値を新しく生成します。目標値がカード内に存在しない問題も出題されます。"],
["#reset","同じ問題をやり直す","カードの値と目標値は維持したまま、カードを裏返し、比較回数・誤操作回数を0に戻します。別の方法を試したいときに便利です。"],
["#heading","現在の探索方法","選択中のアルゴリズム名と、その基本的な手順が表示されます。"],
["#target","探す数字","今回探す目標値です。カードをめくって、この数字と比較します。"],
["#comparisons","比較回数","カードを選択して比較を試みた回数です。この教材では手順を誤ったカード選択も含みます。"],
["#errors","誤操作","正しい手順と異なるカードを選んだ回数などを表示します。練習モードで早すぎる『見つからない』回答も加算されます。"],
["#range","探索範囲","現在、候補となっているカードの位置を表示します。手順テストでは表示されません。"],
["#cards","カードと位置番号","青い？は未確認、数字が見えるカードは確認済み、緑は目標値の発見です。薄くなった未確認カードは探索対象外です（手順テストを除く）。下の番号はカードの位置であり、値ではありません。練習・手順テストではカードをクリックします。"],
["#message","操作結果","直前の比較や誤操作、探索の終了などについてメッセージを表示します。"],
["#back","1ステップ戻る","自動実演で直前の状態に戻ります。自動再生中は停止し、再び進めることができます。"],
["#speed","再生速度","自動実演の再生間隔をゆっくり・標準・速いから選べます。"],
["#step","1ステップ進める","自動実演モードで正しい探索手順を1回ずつ進めます。"],
["#play","自動再生","自動実演モードで一定間隔で比較を続けます。探索が終了すると停止します。"],
["#stop","停止","自動再生中だけ使用でき、途中で再生を止めます。再開するには自動再生を押します。"],
["#hint","ヒント","練習モードで、次に選ぶべきカードや探索終了の判断を確認できます。手順テストでは使えません。"],
["#absent","見つからないと回答","練習・手順テストで、探索範囲が空になり目標値が存在しないと判断したときに押します。途中で押すと誤りになります。"],
["#history","操作履歴","比較結果や助言などが時系列に表示されます。操作の流れを振り返るための欄です。"],
["#compare","比較結果を表示","探索が終了した後、同じデータと目標値を正しい手順で探索した場合の線形探索・二分探索の比較回数を表示します。自分の誤操作を含む回数とは異なります。ランダム配置では二分探索ができないため、このボタンは無効です。"],
["#explanation","自分の言葉で説明しよう","どの順番で探索し、どの条件で探索を終了するかを自分の言葉で記述する欄です。"],
["#save","説明を記録","入力した説明を学習記録に追加します。自動採点は行いません。"],
["#export","学習記録をCSV出力","カード操作や確認テスト、自由記述の記録をCSVファイルとして保存します。ページを再読み込みする前や閉じる前に保存してください。"]
];
let tourIndex=-1,tourFocus=null,tourControls=null,tourReturn="practice";
const tourBox=document.createElement("aside");
tourBox.id="practice-tour";tourBox.hidden=true;tourBox.setAttribute("aria-label","カード操作画面の説明");
const tourHeader=document.createElement("h2"),tourText=document.createElement("p"),tourProgress=document.createElement("p"),tourActions=document.createElement("div");
tourText.setAttribute("aria-live","polite");tourText.style.whiteSpace="pre-line";tourActions.className="learning-actions";
tourBox.append(tourProgress,tourHeader,tourText,tourActions);document.body.append(tourBox);
const prevTour=button("前へ",()=>showTour(tourIndex-1),tourActions);
const nextTour=button("次へ",()=>{if(tourIndex===tourItems.length-1){const from=tourReturn;closeTour();record("practice_tour_complete");if(from==="tutorial"){tutorialDone=true;record("tutorial_complete");navigate("lesson");}}else showTour(tourIndex+1);},tourActions);
button("説明を終了",()=>{const from=tourReturn;closeTour();if(from==="tutorial")navigate("tutorial");},tourActions);
function clearTourFocus(){if(tourFocus){tourFocus.classList.remove("practice-tour-focus");tourFocus=null;}}
function closeTour(){clearTourFocus();tourIndex=-1;tourBox.hidden=true;document.body.classList.remove("practice-tour-active");practice.inert=false;document.getElementById("navigation").inert=false;if(tourControls){tourControls.focus({preventScroll:true});tourControls=null;}}
function showTour(i){clearTourFocus();tourIndex=i;const [selector,title,description]=tourItems[i];const element=document.querySelector(selector);
tourFocus=selector==="#history"?element.closest("section").querySelector("#history"):element;
tourFocus.classList.add("practice-tour-focus");tourHeader.textContent=title;tourText.textContent=description;tourProgress.textContent="カード操作画面の説明 "+(i+1)+" / "+tourItems.length;
prevTour.disabled=i===0;nextTour.textContent=i===tourItems.length-1?"完了":"次へ";tourFocus.scrollIntoView({block:"center",behavior:"auto"});nextTour.focus({preventScroll:true});}
function startTour(from="practice"){navigate("practice");stop();render();tourReturn=from;tourControls=document.activeElement instanceof HTMLElement?document.activeElement:null;tourBox.hidden=false;document.body.classList.add("practice-tour-active");practice.inert=true;document.getElementById("navigation").inert=true;showTour(0);}
document.addEventListener("keydown",e=>{if(tourIndex>=0&&e.key==="Escape"){e.preventDefault();const from=tourReturn;closeTour();if(from==="tutorial")navigate("tutorial");}});
const guideBar=document.createElement("section");guideBar.className="panel practice-guide";
const guideTitle=document.createElement("h2");guideTitle.textContent="カード操作の使い方";
const guideText=document.createElement("p");guideText.textContent="画面の各項目を順番に確認できます。説明中は操作を一時停止し、現在の問題を変更しません。";
guideBar.append(guideTitle,guideText);button("画面の説明を開始",()=>startTour(),guideBar);practice.prepend(guideBar);

document.querySelectorAll("#navigation button").forEach(b=>b.onclick=()=>navigate(b.dataset.page));navigate("home");
})();
