/* ============================================================
 * 主控制器：语言切换 + 九大模块逻辑（中文 / 日本語 同一模型）
 * ============================================================ */
const App = (function(){
  let lang = "zh";
  const state = { module:"daily" };

  /* ---------- 工具 ---------- */
  function T(key, l){
    l = l || lang;
    return (I18N[l] && I18N[l][key]!==undefined) ? I18N[l][key] : (I18N.zh[key]||key);
  }
  function currentLang(){ return lang; }
  window.T = T; window.currentLang = currentLang;

  function hashStr(s){ let h=2166136261>>>0; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return h>>>0; }
  function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

  /* ---------- 导航 ---------- */
  function buildNav(){
    const nav = document.getElementById("moduleNav");
    nav.innerHTML = MODULES.map(m=>`<button class="nav-pill ${m.id===state.module?'active':''}" data-mod="${m.id}"><span class="ico">${m.icon}</span><span>${T("nav_"+m.id)}</span></button>`).join("");
    nav.querySelectorAll(".nav-pill").forEach(b=>{
      b.addEventListener("click", ()=> switchModule(b.getAttribute("data-mod")));
    });
  }
  function applyI18n(){
    document.querySelectorAll("[data-i18n]").forEach(el=> el.textContent = T(el.getAttribute("data-i18n")));
    document.documentElement.lang = (lang==="zh")?"zh":"ja";
    document.title = T("app_title");
  }

  function switchModule(id){
    state.module = id;
    document.querySelectorAll(".nav-pill").forEach(b=> b.classList.toggle("active", b.getAttribute("data-mod")===id));
    document.querySelectorAll(".module-view").forEach(v=> v.classList.remove("active"));
    const view = document.getElementById("view-"+id);
    view.classList.add("active");
    renderModule(id);
    view.scrollIntoView({behavior:"smooth", block:"start"});
  }

  function renderModule(id){
    switch(id){
      case "daily": renderDaily(); break;
      case "tarot": renderTarot(); break;
      case "iqing": renderIqing(); break;
      case "name": renderName(); break;
      case "pillars": renderPillars(); break;
      case "love": renderLove(); break;
      case "palm": renderPalm(); break;
      case "direction": renderDirection(); break;
      case "map": MapModule.render(lang); break;
    }
  }

  /* =========================================================
   * 1. 今日运势
   * ========================================================= */
  let dailySel = null;
  function renderDaily(){
    const v = document.getElementById("view-daily");
    const zodiacHTML = ZODIAC.map((z,i)=>`
      <div class="zodiac ${dailySel===i?'sel':''}" data-z="${i}">
        <div class="emoji">${z.emoji}</div>
        <div class="nm">${lang==="zh"?z.zh:z.ja}</div>
      </div>`).join("");
    v.innerHTML = `
      <div class="card">
        <h2 class="section-title">☀ ${T("daily_title")}</h2>
        <p class="section-desc">${T("daily_desc")}</p>
        <div class="field"><label>${T("daily_pick_zodiac")}</label>
          <div class="zodiac-grid">${zodiacHTML}</div>
        </div>
        <div class="btn-row">
          <button class="btn" id="dailyGo">🔮 ${T("daily_go")}</button>
        </div>
        <div id="dailyResult"></div>
      </div>`;
    v.querySelectorAll(".zodiac").forEach(z=> z.addEventListener("click", ()=>{ dailySel=+z.getAttribute("data-z"); renderDaily(); }));
    const go = v.querySelector("#dailyGo");
    if(go) go.addEventListener("click", ()=>{
      if(dailySel===null){ flash(v.querySelector("#dailyResult"), lang==="zh"?"请先选择生肖":"干支を選んでください"); return; }
      showDailyResult();
    });
  }
  function showDailyResult(){
    const v = document.getElementById("view-daily");
    const z = ZODIAC[dailySel];
    const now = new Date();
    const key = z.key + now.getFullYear()+"-"+(now.getMonth()+1)+"-"+now.getDate();
    const rnd = mulberry32(hashStr(key));
    const rank = 60 + Math.floor(rnd()*40);
    const rates = [ lang==="zh"?"运势":"運勢", lang==="zh"?"爱情":"恋愛", lang==="zh"?"事业":"仕事", lang==="zh"?"健康":"健康" ]
      .map(k=>({k, v:50+Math.floor(rnd()*50)}));
    const dir = DIRS[Math.floor(rnd()*DIRS.length)];
    const color = DAILY_POOL.colors[Math.floor(rnd()*DAILY_POOL.colors.length)];
    const num = DAILY_POOL.numbers[Math.floor(rnd()*DAILY_POOL.numbers.length)];
    const item = DAILY_POOL.items[Math.floor(rnd()*DAILY_POOL.items.length)];
    const advice = DAILY_POOL.advice[Math.floor(rnd()*DAILY_POOL.advice.length)];

    const html = `
      <div class="fortune-result">
        <div class="fortune-hero">
          <div class="big-emoji">${z.emoji}</div>
          <div class="meta">
            <h3>${lang==="zh"?z.zh:z.ja}</h3>
            <div class="rank">${rank}<span style="font-size:14px"> / 100</span></div>
            <div style="font-size:12px;color:var(--text-dim)">${T("rank_label")}</div>
          </div>
        </div>
        <div class="rating-bars">
          ${rates.map(r=>`<div class="rate-card"><div class="k">${r.k}</div>
            <div class="rate-bar"><div class="rate-fill" data-w="${r.v}"></div></div>
            <div style="font-size:12px;margin-top:6px;color:var(--gold-soft)">${r.v}</div></div>`).join("")}
        </div>
        <div class="reading-grid">
          <div class="element-chip"><span class="el-dot" style="background:${ELEMENTS[dir.el].color}"></span><div><div class="k" style="font-size:11px;color:var(--text-dim)">${T("daily_lucky")}</div><b>${lang==="zh"?dir.zh:dir.ja}（${ELEMENTS[dir.el][lang]}）</b></div></div>
          <div class="element-chip"><div><div class="k" style="font-size:11px;color:var(--text-dim)">${T("daily_color")}</div><b>${lang==="zh"?color.zh:color.ja}</b></div></div>
          <div class="element-chip"><div><div class="k" style="font-size:11px;color:var(--text-dim)">${T("daily_number")}</div><b>${num}</b></div></div>
          <div class="element-chip"><div><div class="k" style="font-size:11px;color:var(--text-dim)">${T("daily_item")}</div><b>${lang==="zh"?item.zh:item.ja}</b></div></div>
        </div>
        <div class="advice"><span class="hl">${T("daily_advice")}：</span>${lang==="zh"?advice.zh:advice.ja}</div>
        <p class="section-desc" style="font-size:11.5px;opacity:.7">${T("note_entertain")}</p>
      </div>`;
    const box = v.querySelector("#dailyResult");
    box.innerHTML = html;
    requestAnimationFrame(()=> box.querySelectorAll(".rate-fill").forEach(f=> f.style.width = f.getAttribute("data-w")+"%"));
  }
  function flash(node, msg){ node.innerHTML = `<div class="advice" style="border-color:var(--rose)">${msg}</div>`; }

  /* =========================================================
   * 2. 塔罗牌
   * ========================================================= */
  let tarotState = null;
  function renderTarot(){
    const v = document.getElementById("view-tarot");
    v.innerHTML = `
      <div class="card">
        <h2 class="section-title">🃏 ${T("tarot_title")}</h2>
        <p class="section-desc">${T("tarot_desc")}</p>
        <div class="btn-row">
          <button class="btn" id="tarotDeal">🎴 ${T("btn_draw")}</button>
          <button class="btn ghost" id="tarotAll">👁 ${T("tarot_reveal_all")}</button>
        </div>
        <div class="tarot-spread" id="tarotSpread"></div>
        <p class="section-desc" style="text-align:center">${T("tarot_tap")}</p>
        <div class="tarot-meaning" id="tarotMeaning"></div>
      </div>`;
    v.querySelector("#tarotDeal").addEventListener("click", dealTarot);
    v.querySelector("#tarotAll").addEventListener("click", ()=>{ if(tarotState){ tarotState.flipped=[true,true,true]; paintTarot(); } });
    paintTarot();
  }
  function dealTarot(){
    const pool = TAROT.slice();
    const picks=[];
    for(let i=0;i<3;i++){ const idx=Math.floor(Math.random()*pool.length); picks.push({card:pool.splice(idx,1)[0], rev:Math.random()<0.35}); }
    tarotState = { picks, flipped:[false,false,false] };
    paintTarot();
  }
  function paintTarot(){
    const v=document.getElementById("view-tarot");
    const spread=v.querySelector("#tarotSpread");
    const meaning=v.querySelector("#tarotMeaning");
    if(!tarotState){ spread.innerHTML=`<p class="section-desc" style="grid-column:1/-1;text-align:center">— ${lang==="zh"?"点击「开始占卜」洗牌抽牌":"「占う」でシャッフル"} —</p>`; meaning.innerHTML=""; return; }
    const pos = [T("tarot_spread_past"),T("tarot_spread_now"),T("tarot_spread_future")];
    spread.innerHTML = tarotState.picks.map((p,i)=>`
      <div class="tarot-card ${tarotState.flipped[i]?'flipped':''}" data-i="${i}">
        <div class="tarot-inner">
          <div class="tarot-face tarot-back">✶</div>
          <div class="tarot-face tarot-front">
            <div class="pos">${pos[i]}</div>
            <div class="num">${p.card.n}</div>
            <div class="sym">${p.card.sym}</div>
            <div class="ttl">${lang==="zh"?p.card.name.zh:p.card.name.ja}</div>
            <div style="font-size:11px;color:var(--rose)">${p.rev?(lang==="zh"?"逆位":"逆位置"):(lang==="zh"?"正位":"正位置")}</div>
          </div>
        </div>
      </div>`).join("");
    spread.querySelectorAll(".tarot-card").forEach(c=> c.addEventListener("click", ()=>{ const i=+c.getAttribute("data-i"); tarotState.flipped[i]=true; paintTarot(); }));
    meaning.innerHTML = tarotState.picks.map((p,i)=>{
      const m = p.rev? p.card.rev : p.card.up;
      return `<div class="pos-block"><h4>${pos[i]} · ${lang==="zh"?p.card.name.zh:p.card.name.ja} ${p.rev?"（"+(lang==="zh"?"逆位":"逆位置")+"）":"（"+(lang==="zh"?"正位":"正位置")+"）"}</h4>
        <p><span class="hl">${p.rev?T("tarot_meaning_rev"):T("tarot_meaning_up")}：</span>${lang==="zh"?m.zh:m.ja}</p></div>`;
    }).join("");
  }

  /* =========================================================
   * 3. 易经
   * ========================================================= */
  let iqingState = null;
  function renderIqing(){
    const v=document.getElementById("view-iqing");
    v.innerHTML=`
      <div class="card">
        <h2 class="section-title">☯ ${T("iqing_title")}</h2>
        <p class="section-desc">${T("iqing_desc")}</p>
        <div class="btn-row"><button class="btn" id="iqingCast">🪙 ${T("iqing_cast")}</button></div>
        <div id="iqingResult"></div>
      </div>`;
    v.querySelector("#iqingCast").addEventListener("click", castIqing);
    paintIqing();
  }
  function castIqing(){
    const lines=[]; const changing=[];
    for(let i=0;i<6;i++){
      const heads = Math.floor(Math.random()*4); // 0..3 正(heads)数
      let val, bin;
      if(heads===0){val=6;bin=0;} else if(heads===1){val=7;bin=1;} else if(heads===2){val=8;bin=0;} else {val=9;bin=1;}
      lines.push({val,bin,changing:(val===6||val===9)});
    }
    // bin: 由下而上 lines[0] 为初爻(最下)
    const bin = lines.map(l=>l.bin); // [l1..l6]
    const hex = IQING.find(h=> h.bin.join("")===bin.join(""));
    iqingState = { lines, hex };
    paintIqing();
  }
  function paintIqing(){
    const v=document.getElementById("view-iqing");
    const box=v.querySelector("#iqingResult");
    if(!iqingState){ box.innerHTML=`<p class="section-desc">— ${lang==="zh"?"点击「掷卦求爻」起卦":"「卦を得る」で卦を得る"} —</p>`; return; }
    const {lines, hex} = iqingState;
    const rows = lines.slice().reverse().map((l,iTop)=>{
      const isChanging = l.changing;
      return `<div class="yao ${l.bin?'yang':'yin'} ${isChanging?'changing':''}" title="${l.val}"></div>`;
    }).join("");
    const changers = lines.map((l,i)=> l.changing? (i+1):null).filter(x=>x);
    const changingText = changers.length? changers.map(ci=>{
      const l = lines[ci-1];
      const nature = l.val===9? (lang==="zh"?"阳爻动":"陽爻、動"):(lang==="zh"?"阴爻动":"陰爻、動");
      const posName = YAO_POS[ci-1][lang];
      const stem = l.val===9?(lang==="zh"?"九":"九"):(lang==="zh"?"六":"六");
      return `<div class="reading-box" style="margin-top:8px"><h4>${stem}${posName} · ${nature}</h4>
        <p>${lang==="zh"?"此爻为变爻，局势将转。宜顺势而为，静观其变。":"この爻は変爻。状況は転じる。勢いに乗り、静観せよ。"}</p></div>`;
    }).join("") : `<p class="section-desc">${T("iqing_none")}</p>`;

    box.innerHTML = `
      <div class="hex-display">
        <div>
          <p class="region-sub" style="text-align:center">${T("iqing_hex")}</p>
          <div class="hex-row">${rows}</div>
        </div>
        <div class="hex-text">
          <div class="hex-name">${hex.n}. ${lang==="zh"?hex.name.zh:hex.name.ja}</div>
          <div class="hex-judgment"><span class="hl">${T("iqing_judgment")}：</span>${lang==="zh"?hex.jud.zh:hex.jud.ja}</div>
          <div class="hex-judgment" style="margin-top:10px"><span class="hl">${lang==="zh"?"要点":"要点"}：</span>${lang==="zh"?hex.key.zh:hex.key.ja}</div>
          <p class="region-sub" style="margin-top:14px">${T("iqing_changing")}：${changers.length? changers.map(c=>lang==="zh"?("第"+c+"爻"):(c+"爻目")).join("、") : (lang==="zh"?"无":"なし")}</p>
        </div>
      </div>
      ${changingText}
      <p class="section-desc" style="font-size:11.5px;opacity:.7;margin-top:12px">${T("note_entertain")}</p>`;
  }

  /* =========================================================
   * 4. 姓名占卜
   * ========================================================= */
  function renderName(){
    const v=document.getElementById("view-name");
    v.innerHTML=`
      <div class="card">
        <h2 class="section-title">✶ ${T("name_title")}</h2>
        <p class="section-desc">${T("name_desc")}</p>
        <div class="field"><label>${T("name_input_label")}</label>
          <input class="input" id="nameInput" placeholder="${T("name_placeholder")}"></div>
        <div class="btn-row"><button class="btn" id="nameGo">🔮 ${T("name_go")}</button></div>
        <div id="nameResult"></div>
      </div>`;
    v.querySelector("#nameGo").addEventListener("click", ()=>{
      const raw = v.querySelector("#nameInput").value.trim().replace(/\s+/g,"");
      if(!raw){ flash(v.querySelector("#nameResult"), lang==="zh"?"请输入姓名":"お名前を入力してください"); return; }
      showNameResult(raw);
    });
  }
  function showNameResult(raw){
    const v=document.getElementById("view-name");
    let total=0, estimated=[];
    for(const ch of raw){ const s=getStrokes(ch); total+=s; if(STROKES[ch]===undefined) estimated.push(ch); }
    const num = nameNumber(total);
    const info = NAME81[num-1];
    const elKeys=["wood","fire","earth","metal","water"];
    const el = elKeys[total % 5];
    const luckColor = info.luck==="大吉"?"var(--good)":(info.luck==="凶"?"var(--bad)":"var(--gold)");
    const html=`
      <div class="fortune-result">
        <div class="fortune-hero">
          <div class="big-emoji">${estimated.length?"✍️":"✶"}</div>
          <div class="meta"><h3>${raw}</h3>
            <div style="font-size:12px;color:var(--text-dim)">${T("name_strokes")}：${total}　|　${T("name_number")}：<span style="color:var(--gold-soft);font-weight:800">${num}</span></div>
            <div style="color:${luckColor};font-weight:800;font-size:18px;margin-top:4px">${info.luck}</div>
          </div>
        </div>
        <div class="reading-box"><h4>${T("name_fortune")}</h4><p>${lang==="zh"?info.zh:info.ja}</p></div>
        <div class="reading-grid">
          <div class="element-chip"><span class="el-dot" style="background:${ELEMENTS[el].color}"></span>
            <div><div class="k" style="font-size:11px;color:var(--text-dim)">${T("name_elements")}</div><b>${ELEMENTS[el][lang]}</b></div></div>
        </div>
        ${estimated.length?`<p class="section-desc" style="font-size:11.5px;opacity:.7">※ ${lang==="zh"?"部分字（"+estimated.join("")+"）笔画为估算值，仅供娱乐。":estimated.join("")+" の画数は推定値（参考）。"}</p>`:""}
        <p class="section-desc" style="font-size:11.5px;opacity:.7">${T("note_entertain")}</p>
      </div>`;
    v.querySelector("#nameResult").innerHTML=html;
  }

  /* =========================================================
   * 5. 四柱八字
   * ========================================================= */
  function julianDay(y,m,d){
    if(m<=2){ y--; m+=12; }
    const A=Math.floor(y/100), B=2-A+Math.floor(A/4);
    const jd = Math.floor(365.25*(y+4716)) + Math.floor(30.6001*(m+1)) + d + B - 1524;
    return jd;
  }
  function ganZhiOf(stemIdx, branchIdx){ return GAN[stemIdx].c + ZHI[branchIdx].c; }

  function renderPillars(){
    const v=document.getElementById("view-pillars");
    // 时辰选项
    const hours=[23,1,3,5,7,9,11,13,15,17,19,21];
    const hourOpts = hours.map((h,i)=>`<option value="${i}">${String(h).padStart(2,"0")}:00 ${lang==="zh"?"时":"時"}（${ZHI[i].c}）</option>`).join("");
    v.innerHTML=`
      <div class="card">
        <h2 class="section-title">📜 ${T("pillars_title")}</h2>
        <p class="section-desc">${T("pillars_desc")}</p>
        <div class="row">
          <div class="field"><label>${T("pillars_birth")}</label><input class="input" type="date" id="pBirth" value="1995-08-15"></div>
          <div class="field"><label>${T("pillars_time")}</label><select class="select" id="pHour">${hourOpts}</select></div>
        </div>
        <div class="btn-row"><button class="btn" id="pGo">🧮 ${T("pillars_go")}</button></div>
        <div id="pResult"></div>
      </div>`;
    v.querySelector("#pGo").addEventListener("click", ()=>{
      const bd=v.querySelector("#pBirth").value;
      if(!bd){ flash(v.querySelector("#pResult"), lang==="zh"?"请选择出生日期":"生年月日を選んでください"); return; }
      const [Y,M,D]=bd.split("-").map(Number);
      const hi=+v.querySelector("#pHour").value;
      showPillars(Y,M,D,hi);
    });
  }
  function showPillars(Y,M,D,hi){
    const v=document.getElementById("view-pillars");
    const yStem=(Y-4)%10, yBranch=(Y-4)%12;
    const mBranch=(M+1)%12;
    const mStem=(yStem*2 + mBranch)%10;
    const jd=julianDay(Y,M,D);
    let dIdx=((jd+49)%60+60)%60;
    const dStem=dIdx%10, dBranch=dIdx%12;
    const hBranch=hi%12;
    const hStem=(dStem + hBranch)%10;

    const pillars=[
      {label:T("pillars_year"), stem:yStem, branch:yBranch},
      {label:T("pillars_month"), stem:mStem, branch:mBranch},
      {label:T("pillars_day"), stem:dStem, branch:dBranch},
      {label:T("pillars_hour"), stem:hStem, branch:hBranch},
    ];
    // 五行统计
    const tally={wood:0,fire:0,earth:0,metal:0,water:0};
    pillars.forEach(p=>{ tally[GAN[p.stem].el]++; tally[ZHI[p.branch].el]++; });
    let maxEl="wood",minEl="wood";
    Object.keys(tally).forEach(k=>{ if(tally[k]>tally[maxEl])maxEl=k; if(tally[k]<tally[minEl])minEl=k; });

    const pillarHTML = pillars.map(p=>`
      <div class="element-chip" style="flex-direction:column;align-items:flex-start;min-width:84px">
        <div class="k" style="font-size:11px;color:var(--text-dim)">${p.label}</div>
        <div style="font-size:22px;font-weight:800;letter-spacing:2px">
          <span style="color:${ELEMENTS[GAN[p.stem].el].color}">${GAN[p.stem].c}</span><span style="color:${ELEMENTS[ZHI[p.branch].el].color}">${ZHI[p.branch].c}</span>
        </div>
      </div>`).join("");

    const elChips = ["wood","fire","earth","metal","water"].map(k=>
      `<div class="element-chip"><span class="el-dot" style="background:${ELEMENTS[k].color}"></span><div><b>${ELEMENTS[k][lang]}</b> ×${tally[k]}</div></div>`).join("");

    const reading = lang==="zh"
      ? `命局五行中，<span class="hl">${ELEMENTS[maxEl].zh}</span>之气最盛，<span class="hl">${ELEMENTS[minEl].zh}</span>相对偏弱。${maxEl===minEl?"五行分布均衡，性情中和。":"宜在起居、方位、用色上补益偏弱之"+ELEMENTS[minEl].zh+"，以求中和。"}`
      : `命局の五行では<span class="hl">${ELEMENTS[maxEl].ja}</span>の気が最も盛ん、<span class="hl">${ELEMENTS[minEl].ja}</span>がやや弱い。${maxEl===minEl?"五行の偏りはなく、中和の性。":"住まい・方位・色で弱き${ELEMENTS[minEl].ja}を補い、中和を図るとよい。"}`;

    v.querySelector("#pResult").innerHTML=`
      <div class="fortune-result">
        <div class="reading-grid">${pillarHTML}</div>
        <div class="reading-box"><h4>${T("pillars_wuxing")}</h4><div class="reading-grid" style="margin-top:10px">${elChips}</div></div>
        <div class="reading-box"><h4>${T("pillars_reading")}</h4><p>${reading}</p></div>
        <p class="section-desc" style="font-size:11.5px;opacity:.7">${T("note_entertain")}</p>
      </div>`;
  }

  /* =========================================================
   * 6. 恋爱占卜
   * ========================================================= */
  function renderLove(){
    const v=document.getElementById("view-love");
    v.innerHTML=`
      <div class="card">
        <h2 class="section-title">♡ ${T("love_title")}</h2>
        <p class="section-desc">${T("love_desc")}</p>
        <div class="row">
          <div class="field"><label>${T("love_you")}</label><input class="input" id="loveA" placeholder="A"></div>
          <div class="field"><label>${T("love_other")}</label><input class="input" id="loveB" placeholder="B"></div>
        </div>
        <div class="btn-row"><button class="btn" id="loveGo">💞 ${T("love_go")}</button></div>
        <div id="loveResult"></div>
      </div>`;
    v.querySelector("#loveGo").addEventListener("click", ()=>{
      const a=v.querySelector("#loveA").value.trim();
      const b=v.querySelector("#loveB").value.trim();
      if(!a||!b){ flash(v.querySelector("#loveResult"), lang==="zh"?"请填写双方名字":"二人の名前を入力してください"); return; }
      showLove(a,b);
    });
  }
  function showLove(a,b){
    const v=document.getElementById("view-love");
    const ha=hashStr(a), hb=hashStr(b);
    let pct = 50 + ((ha^hb)%50);
    pct = Math.max(45, Math.min(99, pct));
    const label = pct>=85?(lang==="zh"?"天作之合":"運命の相性"):pct>=70?(lang==="zh"?"缘分深厚":"相性抜群"):pct>=55?(lang==="zh"?"渐入佳境":"良き関係"):(lang==="zh"?"需用心经营":"手入れが必要");
    const advice = LOVE_ADVICE[(ha+hb)%LOVE_ADVICE.length];
    v.querySelector("#loveResult").innerHTML=`
      <div class="fortune-result">
        <div class="love-pair">
          <div class="fortune-hero" style="padding:12px 18px"><div class="meta"><h3>${a}</h3></div></div>
          <div class="love-heart">♡</div>
          <div class="fortune-hero" style="padding:12px 18px"><div class="meta"><h3>${b}</h3></div></div>
        </div>
        <div class="compat-ring" id="compatRing" style="--p:0">
          <div class="inner"><div class="pct">${pct}%</div><div class="lbl">${T("love_compat")}</div></div>
        </div>
        <div class="reading-box"><h4>${label}</h4>
          <p><span class="hl">${T("love_advice")}：</span>${lang==="zh"?advice.zh:advice.ja}</p></div>
        <p class="section-desc" style="font-size:11.5px;opacity:.7">${T("note_entertain")}</p>
      </div>`;
    requestAnimationFrame(()=> v.querySelector("#compatRing").style.setProperty("--p", pct));
  }

  /* =========================================================
   * 7. 手相
   * ========================================================= */
  let palmSel="life";
  function renderPalm(){
    const v=document.getElementById("view-palm");
    const handSVG=`
      <svg class="palm-svg" viewBox="0 0 200 280" xmlns="http://www.w3.org/2000/svg">
        <path d="M70,270 C50,240 48,200 52,170 C40,165 35,140 45,120 C42,110 48,95 58,92
                 C58,70 62,55 70,52 C75,40 85,40 88,55 C92,45 100,48 100,62
                 C106,55 114,60 112,74 C120,72 126,80 122,92 C140,100 150,130 140,165
                 C150,185 145,220 125,255 C115,268 95,275 70,270 Z"
              fill="#241640" stroke="#5a4790" stroke-width="2"/>
        <!-- 生命线 -->
        <path class="palm-line ${palmSel==='life'?'active':''}" data-line="life" d="M70,200 C58,175 56,150 66,125 C72,108 80,100 92,98"/>
        <!-- 智慧线 -->
        <path class="palm-line ${palmSel==='head'?'active':''}" data-line="head" d="M70,165 C92,158 115,160 132,178"/>
        <!-- 感情线 -->
        <path class="palm-line ${palmSel==='heart'?'active':''}" data-line="heart" d="M60,135 C85,128 115,132 138,150"/>
      </svg>`;
    const cards = ["life","head","heart"].map(k=>{
      const d=PALM_LINES[k];
      return `<div class="palm-line-card ${palmSel===k?'':''}" data-line="${k}" style="${palmSel===k?'border-color:var(--gold)':''}">
        <h4>${lang==="zh"?d.zh:d.ja}</h4><p>${lang==="zh"?d.desc.zh:d.desc.ja}</p></div>`;
    }).join("");
    v.innerHTML=`
      <div class="card">
        <h2 class="section-title">✋ ${T("palm_title")}</h2>
        <p class="section-desc">${T("palm_desc")}</p>
        <div class="palm-wrap">
          <div>${handSVG}</div>
          <div class="palm-info">
            <p class="region-sub">${T("palm_tap_hint")}</p>
            ${cards}
          </div>
        </div>
      </div>`;
    v.querySelectorAll(".palm-line, .palm-line-card").forEach(el=>{
      el.addEventListener("click", ()=>{ palmSel=el.getAttribute("data-line"); renderPalm(); });
    });
  }

  /* =========================================================
   * 8. 方位占卜
   * ========================================================= */
  let dirZodiac=null, dirPurpose=0;
  function renderDirection(){
    const v=document.getElementById("view-direction");
    const zodiacHTML=ZODIAC.map((z,i)=>`<div class="zodiac ${dirZodiac===i?'sel':''}" data-z="${i}"><div class="emoji">${z.emoji}</div><div class="nm">${lang==="zh"?z.zh:z.ja}</div></div>`).join("");
    const purposes=T("dir_purposes");
    const purposeHTML=purposes.map((p,i)=>`<span class="filter-chip ${dirPurpose===i?'active':''}" data-p="${i}">${p}</span>`).join("");
    v.innerHTML=`
      <div class="card">
        <h2 class="section-title">🧭 ${T("direction_title")}</h2>
        <p class="section-desc">${T("direction_desc")}</p>
        <div class="field"><label>${T("daily_pick_zodiac")}</label><div class="zodiac-grid">${zodiacHTML}</div></div>
        <div class="field"><label>${T("dir_purpose")}</label><div class="filter-row">${purposeHTML}</div></div>
        <div id="dirResult"></div>
      </div>`;
    v.querySelectorAll(".zodiac").forEach(z=> z.addEventListener("click", ()=>{ dirZodiac=+z.getAttribute("data-z"); renderDirection(); if(dirZodiac!==null) showDir(); }));
    v.querySelectorAll(".filter-chip").forEach(c=> c.addEventListener("click", ()=>{ dirPurpose=+c.getAttribute("data-p"); renderDirection(); if(dirZodiac!==null) showDir(); }));
    if(dirZodiac!==null) showDir();
  }
  function showDir(){
    const v=document.getElementById("view-direction");
    const z=ZODIAC[dirZodiac];
    const baseIdx=DIRS.findIndex(d=>d.key===DIR_BASE[z.key]);
    const luckyIdx=(baseIdx + dirPurpose) % 8;
    const dir=DIRS[luckyIdx];
    const purposes=T("dir_purposes");
    const tips=[
      lang==="zh"?"宜面向吉方布置办公或收银位，财气自来。":"吉方に机やレジを向ければ財気が舞い込む。",
      lang==="zh"?"与心仪之人相约吉方之地，情愫更易升温。":"好きな人と吉方で待ち合わせると縁が深まる。",
      lang==="zh"?"清晨面向吉方深呼吸，养足一日元气。":"朝、吉方に向かい深く呼吸すれば一日の元気を養う。",
      lang==="zh"?"出行、搬迁优先选吉方方位，路途顺遂。":"旅行や引越しは吉方を優先すれば道中順調。",
      lang==="zh"?"读书备考坐于吉方，思路清朗。":"勉強は吉方に座けば思路清らか。",
    ];
    const needleAngle = luckyIdx*45;
    v.querySelector("#dirResult").innerHTML=`
      <div class="fortune-result">
        <div class="dir-compass">
          <svg viewBox="0 0 240 240" width="240" height="240">
            <circle cx="120" cy="120" r="110" fill="#140d24" stroke="#3a2c5e" stroke-width="2"/>
            <circle cx="120" cy="120" r="82" fill="none" stroke="#2a1c4d" stroke-width="1.5"/>
            ${DIRS.map((d,i)=>{ const a=i*45*Math.PI/180; const x=120+Math.sin(a)*95; const y=120-Math.cos(a)*95; return `<text x="${x}" y="${y+4}" fill="#b7a8d8" font-size="13" text-anchor="middle">${lang==="zh"?d.zh:d.ja}</text>`;}).join("")}
            <g class="dir-needle" style="transform:rotate(${needleAngle}deg);transform-origin:120px 120px">
              <polygon points="120,30 132,120 120,135 108,120" fill="#e9c46a"/>
              <polygon points="120,210 132,120 120,105 108,120" fill="#9b6dff"/>
              <circle cx="120" cy="120" r="8" fill="#1a1030" stroke="#e9c46a" stroke-width="2"/>
            </g>
          </svg>
        </div>
        <div class="dir-card">
          <div class="region-sub">${T("dir_lucky")}</div>
          <div class="lucky-dir">${lang==="zh"?dir.zh:dir.ja} <span style="font-size:14px;color:var(--text-dim)">（${ELEMENTS[dir.el][lang]}）</span></div>
          <p style="font-size:13.5px;line-height:1.8;margin-top:12px;color:var(--text)">${tips[dirPurpose]}</p>
          <p class="section-desc" style="font-size:11.5px;opacity:.7;margin-top:10px">${T("note_entertain")}</p>
        </div>
      </div>`;
  }

  /* ---------- 初始化 ---------- */
  function init(){
    buildNav();
    // 语言按钮
    document.querySelectorAll(".lang-btn").forEach(b=> b.addEventListener("click", ()=>{
      if(b.classList.contains("active")) return;
      lang = b.getAttribute("data-lang");
      document.querySelectorAll(".lang-btn").forEach(x=> x.classList.toggle("active", x===b));
      applyI18n();
      renderModule(state.module);
    }));
    applyI18n();
    renderModule(state.module);
  }
  return { init };
})();

document.addEventListener("DOMContentLoaded", App.init);
