/* Food Max 商家端 v2 · 开票管理模块
   与 PC 端(scm_商家管理系统_全流程_交互原型.html)同一业务模型：
   ① 客户开票(按订单)：客户销售发票由【平台代商家开具】(GST 9%)，商家【无需开具/上传】，仅展示【已开具】发票，供预览/下载；不做多客户合并。
      口径 = 一个开票主体一张发票；商家只看到【自己那一张】。客户名称与账单地址【不脱敏】——这是商家自己的销项凭证，
      IRAS 要求载明受供方名称与地址，脱敏版不构成有效税务发票、商家无法据此申报(2026-09-04 沈亮定)。
      票面【不出现全单金额】：只写「第X张/共Y张」，防止商家反推同单其他开票主体的合计。
   ② 服务费发票(平台开具)：商家【认可账单后】平台【自动开具】佣金税票(GST 9%)并推送，商家仅【查看/下载】，无需申请。(v1.4)
   ③ 补采发票(平台开具)：平台就【自营现货补货商家到仓少送的缺口】向商家开销售发票(GST 9%)，结算完成后自动开具推送，商家仅【查看/下载】。
   交互形态可与 PC 不同(App 分段+卡片+推页预览)，但业务规则/字段/状态/模式与 PC 一致。 */
(function(){
const {pushPage,toast,svg,skel}=window.FM;

const css=document.createElement('style');
css.textContent=`
.iv-seg{display:flex;gap:6px;background:var(--muted);border-radius:14px;margin:10px 16px 4px;padding:4px;}
.iv-seg .s{flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;font-size:14.5px;font-weight:700;color:var(--sub);border-radius:11px;cursor:pointer;}
.iv-seg .s.on{background:#fff;color:var(--emerald-2);box-shadow:var(--sh-sm);}
.iv-tip{margin:11px 16px 0;border-radius:14px;padding:12px 14px;font-size:12.5px;line-height:1.5;}
.iv-tip.cust{background:var(--mint-soft);color:#1F5641;}
.iv-tip.fm{background:var(--amber-soft);color:#92500B;}
.iv-tip b{font-weight:700;}
.iv-stat{display:flex;align-items:center;justify-content:space-between;padding:12px 18px 4px;font-size:13px;color:var(--sub);}
.iv-stat b{color:var(--ink);font-weight:700;}
.iv-list{padding:8px 16px 16px;}
/* 发票卡片(客户开票 / 服务费发票 共用) */
.iv-card{background:#fff;border-radius:18px;padding:15px;margin-bottom:12px;box-shadow:var(--sh-sm);}
.iv-card .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
.iv-card .hd .ord{font-size:14px;font-weight:700;color:var(--ink);word-break:break-all;}
.iv-card .hd .bd{flex:0 0 auto;margin-left:8px;font-size:11px;font-weight:700;color:var(--emerald-2);background:var(--mint-soft);border-radius:6px;padding:2px 9px;}
.iv-card .cli{font-size:12.5px;color:#46604F;margin-bottom:11px;}
.iv-card .cli b{font-weight:700;color:#27433A;}
.iv-card .g{display:flex;gap:10px;}
.iv-card .g .col{flex:1;min-width:0;}
.iv-card .g .l{font-size:11.5px;color:var(--sub);}
.iv-card .g .v{font-size:14px;font-weight:600;margin-top:2px;color:#27433A;word-break:break-all;}
.iv-card .g .v.amt{font-size:19px;font-family:'Lora',serif;color:var(--ink);}
.iv-card .ft{margin-top:11px;padding-top:10px;border-top:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--sub);}
.iv-card .acts{display:flex;gap:8px;}
.iv-card .acts button{min-height:40px;padding:0 16px;border-radius:11px;font-size:14px;font-weight:700;font-family:inherit;cursor:pointer;}
.iv-card .acts .prev{background:#fff;border:1px solid var(--emerald);color:var(--emerald-2);}
.iv-card .acts .dl{background:var(--emerald);border:none;color:#fff;}
/* 发票预览(推页) */
.ivp{padding:16px;}
.ivp .doc{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px;box-shadow:var(--sh-sm);}
.ivp .th{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px;}
.ivp .th .co{font-size:14px;font-weight:700;color:var(--ink);}
.ivp .th .co small{display:block;font-size:11px;color:var(--sub);font-weight:400;margin-top:2px;}
.ivp .th .ti{text-align:right;flex:0 0 auto;font-size:16px;font-weight:700;letter-spacing:.5px;color:var(--ink);}
.ivp .th .ti small{display:block;font-size:11px;color:var(--sub);font-weight:400;}
.ivp .kv{display:flex;font-size:13px;padding:6px 0;border-bottom:1px dashed var(--line);}
.ivp .kv .k{width:96px;flex:0 0 96px;color:var(--sub);}
.ivp .kv .v{flex:1;color:#27433A;word-break:break-all;}
.ivp .tot{margin-top:12px;background:var(--mint-soft);border-radius:12px;padding:10px 12px;}
.ivp .tot .r{display:flex;justify-content:space-between;font-size:13px;padding:3px 0;color:#27433A;}
.ivp .tot .r.big{font-weight:700;font-size:15px;color:var(--emerald-2);border-top:1px solid rgba(0,0,0,.07);margin-top:5px;padding-top:8px;}
.ivp .note{font-size:11.5px;color:var(--sub);margin-top:12px;line-height:1.5;}
.ivd-h{font-size:12.5px;font-weight:700;margin:14px 0 6px;color:var(--ink,#111);}
.ivd-e{font-size:12.5px;color:var(--sub);padding:8px 0;}
.ivd-row{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid rgba(0,0,0,.06);}
.ivd-l{font-size:13px;} .ivd-l small,.ivd-r small{display:block;font-size:11px;color:var(--sub);margin-top:2px;}
.ivd-r{text-align:right;font-size:13.5px;}
.ivd-a{display:inline-flex;gap:8px;margin-top:6px;} .ivd-a button{border:none;background:none;color:var(--emerald);font-size:12px;font-family:inherit;cursor:pointer;padding:0;}
.iv-sec{margin-bottom:14px;}
.iv-sec-h{display:flex;justify-content:space-between;align-items:baseline;padding:4px 2px 8px;font-size:13.5px;}
.iv-sec-h span{font-size:11.5px;color:var(--sub);}
.iv-sec-e{padding:14px;border-radius:12px;background:rgba(0,0,0,.03);text-align:center;font-size:13px;color:var(--sub);}
.iv-sec-e small{display:block;margin-top:4px;font-size:11.5px;opacity:.8;}
.iv-dl{width:100%;min-height:48px;border:none;border-radius:14px;background:var(--emerald);color:#fff;font-size:16px;font-weight:700;font-family:inherit;cursor:pointer;box-shadow:0 8px 20px rgba(5,150,105,.3);}
`;
document.head.appendChild(css);

// ---- 数据(SG 本地化；金额 S$) ----
// ① 客户开票·已开具(按订单，一单对一个客户；与 PC 端 DB.invoices 对齐)
const CUST=[
  {order:'#SG20260628007',client:'海底捞（新加坡）',amt:'9820.00',no:'INV-SG-2026-006600',date:'2026-07-01',st:'credited',
    cliAddr:'3 Temasek Boulevard, #02-11, Singapore 038983',cliGst:'200812345A',
    goods:9050.00,disc:60.83,ship:20.00,sub:9009.17,gst:810.83,bcrs:0,seq:1,total:2},
  {order:'#SG20260629012',client:'食为天餐厅',amt:'7360.00',no:'INV-SG-2026-006601',date:'2026-07-01',
    cliAddr:'18 Boon Lay Way, #01-98, Singapore 609966',cliGst:'',
    goods:6800.00,disc:47.71,ship:0,sub:6752.29,gst:607.71,bcrs:0,seq:1,total:1},
  {order:'#SG20260630021',client:'丰盛轩',amt:'6120.00',no:'INV-SG-2026-006602',date:'2026-07-01',
    cliAddr:'50 Jurong Gateway Rd, #03-07, Singapore 608549',cliGst:'201033445B',
    goods:5650.00,disc:35.32,ship:0,sub:5614.68,gst:505.32,bcrs:0,seq:2,total:3},
  // 冲抵 Credit Note（开票后售后退款，冲 INV-SG-2026-006600；与 PC/运营端 CN-SG-2026-000033 同源）
  {order:'#SG20260628007',client:'海底捞（新加坡）',amt:'-741.20',no:'CN-SG-2026-000033',date:'2026-07-04',type:'cn',against:'INV-SG-2026-006600',
    cliAddr:'3 Temasek Boulevard, #02-11, Singapore 038983',cliGst:'200812345A',
    goods:-680.00,disc:0,ship:0,sub:-680.00,gst:-61.20,bcrs:0,seq:1,total:2},
];
// 单据状态文案（与 PC/运营端 taxinv 枚举一致：issued 已开具 / credited 已冲抵）
const TSTAT={issued:'已开具',credited:'已冲抵'};
// ② 服务费发票·平台开具(与 PC 端 DB.svcInvoices 对齐)
const SVC=[
  {no:'SVC-INV-2026-702',billNo:'ST202605-M0815-R3',range:'2026-05-01 ~ 05-31',fee:'1104.50',gst:'99.41',total:'1203.91',date:'2026-06-06'},
  // 结算单每作废重出一次（商家端文案称「更新」，BR-15）：原单服务费发票开冲抵单全额冲回（cns），新单认可后再开正向票；与 PC svcInvoices 同源
  {no:'SVC-INV-2026-695',billNo:'ST202605-M0815-R2',range:'2026-05-01 ~ 05-31',fee:'1104.50',gst:'99.41',total:'1203.91',date:'2026-06-02',
    cns:[{no:'SVC-CN-2026-0010',fee:-1104.50,gst:-99.41,total:-1203.91,date:'2026-06-02',reason:'结算单已更新',ref:'ST202605-M0815-R3'}]},
  {no:'SVC-INV-2026-690',billNo:'ST202605-M0815',range:'2026-05-01 ~ 05-31',fee:'1104.50',gst:'99.41',total:'1203.91',date:'2026-06-01',
    cns:[{no:'SVC-CN-2026-0008',fee:-1104.50,gst:-99.41,total:-1203.91,date:'2026-06-01',reason:'结算单已更新',ref:'ST202605-M0815-R2'}]},
  {no:'SVC-INV-2026-701',billNo:'ST202604-M0815',range:'2026-04-01 ~ 04-30',fee:'991.25',gst:'89.21',total:'1080.46',date:'2026-05-08'},
];

// ③ 补采发票·平台开具(与 PC DB.replInvoices 对齐；平台就平台补采的缺口向商家开销售发票)
const RPL=[
  {no:'RPL-INV-2026-302',repl:'RPL-20260522-002',billNo:'ST202605-M0815-R3',item:'菠菜 × 2 件',net:'9.06',gst:'0.82',total:'9.88',date:'2026-06-06'},
  {no:'RPL-INV-2026-301',repl:'RPL-20260518-001',billNo:'ST202605-M0815-R3',item:'鲜鸡蛋 × 12 盘',net:'120.22',gst:'10.82',total:'131.04',date:'2026-06-06'},
];

// 客户信息脱敏工具（与 PC maskClient 一致）。
// 注意：【发票场景不再脱敏】(2026-09-04 沈亮定) —— 发票是商家自己的销项凭证，客户名称与地址为 IRAS 法定必填。
// 本函数保留供其他非凭证场景使用。
function maskClient(s){s=String(s||'');return s.length<=1?s:s[0]+'**';}
function fmt(v){return Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});}
function money(v){return 'S$'+fmt(v);}
function empty(t,p){return `<div class="empty"><div class="ei">${svg('invoice')}</div><h4>${t}</h4><p>${p}</p></div>`;}

