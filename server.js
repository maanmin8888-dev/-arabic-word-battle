
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const PORT = process.env.PORT || 3000;
const wordbooks = JSON.parse(fs.readFileSync(path.join(__dirname, "wordbooks.json"), "utf8"));
const rooms = new Map();

app.use(express.json({ limit: "2mb" }));
const INDEX_HTML = "<!doctype html>\n<html lang=\"zh-CN\">\n<head>\n  <meta charset=\"utf-8\" />\n  <meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\" />\n  <meta name=\"theme-color\" content=\"#0d5c8f\" />\n  <title>中阿单词擂台</title>\n  <link rel=\"stylesheet\" href=\"/styles.css\" />\n</head>\n<body>\n<div id=\"app\">\n  <header class=\"topbar\">\n    <div>\n      <div class=\"eyebrow\">ARABIC WORD BATTLE</div>\n      <h1>中阿单词擂台</h1>\n    </div>\n    <div class=\"online\"><span></span><b id=\"onlineText\">好友实时对战</b></div>\n  </header>\n\n  <main>\n    <section id=\"homeView\" class=\"view active\">\n      <div class=\"hero card\">\n        <div class=\"hero-copy\">\n          <p class=\"kicker\">单词比试</p>\n          <h2>10分钟，看看谁认识的阿拉伯语更多</h2>\n          <p>支持阿→中、中→阿、混合出题。答对得分，答错扣分，速度越快奖励越高。</p>\n        </div>\n\n        <label>你的昵称\n          <input id=\"nameInput\" maxlength=\"20\" placeholder=\"例如：赵坤雨\" />\n        </label>\n\n        <label>选择词书\n          <select id=\"bookSelect\"></select>\n        </label>\n\n        <div class=\"mode-grid\">\n          <button class=\"mode active\" data-mode=\"time\">\n            <b>10分钟赛</b><span>限时尽量多答</span>\n          </button>\n          <button class=\"mode\" data-mode=\"count\">\n            <b>50词赛</b><span>先完成50词</span>\n          </button>\n        </div>\n\n        <label>出题方向\n          <select id=\"directionSelect\">\n            <option value=\"mixed\">中阿混合</option>\n            <option value=\"ar-zh\">阿拉伯语 → 中文</option>\n            <option value=\"zh-ar\">中文 → 阿拉伯语</option>\n          </select>\n        </label>\n\n        <button id=\"createBtn\" class=\"primary\">创建比赛房间</button>\n      </div>\n\n      <div class=\"join card\">\n        <h3>加入朋友的房间</h3>\n        <p>输入6位房间号，或者直接点朋友发给你的邀请链接。</p>\n        <div class=\"join-row\">\n          <input id=\"roomInput\" maxlength=\"6\" placeholder=\"房间号\" autocapitalize=\"characters\" />\n          <button id=\"joinBtn\">加入</button>\n        </div>\n      </div>\n\n      <div class=\"tips\">\n        <div><b>🔊</b><span>阿拉伯语发音</span></div>\n        <div><b>⚡</b><span>实时比分</span></div>\n        <div><b>↻</b><span>赛后错词</span></div>\n      </div>\n    </section>\n\n    <section id=\"roomView\" class=\"view\">\n      <div class=\"card room-card\">\n        <div class=\"room-code-line\"><span>房间号</span><b id=\"roomCode\">------</b></div>\n        <h2 id=\"roomTitle\">等待朋友加入</h2>\n        <p id=\"roomMeta\"></p>\n        <button id=\"shareBtn\" class=\"primary\">复制邀请链接</button>\n        <div id=\"players\" class=\"players\"></div>\n        <button id=\"startBtn\" class=\"primary hidden\">开始比赛</button>\n        <button id=\"leaveBtn\" class=\"ghost\">退出房间</button>\n      </div>\n    </section>\n\n    <section id=\"gameView\" class=\"view\">\n      <div class=\"game-head\">\n        <div><span>剩余</span><b id=\"timer\">--:--</b></div>\n        <div><span>你的分数</span><b id=\"myScore\">0</b></div>\n        <div><span>进度</span><b id=\"progress\">0</b></div>\n      </div>\n\n      <div class=\"score-strip\" id=\"scoreStrip\"></div>\n\n      <div class=\"question-card card\">\n        <div class=\"question-top\">\n          <span id=\"questionIndex\">第 1 题</span>\n          <button id=\"speakBtn\" class=\"speaker\" aria-label=\"发音\">🔊 发音</button>\n        </div>\n        <div id=\"prompt\" class=\"prompt rtl-auto\">...</div>\n        <div id=\"options\" class=\"options\"></div>\n        <div id=\"feedback\" class=\"feedback\"></div>\n      </div>\n    </section>\n\n    <section id=\"resultView\" class=\"view\">\n      <div class=\"card result-card\">\n        <div class=\"trophy\">🏆</div>\n        <h2>比赛结束</h2>\n        <div id=\"resultBoard\"></div>\n        <button id=\"reviewBtn\" class=\"primary hidden\">复习我的错词</button>\n        <button id=\"againBtn\">再开一局</button>\n      </div>\n    </section>\n\n    <section id=\"reviewView\" class=\"view\">\n      <div class=\"card\">\n        <h2>本局错词</h2>\n        <div id=\"wrongList\"></div>\n        <button id=\"backResultBtn\">返回成绩</button>\n      </div>\n    </section>\n  </main>\n\n  <footer>中阿单词擂台 · 手机网页实时对战</footer>\n</div>\n\n<script src=\"/socket.io/socket.io.js\"></script>\n<script src=\"/app.js\"></script>\n</body>\n</html>";
const STYLES_CSS = "\n:root{\n  --bg:#f3f7fb; --card:#fff; --ink:#12202c; --muted:#71808d;\n  --blue:#0d5c8f; --blue2:#1679b8; --line:#dce6ee; --green:#0f9d6a;\n  --red:#d94b4b; --shadow:0 14px 35px rgba(16,42,67,.10);\n}\n*{box-sizing:border-box}\nbody{margin:0;font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",\"PingFang SC\",\"Noto Sans SC\",\"Noto Sans Arabic\",Arial,sans-serif;background:var(--bg);color:var(--ink)}\nbutton,input,select{font:inherit}\nbutton{cursor:pointer}\n#app{max-width:680px;margin:0 auto;min-height:100vh;padding-bottom:30px}\n.topbar{padding:28px 22px 18px;display:flex;justify-content:space-between;align-items:end}\n.eyebrow{font-size:11px;letter-spacing:1.8px;color:var(--blue);font-weight:800}\nh1{font-size:34px;margin:4px 0 0}\n.online{font-size:13px;color:var(--muted);display:flex;gap:7px;align-items:center;padding-bottom:6px}\n.online span{width:9px;height:9px;border-radius:50%;background:#19a66a}\nmain{padding:0 16px}\n.view{display:none}.view.active{display:block}\n.card{background:var(--card);border:1px solid rgba(160,178,192,.28);border-radius:24px;padding:22px;box-shadow:var(--shadow)}\n.hero{padding:26px}\n.kicker{font-weight:800;font-size:17px;margin:0 0 8px;color:var(--blue)}\n.hero h2{font-size:27px;line-height:1.25;margin:0 0 10px}\n.hero-copy>p:last-child,.join p,.room-card p{color:var(--muted);line-height:1.6}\nlabel{display:block;font-size:13px;font-weight:700;margin:18px 0 8px;color:#475664}\ninput,select{width:100%;padding:14px 14px;border:1px solid var(--line);border-radius:14px;background:#fbfdff;color:var(--ink);outline:none}\ninput:focus,select:focus{border-color:#77acd0;box-shadow:0 0 0 3px rgba(22,121,184,.09)}\n.mode-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}\n.mode{border:1px solid var(--line);background:#fff;border-radius:16px;padding:15px;text-align:left}\n.mode b,.mode span{display:block}.mode span{font-size:12px;color:var(--muted);margin-top:3px}\n.mode.active{border-color:var(--blue);background:#edf7fd}.mode.active b{color:var(--blue)}\nbutton{border:1px solid var(--line);background:#fff;border-radius:14px;padding:13px 16px;color:var(--ink);font-weight:750}\n.primary{width:100%;background:linear-gradient(135deg,var(--blue),var(--blue2));color:white;border:none;margin-top:18px;padding:15px}\n.ghost{width:100%;margin-top:10px;background:#fff}\n.join{margin-top:16px}.join h3{margin:0}.join-row{display:grid;grid-template-columns:1fr 90px;gap:10px}\n.tips{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0}\n.tips div{background:white;border-radius:18px;padding:15px 8px;text-align:center;border:1px solid var(--line)}\n.tips b,.tips span{display:block}.tips span{font-size:12px;color:var(--muted);margin-top:6px}\n.room-card{text-align:center}\n.room-code-line{display:flex;align-items:center;justify-content:center;gap:14px;color:var(--muted)}\n.room-code-line b{font-size:30px;letter-spacing:5px;color:var(--blue)}\n.players{margin:20px 0;display:grid;gap:10px}\n.player{display:flex;justify-content:space-between;padding:13px 15px;background:#f6fafc;border-radius:14px;text-align:left}\n.player span:last-child{color:var(--green);font-weight:800}\n.hidden{display:none!important}\n.game-head{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}\n.game-head div{background:#fff;border:1px solid var(--line);border-radius:16px;padding:12px;text-align:center}\n.game-head span,.game-head b{display:block}.game-head span{font-size:11px;color:var(--muted)}.game-head b{font-size:20px;margin-top:3px}\n.score-strip{display:flex;gap:8px;overflow-x:auto;margin-bottom:10px;padding-bottom:2px}\n.chip{white-space:nowrap;background:#eaf4fb;color:#31556e;border-radius:99px;padding:7px 11px;font-size:12px;font-weight:700}\n.question-card{min-height:480px}\n.question-top{display:flex;justify-content:space-between;align-items:center;color:var(--muted)}\n.speaker{padding:9px 12px;border-radius:12px;color:var(--blue)}\n.prompt{font-size:48px;font-weight:850;text-align:center;padding:38px 8px 30px;line-height:1.25}\n.prompt.arabic{direction:rtl;font-size:54px}\n.options{display:grid;gap:11px}\n.option{width:100%;padding:16px;text-align:center;font-size:18px}\n.option.arabic{direction:rtl;font-size:22px}\n.option.correct{background:#e5f7ef;border-color:#66c59f;color:#087a50}\n.option.wrong{background:#fdecec;border-color:#e59a9a;color:#b83333}\n.feedback{min-height:30px;text-align:center;font-weight:800;margin-top:12px}\n.feedback.good{color:var(--green)}.feedback.bad{color:var(--red)}\n.result-card{text-align:center}.trophy{font-size:54px}.result-card h2{margin-top:5px}\n.result-row{display:grid;grid-template-columns:28px 1fr 75px 70px;gap:8px;align-items:center;padding:13px 6px;border-bottom:1px solid var(--line);text-align:left}\n.result-row b{text-align:right}.result-row small{color:var(--muted)}\n.wrong-item{padding:14px 0;border-bottom:1px solid var(--line)}\n.wrong-item .a{font-size:22px;font-weight:800;direction:auto}.wrong-item .b{color:var(--green);margin-top:4px}.wrong-item .c{color:var(--red);font-size:13px;margin-top:3px}\nfooter{text-align:center;color:#9aa7b2;font-size:12px;padding:20px}\n@media(max-width:430px){\n  .topbar{padding-left:18px;padding-right:18px} h1{font-size:29px}.online b{display:none}\n  .hero h2{font-size:24px}.card{border-radius:20px}.prompt{font-size:42px}\n}\n";
const APP_JS = "\nconst socket = io();\nlet state = {\n  room:null, mode:\"time\", current:null, wrong:[], lastResult:null, timerHandle:null\n};\nconst $ = s => document.querySelector(s);\nconst $$ = s => [...document.querySelectorAll(s)];\n\nfunction show(id){\n  $$(\".view\").forEach(v=>v.classList.remove(\"active\"));\n  $(id).classList.add(\"active\");\n}\nfunction toast(msg){\n  const old = document.querySelector(\".toast\"); if(old) old.remove();\n  const el=document.createElement(\"div\"); el.className=\"toast\"; el.textContent=msg;\n  Object.assign(el.style,{position:\"fixed\",left:\"50%\",bottom:\"26px\",transform:\"translateX(-50%)\",\n    background:\"#12202c\",color:\"white\",padding:\"11px 16px\",borderRadius:\"12px\",zIndex:99,\n    boxShadow:\"0 8px 30px rgba(0,0,0,.2)\",fontSize:\"14px\"});\n  document.body.appendChild(el); setTimeout(()=>el.remove(),1800);\n}\nfunction myName(){\n  const n=$(\"#nameInput\").value.trim() || localStorage.getItem(\"awb_name\") || \"玩家\";\n  localStorage.setItem(\"awb_name\",n); return n;\n}\nfunction queryRoom(){\n  const u=new URL(location.href); return (u.searchParams.get(\"room\")||\"\").toUpperCase();\n}\n\nfetch(\"/api/wordbooks\").then(r=>r.json()).then(data=>{\n  $(\"#bookSelect\").innerHTML=data.books.map(b=>`<option value=\"${b.id}\">${b.name}</option>`).join(\"\");\n});\n$(\"#nameInput\").value=localStorage.getItem(\"awb_name\")||\"\";\n\n$$(\".mode\").forEach(btn=>btn.onclick=()=>{\n  $$(\".mode\").forEach(x=>x.classList.remove(\"active\")); btn.classList.add(\"active\");\n  state.mode=btn.dataset.mode;\n});\n\n$(\"#createBtn\").onclick=()=>{\n  socket.emit(\"create-room\",{\n    name:myName(), bookId:$(\"#bookSelect\").value, mode:state.mode,\n    minutes:10,count:50,direction:$(\"#directionSelect\").value\n  },res=>{\n    if(!res.ok) return toast(res.error);\n    state.room=res.room; history.replaceState(null,\"\",`?room=${res.code}`);\n    renderRoom(); show(\"#roomView\");\n  });\n};\n\nfunction join(code){\n  if(!code) return toast(\"请输入房间号\");\n  socket.emit(\"join-room\",{code,name:myName()},res=>{\n    if(!res.ok) return toast(res.error);\n    state.room=res.room; history.replaceState(null,\"\",`?room=${res.code}`);\n    renderRoom(); show(\"#roomView\");\n  });\n}\n$(\"#joinBtn\").onclick=()=>join($(\"#roomInput\").value.trim().toUpperCase());\n$(\"#roomInput\").addEventListener(\"keyup\",e=>{if(e.key===\"Enter\") $(\"#joinBtn\").click()});\n\nfunction renderRoom(){\n  if(!state.room) return;\n  $(\"#roomCode\").textContent=state.room.code;\n  const s=state.room.settings;\n  $(\"#roomMeta\").textContent = s.mode===\"time\" ? `${s.minutes}分钟限时赛` : `${s.count}词竞速赛`;\n  $(\"#players\").innerHTML=state.room.players.map(p=>\n    `<div class=\"player\"><b>${escapeHtml(p.name)}${p.id===state.room.hostId?\"（房主）\":\"\"}</b><span>已准备</span></div>`\n  ).join(\"\");\n  const me=state.room.players.find(p=>p.id===socket.id);\n  const isHost=state.room.hostId===socket.id;\n  $(\"#startBtn\").classList.toggle(\"hidden\",!isHost);\n  $(\"#startBtn\").disabled=state.room.players.length<2;\n  $(\"#roomTitle\").textContent=state.room.players.length<2?\"等待朋友加入\":`${state.room.players.length}人已进入房间`;\n}\n$(\"#shareBtn\").onclick=async()=>{\n  const url=`${location.origin}${location.pathname}?room=${state.room.code}`;\n  const text=`来和我比赛中阿单词：${url}`;\n  if(navigator.share){\n    try{ await navigator.share({title:\"中阿单词擂台\",text,url}); return; }catch(e){}\n  }\n  try{ await navigator.clipboard.writeText(url); toast(\"邀请链接已复制，直接发微信\"); }\n  catch(e){ prompt(\"复制这个链接发给朋友：\",url); }\n};\n$(\"#startBtn\").onclick=()=>{\n  socket.emit(\"start-game\",{code:state.room.code},res=>{if(res&&!res.ok) toast(res.error)});\n};\n$(\"#leaveBtn\").onclick=()=>{\n  if(state.room) socket.emit(\"leave-room\",{code:state.room.code});\n  state.room=null; history.replaceState(null,\"\",location.pathname); show(\"#homeView\");\n};\n\nsocket.on(\"room-update\",room=>{\n  if(!state.room || room.code===state.room.code){ state.room=room; if(room.status===\"waiting\") renderRoom(); }\n});\nsocket.on(\"game-started\",({endsAt,settings})=>{\n  state.wrong=[]; state.current=null;\n  if(state.room) state.room.settings=settings;\n  $(\"#myScore\").textContent=\"0\"; $(\"#progress\").textContent=\"0\";\n  show(\"#gameView\"); startTimer(endsAt,settings);\n});\nsocket.on(\"question\",q=>{\n  state.current=q;\n  $(\"#questionIndex\").textContent=q.total?`第 ${q.index} / ${q.total} 题`:`第 ${q.index} 题`;\n  $(\"#progress\").textContent=q.total?`${q.index-1}/${q.total}`:`${q.index-1}`;\n  $(\"#prompt\").textContent=q.prompt;\n  $(\"#prompt\").classList.toggle(\"arabic\",q.direction===\"ar-zh\");\n  $(\"#feedback\").textContent=\"\"; $(\"#feedback\").className=\"feedback\";\n  $(\"#options\").innerHTML=q.options.map(o=>\n    `<button class=\"option ${q.direction===\"zh-ar\"?\"arabic\":\"\"}\" data-value=\"${encodeURIComponent(o)}\">${escapeHtml(o)}</button>`\n  ).join(\"\");\n  $$(\".option\").forEach(b=>b.onclick=()=>submitAnswer(decodeURIComponent(b.dataset.value),b));\n});\nfunction submitAnswer(answer,btn){\n  if(!state.current) return;\n  const q=state.current; state.current=null;\n  $$(\".option\").forEach(b=>b.disabled=true);\n  socket.emit(\"answer\",{code:state.room.code,questionId:q.id,answer},res=>{\n    if(!res) return;\n    if(!res.correct){\n      state.wrong.push({prompt:q.prompt,answer:q.answer,yourAnswer:answer,speak:q.speak,direction:q.direction});\n    }\n    btn.classList.add(res.correct?\"correct\":\"wrong\");\n  });\n}\nsocket.on(\"answer-result\",r=>{\n  $(\"#myScore\").textContent=r.score;\n  const f=$(\"#feedback\"); f.textContent=r.correct?\"回答正确 + 分\":\"正确答案：\"+r.correctAnswer;\n  f.className=\"feedback \"+(r.correct?\"good\":\"bad\");\n});\nsocket.on(\"score-update\",players=>{\n  if(!state.room) return;\n  state.room.players=players;\n  $(\"#scoreStrip\").innerHTML=players.map(p=>`<div class=\"chip\">${escapeHtml(p.name)} · ${p.score}分</div>`).join(\"\");\n  const me=players.find(p=>p.id===socket.id); if(me){$(\"#myScore\").textContent=me.score;$(\"#progress\").textContent=me.answered;}\n});\nsocket.on(\"player-finished\",()=>{ $(\"#feedback\").textContent=\"你已完成，等待其他玩家…\"; $(\"#options\").innerHTML=\"\"; });\nsocket.on(\"game-finished\",data=>{\n  clearInterval(state.timerHandle); state.lastResult=data.result;\n  renderResults(data.result); show(\"#resultView\");\n});\n\nfunction startTimer(endsAt,settings){\n  clearInterval(state.timerHandle);\n  if(settings.mode===\"count\"){ $(\"#timer\").textContent=\"竞速\"; return; }\n  const tick=()=>{\n    const ms=Math.max(0,endsAt-Date.now()), sec=Math.floor(ms/1000);\n    $(\"#timer\").textContent=`${String(Math.floor(sec/60)).padStart(2,\"0\")}:${String(sec%60).padStart(2,\"0\")}`;\n  };\n  tick(); state.timerHandle=setInterval(tick,250);\n}\nfunction renderResults(rows){\n  $(\"#resultBoard\").innerHTML=rows.map((r,i)=>\n    `<div class=\"result-row\"><b>${i+1}</b><span>${escapeHtml(r.name)}<br><small>${r.correct}/${r.answered}正确 · ${r.accuracy}%</small></span><b>${r.score}分</b><small>${i===0?\"胜出\":\"\"}</small></div>`\n  ).join(\"\");\n  const me=rows.find(r=>r.id===socket.id);\n  state.wrong=me?.wrong||state.wrong;\n  $(\"#reviewBtn\").classList.toggle(\"hidden\",!state.wrong.length);\n}\n$(\"#reviewBtn\").onclick=()=>{\n  $(\"#wrongList\").innerHTML=state.wrong.map(w=>\n    `<div class=\"wrong-item\"><div class=\"a\">${escapeHtml(w.prompt)}</div><div class=\"b\">正确：${escapeHtml(w.answer)}</div><div class=\"c\">你的答案：${escapeHtml(w.yourAnswer||\"未作答\")}</div><button class=\"sayWrong\" data-text=\"${encodeURIComponent(w.speak)}\">🔊 发音</button></div>`\n  ).join(\"\");\n  show(\"#reviewView\");\n  $$(\".sayWrong\").forEach(b=>b.onclick=()=>speak(decodeURIComponent(b.dataset.text)));\n};\n$(\"#backResultBtn\").onclick=()=>show(\"#resultView\");\n$(\"#againBtn\").onclick=()=>{\n  state.room=null; history.replaceState(null,\"\",location.pathname); show(\"#homeView\");\n};\n\n$(\"#speakBtn\").onclick=()=>{ if(state.current) speak(state.current.speak); };\nfunction speak(text){\n  if(!(\"speechSynthesis\" in window)) return toast(\"当前浏览器不支持语音播放\");\n  speechSynthesis.cancel();\n  const u=new SpeechSynthesisUtterance(text); u.lang=\"ar-EG\"; u.rate=.82;\n  speechSynthesis.speak(u);\n}\nfunction escapeHtml(s=\"\"){return String(s).replace(/[&<>\"']/g,m=>({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\"}[m]))}\n\nsocket.on(\"connect\",()=>{\n  $(\"#onlineText\").textContent=\"好友实时对战\";\n  const room=queryRoom();\n  if(room && !state.room){ $(\"#roomInput\").value=room; }\n});\nsocket.on(\"disconnect\",()=>{$(\"#onlineText\").textContent=\"正在重连…\"});\n\nwindow.addEventListener(\"load\",()=>{\n  const room=queryRoom();\n  if(room){ $(\"#roomInput\").value=room; setTimeout(()=>toast(\"已识别邀请房间，输入昵称后点“加入”\"),500); }\n});\n";

