/* Food Max 商家端 v2 · 对账结算模块（商家视角）
   PC 对齐(2026-07)：完全按 PC 商家管理系统「对账结算」口径重构——
   结算单（周期由商家结算方式决定，不固定按月）· 绿鲜源蔬果
   列表字段/状态/详情构成/清分进度 与 PC 一致。
   v2.0：结算单生成后=待商家认可，商家在列表卡片点「认可账单」(二次确认·不可逆)才推财务打款并自动开服务费票；
   无超时自动认可；认可入口只在列表，详情页只读。进度节点去掉「开票」。历史单 已结清(只读)。金额 S$。 */
(function(){
const {pushPage,popPage,toast,sheet,svg,skel,confirmDialog}=window.FM;

const css=document.createElement('style');
css.textContent=`
.se-topbar{display:flex;align-items:center;padding:0 18px 8px;font-size:12.5px;color:var(--sub);}
.se-list{padding:0 16px 24px;}
.se-bill{background:#fff;border-radius:18px;padding:16px;margin-bottom:12px;box-shadow:var(--sh-sm);cursor:pointer;}
.se-bill .bd{min-width:0;}
.se-bill .r1{display:flex;align-items:center;gap:8px;}
.se-bill .no{font-size:14px;font-weight:700;color:#27433A;font-family:'Lora',serif;}
.se-bill .rng{font-size:12px;color:var(--sub);margin-top:3px;}
.se-bill .big{font-size:25px;font-weight:700;color:var(--emerald-2);margin:9px 0 2px;}
.se-bill .big .c{font-size:15px;opacity:.8;margin-right:2px;}
.se-bill .glbl{font-size:11.5px;color:var(--sub);}
.se-bill .r2{display:flex;align-items:center;font-size:12px;color:var(--sub);margin-top:11px;padding-top:11px;border-top:1px solid var(--line);}
.se-bill .r2 .ar{margin-left:auto;color:var(--sub);}
.se-chip{font-size:11px;font-weight:700;padding:2px 9px;border-radius:8px;white-space:nowrap;}
.se-c-blue{background:#EAF1FF;color:#2563EB;}
.se-c-green{background:var(--mint-soft);color:var(--emerald-2);}
.se-c-amber{background:var(--amber-soft);color:#B45309;}
.se-c-gray{background:var(--muted);color:var(--sub);}
/* 详情 */
.se-dhead{text-align:center;padding:6px 16px 2px;}
.se-dhead .no{font-size:13px;color:var(--sub);font-weight:600;}
.se-dhead .big{font-size:34px;font-weight:700;color:var(--emerald-2);margin:8px 0 3px;}
.se-dhead .big .c{font-size:20px;opacity:.8;margin-right:3px;}
.se-dhead .lbl{font-size:12px;color:var(--sub);}
/* 进度条 */
.se-steps{display:flex;margin:14px 16px 2px;}
.se-steps .s{flex:1;text-align:center;position:relative;font-size:10.5px;color:var(--sub);}
.se-steps .s .d{width:16px;height:16px;border-radius:50%;background:var(--muted);margin:0 auto 5px;border:2px solid var(--muted);}
.se-steps .s.done .d{background:var(--emerald);border-color:var(--emerald);}
.se-steps .s.cur .d{background:#fff;border-color:var(--emerald);}
.se-steps .s.cur{color:var(--emerald-2);font-weight:700;}
.se-steps .s::before{content:"";position:absolute;top:7px;left:-50%;width:100%;height:2px;background:var(--muted);z-index:0;}
.se-steps .s:first-child::before{display:none;}
.se-steps .s.done::before,.se-steps .s.cur::before{background:var(--emerald);}
.se-steps .s .d{position:relative;z-index:1;}
.se-card{background:#fff;border-radius:18px;margin:12px 16px;padding:6px 16px 12px;box-shadow:var(--sh-sm);}
.se-ct{font-size:15px;font-weight:700;padding:12px 0 6px;}
.se-ct .desc{font-size:11.5px;color:var(--sub);font-weight:500;margin-left:6px;}
.se-row{display:flex;align-items:baseline;padding:11px 0;border-top:1px solid var(--line);font-size:14px;}
.se-row .k{color:#27433A;font-weight:600;}
.se-row .v{margin-left:auto;font-weight:600;}
.se-row .v.neg{color:var(--red);}
.se-row .v .eq{display:block;font-size:11px;color:var(--sub);font-weight:500;margin-top:2px;text-align:right;}
.se-row.brand .v{color:var(--emerald-2);font-size:17px;}
.se-idn{background:var(--muted);border-radius:10px;padding:9px 12px;margin:8px 0 2px;font-size:12px;color:#46604F;text-align:center;}
.se-tip{background:#EAF1FF;color:#2563EB;border-radius:10px;padding:9px 12px;margin:8px 0 2px;font-size:12px;line-height:1.5;}
.se-tw{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:6px -4px 0;}
.se-tw::-webkit-scrollbar{display:none;}
.se-tbl{border-collapse:collapse;font-size:12px;min-width:max-content;width:100%;}
.se-tbl th,.se-tbl td{padding:9px 10px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--line);}
.se-tbl th{color:var(--sub);font-weight:600;background:var(--muted);}
.se-tbl th:first-child,.se-tbl td:first-child{text-align:left;}
.se-tbl td.neg{color:var(--red);}
.se-tbl tr.sub td{font-weight:700;color:var(--emerald-2);border-top:1.5px solid var(--line);border-bottom:none;}
/* 清分腿 */
.se-leg{padding:13px 0;border-top:1px solid var(--line);}
.se-leg:first-child{border-top:none;}
.se-leg .lt{display:flex;align-items:center;gap:8px;}
.se-leg .lt .nm{font-size:14px;font-weight:700;}
.se-leg .lt .am{margin-left:auto;font-size:15px;font-weight:700;color:var(--emerald-2);}
.se-leg .payee{font-size:12px;color:var(--sub);margin-top:6px;line-height:1.5;}
.se-leg .sts{display:flex;gap:7px;margin-top:8px;flex-wrap:wrap;}
.se-legend{font-size:11.5px;color:var(--sub);line-height:1.9;padding:2px 0 4px;}
.se-legend b{color:#27433A;}
.se-pend{background:var(--amber-soft);color:#B45309;font-size:12.5px;line-height:1.6;padding:11px 13px;border-radius:14px;margin-bottom:12px;}
.se-bill .se-ok{width:100%;margin-top:12px;}
.se-cfm{text-align:left;}
.se-cfm-no{font-size:12.5px;color:var(--sub);font-weight:600;margin-bottom:8px;}
.se-cfm-r{display:flex;justify-content:space-between;gap:12px;font-size:13px;padding:6px 0;border-top:1px solid var(--line);}
.se-cfm-r:first-of-type{border-top:none;}
.se-cfm-r.net{border-top:1.5px solid var(--line);font-weight:700;color:var(--emerald-2);font-size:15px;padding-top:8px;}
.se-cfm-ul{margin:10px 0 0;padding-left:18px;font-size:12px;color:var(--sub);line-height:1.6;}
.se-cfm-ul li{margin-bottom:4px;}
.se-cfm-ul li.warn{color:var(--red);}
`;
document.head.appendChild(css);

// ── 数据（与 PC「对账结算」DB.bill / billsHistory 完全一致）───────────
const ME={payee:'绿鲜源蔬果 Pte Ltd',bank:'DBS ****8821'};
// 当期结算单（v1.4：generated 待认可 → 商家认可后 confirmed 待付款）
// repl = 平台补采扣款（含税）：送货到仓少货、由平台自营现货补货的缺口，按 含税售价×(1+加价率) 视同商家向平台采购，结算直接抵扣
const CUR={period:'2026年6月',no:'ST202606-M0815',range:'2026-06-01 ~ 06-30',genDate:'2026-07-01',status:'generated',confirmAt:'',confirmBy:'',
  gross:47530.00,reverse:314.40,feeSvc:1188.25,feeLogi:712.95,repl:44.60,replCnt:3,fine:720.00,fineCnt:3,fill:98.40,fillCnt:2,net:44225.40,payTime:'',
  // 业务调整：运营平台建单推送、清结算按生效日期归期进本单；dir +1 平台补给商家 / −1 从结算扣回；amt 含税金额恒正
  adjust:[{no:'ADJ-SG-20260612-001',type:'平台活动补贴',dir:1,amt:120.00,ded:'账扣',biz:'',at:'2026-06-12 18:30'},
          {no:'ADJ-SG-20260618-002',type:'质量问题扣款',dir:-1,amt:64.00,ded:'账扣',biz:'QC-26061801',at:'2026-06-18 09:12'},
          {no:'ADJ-SG-20260625-001',type:'佣金差额调整',dir:-1,amt:300.00,ded:'票扣',biz:'SVC-INV-2026-702',at:'2026-06-25 14:05'}],
  // 退货赔付单（差异赔付 / 申诉赔付）：运营推送清结算后进结算单，计入应结金额，不涉及开票（与 PC comp[] 同）
  comp:[{no:'RC-20260618-317',amt:18.00,biz:'TKD2026061808190012',at:'2026-06-18 15:20'}],
  items:[['订单货款（含历史）',94,47530.00],['逆向扣减（售后判商家责）',3,-314.40],['平台抽佣·服务佣金（按品类佣金率）',92,-1188.25],['物流抽佣·物流佣金（按品类佣金率）',92,-712.95],['平台补采扣款（含税）',3,-44.60],['缺货罚款',3,-720.00],['售后补货扣款（含税）',2,-98.40],['业务调整 · 平台补款',1,120.00],['业务调整 · 平台扣款',2,-364.00],['退货赔付',1,18.00]]};
const HIST=[
  {period:'2026年5月',no:'ST202605-M0815-R2',range:'2026-05-01 ~ 05-31',genDate:'2026-06-01',status:'paid',updatedAt:'2026-06-02 16:20',
   // 结算单重出（BR-15）：旧版本不进列表，只在详情「历史版本」可查；对商家不出现「作废」字样（与 PC prev[] 同）
   prev:[{no:'ST202605-M0815',genAt:'2026-06-01 09:00',updatedAt:'2026-06-02 16:20',reason:'缺货罚款单 FN20260515003（2 件 S$80.00）经核实撤销，平台重新出单',net:41478.00}],
   
   gross:44180.00,reverse:210.00,feeSvc:1104.50,feeLogi:662.70,repl:118.60,replCnt:2,fine:560.00,fineCnt:2,fill:55.20,fillCnt:1,net:41558.00,
   adjust:[{no:'ADJ-SG-20260520-001',type:'错账补回',dir:1,amt:80.00,ded:'账扣',biz:'#SG20260512033',at:'2026-05-20 11:02'}],
   comp:[{no:'RC-20260521-208',amt:9.00,biz:'SH20260518001',at:'2026-05-21 10:05'}],payTime:'2026-06-03 09:12 已到账 DBS ****8821',
   items:[['订单货款（含历史）',88,44180.00],['逆向扣减（售后判商家责）',1,-210.00],['平台抽佣·服务佣金（按品类佣金率）',86,-1104.50],['物流抽佣·物流佣金（按品类佣金率）',86,-662.70],['平台补采扣款（含税）',2,-118.60],['缺货罚款',2,-560.00],['售后补货扣款（含税）',1,-55.20],['业务调整 · 平台补款',1,80.00],['退货赔付',1,9.00]]},
  {period:'2026年4月',no:'ST202604-M0815',range:'2026-04-01 ~ 04-30',genDate:'2026-05-01',status:'paid',
   gross:39650.00,reverse:0,feeSvc:991.25,feeLogi:594.75,net:38064.00,payTime:'2026-05-06 09:08 已到账 DBS ****8821',
   items:[['订单货款（含历史）',80,39650.00],['逆向扣减（售后判商家责）',0,0],['平台抽佣·服务佣金（按品类佣金率）',80,-991.25],['物流抽佣·物流佣金（按品类佣金率）',80,-594.75]]},
];
const rows=()=>[CUR,...HIST];
// 业务调整按方向汇总：d=1 补款合计、d=-1 扣款合计（均为正数）
const adjOf=(b,d)=>(b.adjust||[]).filter(a=>a.dir==d);
const adjSum=(b,d)=>adjOf(b,d).reduce((s,a)=>s+a.amt,0);
const compSum=b=>(b.comp||[]).reduce((s,a)=>s+a.amt,0);   // 退货赔付（差异赔付 + 申诉赔付，加款）
const compType=no=>{const r=(window.FM_MOD.retCompSrc?window.FM_MOD.retCompSrc():[]).find(x=>x.compNo===no);return r?r.type:'退货赔付';};
const money=n=>'S$'+(+n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const statusChip=b=>{
  if(b.status=='paid')return `<span class="se-chip se-c-green">已结清</span>`;
  if(b.status=='generated')return `<span class="se-chip se-c-amber">待认可</span>`;
  return `<span class="se-chip se-c-blue">待付款</span>`;
};
// 认可账单（BR-03b）：入口只在列表卡片，详情页只读；二次确认·不可逆。
// 认可后并行两条线：① 推平台财务打款 ② 就本期服务佣金自动开服务费发票（feeSvc=0 不开）。
function askConfirmBill(after){
  const b=CUR;
  if(b.status!='generated'){toast('本单已认可，无需重复操作');return;}
  const rows=[['汇总总额（GMV）',b.gross],['逆向扣减（售后判商家责）',-(b.reverse||0)],
    [(b.feeSvc||0)>0?'平台抽佣 · 服务佣金':'平台抽佣 · 服务佣金（免佣期）',-(b.feeSvc||0)],
    [(b.feeLogi||0)>0?'物流抽佣 · 物流佣金':'物流抽佣 · 物流佣金（免佣期）',-(b.feeLogi||0)]]
    .concat((b.repl||0)>0?[['平台补采扣款（含税）',-b.repl]]:[])
    .concat((b.fine||0)>0?[['缺货罚款',-b.fine]]:[])
    .concat((b.fill||0)>0?[['售后补货扣款（含税）',-b.fill]]:[])
    .concat(adjSum(b,1)>0?[['业务调整 · 平台补款',adjSum(b,1)]]:[])
    .concat(adjSum(b,-1)>0?[['业务调整 · 平台扣款',-adjSum(b,-1)]]:[])
    .concat(compSum(b)>0?[['退货赔付',compSum(b)]]:[])
    .concat((b.pick||0)>0?[['取货运费（物流服务费·含税）',-b.pick]]:[]);
  const tbl=rows.map(r=>`<div class="se-cfm-r"><span>${r[0]}</span><b style="${r[1]<0?'color:var(--red)':''}">${r[1]<0?'-':''}${money(Math.abs(r[1]))}</b></div>`).join('');
  confirmDialog({title:'认可账单',okText:'确认认可',
    body:`<div class="se-cfm">
      <div class="se-cfm-no">${b.no} · ${b.range}</div>
      ${tbl}
      <div class="se-cfm-r net"><span>应清算给供应商</span><b>${money(b.net)}</b></div>
      <ul class="se-cfm-ul">
        <li>认可即视为对账无误，账单<b>立即推送平台财务</b>进入打款</li>
        <li>${b.feeSvc>0?`同时就本期服务佣金 <b>${money(b.feeSvc)}</b> 自动开具服务费发票（GST 9%，在「我的 → 发票管理 → 服务费发票」查看下载）`:'本期处免佣期，服务佣金为 0，不开具服务费发票'}</li>
        ${(b.pick||0)>0?`<li>本结算单的取货运费 <b>${money(b.pick)}</b> 已在结算单生成时单独开具物流服务费发票（含 9% GST，在「开票管理 › 物流服务费」查看下载）</li>`:''}
        <li class="warn"><b>认可后不可撤回</b>；有异议请先线下联系平台运营 / 客服，先不要认可</li>
      </ul>
    </div>`,
    onOk:()=>{
      const n=new Date(),z=x=>String(x).padStart(2,'0');
      b.status='confirmed';
      b.confirmAt=`${n.getFullYear()}-${z(n.getMonth()+1)}-${z(n.getDate())} ${z(n.getHours())}:${z(n.getMinutes())}`;
      b.confirmBy='陈店主（商家 App）';
      const due=new Date(n.getTime()+30*864e5);   // 预计到账 = 认可日 + 结算账期（月结 30 天）
      b.expectedPayDate=`${due.getFullYear()}-${z(due.getMonth()+1)}-${z(due.getDate())}`;
      const pInv=null;   // 物流服务费发票在结算单生成时已开
      toast((b.feeSvc>0?'已认可，账单已推送财务；服务费发票已自动开具':'已认可，账单已推送财务')+(pInv?'；物流服务费发票已开具':''));
      after&&after();
    }});
}

// ── 1. 结算单列表 ─────────────────────────────────
function openSettle(){
  pushPage({title:'对账结算',body:`
    <div class="se-topbar"><span id="se-cnt"></span></div>
    <div class="se-list" id="sl"></div>`,
    mount:(p)=>{
      const l=p.querySelector('#sl');
      function drawList(){
        const rs=rows();
        p.querySelector('#se-cnt').textContent=`共 ${rs.length} 张 · 点卡片看详情`;
        l.innerHTML=(CUR.status=='generated'?`<div class="se-pend">📝 本期账单 <b>${CUR.no}</b>（${CUR.range}）待你核对认可，应清算 <b>${money(CUR.net)}</b>。认可后平台才会打款并开具服务费发票；如有异议请先线下联系平台运营 / 客服，不要认可。</div>`:'')
        +rs.map((b,i)=>`<div class="se-bill" data-i="${i}">
          <div class="bd">
            <div class="r1"><span class="no">${b.no}${(b.prev||[]).length?' <span class="se-chip se-c-gray">已更新</span>':''}</span>${statusChip(b)}</div>
            <div class="rng">${b.range}</div>
            <div class="big disp"><span class="c">S$</span>${money(b.net).slice(2)}</div>
            <div class="glbl">应清算给供应商（到手货款）${(b.pick||0)>0?` · 含取货运费 −${money(b.pick)}`:''}${compSum(b)>0?` · 退货赔付 +${money(compSum(b))}`:''}</div>
            <div class="r2">平台抽佣 ${money(b.feeSvc+b.feeLogi)} · ${b.status=='paid'?b.payTime:(b.status=='confirmed'&&b.expectedPayDate?'预计 '+b.expectedPayDate+' 前到账':'待认可')}<span class="ar">›</span></div>
            ${b.status=='generated'?`<button class="btn primary se-ok" data-ok="1">认可账单</button>`:''}
          </div>
        </div>`).join('');
        l.querySelectorAll('.se-bill').forEach(c=>c.onclick=e=>{
          if(e.target.closest('[data-ok]')){e.stopPropagation();askConfirmBill(drawList);return;}
          openDetail(rows()[+c.dataset.i]);
        });
      }
      l.innerHTML=skel(3);
      setTimeout(drawList,420);
    }});
}

// ── 2. 结算单详情（构成 + 账单构成 + 清分进度，对齐 PC）──
function openDetail(b){
  const isCur=b===CUR;
  // 进度节点去掉「开票」；商家认可是必经一步——未认可停在第 1 节点
  const STEPS=['平台生成','商家认可','校验付款','打款完成'];
  const idx=b.status=='paid'?STEPS.length:(b.status=='generated'?1:2);
  const payTag=b.status=='paid'?`<span class="se-chip se-c-green">已清分 · 已到账</span>`
    :`<span class="se-chip se-c-amber">已清分 · 待打款</span>`;
  const svcTag=(b.feeSvc>0)?(b.status=='generated'?`<span class="se-chip se-c-amber">认可后自动开票</span>`:`<span class="se-chip se-c-green">发票 已开</span>`)
    :`<span class="se-chip se-c-gray">免佣期 · 无服务费</span>`;
  const foot=`<button class="btn primary" id="se-close">关闭</button>`;
  pushPage({title:'结算单详情',body:`
    <div class="se-dhead">
      <div class="no">${b.no} · ${b.range} ${statusChip(b)}${(b.prev||[]).length?`<span id="se-his" style="float:right;font-weight:600;color:var(--emerald-2);cursor:pointer">历史版本 ›</span>`:''}</div>
      <div class="big disp"><span class="c">S$</span>${money(b.net).slice(2)}</div>
      <div class="lbl">应清算给供应商（到手货款）</div>
    </div>
    ${isCur?`<div class="se-steps">${STEPS.map((s,i)=>`<div class="s ${i<idx?'done':i==idx?'cur':''}"><div class="d"></div>${s}</div>`).join('')}</div>`:''}

    <div class="se-card">
      <div class="se-ct">结算单构成<span class="desc">应清算给供应商 = 汇总总额 − 逆向 − 抽佣 − 扣款项${(b.adjust||[]).length?' ± 业务调整':''}${compSum(b)>0?' + 退货赔付':''}</span></div>
      <div class="se-row"><span class="k">汇总总额（GMV）</span><span class="v">${money(b.gross)}</span></div>
      <div class="se-row"><span class="k">逆向扣减（售后退款·判商家责）</span><span class="v neg">-${money(b.reverse)}</span></div>
      <div class="se-row"><span class="k">平台抽佣（服务佣金）${b.feeSvc>0?'':'· 免佣期'}</span><span class="v neg">-${money(b.feeSvc)}</span></div>
      <div class="se-row"><span class="k">物流抽佣（物流佣金）${b.feeLogi>0?'':'· 免佣期'}</span><span class="v neg">-${money(b.feeLogi)}</span></div>
      ${(b.repl||0)>0?`<div class="se-row"><span class="k">平台补采扣款（含税 · ${b.replCnt} 单）</span><span class="v neg">-${money(b.repl)}<span class="eq">自营商品原定价，不加价</span></span></div>`:''}
      ${(b.fine||0)>0?`<div class="se-row"><span class="k">缺货罚款（${b.fineCnt} 单）</span><span class="v neg">-${money(b.fine)}<span class="eq">缺口件数 × S$40/件</span></span></div>`:''}
      ${(b.fill||0)>0?`<div class="se-row"><span class="k">售后补货扣款（含税 · ${b.fillCnt} 单）</span><span class="v neg">-${money(b.fill)}<span class="eq">自营商品原定价，不加价 · 不计罚款</span></span></div>`:''}
      ${adjSum(b,1)>0?`<div class="se-row"><span class="k">业务调整 · 平台补款（${adjOf(b,1).length} 单）</span><span class="v" style="color:var(--emerald-2)">+${money(adjSum(b,1))}</span></div>`:''}
      ${adjSum(b,-1)>0?`<div class="se-row"><span class="k">业务调整 · 平台扣款（${adjOf(b,-1).length} 单）</span><span class="v neg">-${money(adjSum(b,-1))}</span></div>`:''}
      ${compSum(b)>0?`<div class="se-row"><span class="k">退货赔付（${b.comp.length} 单）</span><span class="v" style="color:var(--emerald-2)">+${money(compSum(b))}<span class="eq">计入应结金额</span></span></div>`:''}
      ${(b.pick||0)>0?`<div class="se-row"><span class="k">取货运费（${b.pickCnt} 张账单）</span><span class="v neg">-${money(b.pick)}<span class="eq">物流服务费 · 单独开票</span></span></div>`:''}
      <div class="se-row brand"><span class="k">应清算给供应商</span><span class="v">${money(b.net)}</span></div>
      <div class="se-idn">${money(b.net)} + ${money(b.reverse+b.feeSvc+b.feeLogi+(b.repl||0)+(b.fine||0)+(b.fill||0)+(b.pick||0)+adjSum(b,-1))}${adjSum(b,1)+compSum(b)>0?` − ${money(adjSum(b,1)+compSum(b))}`:''} = ${money(b.gross)} ✓ 勾稽平</div>
      ${(b.repl||0)>0?`<div class="se-tip">本期含<b>平台补采扣款 ${money(b.repl)}</b>（${b.replCnt} 单）——你送货到仓少货、由平台自营现货补货的部分，视同你向平台采购；<b>少货不下调 GMV 与抽佣</b>。<span id="se-repl-lk" style="font-weight:700;cursor:pointer">查看平台补采单 ›</span></div>`:''}
      ${(b.fill||0)>0?`<div class="se-tip">本期含<b>售后补货扣款 ${money(b.fill)}</b>（${b.fillCnt} 单）——客户签收后发现缺货、判你责且要求补货不退款，由平台<b>自营现货补发</b>给客户的部分，按自营商品原定价计价、<b>不计缺货罚款</b>；自营库存不足转退款的部分已计入上方<b>逆向扣减</b>。<span id="se-fill-lk" style="font-weight:700;cursor:pointer">查看售后补货单 ›</span></div>`:''}
    </div>

    ${(b.adjust||[]).length?`<div class="se-card">
      <div class="se-ct">业务调整明细<span class="desc">${b.adjust.length} 单 · 一单一行 · 只读</span></div>
      ${b.adjust.map(a=>`<div class="se-row" style="align-items:flex-start"><span class="k">${a.type} <span class="se-chip se-c-gray">${a.ded}</span><br><span style="font-size:11.5px;color:var(--sub)">${a.no}${a.biz?' · 关联 '+a.biz:''} · 生效 ${a.at.slice(0,10)}</span></span><span class="v ${a.dir<0?'neg':''}" style="${a.dir>0?'color:var(--emerald-2)':''}">${a.dir>0?'+':'-'}${money(a.amt)}</span></div>`).join('')}
      <div class="se-tip">业务调整是平台与你线下确认后创建的补款 / 扣款单，按<b>生效日期</b>归入本期结算：<b>平台补款</b>加到应清算金额，<b>平台扣款</b>从中扣除。<b>账扣</b>不开发票；<b>票扣</b>会对关联的原发票开票调整，金额以含税计。业务调整不计 GMV、不计抽佣；有异议请先联系对接运营，先不要认可。</div>
    </div>`:''}
    ${compSum(b)>0?`<div class="se-card"><div class="se-ct">退货赔付<span class="desc">${b.comp.length} 单 · 差异赔付 / 申诉赔付</span></div>
      ${b.comp.map(c=>`<div class="se-row" style="align-items:flex-start"><span class="k">${c.no}<br><span style="font-size:11.5px;color:var(--sub)">${compType(c.no)} · 关联 ${c.biz} · 生成 ${c.at.slice(0,10)}</span></span><span class="v" style="color:var(--emerald-2)">+${money(c.amt)}</span></div>`).join('')}
      <div class="se-tip">赔付单由平台推送进本结算单，<b>已计入应结金额</b>，随本结算单打款。<span id="se-rc-lk" style="font-weight:700;cursor:pointer">查看退货赔付 ›</span></div></div>`:''}

    ${(b.pick||0)>0?(()=>{const inv=window.FM_MOD.pickfeeInv?FM_MOD.pickfeeInv(b.no):null;return `<div class="se-card"><div class="se-ct">取货运费<span class="desc">${b.pickCnt} 张账单 · 只读</span></div>
      ${(b.pickBills||[]).map(x=>`<div class="se-row" style="align-items:flex-start"><span class="k">${x.no}<br><span style="font-size:11.5px;color:var(--sub)">${x.shop||''} · 结算周期 ${x.range}</span></span><span class="v neg">-${money(x.amt)}</span></div>`).join('')}
      <div class="se-tip">平台去批发市场帮你取货的运费，按周出账后推送进本结算单，从货款中扣除。<b>物流服务费发票按本结算单单独开一张</b>（含 9% GST），不和服务费发票合开：${inv?`已开具 <b>${inv.invNo}</b>`:'随结算单开票'}。<span id="se-pf-lk" style="font-weight:700;cursor:pointer">查看取货运费 ›</span></div></div>`;})():''}

    <div class="se-card">
      <div class="se-ct">账单构成<span class="desc">按类目汇总</span></div>
      <div class="se-tw"><table class="se-tbl">
        <thead><tr><th>类目</th><th>笔数</th><th>金额</th></tr></thead>
        <tbody>${b.items.map(it=>`<tr><td>${it[0]}</td><td>${it[1]}</td><td class="${it[2]<0?'neg':''}">${it[2]<0?'-':''}${money(Math.abs(it[2]))}</td></tr>`).join('')}
          <tr class="sub"><td>应清算给供应商</td><td>—</td><td>${money(b.net)}</td></tr>
        </tbody></table></div>
    </div>

    ${(()=>{const R=(window.FM_MOD.billInvoices?FM_MOD.billInvoices(b.no,(b.adjust||[]).map(a=>a.no)):[]);
      const lg=window.FM_MOD.pickfeeInv&&FM_MOD.pickfeeInv(b.no);
      if(lg)R.splice(R.filter(r=>r.dir=='fwd').length,0,{dir:'fwd',kind:'物流服务费发票',no:lg.invNo,ref:'',date:(lg.at||'').slice(0,10),total:lg.amt,open:null});
      const fwd=R.filter(r=>r.dir=='fwd'),cn=R.filter(r=>r.dir=='cn');
      b._inv=R;
      const row=(r,i)=>`<div class="se-row" style="align-items:flex-start"><span class="k">${r.no}<br><span style="font-size:11.5px;color:var(--sub);font-weight:500">${r.kind}${r.dir=='cn'?' · 冲 '+r.against+'<br>'+r.src:''}${r.ref?' · '+r.ref:''} · ${r.date}</span></span><span class="v ${r.dir=='cn'?'neg':''}">${money(r.total)}<span class="eq" data-sinv="${R.indexOf(r)}" style="color:var(--emerald-2);font-weight:700;cursor:pointer">预览 ›</span></span></div>`;
      return `<div class="se-card"><div class="se-ct">本单发票<span class="desc">平台开给你 · 正向 ${fwd.length} 张${cn.length?' · 冲抵 '+cn.length+' 张':''} · 只读</span></div>
      ${R.length?`<div style="font-size:12.5px;font-weight:700;color:var(--sub);padding:6px 0 2px">正向发票</div>${fwd.length?fwd.map(row).join(''):'<div class="se-tip">无正向发票</div>'}
      <div style="font-size:12.5px;font-weight:700;color:var(--sub);padding:10px 0 2px">冲抵 Credit Note</div>${cn.length?cn.map(row).join(''):'<div class="se-tip">无冲抵单</div>'}
      ${cn.length?'<div class="se-tip">冲抵单为负数，冲减原发票。本单业务调整「票扣」对往期发票开的冲抵单也列在此（冲的是往期发票，扣款计入本单）；原发票所在结算单同样会列出这张冲抵单。</div>':''}`
      :`<div class="se-tip">${b.status=='generated'?'认可账单后平台开具服务费发票，开票后显示在此。':'本单无平台开具的发票。'}</div>`}</div>`;})()}

    <div class="se-card">
      <div class="se-ct">清分进度<span class="desc">与你相关的 ${(b.pick||0)>0?3:2} 部分 · 只读</span></div>
      <div class="se-leg">
        <div class="lt"><span class="nm">商户结算清分</span><span class="am">${money(b.net)}</span></div>
        <div class="payee">应付你货款 → ${ME.payee} · ${ME.bank}</div>
        <div class="sts">${payTag}</div>
        ${b.payTime?`<div class="payee">${b.payTime}</div>`:''}
      </div>
      <div class="se-leg">
        <div class="lt"><span class="nm">平台抽佣（服务费）</span><span class="am" style="color:var(--amber)">${money(b.feeSvc)}</span></div>
        <div class="payee">抽佣入平台 · 你<b>认可账单后</b>平台<b>自动开具</b>服务费发票（佣金税票 GST 9%）给你，无需申请、可查看/下载</div>
        <div class="sts">${svcTag}</div>
        ${b.feeSvc>0&&b.status!='generated'?`<div class="payee" id="se-inv-lk" style="cursor:pointer;color:var(--emerald-2);font-weight:600">查看服务费发票 ›</div>`:''}
      </div>
      ${(b.pick||0)>0?`<div class="se-leg">
        <div class="lt"><span class="nm">取货运费（物流服务费）</span><span class="am" style="color:var(--amber)">${money(b.pick)}</span></div>
        <div class="payee">运费入平台 · 结算单<b>生成时</b>平台就本结算单<b>单独开具</b>物流服务费发票（GST 9%）</div>
        <div class="sts">${window.FM_MOD.pickfeeInv&&FM_MOD.pickfeeInv(b.no)?'<span class="se-chip se-c-green">发票 已开</span>':'<span class="se-chip se-c-amber">待开票</span>'}</div>
      </div>`:''}
    </div>

    ${isCur&&b.status=='generated'?`<div class="se-card"><div class="se-tip">本单<b>待你认可</b>。核对无误后回<b>结算单列表</b>点「认可账单」——认可后账单推送平台财务打款${b.feeSvc>0?'，并自动开具服务费发票':''}，<b>不可撤回</b>；如有异议请<b>线下联系平台运营 / 客服</b>核查，先不要认可。<br>本页仅供核对，认可入口只在列表。</div></div>`:''}
    ${isCur&&b.status=='confirmed'?`<div class="se-card"><div class="se-idn" style="background:var(--mint-soft);color:var(--emerald-2)">✅ 你已于 ${b.confirmAt||'—'} 认可本期账单，已推送财务，预计 ${b.expectedPayDate||'—'} 前到账${b.feeSvc>0?'；服务费发票已自动开具':''}</div></div>`:''}
    ${b.status=='paid'?`<div class="se-card"><div class="se-idn" style="background:var(--mint-soft);color:var(--emerald-2)">💰 本期已结清，货款 ${money(b.net)} 已到账</div></div>`:''}

    <div class="se-card">
      <div class="se-ct">状态说明</div>
      <div class="se-legend">
        <div><b>结算单状态</b>：待认可 → 待付款 → 已结清（认可后才推财务；系统不会超时自动认可；有异议线下联系运营/客服）</div>
        <div><b>清分状态</b>：待清分 / 已清分 / 已到账</div>
        <div><b>服务费发票(抽佣)</b>：你<b>认可账单后</b>平台<b>自动开具</b>（GST 9%），商家仅查看/下载、无需申请</div>
      </div>
    </div>`,
    footer:foot,
    mount:(p)=>{
      const close=p.querySelector('#se-close');if(close)close.onclick=popPage;
      const his=p.querySelector('#se-his');if(his)his.onclick=()=>openHistory(b);
      const rc=p.querySelector('#se-rc-lk');if(rc)rc.onclick=()=>{if(window.FM_MOD&&FM_MOD.retcomp)FM_MOD.retcomp();};
      const pf=p.querySelector('#se-pf-lk');if(pf)pf.onclick=()=>{if(window.FM_MOD&&FM_MOD.pickfee)FM_MOD.pickfee();};
      const lk=p.querySelector('#se-repl-lk');
      if(lk)lk.onclick=()=>{window.FM_MOD&&window.FM_MOD.replen?window.FM_MOD.replen():toast('平台补采模块加载中');};
      p.querySelectorAll('[data-sinv]').forEach(el=>el.onclick=()=>{const r=(b._inv||[])[+el.dataset.sinv];if(!r)return;r.open?r.open():toast('预览 '+r.no);});
      const lk3=p.querySelector('#se-inv-lk');
      if(lk3)lk3.onclick=()=>{window.FM_MOD&&window.FM_MOD.invoice?window.FM_MOD.invoice():toast('发票模块加载中');};
      const lk2=p.querySelector('#se-fill-lk');
      if(lk2)lk2.onclick=()=>{window.FM_MOD&&window.FM_MOD.replen?window.FM_MOD.replen():toast('平台补采模块加载中');};
    }});
}

// ── 3. 历史版本（BR-15）：详情页顶部「历史版本 ›」弹窗展示；只读，仅供追溯；不出现「作废」字样 ──
function openHistory(b){
  const m=document.createElement('div');m.className='modal-mask';
  const row=(no,gen,vd,net,cur)=>`<div class="se-row" style="align-items:flex-start"><span class="k" ${cur?'':'style="color:var(--sub)"'}>${no}${cur?' <span class="se-chip se-c-green">当前</span>':''}<br><span style="font-size:11.5px;color:var(--sub)">创建 ${gen}${vd?' · 作废 '+vd:''}</span><br><span class="se-dl" data-no="${no}" style="font-size:12px;font-weight:600;color:var(--emerald-2);cursor:pointer">下载</span></span><span class="v" ${cur?'':'style="color:var(--sub)"'}>${money(net)}</span></div>`;
  m.innerHTML=`<div class="modal"><div class="mt">历史版本</div><div class="mb" style="text-align:left">
      ${row(b.no,b.updatedAt||b.genDate,'',b.net,true)}
      ${b.prev.map(v=>row(v.no,v.genAt,v.updatedAt,v.net,false)).join('')}
      <div style="font-size:11.5px;color:var(--sub);margin-top:8px">以当前单号为准认可、付款和开票；历史版本只读，可下载留存。</div></div>
    <div class="mf"><div class="mbn ok" data-x="1">关闭</div></div></div>`;
  m.querySelector('[data-x]').onclick=()=>m.remove();
  m.querySelectorAll('.se-dl').forEach(e=>e.onclick=()=>toast('已下载 '+e.dataset.no+' 结算单'));
  document.querySelector('.phone').appendChild(m);
  m.onclick=e=>{if(e.target===m)m.remove();};
}

window.FM_MOD=window.FM_MOD||{};
window.FM_MOD.settle=openSettle;
window.FM_MOD.settleCur=()=>CUR;   // pickfee.js 把已推送进本单的取货运费并进当期单（pick / items / net）
window.FM_MOD.settleBills=()=>rows().map(b=>({no:b.no,range:b.range,cur:b===CUR,comp:b.comp||[]}));
})();