/* 商家端 App 与 PC 同构：卡片【一个订单一张】，正逆向进详情看（2026-09-08 沈亮定）。
   金额均为本商家在该订单下的口径，不含同单其他商家。*/
function custOrders(){
  const m={};
  CUST.forEach((c,i)=>{
    const o=m[c.order]||(m[c.order]={order:c.order,client:c.client,fwd:[],rev:[],sub:0,gst:0,amt:0,cnSub:0,cnGst:0,cnAmt:0,date:''});
    const r={c:c,i:i};
    if(c.type=='cn'){o.rev.push(r);o.cnSub+=c.sub;o.cnGst+=c.gst;o.cnAmt+=Number(c.amt);}
    else{o.fwd.push(r);o.sub+=c.sub;o.gst+=c.gst;o.amt+=Number(c.amt);}
    if(c.date>o.date)o.date=c.date;
  });
  return Object.values(m).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
}
function custCard(o,idx){
  return `<div class="iv-card" data-ord="${o.order}">
    <div class="hd"><span class="ord">${o.order}</span><span class="bd" ${o.rev.length?'style="background:#FBF3E4;color:#A9711F"':''}>${o.rev.length?'已冲抵':'已开具'}</span></div>
    <div class="cli">开票客户 <b>${o.client}</b> · 正向 ${o.fwd.length} 张${o.rev.length?` · <span style="color:#C0392B;font-weight:700">冲抵 ${o.rev.length} 张</span>`:''}</div>
    <div class="g">
      <div class="col"><div class="l">应收净额</div><div class="v amt">${money(o.amt+o.cnAmt)}</div></div>
      <div class="col"><div class="l">未税净额</div><div class="v">${money(o.sub+o.cnSub)}</div></div>
      <div class="col"><div class="l">GST 净额</div><div class="v">${money(o.gst+o.cnGst)}</div></div>
      <div class="col"><div class="l">冲抵金额</div><div class="v" ${o.cnAmt?'style="color:#C0392B"':''}>${money(o.cnAmt)}</div></div>
    </div>
    <div class="ft"><span>开票日期 ${o.date}</span><span class="acts"><button class="prev" data-detail>详情</button><button class="dl" data-dlord>下载</button></span></div>
  </div>`;
}
// 订单详情：本商家在该单下的正向与逆向单据
function custOrderDetail(o){
  const row=(r,rev)=>`<div class="ivd-row"><div class="ivd-l"><b>${r.c.no}</b>${rev&&r.c.against?`<small>冲 ${r.c.against}</small>`:''}<small>${r.c.date}</small></div>
    <div class="ivd-r"><b ${rev?'style="color:#C0392B"':''}>${money(r.c.amt)}</b><small>未税 ${money(r.c.sub)} · GST ${money(r.c.gst)}</small>
    <span class="ivd-a"><button data-prev="${r.i}">预览</button><button data-dl="${r.i}">下载</button></span></div></div>`;
  return `<div class="ivp">
    <div class="note" style="margin:0 0 10px">以下为<b>你（本商家）</b>在该订单下的开票记录与金额；同单如有其他商家，其发票不在此展示。</div>
    <div class="th"><div class="co">${o.order}<small>${o.client}</small></div><div class="ti">应收净额<small>${money(o.amt+o.cnAmt)}</small></div></div>
    <div class="tot">
      <div class="r"><span>正向发票 ${o.fwd.length} 张</span><span>${money(o.amt)}</span></div>
      <div class="r"><span style="color:#C0392B">逆向冲抵 ${o.rev.length} 张</span><span style="color:#C0392B">${money(o.cnAmt)}</span></div>
      <div class="r big"><span>应收净额</span><span>${money(o.amt+o.cnAmt)}</span></div>
    </div>
    <div class="ivd-h">正向发票</div>${o.fwd.length?o.fwd.map(r=>row(r,false)).join(''):'<div class="ivd-e">无正向发票</div>'}
    <div class="ivd-h">逆向冲抵 Credit Note</div>${o.rev.length?o.rev.map(r=>row(r,true)).join(''):'<div class="ivd-e">无冲抵单</div>'}
  </div>`;
}
// 服务费：卡片一张主票，冲抵单挂在主票下；有冲抵时给冲抵金额与冲抵后净额，正逆向进详情看（与客户开票同构）
function svcCnAmt(s){return (s.cns||[]).reduce((x,c)=>x+c.total,0);}
function svcCard(s,i){
  const cns=s.cns||[], cn=svcCnAmt(s);
  return `<div class="iv-card" data-i="${i}">
    <div class="hd"><span class="ord">${s.no}</span><span class="bd" ${cns.length?'style="background:#FBF3E4;color:#A9711F"':''}>${cns.length?'已冲抵':'已开票'}</span></div>
    <div class="cli">结算单 <b>${s.billNo}</b> · 区间 ${s.range}${cns.length?` · <span style="color:#C0392B;font-weight:700">冲抵 ${cns.length} 张</span>`:''}</div>
    <div class="g">${cns.length?`
      <div class="col"><div class="l">冲抵后净额</div><div class="v amt" style="font-size:16px">${money(Number(s.total)+cn)}</div></div>
      <div class="col"><div class="l">价税合计</div><div class="v">${money(s.total)}</div></div>
      <div class="col"><div class="l">冲抵金额</div><div class="v" style="color:#C0392B">${money(cn)}</div></div>`:`
      <div class="col"><div class="l">服务费(不含税)</div><div class="v">${money(s.fee)}</div></div>
      <div class="col"><div class="l">GST 9%</div><div class="v">${money(s.gst)}</div></div>
      <div class="col"><div class="l">价税合计</div><div class="v amt" style="font-size:16px">${money(s.total)}</div></div>`}
    </div>
    <div class="ft"><span>开票日期 ${s.date}</span><span class="acts"><button class="prev" data-prev>详情</button><button class="dl" data-dl>下载</button></span></div>
  </div>`;
}
function svcDetail(s){
  const cns=s.cns||[], cn=svcCnAmt(s), rc=cns.length?'style="color:#C0392B"':'';
  const row=(no,sub,date,k)=>`<div class="ivd-row"><div class="ivd-l"><b>${no}</b>${sub?`<small>${sub}</small>`:''}<small>${date}</small></div>
    <div class="ivd-r"><span class="ivd-a"><button data-svp="${k}">预览</button><button data-svd="${no}">下载</button></span></div></div>`;
  return `<div class="ivp">
    <div class="th"><div class="co">${s.no}<small>结算单 ${s.billNo}</small></div></div>
    <div class="tot">
      <div class="r"><span>原发票 1 张</span><span>${money(s.total)}</span></div>
      <div class="r"><span ${rc}>冲抵 ${cns.length} 张</span><span ${rc}>${money(cn)}</span></div>
      <div class="r big"><span>冲抵后净额</span><span>${money(Number(s.total)+cn)}</span></div>
    </div>
    <div class="ivd-h">原发票</div>${row(s.no,'',s.date,'')}
    <div class="ivd-h">冲抵 Credit Note</div>${cns.length?cns.map(c=>row(c.no,c.reason+(c.ref?' · '+c.ref:''),c.date,c.no)).join(''):'<div class="ivd-e">无冲抵单</div>'}
  </div>`;
}
function openSvc(s){
  const n=1+(s.cns||[]).length;
  pushPage({title:'服务费发票详情',body:svcDetail(s),footer:`<button class="iv-dl" id="ivdl">下载全部（${n} 张）</button>`,
    mount:(pg)=>{
      pg.querySelector('#ivdl').onclick=()=>toast(n>1?'已下载 '+n+' 个 PDF':'发票 '+s.no+' 已下载 (PDF)');
      pg.querySelectorAll('[data-svp]').forEach(b=>{const k=b.dataset.svp;b.onclick=()=>k?previewSvcCn(s,(s.cns||[]).find(c=>c.no===k)):previewSvc(s);});
      pg.querySelectorAll('[data-svd]').forEach(b=>{b.onclick=()=>toast('发票 '+b.dataset.svd+' 已下载 (PDF)');});
    }});
}
function previewSvcCn(s,c){
  previewPage('服务费冲抵单',`<div class="doc">
    <div class="th"><div class="co">10X AI Technology Pte Ltd<small>GST Reg 202412345K</small></div><div class="ti">CREDIT NOTE<small>Against ${s.no}</small></div></div>
    <div class="kv"><span class="k">冲抵单号</span><span class="v">${c.no}</span></div>
    <div class="kv"><span class="k">冲抵日期</span><span class="v">${c.date}</span></div>
    <div class="kv"><span class="k">冲抵原发票</span><span class="v">${s.no}（${s.date}）</span></div>
    <div class="kv"><span class="k">冲抵原因</span><span class="v">${c.reason}</span></div>
    <div class="kv"><span class="k">原结算单</span><span class="v">${s.billNo}</span></div>
    <div class="kv"><span class="k">开票方</span><span class="v">10X AI Technology Pte Ltd</span></div>
    <div class="kv"><span class="k">收票方</span><span class="v">绿鲜源蔬果 Green Fresh Produce Pte Ltd</span></div>
    <div class="tot">
      <div class="r"><span>服务费（不含税 / Subtotal）</span><span style="color:#C0392B">${money(c.fee)}</span></div>
      <div class="r"><span>GST 9%</span><span style="color:#C0392B">${money(c.gst)}</span></div>
      <div class="r big"><span>冲抵合计 Total</span><span style="color:#C0392B">${money(c.total)}</span></div>
    </div>
  </div>`,c.no);
}

