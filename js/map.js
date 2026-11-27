/* ============================================================
 * 日本占卜店互动地图（SVG + 信息面板）
 * ============================================================ */
const MapModule = (function(){
  let state = { regionId:null, filter:null, recommend:null };

  function tagLabel(k, lang){ return SHOP_TAGS[k] ? SHOP_TAGS[k][lang] : k; }

  function japanSVG(){
    return `
    <svg class="japan-map" viewBox="0 0 400 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Japan map">
      <defs>
        <radialGradient id="sea" cx="50%" cy="40%" r="70%">
          <stop offset="0%" stop-color="#16203a"/>
          <stop offset="100%" stop-color="#0a0f1f"/>
        </radialGradient>
        <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3a2c5e"/>
          <stop offset="100%" stop-color="#241640"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="400" height="520" fill="url(#sea)"/>
      <!-- 北海道 -->
      <path d="M270,70 C290,55 332,60 337,86 C342,112 310,122 290,111 C270,100 254,86 270,70 Z" fill="url(#land)" stroke="#5a4790" stroke-width="1.5"/>
      <!-- 本州 -->
      <path d="M300,160 C280,150 252,170 242,210 C232,250 212,262 182,282 C152,302 136,332 120,368 C140,352 162,322 192,302 C222,287 236,250 251,221 C271,191 290,180 300,160 Z" fill="url(#land)" stroke="#5a4790" stroke-width="1.5"/>
      <!-- 四国 -->
      <path d="M145,322 C161,317 171,326 165,336 C160,345 147,345 142,336 C139,330 138,325 145,322 Z" fill="url(#land)" stroke="#5a4790" stroke-width="1.2"/>
      <!-- 九州 -->
      <path d="M95,378 C116,368 132,384 126,406 C121,427 100,432 89,416 C81,402 82,387 95,378 Z" fill="url(#land)" stroke="#5a4790" stroke-width="1.2"/>
      <!-- 图钉 -->
      ${REGIONS.map(r=>`
        <g class="map-pin ${state.regionId===r.id?'sel':''}" data-region="${r.id}" transform="translate(${r.x},${r.y})" tabindex="0" role="button" aria-label="${r.name.zh}">
          <circle class="pin-pulse" r="5"></circle>
          <circle class="pin-dot" r="6"></circle>
          <circle r="2.4" fill="#1a1030"></circle>
        </g>`).join("")}
    </svg>`;
  }

  function buildInfo(lang){
    // 推荐条
    let recHtml = "";
    if(state.recommend){
      recHtml = `<div class="shop" style="border-color:var(--rose)">
        <h4>★ ${T("map_random")}：<span class="hl">${state.recommend.name[lang]}</span></h4>
        <div class="tags">${state.recommend.tags.map(t=>`<span class="tag">${tagLabel(t,lang)}</span>`).join("")}</div>
        <div class="addr">📍 ${state.recommend.addr[lang]}</div>
        <div class="desc">${state.recommend.desc[lang]}</div>
      </div>`;
    }

    let body;
    if(state.regionId){
      const reg = REGIONS.find(r=>r.id===state.regionId);
      const shops = reg.shops.filter(s=> !state.filter || s.tags.includes(state.filter));
      body = `<p class="region-sub">${T("map_famous",lang)}：${reg.name[lang]}</p>` +
        (shops.length? shops.map(shopCard).join("") : `<p class="region-sub">—</p>`);
    } else {
      const all = REGIONS.flatMap(r=>r.shops.map(s=>({...s, _reg:r})));
      const filtered = all.filter(s=> !state.filter || s.tags.includes(state.filter));
      body = `<p class="region-sub">${lang==="zh"?"点亮地图图钉，或浏览全部名店：":"地図のピンを押すか、全店を表示："}</p>` +
        (filtered.length? filtered.map(shopCard).join("") : `<p class="region-sub">—</p>`);
    }
    return recHtml + body;
  }

  function shopCard(s){
    const lang = currentLang();
    const reg = s._reg ? s._reg.name[lang] : "";
    return `<div class="shop">
      <h4>${s.name[lang]}</h4>
      <div class="tags">${s.tags.map(t=>`<span class="tag">${tagLabel(t,lang)}</span>`).join("")}</div>
      <div class="addr">📍 ${s.addr[lang]}${reg?` ・ ${reg}`:""}</div>
      <div class="desc">${s.desc[lang]}</div>
    </div>`;
  }

  function render(lang){
    const root = document.getElementById("view-map");
    const filterChips = ALL_TAG_KEYS.map(k=>
      `<span class="filter-chip ${state.filter===k?'active':''}" data-tag="${k}">${tagLabel(k,lang)}</span>`).join("");

    root.innerHTML = `
      <div class="card">
        <h2 class="section-title">🗾 ${T("map_title",lang)}</h2>
        <p class="section-desc">${T("map_desc",lang)}</p>
        <div class="filter-row">
          <span class="filter-chip ${!state.filter?'active':''}" data-tag="">${lang==="zh"?"全部":"すべて"}</span>
          ${filterChips}
        </div>
        <div class="btn-row" style="margin-bottom:14px">
          <button class="btn ghost" id="mapRandom">🎲 ${T("map_random",lang)}</button>
        </div>
        <div class="map-layout">
          <div class="map-stage">${japanSVG()}</div>
          <div class="map-info" id="mapInfo">${buildInfo(lang)}</div>
        </div>
        <p class="section-desc" style="margin-top:14px;font-size:11.5px;opacity:.7">※ ${lang==="zh"?"店铺与地址为各区代表性示例，实际营业请以官方信息为准。":"店舗・住所は各街の代表的な例です。実際は公式情報をご確認ください。"}</p>
      </div>`;

    // 事件
    root.querySelectorAll(".map-pin").forEach(p=>{
      const open = ()=>{ state.regionId = p.getAttribute("data-region"); state.recommend=null; render(lang); };
      p.addEventListener("click", open);
      p.addEventListener("keydown", e=>{ if(e.key==="Enter"||e.key===" ") {e.preventDefault();open();} });
    });
    root.querySelectorAll(".filter-chip").forEach(c=>{
      c.addEventListener("click", ()=>{
        const t = c.getAttribute("data-tag");
        state.filter = (state.filter===t)? null : (t||null);
        render(lang);
      });
    });
    const rb = root.querySelector("#mapRandom");
    if(rb) rb.addEventListener("click", ()=>{
      const reg = REGIONS[Math.floor(Math.random()*REGIONS.length)];
      const shop = reg.shops[Math.floor(Math.random()*reg.shops.length)];
      state.recommend = shop; state.regionId = reg.id;
      render(lang);
      const info = root.querySelector("#mapInfo");
      if(info) info.scrollTop = 0;
    });
  }

  return { render, reset:()=>{ state={regionId:null,filter:null,recommend:null}; } };
})();