app.get("/", (req,res) => res.type("html").send(INDEX_HTML));
app.get("/styles.css", (req,res) => res.type("css").send(STYLES_CSS));
app.get("/app.js", (req,res) => res.type("javascript").send(APP_JS));
app.get("/api/wordbooks", (req,res) => res.json(wordbooks));
app.get("/health", (req,res) => res.json({ok:true}));

function code() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i=0;i<6;i++) s += chars[Math.floor(Math.random()*chars.length)];
  return rooms.has(s) ? code() : s;
}

function findBook(id) {
  return wordbooks.books.find(b => b.id === id) || wordbooks.books[0];
}

function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    settings: room.settings,
    status: room.status,
    players: [...room.players.values()].map(p => ({
      id:p.id, name:p.name, ready:p.ready, score:p.score,
      answered:p.answered, correct:p.correct, finished:p.finished
    }))
  };
}

function makeQuestion(book, usedIds, directionMode="mixed") {
  let pool = book.words.filter(w => !usedIds.has(w.id));
  if (!pool.length) {
    usedIds.clear();
    pool = book.words.slice();
  }
  const target = pool[Math.floor(Math.random()*pool.length)];
  usedIds.add(target.id);
  const direction = directionMode === "mixed"
    ? (Math.random() < .5 ? "ar-zh" : "zh-ar")
    : directionMode;
  const distractors = book.words.filter(w => w.id !== target.id)
    .sort(() => Math.random() - .5).slice(0,3);
  const options = [target, ...distractors].sort(() => Math.random() - .5);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2,9)}`,
    wordId: target.id,
    direction,
    prompt: direction === "ar-zh" ? target.ar : target.zh,
    answer: direction === "ar-zh" ? target.zh : target.ar,
    speak: target.ar,
    options: options.map(w => direction === "ar-zh" ? w.zh : w.ar)
  };
}

function nextFor(room, player) {
  const book = findBook(room.settings.bookId);
  const q = makeQuestion(book, player.used, room.settings.direction);
  player.current = q;
  player.questionStartedAt = Date.now();
  io.to(player.id).emit("question", {
    ...q,
    index: player.answered + 1,
    total: room.settings.mode === "count" ? room.settings.count : null,
    endsAt: room.endsAt || null
  });
}

function finishPlayer(room, player) {
  if (player.finished) return;
  player.finished = true;
  io.to(player.id).emit("player-finished");
  if ([...room.players.values()].every(p => p.finished)) finishRoom(room);
}

function finishRoom(room) {
  if (room.status === "finished") return;
  room.status = "finished";
  if (room.timer) clearTimeout(room.timer);
  const result = [...room.players.values()]
    .map(p => ({
      id:p.id, name:p.name, score:p.score, answered:p.answered,
      correct:p.correct, wrong:p.wrong.slice(), accuracy:p.answered ? Math.round(p.correct/p.answered*1000)/10 : 0
    }))
    .sort((a,b) => b.score-a.score || b.correct-a.correct || a.answered-b.answered);
  io.to(room.code).emit("game-finished", {result});
  io.to(room.code).emit("room-update", publicRoom(room));
}

io.on("connection", socket => {
  socket.on("create-room", (payload, ack) => {
    const roomCode = code();
    const settings = {
      bookId: payload.bookId || "basic-ar-zh",
      mode: payload.mode === "count" ? "count" : "time",
      minutes: Math.max(1, Math.min(60, Number(payload.minutes)||10)),
      count: Math.max(5, Math.min(500, Number(payload.count)||50)),
      direction: ["mixed","ar-zh","zh-ar"].includes(payload.direction) ? payload.direction : "mixed"
    };
    const room = {
      code:roomCode, hostId:socket.id, status:"waiting", settings,
      players:new Map(), endsAt:null, timer:null
    };
    room.players.set(socket.id, {
      id:socket.id, name:(payload.name||"玩家1").slice(0,20), ready:true,
      score:0, answered:0, correct:0, wrong:[], used:new Set(),
      current:null, questionStartedAt:null, finished:false
    });
    rooms.set(roomCode, room);
    socket.join(roomCode);
    ack && ack({ok:true, code:roomCode, room:publicRoom(room)});
    io.to(roomCode).emit("room-update", publicRoom(room));
  });

  socket.on("join-room", (payload, ack) => {
    const roomCode = String(payload.code||"").toUpperCase().trim();
    const room = rooms.get(roomCode);
    if (!room) return ack && ack({ok:false,error:"房间不存在或已经关闭"});
    if (room.status !== "waiting") return ack && ack({ok:false,error:"比赛已经开始"});
    if (room.players.size >= 8) return ack && ack({ok:false,error:"房间已满"});
    room.players.set(socket.id, {
      id:socket.id, name:(payload.name||"玩家").slice(0,20), ready:true,
      score:0, answered:0, correct:0, wrong:[], used:new Set(),
      current:null, questionStartedAt:null, finished:false
    });
    socket.join(roomCode);
    ack && ack({ok:true, code:roomCode, room:publicRoom(room)});
    io.to(roomCode).emit("room-update", publicRoom(room));
  });

  socket.on("start-game", ({code:roomCode}, ack) => {
    const room = rooms.get(String(roomCode||"").toUpperCase());
    if (!room) return ack && ack({ok:false,error:"房间不存在"});
    if (room.hostId !== socket.id) return ack && ack({ok:false,error:"只有房主可以开始"});
    if (room.players.size < 2) return ack && ack({ok:false,error:"至少需要2名玩家"});
    room.status = "playing";
    const now = Date.now();
    if (room.settings.mode === "time") {
      room.endsAt = now + room.settings.minutes*60*1000;
      room.timer = setTimeout(() => finishRoom(room), room.settings.minutes*60*1000 + 500);
    }
    io.to(room.code).emit("game-started", {endsAt:room.endsAt, settings:room.settings});
    for (const p of room.players.values()) nextFor(room,p);
    io.to(room.code).emit("room-update", publicRoom(room));
    ack && ack({ok:true});
  });

  socket.on("answer", ({code:roomCode, questionId, answer}, ack) => {
    const room = rooms.get(String(roomCode||"").toUpperCase());
    if (!room || room.status !== "playing") return;
    const p = room.players.get(socket.id);
    if (!p || p.finished || !p.current || p.current.id !== questionId) return;
    const elapsed = Math.max(0, Date.now() - p.questionStartedAt);
    const correct = answer === p.current.answer;
    p.answered++;
    if (correct) {
      p.correct++;
      const speedBonus = Math.max(0, 60 - Math.floor(elapsed/250));
      p.score += 100 + speedBonus;
    } else {
      p.score = Math.max(0, p.score - 30);
      p.wrong.push({
        prompt:p.current.prompt, answer:p.current.answer,
        yourAnswer:answer, speak:p.current.speak, direction:p.current.direction
      });
      if (p.wrong.length > 100) p.wrong.shift();
    }
    io.to(p.id).emit("answer-result", {correct, correctAnswer:p.current.answer, score:p.score});
    io.to(room.code).emit("score-update", publicRoom(room).players);

    if (room.settings.mode === "count" && p.answered >= room.settings.count) {
      finishPlayer(room,p);
    } else if (room.status === "playing") {
      setTimeout(() => { if(room.status==="playing" && !p.finished) nextFor(room,p); }, 350);
    }
    ack && ack({ok:true, correct});
  });

  socket.on("leave-room", ({code:roomCode}) => {
    const room = rooms.get(String(roomCode||"").toUpperCase());
    if (!room) return;
    room.players.delete(socket.id);
    socket.leave(room.code);
    if (!room.players.size) return rooms.delete(room.code);
    if (room.hostId === socket.id) room.hostId = [...room.players.keys()][0];
    io.to(room.code).emit("room-update", publicRoom(room));
  });

  socket.on("disconnect", () => {
    for (const [roomCode,room] of rooms) {
      if (!room.players.has(socket.id)) continue;
      room.players.delete(socket.id);
      if (!room.players.size) {
        if(room.timer) clearTimeout(room.timer);
        rooms.delete(roomCode);
      } else {
        if(room.hostId === socket.id) room.hostId = [...room.players.keys()][0];
        if(room.status === "playing" && room.players.size < 2) finishRoom(room);
        io.to(room.code).emit("room-update", publicRoom(room));
      }
    }
  });
});

server.listen(PORT, () => console.log(`Arabic Word Battle running on http://localhost:${PORT}`));