function rplCard(r,i){
  return `<div class="iv-card" data-i="${i}">
    <div class="hd"><span class="ord">${r.no}</span><span class="bd">已开票</span></div>
    <div class="cli">补货单 <b>${r.repl}</b> · 抵扣结算单 ${r.billNo}</div>
    <div class="g">
      <div class="col"><div class="l">商品</div><div class="v">${r.item}</div></div>
      <div class="col"><div class="l">GST 9%</div><div class="v">${money(r.gst)}</div></div>
      <div class="col"><div class="l">价税合计</div><div class="v amt" style="font-size:16px">${money(r.total)}</div></div>
    </div>
    <div class="ft"><span>开票日期 ${r.date}</span><span class="acts"><button class="prev" data-prev>预览</button><button class="dl" data-dl>下载</button></span></div>
  </div>`;
}

// 发票预览(推页)：客户销售发票客户信息脱敏；服务费发票为平台就佣金开给商家
function previewPage(title,docHtml,no){
  pushPage({title,footer:`<button class="iv-dl" id="ivdl">下载发票 PDF</button>`,
    body:`<div class="ivp">${docHtml}</div>`,
    mount:(pg)=>{pg.querySelector('#ivdl').onclick=()=>toast('发票 '+no+' 已下载 (PDF)');}});
}
function previewCust(c){
  const amt=parseFloat(c.amt);
  previewPage('客户销售发票',`<div class="doc">
    <div class="th"><div class="co">绿鲜源蔬果 Green Fresh Produce Pte Ltd<small>GST Reg No 202398765M · Blk 21 Jurong Port Rd, #03-12, Singapore 619098</small></div><div class="ti">${c.type=='cn'?'CREDIT NOTE':'TAX INVOICE'}<small>${c.type=='cn'?'Against '+c.against:'第 '+c.seq+' 张 / 共 '+c.total+' 张'}</small></div></div>
    <div class="kv"><span class="k">发票号</span><span class="v">${c.no}</span></div>
    <div class="kv"><span class="k">开票日期</span><span class="v">${c.date}</span></div>
    <div class="kv"><span class="k">对应订单号</span><span class="v">${c.order}</span></div>
    <div class="kv"><span class="k">开票客户 Bill To</span><span class="v">${c.client}</span></div>
    <div class="kv"><span class="k">账单地址</span><span class="v">${c.cliAddr||'—'}</span></div>
    ${c.cliGst?`<div class="kv"><span class="k">客户 GST 号</span><span class="v">${c.cliGst}</span></div>`:''}
    <div class="tot">
      <div class="r"><span>Total Before GST</span><span>${money(c.goods)}</span></div>
      ${c.disc?`<div class="r"><span>Discount Before GST</span><span>−${money(c.disc)}</span></div>`:''}
      ${c.ship?`<div class="r"><span>Shipping Fees Before GST</span><span>${money(c.ship)}</span></div>`:''}
      <div class="r"><span>Sub-total Before GST</span><span>${money(c.sub)}</span></div>
      <div class="r"><span><b>GST @ 9%</b></span><span><b>${money(c.gst)}</b></span></div>
      ${c.bcrs?`<div class="r"><span>BCRS Deposit（不计 GST）</span><span>${money(c.bcrs)}</span></div>`:''}
      <div class="r big"><span>Amount Payable (Inc GST)</span><span>${money(amt)}</span></div>
    </div>
    <div class="note">本发票由 <b>FoodMax 代本店（开票主体）</b>向下单客户开具，供应关系与 GST 申报义务在本店。
    GST 计税基数 = 商品未税小计 − 折扣 + 配送费。客户按订单号一笔总额付款至平台，由平台代收后与本店结算。<br>
    本单为订单 ${c.order} 项下<b>第 ${c.seq||1} 张 / 共 ${c.total||1} 张</b>发票（按开票主体拆分）。</div>
  </div>`,c.no);
}
function previewSvc(s){
  previewPage('服务费发票',`<div class="doc">
    <div class="th"><div class="co">Food Max Platform Pte Ltd<small>平台服务佣金税票</small></div><div class="ti">TAX INVOICE<small>服务费发票</small></div></div>
    <div class="kv"><span class="k">发票号</span><span class="v">${s.no}</span></div>
    <div class="kv"><span class="k">开票日期</span><span class="v">${s.date}</span></div>
    <div class="kv"><span class="k">覆盖结算单</span><span class="v">${s.billNo}</span></div>
    <div class="kv"><span class="k">结算区间</span><span class="v">${s.range}</span></div>
    <div class="kv"><span class="k">开票方</span><span class="v">平台开具（就平台服务佣金）</span></div>
    <div class="tot">
      <div class="r"><span>服务费（不含税 / Subtotal）</span><span>${money(s.fee)}</span></div>
      <div class="r"><span>GST 9%</span><span>${money(s.gst)}</span></div>
      <div class="r big"><span>价税合计 Total</span><span>${money(s.total)}</span></div>
    </div>
    <div class="note">服务费发票由平台在商家认可账单后自动开具并推送，就平台服务佣金开给商家；商家仅查看/下载，无需申请。</div>
  </div>`,s.no);
}

