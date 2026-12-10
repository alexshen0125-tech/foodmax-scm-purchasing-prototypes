/* Food Max 商家端 v2 · 订单模块（监控视图）
   单据链：订单由 备货单/送货单 驱动，订单页只看状态+详情，不放操作按钮（打码归备货单、交接归送货单）。
   评审修复内建：骨架屏/空态/44px/S$/买家脱敏。数据源=window.FM.DB.orders。 */
(function(){
const {pushPage,toast,sheet,svg,skel,ordMask,ordIsPO,ordIncome,ordPaid,ordFee,ordInclAmt,ordBcrs,lineBcrs,ordDisc,ordGiftVal,ordGiftQty,giftBlockHtml,GB_HD,GB_OTHER}=window.FM;
// 演示锚点“今天”=最新订单日期；订单时间筛选按 orderDate(下单日期) 精确匹配单日
const TODAY='2026-07-01';

const css=document.createElement('style');
css.textContent=`
.od-bar{position:sticky;top:0;z-index:6;background:var(--bg);display:flex;padding:8px 8px 12px;}
.od-fl{flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;gap:5px;font-size:14px;font-weight:600;color:#27433A;cursor:pointer;}
.od-fl.on{color:var(--emerald);font-weight:700;}
.od-fl svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:2.4;transition:transform .2s;}
.od-fl.on svg{transform:rotate(180deg);}
.od-list{padding:4px 16px 18px;}
.oc{background:#fff;border-radius:18px;padding:15px 16px;margin-bottom:13px;box-shadow:var(--sh-sm);cursor:pointer;}
.oc .oh{display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;border-bottom:1px solid var(--line);}
.oc .buyer{font-size:16px;font-weight:700;letter-spacing:.5px;}
.oc .st{font-size:14px;font-weight:700;display:flex;align-items:center;gap:6px;}
.oc .st.emerald{color:var(--emerald);}
.oc .st.amber{color:var(--amber);}
.oc .st.mint{color:var(--emerald-2);}
.oc .st.sub{color:var(--sub);}
.oc .st.red{color:var(--red);}
.oc .st .sub2{font-size:10.5px;font-weight:700;color:var(--emerald-2);background:var(--mint-soft);padding:1px 7px;border-radius:20px;}
.oc .meta{padding:11px 0 4px;}
.oc .ml{display:flex;font-size:13px;line-height:1.9;color:#27433A;}
.oc .ml .lk{flex:0 0 64px;color:var(--sub);}
.oc .ml .cx{font-size:10.5px;font-weight:700;color:var(--amber);background:#FBF1DE;padding:1px 7px;border-radius:20px;margin-left:6px;vertical-align:1px;font-family:inherit;font-style:normal;}
.oc .ml .gf,.odd-line .gf{font-size:10.5px;font-weight:700;color:#6B4FB8;background:#EFEAFB;padding:1px 7px;border-radius:20px;margin-left:6px;vertical-align:1px;font-family:inherit;font-style:normal;}
.odd-line .gfa{color:#6B4FB8;font-size:12px;margin-top:2px;}
.odd-line .cx{font-size:10.5px;font-weight:700;color:var(--amber);background:#FBF1DE;padding:1px 7px;border-radius:20px;margin-left:4px;}
.odd-row a.asno{color:var(--emerald);font-family:monospace;text-decoration:underline;margin-left:10px;cursor:pointer;display:inline-block;min-height:24px;}
.oc .ml .sg{font-size:9.5px;border:1px solid var(--emerald);color:var(--emerald);padding:0 4px;border-radius:4px;margin-left:6px;vertical-align:1px;}
.oc .it{display:flex;gap:12px;padding-top:11px;}
.oc .it .img{width:56px;height:56px;border-radius:13px;flex:0 0 56px;background:var(--mint-soft);display:flex;align-items:center;justify-content:center;font-size:26px;}
.oc .it .ib{flex:1;min-width:0;}
.oc .it .nm{font-size:15px;font-weight:700;line-height:1.25;}
.oc .it .rw{font-size:13px;color:#46604F;margin-top:5px;}
.oc .it .rw b{font-weight:600;color:var(--ink);}
.oc .foot{display:flex;align-items:baseline;justify-content:space-between;gap:14px;margin-top:13px;padding-top:12px;border-top:1px solid var(--line);font-size:13px;color:var(--sub);}
.oc .foot .inc{font-size:13px;color:#27433A;}
.oc .foot .inc b{font-size:18px;font-weight:600;color:var(--emerald-2);margin-left:3px;}
.oc .ot,.odd-head .ot{font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px;margin-left:8px;vertical-align:2px;letter-spacing:0;font-style:normal;}
.ot.po{color:#8A6516;background:#F6EEDC;}
.ot.sale{color:#5F7168;background:var(--muted);}
.od-ty{display:flex;gap:8px;padding:0 16px 10px;}
.od-ty .c{min-height:36px;display:inline-flex;align-items:center;padding:0 14px;border-radius:18px;background:#fff;font-size:13px;font-weight:600;color:#46604F;cursor:pointer;box-shadow:var(--sh-sm);}
.od-ty .c.on{background:var(--emerald);color:#fff;}
/* 订单详情 */
.odd-head{background:var(--mint-soft);padding:16px;margin:0 0 4px;}
.odd-head .buyer{font-size:20px;font-weight:800;}
.odd-head .st{font-size:13.5px;font-weight:700;margin-top:4px;}
.odd-sec{font-size:14px;font-weight:700;margin:16px 16px 8px;}
.odd-card{background:#fff;border-radius:16px;margin:0 16px;box-shadow:var(--sh-sm);overflow:hidden;}
.odd-row{display:flex;justify-content:space-between;padding:12px 15px;font-size:13.5px;color:#27433A;}
.odd-row+.odd-row{border-top:1px solid var(--line);}
.odd-row .k{color:var(--sub);}
.odd-line{display:flex;justify-content:space-between;padding:12px 15px;font-size:13.5px;}
.odd-line+.odd-line{border-top:1px solid var(--line);}
.odd-line .nm{font-weight:700;}
.odd-line .qp{color:var(--sub);font-size:12px;margin-top:2px;}
.odd-line .amt{font-weight:600;font-family:'Lora',serif;}
.odd-tl{display:flex;padding:14px 16px 6px;}
.odd-tl .n{flex:1;text-align:center;font-size:11.5px;color:var(--sub);position:relative;}
.odd-tl .n .dot{width:11px;height:11px;border-radius:50%;background:var(--line);margin:0 auto 6px;}
.odd-tl .n.on{color:var(--emerald);font-weight:700;}
.odd-tl .n.on .dot{background:var(--emerald);}
.odd-tl .n:not(:last-child)::after{content:"";position:absolute;top:5px;left:60%;width:80%;height:2px;background:var(--line);}
.odd-tl .n.on:not(:last-child)::after{background:var(--emerald);}
/* 订单时间·底部弹窗选单日期 */
.dr-fld{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--muted);border-radius:14px;padding:14px 16px;margin-bottom:10px;min-height:52px;}
.dr-fld .dl{font-size:15px;font-weight:600;color:#27433A;flex:0 0 auto;}
.dr-fld input[type=date]{border:none;background:transparent;font-size:15px;font-family:inherit;color:var(--emerald-2);font-weight:700;text-align:right;min-width:0;}
.dr-quick{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px;}
.dr-quick .q{display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border-radius:20px;background:var(--mint-soft);font-size:13.5px;font-weight:700;color:var(--emerald-2);cursor:pointer;}
.sheet .ds-hd{display:flex;flex-direction:column;gap:2px;padding:15px 16px;text-align:center;font-size:16px;font-weight:700;border-bottom:1px solid var(--line);}
.sheet .ds-hd .ds-sub{font-size:11.5px;font-weight:500;color:var(--sub);}
.sheet .ds-ft{display:flex;gap:12px;padding:10px 16px 0;}
.sheet .ds-btn{flex:1;min-height:50px;display:flex;align-items:center;justify-content:center;border-radius:15px;font-size:16px;font-weight:700;cursor:pointer;}
.sheet .ds-btn.cancel{background:var(--muted);color:#27433A;}
.sheet .ds-btn.ok{background:var(--emerald);color:#fff;}
.sheet .ds-btn.ok:active{opacity:.85;}
`;
document.head.appendChild(css);

const ICON={'小棠菜':'🥬','白菜':'🥬','空心菜':'🥬','菠菜':'🥬'};
const STMAP={pending:'待发货',packed:'待发货',shipped:'备货中',received:'已收货',done:'已完成',canceled:'已取消'};
const STCLASS={'待发货':'emerald','备货中':'amber','已收货':'mint','已完成':'sub','已取消':'red'};
const TABS=[
  {k:'send',label:'待发货',match:o=>o.status==='pending'||o.status==='packed'},
  {k:'recv',label:'备货中',match:o=>o.status==='shipped'},
  {k:'got',label:'已收货',match:o=>o.status==='received'},
  {k:'done',label:'已完成',match:o=>o.status==='done'},
  {k:'cancel',label:'已取消',match:o=>o.status==='canceled'},
];
/* 部分 SKU 取消 →「部分退款」：订单非整单取消且 ≥1 行 cancelQty>0；取消部分已原路退款、不计入订单金额（与 PC 同口径） */
const cxQty=l=>+l.cancelQty||0;
const isGift=l=>!!l.gift;
const paidLines=o=>(o.lines||[]).filter(l=>!isGift(l));   // 付费行（列表卡片的首行商品、种数只看付费行）
const isPartCx=o=>o.status!=='canceled'&&(o.lines||[]).some(l=>cxQty(l)>0);
const cxAmt=o=>(o.lines||[]).reduce((s,l)=>s+cxQty(l)*l.price,0);
const aftersOf=o=>(window.FM_MOD&&window.FM_MOD.afterOfOrder)?window.FM_MOD.afterOfOrder(o.id):[];
const XF=[{k:'all',label:'全部',m:()=>true},{k:'part',label:'部分退款',m:isPartCx},{k:'after',label:'有售后',m:o=>aftersOf(o).length>0}];
const TYPES=[{k:'all',label:'全部'},{k:'sale',label:'销售订单'},{k:'po',label:'采购订单'}];   /* 订单类型（锁价 2026-12-09）：销售订单与采购订单合在一个列表 */
const typeTag=o=>ordIsPO(o)?'<i class="ot po">采购订单</i>':'<i class="ot sale">销售订单</i>';
function listOf(k){const t=TABS.find(x=>x.k===k);return (window.FM.DB.orders||[]).filter(t.match);}

function card(o){
  const st=STMAP[o.status]||'待发货';
  const pl=paidLines(o),l0=pl[0]||{};
  return `<div class="oc" data-id="${o.id}">
    <div class="oh"><span class="buyer">${ordMask(o.client)}${typeTag(o)}</span>
      <span class="st ${STCLASS[st]}">${st}${o.status==='packed'?'<span class="sub2">已贴标</span>':''}</span></div>
    <div class="meta">
      <div class="ml"><span class="lk">订单号</span><span style="font-family:monospace">${o.id}${isPartCx(o)?'<i class="cx">部分退款</i>':''}${ordGiftQty(o)?'<i class="gf">赠</i>':''}</span></div>
      <div class="ml"><span class="lk">下单时间</span><span>${o.orderDate||'—'}</span></div>
      <div class="ml"><span class="lk">送达时间</span><span>${o.deliver} ${o.window}</span></div>
      <div class="ml"><span class="lk">入库仓库</span><span>${o.warehouse}<i class="sg">SG仓</i></span></div>
    </div>
    <div class="it"><div class="img">${ICON[l0.name]||'📦'}</div>
      <div class="ib"><div class="nm">${l0.name} ${l0.qty}${l0.unit}</div>
        <div class="rw">单价 <b>S$${(l0.price||0).toFixed(2)}/${l0.unit}</b></div>
        ${pl.length>1?`<div class="rw">等 ${pl.length} 种商品</div>`:''}
      </div></div>
    ${ordIsPO(o)?`<div class="foot"><span>共 ${pl.length} 种商品</span><span class="inc">预计收入<b class="disp">S$${ordIncome(o).toFixed(2)}</b></span></div>`:`<div class="foot"><span>共 ${pl.length} 种商品 · 订单金额 S$${o.amt.toFixed(2)}${ordDisc(o)>0?` · 商家补贴 -S$${ordDisc(o).toFixed(2)}`:''} · 实付金额 <b>S$${ordPaid(o).toFixed(2)}</b></span><span class="inc">预计收入<b class="disp">S$${ordIncome(o).toFixed(2)}</b></span></div>`}
  </div>`;
}

function openDetail(o){
  const st=STMAP[o.status]||'待发货';
  const steps=['待发货','备货中','已收货','已完成'];
  const cur=Math.max(0,steps.indexOf(st==='已取消'?'待发货':st));
  // 上游动作（客户取消/收货/订单完成/发起售后）不在订单列表行，挪进详情做“演示模拟”
  const foot=o.status==='pending'
    ?`<button class="btn" style="width:100%;background:var(--muted);color:var(--red)" onclick="od_cancel('${o.id}')">🔬 演示：模拟客户取消</button>`
    :o.status==='shipped'
    ?`<button class="btn" style="width:100%;background:var(--muted);color:#46604F" onclick="od_receive('${o.id}')">🔬 演示：模拟客户收货</button>`
    :o.status==='received'
    ?`<div style="display:flex;gap:12px"><button class="btn ghost" style="flex:1" onclick="od_after('${o.id}')">发起售后</button><button class="btn" style="flex:1;background:var(--muted);color:#46604F" onclick="od_done('${o.id}')">🔬 演示：模拟订单完成</button></div>`
    :'';
  pushPage({title:'订单详情',...(foot?{footer:foot}:{}),body:`
    <div class="odd-head"><div class="buyer">${ordMask(o.client)}${typeTag(o)}</div>
      <div class="st" style="color:var(--${STCLASS[st]==='emerald'?'emerald':STCLASS[st]==='amber'?'amber':STCLASS[st]==='red'?'red':'sub'})">${st}${o.status==='packed'?' · 已贴标待交接':''}</div></div>
    <div class="odd-tl">${steps.map((s,i)=>`<div class="n ${i<=cur&&o.status!=='canceled'?'on':''}"><div class="dot"></div>${s}</div>`).join('')}</div>
    <div class="odd-sec">商品明细</div>
    <div class="odd-card">${giftBlockHtml(o.lines,l=>l.qty,(k,l)=>{if(k==='hd')return GB_HD(l);if(k==='other')return GB_OTHER;if(k==='ref')return `<div class="odd-line" style="color:var(--sub)"><div><div class="nm" style="font-weight:600">${l.name}</div><div class="qp">同时计入本活动门槛，金额已在上方列出</div></div><div class="amt">${l.qty}${l.unit}</div></div>`;const bc=+l.bcrsContainers||0;const unitDep=bc*0.10;const cq=cxQty(l);return `<div class="odd-line"${cq>=l.qty?' style="background:#FBF6EC"':''}><div><div class="nm">${l.name}${isGift(l)?'<span class="gf">赠品</span>':''}${bc?' <span class="bcrs-b">BCRS</span>':''}${cq?`<span class="cx">${cq>=l.qty?'已取消':'部分取消'}</span>`:''}</div>${cq?`<div class="qp" style="color:var(--amber)">取消 ${cq}${l.unit} · ${l.cancelReason||''} · ${l.cancelAt||''}</div>`:''}${l.spec?`<div class="qp">规格 ${l.spec}</div>`:''}<div class="qp">S$${l.price.toFixed(2)}/${l.unit}${bc?` · 押金 S$${unitDep.toFixed(2)}/${l.unit}（${bc}容器×S$0.10）`:''}</div></div><div style="text-align:right"><div class="amt">${l.qty}${l.unit}</div>${bc?`<div class="qp" style="margin-top:3px">押金 S$${lineBcrs(l).toFixed(2)}</div>`:''}</div></div>`;})}</div>
    ${isPartCx(o)?`<div style="margin:10px 16px 0;padding:11px 14px;border-radius:14px;background:#FBF1DE;color:#7A5A12;font-size:12.5px;line-height:1.6"><b>部分退款</b>：已取消 SKU 已原路退款客户 <b>S$${cxAmt(o).toFixed(2)}</b>，不计入订单金额与预计收入。</div>`:''}
    <div class="odd-sec">配送信息</div>
    <div class="odd-card">
      <div class="odd-row"><span class="k">订单号</span><span style="font-family:monospace">${o.id}</span></div>
      <div class="odd-row"><span class="k">预计送达日</span><span>${o.deliver}</span></div>
      <div class="odd-row"><span class="k">送达时段</span><span>${o.window}</span></div>
      <div class="odd-row"><span class="k">入库仓库</span><span>${o.warehouse}</span></div>
      ${o.pickId?`<div class="odd-row"><span class="k">备货单</span><span style="font-family:monospace">${o.pickId}</span></div>`:''}
      ${o.deliveryId?`<div class="odd-row"><span class="k">送货单</span><span style="font-family:monospace">${o.deliveryId}</span></div>`:''}
      ${ordIsPO(o)&&window.FM_MOD.poRetOf&&window.FM_MOD.poRetOf(o.id).length?`<div class="odd-row"><span class="k" style="white-space:nowrap">退供单</span><span>${window.FM_MOD.poRetOf(o.id).map(g=>`<a class="asno" onclick="window.FM_MOD.poRetDetail('${g.no}')">${g.no}</a>`).join('')}</span></div>`:''}
      ${aftersOf(o).length?`<div class="odd-row"><span class="k">售后单号</span><span>${aftersOf(o).map(d=>`<a class="asno" onclick="window.FM_MOD.afterDetailByNo('${d.orderNo}')">${d.orderNo}</a>`).join('')}</span></div>`:''}
    </div>
    ${ordIsPO(o)?`<div class="odd-sec">金额</div>
    <div class="odd-card">
      <div class="odd-row"><span class="k">采购金额(未税)</span><span>S$${o.amt.toFixed(2)}</span></div>
      <div class="odd-row"><span class="k">采购金额(含税)<span style="font-size:11px;color:var(--sub)"> · GST 9%</span></span><span>S$${ordInclAmt(o).toFixed(2)}</span></div>
      <div class="odd-row"><span class="k">平台服务费</span><span style="color:var(--sub)">不收取</span></div>
      <div class="odd-row" style="font-weight:700"><span>预计收入</span><span style="color:var(--emerald-2)">S$${ordIncome(o).toFixed(2)}</span></div>
    </div>`:`<div class="odd-sec">金额（预估，以订单完成为准）</div>
    <div class="odd-card">
      <div class="odd-row"><span class="k">订单金额</span><span>S$${o.amt.toFixed(2)}</span></div>
      ${ordBcrs(o)>0?`<div class="odd-row"><span class="k">押金金额<span style="font-size:11px;color:var(--sub)"> · BCRS 过手不计收入</span></span><span>S$${ordBcrs(o).toFixed(2)}</span></div>`:''}
      <div class="odd-row"><span class="k">商家补贴${ordGiftVal(o)>0?`<span style="font-size:11px;color:var(--sub)"> · 含赠品 S$${ordGiftVal(o).toFixed(2)}</span>`:''}</span><span style="color:var(--red)">${ordDisc(o)>0?'-':''}S$${ordDisc(o).toFixed(2)}</span></div>
      <div class="odd-row"><span class="k">实付金额<span style="font-size:11px;color:var(--sub)"> · 订单金额 − 商家补贴</span></span><span style="font-weight:600">S$${ordPaid(o).toFixed(2)}</span></div>
      ${(o.platSub||0)>0?`<div class="odd-row"><span class="k">平台补贴</span><span style="color:var(--emerald-2)">+S$${(o.platSub||0).toFixed(2)}</span></div>`:''}
      <div class="odd-row"><span class="k">平台服务费(预估)<span style="font-size:11px;color:var(--sub)"> · 服务佣金+物流佣金</span></span><span style="color:var(--red)">${ordFee(o)>0?'-':''}S$${ordFee(o).toFixed(2)}</span></div>
      <div class="odd-row" style="font-weight:700"><span>预计收入(预估)</span><span style="color:var(--emerald-2)">S$${ordIncome(o).toFixed(2)}</span></div>
    </div>`}
    ${ordGiftQty(o)?`<div style="margin:10px 16px 0;padding:11px 14px;border-radius:14px;background:#EFEAFB;color:#4E3A8C;font-size:12.5px;line-height:1.6"><b>满赠赠品 ${ordGiftQty(o)} 件</b>由你出资：跟正常商品一样计入订单金额，赠品价值记入商家补贴，客户实付 0；赠品不收平台服务费。</div>`:''}
    <div style="height:16px"></div>`});
}
// 演示：上游动作模拟（客户收货 shipped→received、订单完成 received→done；发起售后=客户端动作占位）。改状态后重开详情反映变化。
window.od_receive=function(id){const o=(window.FM.DB.orders||[]).find(x=>x.id===id);if(!o)return;o.status='received';toast('客户已收货','ok');window.FM.popPage();openDetail(o);};
window.od_done=function(id){const o=(window.FM.DB.orders||[]).find(x=>x.id===id);if(!o)return;o.status='done';o.doneDate='07-02';toast('订单已完成（完成后 3 天结算）','info');window.FM.popPage();openDetail(o);};
window.od_after=function(id){toast('发起售后为客户端动作，此处演示占位','info');};
// 演示：客户在待发货取消（BR-24）→ 整单退款 + 备货单该单移除(SKU应备量实时扣减)，备货单空则作废
window.od_cancel=function(id){const o=(window.FM.DB.orders||[]).find(x=>x.id===id);if(!o||o.status!=='pending')return;
  window.FM.confirmDialog({title:'模拟客户取消',danger:1,body:`客户在待发货取消 ${o.id}，整单取消并全额退款 S$${o.amt.toFixed(2)}；该单从备货单移除、SKU 应备量实时扣减，备货单若无单则作废。`,okText:'确认取消并退款',onOk:()=>{const pk=window.FM.cancelOrder(id);toast('已取消，全额退款'+(pk&&pk.status==='已作废'?'；备货单 '+pk.id+' 已作废':''),'ok');window.FM.popPage();openDetail(o);}});};

function renderList(container,inTab){
  container.innerHTML=`
    ${inTab?`<div class="hm-top" style="padding:14px 20px 4px"><div class="hm-store"><div class="nm disp" style="font-size:24px">订单</div></div><div class="hm-bell">${svg('search')}</div></div>`:''}
    <div class="od-bar">
      <div class="od-fl on" data-f="status">订单状态${svg('back','style="transform:rotate(-90deg)"')}</div>
      <div class="od-fl" data-f="time">订单时间${svg('back','style="transform:rotate(-90deg)"')}</div>
      <div class="od-fl" data-f="xf">退款售后${svg('back','style="transform:rotate(-90deg)"')}</div>
      <div class="od-fl" data-f="wh">全部仓库${svg('back','style="transform:rotate(-90deg)"')}</div>
    </div>
    <div class="od-ty">${TYPES.map(t=>`<span class="c ${t.k==='all'?'on':''}" data-ty="${t.k}">${t.label}</span>`).join('')}</div>
    <div class="od-list" id="ol"></div>`;
  const list=container.querySelector('#ol');
  const statusFl=container.querySelector('[data-f="status"]');
  const timeFl=container.querySelector('[data-f="time"]');
  const whFl=container.querySelector('[data-f="wh"]');
  const xfFl=container.querySelector('[data-f="xf"]');
  const state={statusK:'send',date:{type:'all'},xf:'all',ty:'all'};

  // 订单时间筛选：按 orderDate(下单日期) 精确匹配单个日期，不支持区间；与订单状态 tab 叠加生效
  const matchDate=(o)=>{const f=state.date;if(f.type!=='day')return true;return (o.orderDate||'')===f.day;};
  const matchXf=(o)=>XF.find(x=>x.k===state.xf).m(o);   // 退款售后：全部 / 部分退款 / 有售后，与状态、时间叠加
  const matchTy=(o)=>state.ty==='all'||(state.ty==='po')===ordIsPO(o);   /* 订单类型：全部 / 销售订单 / 采购订单，与其他筛选叠加 */
  const dataNow=()=>listOf(state.statusK).filter(matchDate).filter(matchXf).filter(matchTy);

  const paintList=()=>{
    const t=TABS.find(x=>x.k===state.statusK),data=dataNow();
    if(!data.length){const noDate=state.date.type!=='day';list.innerHTML=`<div class="empty"><div class="ei">${svg('receipt')}</div><h4>暂无${t.label}订单</h4><p>${noDate?'该状态下还没有订单，换个筛选条件看看':state.date.day+' 没有'+t.label+'订单，换个日期试试'}</p></div>`;return;}
    list.innerHTML=data.map(card).join('');
    list.querySelectorAll('.oc').forEach(c=>c.onclick=()=>openDetail(data.find(o=>o.id===c.dataset.id)));
  };
  const draw=()=>{list.innerHTML=skel(3);setTimeout(paintList,300);};

  // 订单状态：sheet 计数已叠加当前时间筛选
  statusFl.onclick=()=>sheet(TABS.map(t=>({label:`${t.label}（${listOf(t.k).filter(matchDate).filter(matchXf).length}）`,onClick:()=>{state.statusK=t.k;statusFl.firstChild.textContent=t.label;draw();}})));

  // 订单时间：选单个日期（不支持区间、不支持不限时间）
  timeFl.onclick=()=>openDatePick(state.date.type==='day'?state.date.day:TODAY,
    (day)=>{state.date={type:'day',day};timeFl.firstChild.textContent=day;timeFl.classList.add('on');draw();});

  xfFl.onclick=()=>sheet(XF.map(x=>({label:`${x.label}（${listOf(state.statusK).filter(matchDate).filter(x.m).length}）`,onClick:()=>{state.xf=x.k;xfFl.firstChild.textContent=x.k==='all'?'退款售后':x.label;xfFl.classList.toggle('on',x.k!=='all');draw();}})));
  whFl.onclick=()=>toast('选择入库仓库');
  container.querySelectorAll('.od-ty .c').forEach(c=>c.onclick=()=>{state.ty=c.dataset.ty;container.querySelectorAll('.od-ty .c').forEach(x=>x.classList.toggle('on',x===c));draw();});
  draw();
}

// 订单时间·选单个日期：底部弹窗(bottom sheet，不新开页) — 原生 date 输入 + 今天快捷（按日期筛选，不支持区间、不支持不限时间）
function openDatePick(cur,onPick){
  const m=document.createElement('div');m.className='sheet-mask';
  m.innerHTML=`<div class="sheet" style="padding:0 0 14px">
    <div class="ds-hd">选择订单日期<span class="ds-sub">按日期筛选，不支持区间</span></div>
    <div style="padding:14px 16px 4px">
      <div class="dr-quick"><span class="q" data-day="${TODAY}">今天</span></div>
      <div class="dr-fld"><span class="dl">订单日期</span><input type="date" id="ds-day" value="${cur||TODAY}" max="${TODAY}"></div>
    </div>
    <div class="ds-ft"><div class="ds-btn cancel" id="ds-cancel">取消</div><div class="ds-btn ok" id="ds-ok">确定</div></div>
  </div>`;
  document.querySelector('.phone').appendChild(m);
  const day=m.querySelector('#ds-day');
  m.querySelectorAll('.dr-quick .q').forEach(q=>q.onclick=()=>{day.value=q.dataset.day;});
  m.querySelector('#ds-cancel').onclick=()=>m.remove();
  m.querySelector('#ds-ok').onclick=()=>{if(!day.value){toast('请选择日期');return;}m.remove();onPick(day.value);};
  m.onclick=e=>{if(e.target===m)m.remove();};   // 点遮罩关闭
}

function openOrderPush(){pushPage({title:'订单列表',body:'<div id="op"></div>',mount:(p)=>renderList(p.querySelector('#op'),false)});}

window.FM_MOD=window.FM_MOD||{};
window.FM_MOD.order=openOrderPush;                         // 金刚区入口
window.FM_MOD.orderInline=(c)=>renderList(c,true);         // 底部「订单」Tab
})();