function previewRpl(r){
  previewPage('补采发票',`<div class="doc">
    <div class="th"><div class="co">Food Max Platform Pte Ltd<small>平台补采销售发票</small></div><div class="ti">TAX INVOICE<small>补采发票</small></div></div>
    <div class="kv"><span class="k">发票号</span><span class="v">${r.no}</span></div>
    <div class="kv"><span class="k">开票日期</span><span class="v">${r.date}</span></div>
    <div class="kv"><span class="k">关联补货单</span><span class="v">${r.repl}</span></div>
    <div class="kv"><span class="k">抵扣结算单</span><span class="v">${r.billNo}</span></div>
    <div class="kv"><span class="k">商品</span><span class="v">${r.item}</span></div>
    <div class="kv"><span class="k">开票方 / 收票方</span><span class="v">平台 / 你（商家）</span></div>
    <div class="tot">
      <div class="r"><span>货款（不含税 / Subtotal）</span><span>${money(r.net)}</span></div>
      <div class="r"><span>GST 9%</span><span>${money(r.gst)}</span></div>
      <div class="r big"><span>价税合计 Total</span><span>${money(r.total)}</span></div>
    </div>
    <div class="note">平台就自营现货替你补齐的缺口数量向你开具销售发票；货款已在结算单 ${r.billNo} 中抵扣，无需另行付款。</div>
  </div>`,r.no);
}

function bindCards(listEl,kind){
  listEl.querySelectorAll('.iv-card').forEach(el=>{
    // 客户开票：卡片是【订单】维度，详情里再看正逆向单据
    if(kind==='cust'){
      const o=custOrders().find(x=>x.order===el.dataset.ord);if(!o)return;
      const dt=el.querySelector('[data-detail]'), dl=el.querySelector('[data-dlord]');
      if(dt)dt.onclick=()=>openCustOrder(o);
      if(dl)dl.onclick=()=>toast('订单 '+o.order+' 的发票已打包下载（'+(o.fwd.length+o.rev.length)+' 张）');
      return;
    }
    const i=+el.dataset.i, item=kind==='svc'?SVC[i]:RPL[i];
    const pv=el.querySelector('[data-prev]'), dl=el.querySelector('[data-dl]');
    if(pv)pv.onclick=()=>kind==='svc'?openSvc(item):previewRpl(item);
    const n=kind==='svc'?(item.cns||[]).length:0;
    if(dl)dl.onclick=()=>toast(n?'已下载 '+(1+n)+' 个 PDF（原票 + 冲抵单）':'发票 '+item.no+' 已下载 (PDF)');
  });
}
// 订单详情页：列出本商家在该单下的正向与逆向单据，逐张可预览/下载
function openCustOrder(o){
  previewPage('订单开票详情',custOrderDetail(o));
  setTimeout(()=>{
    document.querySelectorAll('[data-prev]').forEach(b=>{const i=+b.dataset.prev;if(!isNaN(i))b.onclick=()=>previewCust(CUST[i]);});
    document.querySelectorAll('[data-dl]').forEach(b=>{const i=+b.dataset.dl;if(!isNaN(i))b.onclick=()=>toast('发票 '+CUST[i].no+' 已下载 (PDF)');});
  },0);
}

function render(page){
  const seg=page.querySelector('#ivseg'), dyn=page.querySelector('#ivdyn'), st=page._st;
  seg.querySelectorAll('.s').forEach(s=>s.classList.toggle('on',s.dataset.s===st.seg));
  let head='';
  if(st.seg==='cust'){
    head=`<div class="iv-tip cust">客户销售发票由<b>平台代你开具</b>（按订单，GST 9%），你<b>无需开具或上传</b>；此处仅展示<b>已开具</b>的发票，供预览与下载。</div>
      <div class="iv-stat"><span>${custOrders().length} 个订单 · 正向 <b>${CUST.filter(c=>c.type!='cn').length}</b> 张 · 冲抵 <b>${CUST.filter(c=>c.type=='cn').length}</b> 张 · 金额为你在该订单下的口径，正逆向进详情看</span></div>`;
  }else if(st.seg==='svc'){
    head=`<div class="iv-tip fm">服务费发票由平台在你<b>认可账单后自动开具</b>并推送（就该期平台服务佣金，GST 9%），<b>无需你申请</b>；结算单更新时，原单发票会开一张等额负数的<b>冲抵单</b>抵掉，挂在原票下。此处仅供查看与下载。</div>
      <div class="iv-stat"><span>平台开具 · 共 <b>${SVC.length}</b> 张${SVC.some(x=>(x.cns||[]).length)?` · 冲抵 <b>${SVC.reduce((n,x)=>n+(x.cns||[]).length,0)}</b> 张`:''}</span></div>`;
  }else if(st.seg==='logi'){
    head=`<div class="iv-stat"><span>平台开具 · 一张结算单一张 · 共 <b>${(FM_MOD.pickfeeInvList?FM_MOD.pickfeeInvList():[]).length}</b> 张</span></div>`;
  }else{
    head=`<div class="iv-tip fm">补采发票由平台在与你<b>结算完成后自动开具</b>并推送——平台就<b>自营现货替你补齐的缺口数量</b>按自营商品原定价向你开销售发票（GST 9%），<b>无需你申请</b>；此处仅供查看与下载。</div>
      <div class="iv-stat"><span>平台开具 · 共 <b>${RPL.length}</b> 张</span></div>`;
  }
  dyn.innerHTML=head+`<div class="iv-list" id="ivlist">${skel(3)}</div>`;
  const listEl=dyn.querySelector('#ivlist');
  // 骨架屏→数据(H1)
  setTimeout(()=>{
    if(st.seg==='cust'){
      {const ords=custOrders();
       listEl.innerHTML=ords.length?ords.map(custCard).join(''):empty('暂无已开具发票','平台按订单代你开具客户销售发票后，将显示在此供预览与下载');}
      bindCards(listEl,'cust');
    }else if(st.seg==='svc'){
      listEl.innerHTML=SVC.length?SVC.map(svcCard).join(''):empty('暂无服务费发票','你认可账单后，平台会开具服务费发票并显示在此');
      bindCards(listEl,'svc');
    }else if(st.seg==='logi'){
      const L=FM_MOD.pickfeeInvList?FM_MOD.pickfeeInvList():[];
      listEl.innerHTML=L.length?L.map(v=>`<div class="rp-card" style="cursor:default"><div class="r1"><span class="no">${v.invNo}</span><span style="margin-left:auto" class="rp-chip rp-c-green">已开票</span></div>
        <div class="sub">结算单 <span style="font-family:monospace">${v.stNo}</span> · 开票 ${v.at}</div>
        <div class="qty"><div class="q"><div class="v">${v.cnt}</div><div class="l">取货运费账单</div></div><div class="q"><div class="v">S$${v.net.toFixed(2)}</div><div class="l">未税</div></div><div class="q"><div class="v">S$${v.gst.toFixed(2)}</div><div class="l">GST 9%</div></div></div>
        <div class="r2"><span>发票金额（含税）</span><span class="amt" style="color:var(--ink)">S$${v.amt.toFixed(2)}</span></div></div>`).join(''):empty('暂无物流服务费发票','认可含取货运费的结算单后，平台会开具物流服务费发票并显示在此');
    }else{
      listEl.innerHTML=RPL.length?RPL.map(rplCard).join(''):empty('暂无平台补采发票','产生平台补采且结算完成后，平台会开具补货销售发票并显示在此');
      bindCards(listEl,'rpl');
    }
  },420);
}

function open(){
  pushPage({title:'开票管理',body:`
    <div class="iv-seg" id="ivseg"><span class="s on" data-s="cust">客户开票</span><span class="s" data-s="svc">服务费</span><span class="s" data-s="rpl">补货</span>${window.FM_MOD&&FM_MOD.pickfeeOn&&FM_MOD.pickfeeOn()?'<span class="s" data-s="logi">物流服务费</span>':''}</div>
    <div id="ivdyn"></div>`,
    mount:(page)=>{
      page._st={seg:'cust'};
      page.querySelectorAll('#ivseg .s').forEach(s=>s.onclick=()=>{page._st.seg=s.dataset.s;render(page);});
      render(page);
    }});
}

window.FM_MOD=window.FM_MOD||{};
window.FM_MOD.invoice=open;
// 结算单「历史版本」用：该版本的服务费发票与冲抵单（版本被替换时冲回原票），点单号预览
window.FM_MOD.billSvcInv=function(billNo){
  const s=SVC.find(x=>x.billNo===billNo);if(!s)return null;const c=(s.cns||[])[0];
  return {inv:s.no,cn:c?c.no:'',openInv:()=>previewSvc(s),openCn:c?()=>previewSvcCn(s,c):null};
};
})();
