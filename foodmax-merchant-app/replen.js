/* Food Max 商家端 v2 · 平台补采 + 罚款单（与 PC pc-modules/replenish.js 同源同口径）
   ▍补采单有【两种来源】，共用同一单据模型（source 字段区分）：
   ① source='receipt'  到仓少货：出库前·仓内收货清点，实收 < 应送。自营全额覆盖才补，【少送部分照计缺货罚款】；品质问题照补、不罚（2026-12-23）。
   ② source='aftersale' 售后补货：客户签收后发现缺货、判【商家责】、客户要货不要退款，自营现货补发给客户，
      挂在售后工单上。【允许部分补发】，不足部分转退款（按客户成交价走逆向扣减）；【不计缺货罚款】；
      补发立即执行不等申诉窗口，补货类不开放线上申诉；归期按【补发出库时间】。
   适用范围（场景①）：仅【出库前·仓内收货清点】场景；差异只有一种——实收 < 应送（数量少了），无原因分类。
   口径（2026-08-13 流程变更）：
   - 补采单价(含税) = 【自营商品原定价】，**不加价**（原 30% 加价方案作废）。
   - 缺货罚款 = 少送件数（应送 − 实收 − 品质问题）× 罚款标准（默认 S$40/件），全平台统一、平台可配、生成时快照；
     按件计罚、与货值无关；罚款【不开发票】，仅作结算扣减项。
   - 【罚款与补采互不关联】：只要清点出缺口就计罚；缺口是否由自营补齐是另一回事，
     自营无货未补采时同样计罚。两者独立数据源、独立单据、独立进结算扣减。
   - 罚款单粒度 = 一张送货单一张，同单多 SKU 缺货合并计罚。
   - 客户订单完全无感；商家 GMV 与佣金按【应送数量】足额计。
   评审修复内建：列表 skel→数据 / 空态 .empty / 可点元素≥44px。 */
(function(){
const {pushPage,popPage,toast,svg,skel}=window.FM;

const css=document.createElement('style');
css.textContent=`
.rp-intro{margin:0 16px 12px;background:var(--amber-soft);color:#B45309;font-size:12.5px;font-weight:600;padding:11px 14px;border-radius:12px;line-height:1.55;}
.rp-search{display:flex;align-items:center;gap:8px;margin:0 16px 12px;background:#fff;border-radius:14px;padding:0 14px;min-height:48px;box-shadow:var(--sh-sm);}
.rp-search input{flex:1;border:none;outline:none;font-size:14px;font-family:inherit;color:var(--ink);background:transparent;min-height:44px;}
.rp-search .clr{color:var(--sub);font-size:16px;min-width:32px;min-height:32px;display:flex;align-items:center;justify-content:center;cursor:pointer;}
.rp-tabs{display:flex;gap:8px;margin:0 16px 12px;overflow-x:auto;}.rp-tabs::-webkit-scrollbar{display:none;}
.rp-tab{flex:0 0 auto;min-height:44px;display:flex;align-items:center;padding:0 15px;border-radius:13px;font-size:13.5px;font-weight:600;background:#fff;color:#27433A;box-shadow:var(--sh-sm);cursor:pointer;}
.rp-tab.on{background:var(--mint-soft);color:var(--emerald-2);border:1px solid var(--emerald);}
.rp-list{padding:0 16px 24px;}
.rp-card{background:#fff;border-radius:18px;padding:15px;margin-bottom:12px;box-shadow:var(--sh-sm);cursor:pointer;}
.rp-card .r1{display:flex;align-items:center;gap:8px;}
.rp-card .no{font-size:13.5px;font-weight:700;color:#27433A;font-family:'Lora',serif;}
.rp-card .sub{font-size:12px;color:var(--sub);margin-top:4px;}
.rp-card .goods{display:flex;align-items:baseline;gap:8px;margin-top:11px;}
.rp-card .goods .nm{font-size:15px;font-weight:700;}
.rp-card .goods .sk{font-size:11px;color:var(--sub);font-family:monospace;}
.rp-card .qty{display:flex;margin-top:11px;background:var(--muted);border-radius:12px;padding:11px 0;}
.rp-card .qty .q{flex:1;text-align:center;}
.rp-card .qty .q+.q{border-left:1px solid var(--line);}
.rp-card .qty+.qty{margin-top:8px;}
.rp-card .qty .q .v{font-size:16px;font-weight:700;}
.rp-card .qty .q .v.neg{color:var(--red);}
.rp-card .qty .q .l{font-size:11px;color:var(--sub);margin-top:2px;}
.rp-card .r2{display:flex;align-items:center;font-size:12.5px;color:var(--sub);margin-top:11px;padding-top:11px;border-top:1px solid var(--line);}
.rp-card .r2 .amt{margin-left:auto;font-size:15px;font-weight:700;color:var(--red);}
.rp-chip{font-size:11px;font-weight:700;padding:2px 9px;border-radius:8px;white-space:nowrap;}
.rp-c-amber{background:var(--amber-soft);color:#B45309;}
.rp-c-blue{background:#EAF1FF;color:#2563EB;}
.rp-c-green{background:var(--mint-soft);color:var(--emerald-2);}
.rp-c-red{background:var(--red-soft);color:var(--red);}
.rp-c-gray{background:var(--muted);color:var(--sub);}
/* 详情 */
.rp-card2{background:#fff;border-radius:18px;margin:12px 16px;padding:6px 16px 12px;box-shadow:var(--sh-sm);}
.rp-ct{font-size:15px;font-weight:700;padding:12px 0 6px;}
.rp-ct .desc{font-size:11.5px;color:var(--sub);font-weight:500;margin-left:6px;}
.rp-row{display:flex;align-items:baseline;gap:12px;padding:11px 0;border-top:1px solid var(--line);font-size:13.5px;}
.rp-row .k{color:var(--sub);flex-shrink:0;}
.rp-row .v{margin-left:auto;font-weight:600;text-align:right;word-break:break-all;}
.rp-row .v.neg{color:var(--red);}
.rp-row .v.amber{color:#B45309;}
.rp-row.total{background:var(--mint-soft);margin:6px -16px 0;padding:12px 16px;border-radius:0 0 12px 12px;}
.rp-row.total .k{color:#27433A;font-weight:700;}
.rp-note{background:var(--muted);border-radius:12px;padding:10px 12px;margin:8px 0 2px;font-size:12px;color:#46604F;line-height:1.6;}
.rp-note.warn{background:var(--amber-soft);color:#B45309;}
.rp-note b{font-weight:700;}
`;
document.head.appendChild(css);

/* ── 平台可配加价率：全平台统一单值（与 PC DB.replCfg 同口径）───────── */
const CFG={finePerUnit:40};
/* ── 数据（与 PC DB.replOrders 一致）──────────────────────── */
const LIST=[
  // ── source='aftersale' 售后补货（与 PC AS-26070207 / AS-26070206 / AS-26051801 同源）──
  {no:'RPL-20260702-012',source:'aftersale',afterNo:'AS-26070207',subOrderNo:'#SG20260702018',client:'食为天餐厅',warehouse:'兀兰DC',
   receiptTime:'2026-07-02 16:05',sku:'SKU8803',name:'菠菜',spec:'1kg/件',unit:'件',
   gapQty:20,qty:12,refundQty:8,selfPrice:4.10,custPrice:5.80,status:'pending',billNo:'',invNo:''},
  {no:'RPL-20260702-011',source:'aftersale',afterNo:'AS-26070206',subOrderNo:'#SG20260702006',client:'丰盛轩',warehouse:'盛港DC',
   receiptTime:'2026-07-02 14:20',sku:'SKU8806',name:'上海青',spec:'1kg/件',unit:'件',
   gapQty:12,qty:12,refundQty:0,selfPrice:4.10,custPrice:5.80,status:'pending',billNo:'',invNo:''},
  {no:'RPL-20260518-002',source:'aftersale',afterNo:'AS-26051801',subOrderNo:'#SG20260517022',client:'新味坊',warehouse:'裕廊DC',
   receiptTime:'2026-05-18 15:40',sku:'SKU8811',name:'鲜鸡蛋',spec:'30枚/盘',unit:'盘',
   gapQty:6,qty:6,refundQty:0,selfPrice:9.20,custPrice:12.80,status:'invoiced',billNo:'ST202605-M0815-R3',invNo:'RPL-INV-2026-303'},
  {no:'RPL-20260628-003',source:'receipt',deliveryNo:'SH20260628004',subOrderNo:'#SG20260628011',warehouse:'盛港DC',
   receiptTime:'2026-06-28 01:06',sku:'SKU8801',name:'小棠菜',spec:'1kg/件',unit:'件',
   should:20,received:18,qty:2,selfPrice:2.90,status:'pending',billNo:'',invNo:''},
  {no:'RPL-20260629-004',source:'receipt',deliveryNo:'SH20260629005',subOrderNo:'#SG20260629004',warehouse:'兀兰DC',
   receiptTime:'2026-06-29 03:24',sku:'SKU8804',name:'空心菜',spec:'1kg/件',unit:'件',
   should:30,received:22,qty:8,selfPrice:3.50,status:'pending',billNo:'',invNo:''},
  {no:'RPL-20260630-005',source:'receipt',deliveryNo:'SH20260630007',subOrderNo:'#SG20260630012',warehouse:'大巴窑DC',
   receiptTime:'2026-06-30 04:11',sku:'SKU8802',name:'白菜',spec:'1kg/件',unit:'件',
   should:40,received:37,qty:3,selfPrice:2.30,status:'deducted',billNo:'ST202606-M0815',invNo:''},
  {no:'RPL-20260522-002',source:'receipt',deliveryNo:'SH20260522001',subOrderNo:'#SG20260522006',warehouse:'盛港DC',
   receiptTime:'2026-05-22 13:42',sku:'SKU8803',name:'菠菜',spec:'1kg/件',unit:'件',
   should:12,quality:2,received:10,qty:2,selfPrice:4.10,status:'invoiced',billNo:'ST202605-M0815-R3',invNo:'RPL-INV-2026-302'},
  {no:'RPL-20260518-001',source:'receipt',deliveryNo:'SH20260518001',subOrderNo:'#SG20260518009',warehouse:'裕廊DC',
   receiptTime:'2026-05-18 02:18',sku:'SKU8811',name:'鲜鸡蛋',spec:'30枚/盘',unit:'盘',
   should:60,quality:3,received:48,qty:12,selfPrice:9.20,status:'invoiced',billNo:'ST202605-M0815-R3',invNo:'RPL-INV-2026-301'},
];
const GST=9;
const money=n=>'S$'+(+n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
/* 到仓差额的构成：少送 / 品质问题（与送货单详情同口径） */
const gapTxt=r=>{const q=r.quality||0,n=gap(r)-q;return [n?`少送 ${n} ${r.unit}`:'',q?`品质问题 ${q} ${r.unit}`:''].filter(Boolean).join('、');};
// 缺口：到仓少货 = 应送−实收；售后补货无应送/实收概念，缺口记在 gapQty
const gap  = r=>r.source==='aftersale'?(r.gapQty||r.qty):Math.max(0,r.should-r.received);
const src  = r=>r.source||'receipt';
const SRC={receipt:['到仓少货','rp-c-gray'],aftersale:['售后补货','rp-c-blue']};
const qualOnly=r=>src(r)==='receipt'&&(r.quality||0)>0&&gap(r)<=r.quality;   // 差额全是品质问题：不算少货
const srcChip=r=>{const[t,c]=qualOnly(r)?['到仓品质问题','rp-c-gray']:(SRC[src(r)]||SRC.receipt);return `<span class="rp-chip ${c}">${t}</span>`;};
const refundAmt=r=>+(((r.refundQty||0)*(r.custPrice||0))).toFixed(2);
const unit = r=>+(r.selfPrice).toFixed(2);   // 补采单价(含税)=自营商品原定价，不加价
const amt  = r=>+(unit(r)*r.qty).toFixed(2);
const net  = r=>+(amt(r)/(1+GST/100)).toFixed(2);
const gst  = r=>+(amt(r)-net(r)).toFixed(2);
const ST={pending:['待结算','rp-c-amber'],deducted:['已结算','rp-c-blue'],invoiced:['已开票','rp-c-green'],voided:['已作废','rp-c-gray'],reversed:['已冲正','rp-c-gray']};
const TABS=[['all','全部'],['pending','待结算'],['deducted','已结算'],['invoiced','已开票']];   // 已作废/已冲正不设独立 Tab，仍在「全部」中按状态标签展示
const stChip=s=>{const[t,c]=ST[s]||['—','rp-c-gray'];return `<span class="rp-chip ${c}">${t}</span>`;};
// 供 deliver.js 送货单详情联动
window.FM_REPL_BY_DELIVERY=id=>LIST.filter(r=>r.deliveryNo===id);
window.FM_REPL_BY_AFTER=no=>LIST.filter(r=>r.afterNo===no);

/* ── 罚款单：独立数据源，与补采单【无关联】────────────────
   罚款针对「到仓少货」这一事实，只要清点出缺口就计；
   FN20260701008 即「缺货但自营无货未补采」的例子——补采单里查无此单，但照罚。 */
// 演示用：距现在 h 小时的时间，让申诉截止落在「未过期」范围
const fnRel=h=>{const d=new Date(Date.now()+h*3600000);const p=n=>(''+n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());};
const FA_DAYS=3;   // 罚款单生成后 N 天内可申诉（运营平台配置 1~30，默认 3；生成时写入截止时间）
const FINES=[
  {no:'FN20260628004',deliveryNo:'SH20260628004',warehouse:'盛港DC',at:'2026-06-28 01:06',rate:40,status:'pending',billNo:'',
   items:[{sku:'SKU8801',name:'小棠菜',spec:'1kg/件',unit:'件',should:20,received:18,qty:2},
          {sku:'SKU8805',name:'菜心',spec:'1kg/件',unit:'件',should:15,received:12,qty:3,revoked:1}],
   appeal:{no:'FA-FN20260628004',at:'2026-06-28 09:40',reason:'实际已送足',note:'装车时菜心点了 15 件，附装车视频截图和司机交接单',photos:3,
     lines:[{sku:'SKU8805',name:'菜心',unit:'件',qty:2,ok:1}],status:'partial',reviewAt:'2026-06-28 15:20',reviewNote:'调监控核对，菜心实装 13 件，仓库少记 1 件；另 1 件确实少送'},
   revokes:[{at:'2026-06-28 15:20',reason:'罚款减免申请通过',note:'商家提供装车视频，菜心实装 13 件，仓库少记 1 件',lines:[{name:'菜心',unit:'件',qty:1}],amt:40,appealNo:'FA-FN20260628004'}]},
  {no:'FN20260629005',deliveryNo:'SH20260629005',warehouse:'兀兰DC',at:'2026-06-29 03:24',rate:40,status:'pending',billNo:'',
   items:[{sku:'SKU8804',name:'空心菜',spec:'1kg/件',unit:'件',should:30,received:22,qty:8,waived:5,reportedAt:'2026-06-28 15:12'}],   // 部分免罚：截单前报缺 5 件
   apDl:fnRel(30),appeal:{no:'FA-FN20260629005',at:fnRel(-20),reason:'截单前已报缺',note:'28 号下午 3 点在 App 报缺 7 件，系统只免了 5 件',photos:2,lines:[{sku:'SKU8804',name:'空心菜',unit:'件',qty:2}],status:'pending'}},
  {no:'FN20260701008',deliveryNo:'SH20260701008',warehouse:'淡滨尼DC',at:'2026-07-01 02:40',rate:40,status:'pending',billNo:'',noRepl:1,apDl:fnRel(52),
   items:[{sku:'SKU8807',name:'芥蓝',spec:'1kg/件',unit:'件',should:25,received:20,qty:5}]},
  {no:'FN20260627003',deliveryNo:'SH20260627003',warehouse:'裕廊DC',at:'2026-06-27 02:15',rate:40,status:'revoked',billNo:'',
   revokes:[{at:'2026-06-27 10:32',reason:'仓库收货有误',note:'复核监控实收 18 件，清点漏录 3 件',lines:[{name:'生菜',unit:'件',qty:3}],amt:120}],
   items:[{sku:'SKU8806',name:'生菜',spec:'1kg/件',unit:'件',should:18,received:15,qty:3,revoked:3}]},
  // 整单免罚：缺口全部在截单前报缺 → 罚款 0，「已免罚」，不进结算
  {no:'FN20260703012',deliveryNo:'SH20260703012',warehouse:'盛港DC',at:'2026-07-03 01:48',rate:40,status:'waived',billNo:'',
   items:[{sku:'SKU8808',name:'油麦菜',spec:'1kg/件',unit:'件',should:16,received:12,qty:4,waived:4,reportedAt:'2026-07-02 15:36'}]},
  {no:'FN20260630007',deliveryNo:'SH20260630007',warehouse:'大巴窑DC',at:'2026-06-30 04:11',rate:40,status:'deducted',billNo:'ST202606-M0815',
   items:[{sku:'SKU8802',name:'白菜',spec:'1kg/件',unit:'件',should:40,received:37,qty:3}]},
  {no:'FN20260518001',deliveryNo:'SH20260518001',warehouse:'裕廊DC',at:'2026-05-18 02:18',rate:40,status:'deducted',billNo:'ST202605-M0815-R3',
   items:[{sku:'SKU8811',name:'鲜鸡蛋',spec:'30枚/盘',unit:'盘',should:60,received:48,quality:3,qty:9}]},
];
const fnQty=g=>g.items.reduce((a,x)=>a+x.qty,0);                       // 缺口件数
const fnLiable=x=>Math.max(0,Math.round((x.qty-(x.waived||0)-(x.revoked||0))*1e4)/1e4);         // 计罚件数 = 缺口 − 截单前报缺免罚 − 平台运营撤销件数
const fnWq=g=>g.items.reduce((a,x)=>a+(x.waived||0),0);                    // 免罚件数
const fnRq=g=>g.items.reduce((a,x)=>a+(x.revoked||0),0);
const fnLq=g=>fnQty(g)-fnWq(g)-fnRq(g);                                    // 计罚件数（单头）
const fnAmt=g=>+(fnLq(g)*g.rate).toFixed(2);
window.FM_FINE_WAIVED_BY_DELIVERY=id=>{const f=FINES.find(g=>g.deliveryNo===id&&g.status!=='revoked');return f?{all:f.status==='waived',qty:fnWq(f)}:{all:false,qty:0};};  // 送货单罚款区：报缺免罚件数 / 整单已免罚
window.FM_FINE_BY_DELIVERY=id=>FINES.find(g=>g.deliveryNo===id&&g.status!=='revoked'&&g.status!=='waived')||null;  // 已撤销 / 已免罚不计入送货单
FINES.forEach(g=>{if(!g.apDl){const d=new Date(Date.parse(g.at.replace(' ','T'))+FA_DAYS*86400000);const p=n=>(''+n).padStart(2,'0');g.apDl=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());}});
// 罚款申诉（同 PC fnCanAppeal）：待结算 + 还有计罚件数 + 没申诉过 + 未过截止；商家端看不到推送状态，已推送的由后端拦截
const fnExpired=g=>Date.now()>Date.parse(g.apDl.replace(' ','T'));
const fnCanAppeal=g=>g.status==='pending'&&!g.appeal&&g.items.some(x=>fnLiable(x)>0)&&!fnExpired(g);
const FA_ST={pending:['平台处理中','#E1EBFF','#2563EB'],full:['申诉成立','var(--mint-soft)','var(--emerald-2)'],partial:['部分成立','var(--amber-soft)','#B45309'],reject:['申诉不成立','#EEF2F0','#64748B']};
const faChip=a=>{const[t,bg,c]=FA_ST[a.status];return pill(t,bg,c);};
const pill=(t,bg,c)=>`<span style="font-size:11px;font-weight:700;padding:2px 9px;border-radius:8px;background:${bg};color:${c};white-space:nowrap">${t}</span>`;
// 申诉「申诉」小标签（同 PC fnAppealCell）：已申诉→申诉状态；可申诉→可申诉；待结算且已过截止→已过申诉期；其他不显示
const fnAppealMark=g=>g.appeal?faChip(g.appeal):fnCanAppeal(g)?pill('可申诉','var(--mint-soft)','var(--emerald-2)'):g.status==='pending'&&fnExpired(g)?pill('已过申诉期','#EEF2F0','#64748B'):'';
/* 申诉凭证：缩略图 + 全屏预览（深色遮罩、凭证 i / n、左右切换、点遮罩或 × 关闭） */
(function(){if(document.getElementById('fa-app-css'))return;const st=document.createElement('style');st.id='fa-app-css';st.textContent=`
.fa-grid{display:flex;flex-wrap:wrap;gap:10px;padding-top:6px}
.fa-th{position:relative;width:64px;height:64px;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#8A9A90;font-size:10.5px;cursor:zoom-in;flex:none}
.fa-th svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.6}
.fa-th.up{background:#F1F5F2;cursor:default}
.fa-th .x{position:absolute;top:-7px;right:-7px;width:20px;height:20px;border-radius:50%;background:rgba(15,23,42,.72);color:#fff;font-size:13px;line-height:20px;text-align:center}
.fa-add{width:64px;height:64px;border:1.5px dashed var(--line);border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--sub);font-size:11px;flex:none;cursor:pointer}
.fa-add b{font-size:22px;line-height:1;font-weight:400}
.fa-spin{width:14px;height:14px;border:2px solid rgba(16,128,90,.25);border-top-color:var(--emerald-2);border-radius:50%;animation:spin .7s linear infinite}
.fa-pv{position:absolute;inset:0;z-index:160;background:rgba(8,12,18,.92);display:flex;align-items:center;justify-content:center;animation:fade .2s}
.fa-pv .tp{position:absolute;top:52px;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:0 18px;color:#fff;font-size:14px;font-weight:600}
.fa-pv .cx{width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font-size:22px;line-height:36px;text-align:center;cursor:pointer}
.fa-pv .im{width:300px;height:380px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#6B7C72;font-size:14px}
.fa-pv .im svg{width:56px;height:56px;stroke:currentColor;fill:none;stroke-width:1.4}
.fa-pv .nv{position:absolute;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:24px;line-height:40px;text-align:center;cursor:pointer}
.fa-pv .nv.l{left:8px}.fa-pv .nv.r{right:8px}.fa-pv .nv.off{opacity:.25;pointer-events:none}
`;document.head.appendChild(st);})();
const FA_BG=['#E8F1EA','#FDF1E1','#E6EEF9','#F5E9EE','#EEF0E2','#E5F3F3','#F1ECF8','#FBEFE6','#E9EFE4'];
const faBg=seed=>FA_BG[(seed-1)%FA_BG.length];
const faThumbs=n=>`<div class="fa-grid" data-pv="${n||0}">${Array.from({length:n||0},(_,i)=>`<div class="fa-th" data-i="${i}" style="background:${faBg(i+1)}" onclick="fnPreview(${n||0},${i})">${svg('box')}</div>`).join('')}</div>`;
window.fnPreview=function(n,i,seeds){
  if(!n||i<0)return;seeds=seeds||Array.from({length:n},(_,k)=>k+1);
  const ph=document.querySelector('.phone'),m=document.createElement('div');m.className='fa-pv';
  const draw=()=>{m.innerHTML=`<div class="tp"><span>凭证 ${i+1} / ${n}</span><span class="cx" data-k="x">×</span></div>
    <span class="nv l ${i<=0?'off':''}" data-k="l">‹</span>
    <div class="im" style="background:${faBg(seeds[i])}">${svg('box')}<div>凭证 ${i+1}</div></div>
    <span class="nv r ${i>=n-1?'off':''}" data-k="r">›</span>`;};
  m.onclick=e=>{const k=e.target.dataset&&e.target.dataset.k;
    if(e.target===m||k==='x')m.remove();else if(k==='l'&&i>0){i--;draw();}else if(k==='r'&&i<n-1){i++;draw();}};
  draw();ph.appendChild(m);
};
const fnChip=st=>st==='pending'?pill('待结算','var(--amber-soft)','#B45309'):st==='revoked'?pill('已撤销','#EEF2F0','#64748B'):st==='waived'?pill('已免罚','#EEF2F0','#64748B'):pill('已结算','#E1EBFF','#2563EB');
// 罚款 = 计罚件数 × 标准；全部撤销后为 0，弱色（同 PC fineAmtCell）
const fnAmtTxt=g=>fnAmt(g)>0?`-${money(fnAmt(g))}`:`<span style="color:var(--sub);font-weight:400">${money(0)}</span>`;
// 详情顶部说明句（PRD 第 6 章五行表，同 PC fineNoteText）
function fnNote(g){const q=fnQty(g),w=fnWq(g),r=fnRq(g),l=fnLq(g),a=money(fnAmt(g));
  if(l>0)return w?`本单到仓少货 <b>${q}</b> 件，其中 <b>${w}</b> 件截单前已报缺，免罚${r?`；平台运营撤销 <b>${r}</b> 件`:''}，按 <b>${l}</b> 件计罚，罚款 <b>${a}</b>。`
    :`本单到仓少货 <b>${q}</b> 件，${r?`平台运营撤销 <b>${r}</b> 件，`:''}按 <b>${l}</b> 件计罚，罚款 <b>${a}</b>。`;
  if(!w)return '本单缺口已由平台运营<b>全部撤销</b>，罚款为 0，<b>不扣款</b>，也不会出现在结算单中。';
  if(!r)return '本单缺口均在<b>截单前报缺</b>，全部免罚，<b>不扣款</b>，也不会出现在结算单中。';
  return `本单到仓少货 <b>${q}</b> 件：截单前报缺免罚 <b>${w}</b> 件，其余 <b>${r}</b> 件已由平台运营撤销，罚款为 0，<b>不扣款</b>。`;}
function fineCard(g){
  return `<div class="rp-card" data-fine="${g.no}">
    <div class="r1"><span class="no">${g.no}</span>${fnChip(g.status)}${fnAppealMark(g)}${pill('到仓少货','var(--red-soft)','var(--red)')}</div>
    <div class="sub" style="font-family:monospace">${g.deliveryNo}</div>
    <div class="sub">${g.warehouse} · 收货清点 ${g.at}</div>
    <div class="goods"><span class="nm">${g.items.map(x=>x.name).join('、')}</span><span class="sk">共 ${g.items.length} 个 SKU</span></div>
    <div class="qty">
      <div class="q"><div class="v neg">${fnQty(g)}</div><div class="l">少送</div></div>
      <div class="q"><div class="v">${money(g.rate)}</div><div class="l">标准</div></div>
      <div class="q"><div class="v ${fnAmt(g)>0?'neg':''}">${fnAmtTxt(g)}</div><div class="l">金额</div></div>
    </div>
    <div class="qty">
      <div class="q"><div class="v">${fnLq(g)}</div><div class="l">计罚件数</div></div>
      <div class="q"><div class="v">${fnRq(g)||'—'}</div><div class="l">撤销件数</div></div>
      <div class="q"><div class="v">${fnWq(g)||'—'}</div><div class="l">报缺免罚</div></div>
    </div>
    <div class="r2"><span>${g.status==='waived'?'已免罚 · 不扣款':g.status==='revoked'?'已撤销 · 不扣款':`${fnLq(g)} 件 × ${money(g.rate)}/件 = <b style="color:var(--red)">-${money(fnAmt(g))}</b>`}</span></div>
  </div>`;
}
/* ── 客诉罚款 / 客诉考核（与 PC pc-modules/cpfine.js 同口径）──────────────
   只统计判责已结案的商家责售后工单，按 品类 × 问题类型 × 统计周（周一至周日）汇总；
   客诉量 = 计入工单的商品行数；客诉率 = 客诉量 ÷ 同周同品类履约商品行数；
   档位（客诉量区间 + 客诉率门槛）由平台配置，处理方式 警告 / 罚款；每周三平台确认出单，
   罚款按商家×周合并一张罚款单，不开发票，作为独立扣减项进结算单。罚款金额本期待平台配置。 */
const CP_ISSUE={wrong:'发错货',short:'缺斤短两',quality:'品质问题'};
const CP_TIERS=[{min:1,max:2,act:'warn'},{min:3,max:5,act:'fine'},{min:6,max:9,act:'fine'},{min:10,max:'',act:'fine'}];
const cpMon=off=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7+off*7);return d;};
const cpYmd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const CP_WEEKS=[0,-1,-2].map(o=>{const s=cpMon(o),e=new Date(s);e.setDate(s.getDate()+6);return {off:o,start:cpYmd(s),end:cpYmd(e),
  st:o===0?['统计中','rp-c-blue']:o===-1?['待平台确认出单','rp-c-amber']:['已出单','rp-c-green']};});
// 商家本人各周的考核行（tk = 计入工单）
const CP_ROWS={
  0:[{cat:'新鲜蔬菜',issue:'short',base:520,tk:[['AS-CP1301','#SG1013-11','丰***','菠菜 1kg/件','超时默认认可'],['AS-CP1402','#SG1014-07','食***','小棠菜 1kg/件','主动认可']]}],
  '-1':[
    {cat:'新鲜蔬菜',issue:'short',base:846,tk:[['AS-CP0601','#SG1006-12','食***','菠菜 1kg/件','超时默认认可'],['AS-CP0702','#SG1007-03','丰***','小棠菜 1kg/件','维持原判'],['AS-CP0803','#SG1008-21','海***','菜心 1kg/件','主动认可'],['AS-CP1004','#SG1010-09','新***','空心菜 1kg/件','未申诉']]},
    {cat:'新鲜蔬菜',issue:'quality',base:846,tk:[['AS-CP0705','#SG1007-15','金***','西兰花 5kg/件','超时默认认可'],['AS-CP0906','#SG1009-02','鼎***','芥蓝 10kg/件','维持原判']]},
    {cat:'新鲜蔬菜',issue:'wrong',base:846,tk:[['AS-CP0807','#SG1008-18','小***','娃娃菜 15kg/件','主动认可']]},
    {cat:'肉禽蛋品',issue:'short',base:118,tk:[['AS-CP1108','#SG1011-05','南***','鲜鸡蛋 30枚/盘','未申诉']]}],
  '-2':[{cat:'新鲜蔬菜',issue:'short',base:812,tk:[['AS-CP3101','#SG0901-08','鼎***','菜心 1kg/件','未申诉'],['AS-CP3202','#SG0902-14','海***','菠菜 1kg/件','超时默认认可'],['AS-CP3303','#SG0903-06','新***','空心菜 1kg/件','主动认可']]}],
};
const CP_ON=false;  // 平台规则启用状态（罚款金额待平台配置，当前未启用）
const CP_HIDDEN=true;  // 客诉罚款暂不上线（2026-11-05）
const CP_FINES=[];   // 客诉罚款单：平台确认出单后生成；罚款金额待平台配置，本期暂无
const cpTier=n=>{for(let i=CP_TIERS.length-1;i>=0;i--){const t=CP_TIERS[i];if(n>=t.min&&(t.max===''||n<=t.max))return i;}return -1;};
function cpRes(r,off){
  const n=r.tk.length,i=cpTier(n),t=CP_TIERS[i];
  if(!CP_ON||off===-2)return pill('规则未启用 · 仅统计','#EEF2F0','#64748B');   // 平台未启用客诉罚款规则时只统计不处理
  const pre=off===0||off===-1?'预计':'';
  return t&&t.act==='fine'?pill(pre+'罚款','var(--red-soft)','var(--red)'):pill(pre+'警告','var(--amber-soft)','#B45309');
}
function cpNext(r){const n=r.tk.length,i=cpTier(n),nx=CP_TIERS.find((t,j)=>j>i&&t.act==='fine');return CP_TIERS[i]&&CP_TIERS[i].act==='fine'?'':nx?`再 ${nx.min-n} 单进入第 ${CP_TIERS.indexOf(nx)+1} 档（罚款）`:'';}
function cpCard(r,off,idx){
  const n=r.tk.length,i=cpTier(n);
  return `<div class="rp-card" data-cp="${off}|${idx}">
    <div class="r1"><span class="no">${r.cat} · ${CP_ISSUE[r.issue]}</span>${cpRes(r,off)}</div>
    <div class="qty">
      <div class="q"><div class="v neg">${n}</div><div class="l">商责客诉量</div></div>
      <div class="q"><div class="v">${r.base}</div><div class="l">履约商品行数</div></div>
      <div class="q"><div class="v">${(n/r.base*100).toFixed(2)}%</div><div class="l">客诉率</div></div>
      <div class="q"><div class="v">${i<0?'—':'第 '+(i+1)+' 档'}</div><div class="l">命中档位</div></div>
    </div>
    ${off===0&&cpNext(r)?`<div class="r2">${cpNext(r)}</div>`:''}
  </div>`;
}
function openCpDetail(off,idx){
  const r=CP_ROWS[off][idx],w=CP_WEEKS.find(x=>x.off==off),n=r.tk.length,i=cpTier(n);
  pushPage({title:'客诉考核明细',navbar:true,body:`
    <div class="rp-card2">
      <div class="rp-ct">${r.cat} · ${CP_ISSUE[r.issue]} <span class="desc">${cpRes(r,+off)}</span></div>
      <div class="rp-row"><span class="k">统计周</span><span class="v">${w.start} ~ ${w.end}</span></div>
      <div class="rp-row"><span class="k">商责客诉量</span><span class="v">${n} 单</span></div>
      <div class="rp-row"><span class="k">履约商品行数</span><span class="v">${r.base}</span></div>
      <div class="rp-row"><span class="k">客诉率</span><span class="v">${(n/r.base*100).toFixed(2)}%</span></div>
      <div class="rp-row"><span class="k">命中档位</span><span class="v">${i<0?'—':'第 '+(i+1)+' 档（'+CP_TIERS[i].min+(CP_TIERS[i].max===''?' 单及以上':' ~ '+CP_TIERS[i].max+' 单')+'）'}</span></div>
      <div class="rp-row"><span class="k">罚款金额</span><span class="v">${CP_ON&&CP_TIERS[i]&&CP_TIERS[i].act==='fine'&&+off!==-2?'待平台出单':'—'}</span></div>
    </div>
    <div class="rp-card2">
      <div class="rp-ct">计入的售后工单 <span class="desc">${n} 单</span></div>
      ${r.tk.map(x=>`<div class="rp-row" style="display:block">
        <div style="display:flex;align-items:center;gap:8px"><b style="font-size:14px">${x[3]}</b>${pill('商家责','var(--red-soft)','var(--red)')}</div>
        <div style="display:flex;gap:14px;margin-top:6px;font-size:12.5px;color:#46604F;flex-wrap:wrap"><span style="font-family:monospace">${x[0]}</span><span style="font-family:monospace">${x[1]}</span><span>${x[2]}</span><span style="margin-left:auto">${x[4]}</span></div>
      </div>`).join('')}
    </div>
    <div style="margin:12px 16px 0;font-size:11.5px;color:var(--sub);line-height:1.6">只统计判责已结案的商家责工单；对单张工单判责有异议，在售后订单的申诉期内申诉，申诉中的工单不计入。</div>
    <div style="height:8px"></div>`,
    footer:`<button class="btn primary" style="width:100%" id="cp-close">关闭</button>`,
    mount:(p)=>{const b=p.querySelector('#cp-close');if(b)b.onclick=popPage;}});
}
let _fnTab='receipt', _cpWeek=0;
function openFine(){
  _fnTab='receipt';
  pushPage({title:'罚款单',body:`
    <div class="rp-tabs" id="fn-tabs"></div>
    <div id="fn-head"></div>
    <div class="rp-list" id="fn-list"></div>`,
    mount:(p)=>{
      const tabs=p.querySelector('#fn-tabs'),head=p.querySelector('#fn-head'),list=p.querySelector('#fn-list');
      function drawTabs(){
        if(CP_HIDDEN){tabs.style.display="none";return;}   // 客诉隐藏后只剩一个 Tab，整行不显示
        // 客诉罚款暂不上线：只保留到仓少货（CP_HIDDEN 改 false 即恢复客诉罚款 / 客诉考核 Tab）
        tabs.innerHTML=[['receipt','到仓少货',FINES.filter(g=>g.status==='pending').length]].concat(CP_HIDDEN?[]:[['cp','客诉罚款',CP_FINES.length],['week','客诉考核',0]])
          .map(([k,t,n])=>`<div class="rp-tab ${_fnTab===k?'on':''}" data-t="${k}">${t}${n?` ${n}`:''}</div>`).join('');
        tabs.querySelectorAll('.rp-tab').forEach(x=>x.onclick=()=>{if(_fnTab===x.dataset.t)return;_fnTab=x.dataset.t;drawTabs();drawList();});
      }
      function drawList(){
        head.innerHTML='';list.innerHTML=skel(3);
        setTimeout(()=>{
          if(_fnTab==='receipt'){
            head.innerHTML=`<div class="rp-intro" style="background:var(--red-soft);color:var(--red)">送货到仓被清点出<b>少货</b>时，按 <b>计罚件数 × 罚款标准（${money(FINES[0].rate)}/件）</b>计罚；计罚件数 = 少送 − 截单前报缺件数 − 平台运营撤销件数。<b>一张送货单一张罚款单</b>，同单多 SKU 缺货合并计罚。罚款<b>按件计、与货值无关</b>，<b>不开发票</b>，作为独立扣减项进当期结算单。<br><b>罚款与平台补采互不关联</b>——只要清点出少送就计罚，自营无货未补采时同样计罚。到仓后<b>品质不合格</b>、<b>客户已取消</b>的件数不算少货，<b>不罚款</b>。<br>对少送件数有异议，可在<b>罚款单生成后 ${FA_DAYS} 天内、推送财务前</b>在线申诉；申诉期间本单暂不推送财务。</div>`;
            list.innerHTML=FINES.length?FINES.map(fineCard).join(''):`<div class="empty"><div class="ei">${svg('alert')}</div><h4>暂无罚款单</h4><p>足额送货到仓即不会产生罚款单</p></div>`;
            list.querySelectorAll('[data-fine]').forEach(c=>c.onclick=()=>openFineDetail(c.dataset.fine));
          } else if(_fnTab==='cp'){
            list.innerHTML=CP_FINES.length?'':`<div class="empty"><div class="ei">${svg('alert')}</div><h4>暂无客诉罚款单</h4><p>每周三按上周客诉考核结果出单</p></div>`;
          } else {
            const w=CP_WEEKS.find(x=>x.off===_cpWeek);
            head.innerHTML=`<div class="rp-tabs">${CP_WEEKS.map(x=>`<div class="rp-tab ${x.off===_cpWeek?'on':''}" data-w="${x.off}">${x.start.slice(5)} ~ ${x.end.slice(5)}</div>`).join('')}</div>
              <div style="margin:0 16px 10px;display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--sub)"><span class="rp-chip ${w.st[1]}">${w.st[0]}</span>${w.start} ~ ${w.end}</div>`;
            head.querySelectorAll('[data-w]').forEach(x=>x.onclick=()=>{_cpWeek=+x.dataset.w;drawList();});
            const rs=CP_ROWS[_cpWeek]||[];
            list.innerHTML=rs.length?rs.map((r,i)=>cpCard(r,_cpWeek,i)).join(''):`<div class="empty"><div class="ei">${svg('alert')}</div><h4>该周无商家责客诉</h4><p>切换上方统计周查看</p></div>`;
            list.querySelectorAll('[data-cp]').forEach(c=>c.onclick=()=>{const[o,i]=c.dataset.cp.split('|');openCpDetail(o,+i);});
          }
        },300);
      }
      drawTabs();drawList();
    }});
}
function openFineDetail(no){
  const g=FINES.find(x=>x.no===no); if(!g)return;
  pushPage({title:'罚款单详情',navbar:true,body:`
    <div class="rp-card2">
      <div class="rp-ct">${g.no} <span class="desc">${fnChip(g.status)} ${pill('到仓少货','var(--red-soft)','var(--red)')}</span></div>
      ${fnLq(g)>0?`<div class="rp-note" style="background:var(--red-soft);color:var(--red)">${fnNote(g)}${g.noRepl?'<br>本单缺口未由自营补采（自营无货），但缺货照常计罚——罚款与补采互不关联。':''}</div>`:`<div class="rp-note" style="background:#EEF2F0;color:#46604F">${fnNote(g)}</div>`}
    </div>
    <div class="rp-card2">
      <div class="rp-ct">单据信息</div>
      <div class="rp-row"><span class="k">罚款事由</span><span class="v">到仓少货</span></div>
      <div class="rp-row"><span class="k">来源送货单</span><span class="v">${g.deliveryNo}</span></div>
      <div class="rp-row"><span class="k">入库仓库</span><span class="v">${g.warehouse}</span></div>
      <div class="rp-row"><span class="k">收货清点时间</span><span class="v">${g.at}</span></div>
      <div class="rp-row"><span class="k">抵扣所属结算单</span><span class="v">${g.billNo||(g.status==='revoked'?'已撤销，不抵扣':g.status==='waived'?'已免罚，不抵扣':'待本期结算单生成时抵扣')}</span></div>
    </div>
    <div class="rp-card2">
      <div class="rp-ct">缺货明细 <span class="desc">逐 SKU</span></div>
      ${g.items.map(x=>`<div class="rp-row" style="display:block">
        <div style="display:flex;align-items:center;gap:8px"><b style="font-size:14px">${x.name}</b>${x.revoked?(fnLiable(x)===0?pill('已撤销','#EEF2F0','#64748B'):pill('部分撤销','var(--amber-soft)','#B45309')):''}<span style="font-size:11px;color:var(--sub);font-family:monospace">${x.sku} · ${x.spec}</span></div>
        <div style="display:flex;gap:14px;margin-top:6px;font-size:12.5px;color:#46604F;flex-wrap:wrap">
          <span>应送 <b>${x.should}</b></span><span>实收 <b style="color:var(--red)">${x.received}</b></span>${x.quality?`<span>品质问题 <b>${x.quality}</b></span>`:''}<span>少送 <b style="color:var(--red)">${x.qty}</b>${x.unit}</span>${x.waived?`<span>报缺免罚 <b>${x.waived}</b></span><span>报缺时间 <b>${x.reportedAt||'—'}</b></span>`:''}${x.revoked?`<span>撤销 <b>${x.revoked}</b></span>`:''}<span>计罚 <b>${fnLiable(x)}</b></span>
          <span style="margin-left:auto;${fnLiable(x)?'color:var(--red);font-weight:700':'color:var(--sub)'}">${fnLiable(x)?'-'+money(+(fnLiable(x)*g.rate).toFixed(2)):money(0)}</span>
        </div>
      </div>`).join('')}
      <div class="rp-row total"><span class="k">计罚 ${fnLq(g)} 件</span><span class="v neg">${fnAmtTxt(g)}</span></div>
    </div>
    ${(g.revokes||[]).length?`<div class="rp-card2">
      <div class="rp-ct">撤销记录</div>
      ${g.revokes.map(r=>`<div class="rp-row" style="display:block">
        <div style="display:flex;justify-content:space-between;font-size:12.5px"><b>${r.reason}</b><span style="color:var(--sub)">平台运营 · ${r.at}</span></div>
        <div style="margin-top:6px;font-size:12.5px;color:#46604F">${r.lines.map(l=>`${l.name} 撤销 <b>${l.qty}</b>${l.unit}`).join('、')}<span style="float:right">撤销 ${money(r.amt)}</span></div>
        ${r.note||r.appealNo?`<div style="margin-top:4px;font-size:12px;color:var(--sub)">${r.note||''}${r.appealNo?`（申诉 ${r.appealNo}）`:''}</div>`:''}
      </div>`).join('')}
    </div>`:''}
    ${fnAppealCard(g)}
    <div style="margin:12px 16px 0;font-size:11.5px;color:var(--sub);line-height:1.6">罚款标准在<b>生成单据时快照</b>，后续平台调整不追溯本单。</div>
    <div style="height:8px"></div>`,
    footer:fnCanAppeal(g)?`<div style="display:flex;gap:10px;width:100%"><button class="btn" style="flex:1" id="fn-close">关闭</button><button class="btn primary" style="flex:2" id="fn-appeal">申诉</button></div>`:`<button class="btn primary" style="width:100%" id="fn-close">关闭</button>`,
    mount:(p)=>{const b=p.querySelector('#fn-close');if(b)b.onclick=popPage;
      const a=p.querySelector('#fn-appeal');if(a)a.onclick=()=>openFineAppeal(g,()=>{popPage();openFineDetail(g.no);});}});
}
// 详情「罚款申诉」卡：可申诉时写截止时间；已申诉显示申诉内容与审核结果（审核人一律「平台运营」）
function fnAppealCard(g){
  const a=g.appeal,row=(k,v)=>`<div class="rp-row"><span class="k">${k}</span><span class="v">${v}</span></div>`;
  if(!a)return fnCanAppeal(g)?`<div style="margin:12px 16px 0;background:var(--mint-soft);color:var(--emerald-2);font-size:12.5px;line-height:1.6;padding:11px 14px;border-radius:12px">对少送件数有异议可在 <b>${g.apDl}</b> 前申诉；每张罚款单只能申诉 1 次，申诉期间本单暂不推送财务。</div>`:'';
  const done=a.status!=='pending',cell=(k,v)=>`<div><div style="font-size:11.5px;color:var(--sub)">${k}</div><div style="margin-top:3px;font-size:13px;font-weight:700;color:#27433A">${v}</div></div>`;
  return `<div class="rp-card2">
    <div class="rp-ct">罚款申诉 <span class="desc">${faChip(a)}</span></div>
    ${row('申诉单号',a.no)}${row('申诉时间',a.at)}${row('申诉原因',a.reason)}
    <div class="rp-row" style="display:block"><span class="k">申诉说明</span><div style="margin-top:4px;font-size:13px;color:#27433A;line-height:1.6">${a.note}</div></div>
    <div class="rp-row" style="display:block"><span class="k">凭证</span>${faThumbs(a.photos)}</div>
    ${a.lines.map(l=>`<div class="rp-row" style="display:block"><b style="font-size:14px">${l.name}</b>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:6px">
        ${cell('申诉件数',`${l.qty} ${l.unit}`)}
        ${cell('核定件数',done?`${l.ok} ${l.unit}`:'<span style="color:var(--sub);font-weight:400">待审核</span>')}
        ${cell('减少罚款',done?(l.ok?money(+(l.ok*g.rate).toFixed(2)):`<span style="color:var(--sub);font-weight:400">${money(0)}</span>`):'<span style="color:var(--sub);font-weight:400">—</span>')}
      </div></div>`).join('')}
    ${done?row('审核时间',a.reviewAt)+row('审核人','平台运营')+(a.status=='full'?'':`<div class="rp-row" style="display:block"><span class="k">驳回原因</span><div style="margin-top:4px;font-size:13px;color:#27433A;line-height:1.6">${a.reviewNote||'—'}</div></div>`):''}
  </div>`;
}
/* 罚款申诉表单（同 PC fine_appealAsk）：按商品填申诉件数（≤ 计罚件数）→ 原因 → 说明 → 凭证 → 提交
   件数：缺口为整数只收整数，缺口含小数可输最多 4 位小数；只有 1 个可申诉 SKU 时默认填满 */
function openFineAppeal(g,onDone){
  if(!fnCanAppeal(g))return toast(g.appeal?'每张罚款单只能申诉 1 次':'本单已不能申诉，请刷新后查看');
  const items=g.items.filter(x=>fnLiable(x)>0);let reason='',phs=[],seq=0;
  const def=x=>items.length===1?fnLiable(x):0, dec=x=>!Number.isInteger(+x.qty);
  const sumBox=(k,id,v,c)=>`<div style="flex:1;min-width:0"><div style="font-size:11.5px;color:var(--sub)">${k}</div><div id="${id}" style="margin-top:3px;font-size:15px;font-weight:700;color:${c};display:flex;align-items:center;gap:6px;flex-wrap:wrap">${v}</div></div>`;
  pushPage({title:'罚款申诉',body:`
    <div style="margin:13px 16px 0;background:var(--mint-soft);color:var(--emerald-2);font-size:12.5px;line-height:1.6;padding:11px 14px;border-radius:12px">申诉截止 <b>${g.apDl}</b>。每张罚款单<b>只能申诉 1 次</b>；申诉期间本单<b>暂不推送财务</b>，平台审核后按核定件数减少罚款。</div>
    <div class="as-dblock" style="margin-top:13px"><div class="bt"><span>申诉件数</span><span style="font-size:12px;color:var(--sub);font-weight:400">最多为计罚件数</span></div>
      ${items.map(x=>`<div style="padding:10px 0;border-bottom:1px solid rgba(0,0,0,.05)">
        <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">${x.name}</b><span style="font-size:12px;color:var(--sub)">计罚 ${fnLiable(x)} ${x.unit}</span></div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">
          <div style="display:flex;align-items:center;border:1.5px solid var(--line);border-radius:12px;overflow:hidden">
            <button class="fa-stp" data-st="${x.sku}" data-d="-1" style="width:44px;height:44px;border:none;background:#F4F7F5;font-size:20px;color:#27433A">−</button>
            <input class="fa-q" data-sku="${x.sku}" data-max="${fnLiable(x)}" data-def="${def(x)}" data-dec="${dec(x)?1:0}" type="number" inputmode="${dec(x)?'decimal':'numeric'}" step="${dec(x)?'any':'1'}" min="0" max="${fnLiable(x)}" value="${def(x)}" style="width:64px;height:44px;border:none;text-align:center;font-size:16px;font-family:inherit">
            <button class="fa-stp" data-st="${x.sku}" data-d="1" style="width:44px;height:44px;border:none;background:#F4F7F5;font-size:20px;color:#27433A">+</button></div>
          <span data-fall="${x.sku}" style="min-height:44px;display:flex;align-items:center;padding:0 6px;color:var(--emerald-2);font-weight:700;font-size:13px">全部</span>
          <span style="font-size:13px;color:var(--sub)">减 <b id="fa-cut-${x.sku}" style="color:#27433A">${money(0)}</b></span>
        </div></div>`).join('')}
      <div style="display:flex;gap:10px;margin-top:12px;padding:12px;border-radius:12px;background:#F6F9F7">
        ${sumBox('申诉件数','fa-n','0','#27433A')}${sumBox('预计减少罚款','fa-total',money(0),'var(--emerald-2)')}${sumBox('申诉成立后本单罚款','fa-left',money(fnAmt(g)),'var(--red)')}
      </div></div>
    <div class="as-dblock"><div class="bt"><span>申诉原因</span><span style="font-size:12px;color:var(--red);font-weight:400">必选</span></div>
      <div style="display:flex;gap:8px">${['实际已送足','截单前已报缺','其他'].map(t=>`<span data-rs="${t}" style="flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;border-radius:12px;font-size:13px;font-weight:700;cursor:pointer;border:1.5px solid var(--line);background:#fff;color:#27433A">${t}</span>`).join('')}</div></div>
    <div class="as-dblock"><div class="bt"><span>申诉说明</span><span style="font-size:12px;color:var(--red);font-weight:400">必填，最多 500 字</span></div>
      <textarea id="fa-note" maxlength="500" placeholder="例：装车时菜心点了 15 件，司机签了交接单" style="width:100%;min-height:80px;border:1.5px solid var(--line);border-radius:12px;padding:11px;font-size:16px;font-family:inherit;outline:none;resize:none"></textarea></div>
    <div class="as-dblock"><div class="bt"><span>凭证</span><span style="font-size:12px;color:var(--red);font-weight:400">必传，1~9 张</span></div>
      <div class="fa-grid" id="fa-ph"></div>
      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--sub);margin-top:8px"><span>装车照片 / 司机交接单 / 报缺截图</span><span id="fa-ph-cnt">0 / 9</span></div></div>
    <div style="height:6px"></div>`,
    footer:`<button class="btn primary" id="fa-sub" disabled>提交申诉</button>`,
    mount:(p)=>{
      const q=sel=>p.querySelector(sel);
      const r4=v=>Math.round(v*1e4)/1e4;
      const norm=(raw,el)=>{let v=+raw;if(!isFinite(v)||v<0)v=0;v=el.dataset.dec==='1'?r4(v):Math.floor(v);return Math.min(v,+el.dataset.max);};
      const dirty=()=>[...p.querySelectorAll('.fa-q')].some(el=>norm(el.value,el)!==+el.dataset.def)||!!reason||!!q('#fa-note').value.trim()||phs.length>0;
      const back=p.querySelector('.back');if(back)back.onclick=()=>{if(!dirty())return popPage();confirmDialog({title:'放弃填写？',body:'已填写的内容不会保存。',okText:'放弃',onOk:popPage});};
      const okN=()=>phs.filter(x=>x.st==='ok').length;
      // 凭证宫格：每点一次上传框新增 1 张，先「上传中」约 600ms 再成功；右上角 × 删除；满 9 张隐藏上传框
      const drawPh=()=>{let k=0;
        q('#fa-ph').innerHTML=phs.map(x=>x.st==='up'
          ?`<div class="fa-th up"><span class="fa-spin"></span><span>上传中</span><span class="x" data-del="${x.id}">×</span></div>`
          :(k++,`<div class="fa-th" data-view="${x.id}" style="background:${faBg(x.id)}">${svg('box')}<span class="x" data-del="${x.id}">×</span></div>`)).join('')
          +(phs.length<9?`<div class="fa-add" id="fa-add"><b>+</b><span>上传</span></div>`:'');
        q('#fa-ph-cnt').textContent=`${phs.length} / 9`;
        const add=q('#fa-add');if(add)add.onclick=()=>{if(phs.length>=9)return;const x={id:++seq,st:'up'};phs.push(x);drawPh();calc();
          setTimeout(()=>{if(!phs.includes(x))return;x.st='ok';drawPh();calc();},600);};
        p.querySelectorAll('[data-del]').forEach(b=>b.onclick=e=>{e.stopPropagation();phs=phs.filter(x=>x.id!==+b.dataset.del);drawPh();calc();});
        p.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{const ok=phs.filter(x=>x.st==='ok');fnPreview(ok.length,ok.findIndex(x=>x.id===+b.dataset.view),ok.map(x=>x.id));});
      };
      const calc=()=>{let n=0,left=0;
        items.forEach(x=>{const el=q(`.fa-q[data-sku="${x.sku}"]`),mx=fnLiable(x),raw=el.value,v=norm(raw,el);if(raw!==''&&+raw!==v)el.value=v;
          n+=v;left+=mx-v;q('#fa-cut-'+x.sku).textContent=money(+(v*g.rate).toFixed(2));
          p.querySelectorAll(`.fa-stp[data-st="${x.sku}"]`).forEach(b=>{const off=+b.dataset.d<0?v<=0:v>=mx;b.disabled=off;b.style.opacity=off?.35:1;});});
        n=r4(n);left=r4(left);
        q('#fa-n').textContent=n+' 件';q('#fa-total').textContent=money(+(n*g.rate).toFixed(2));
        q('#fa-left').innerHTML=left>0?money(+(left*g.rate).toFixed(2)):`${money(0)}${n>0?pill('整单免罚','#EEF2F0','#64748B'):''}`;
        q('#fa-left').style.color=left>0?'var(--red)':'#27433A';
        q('#fa-sub').disabled=!(n>0&&reason&&q('#fa-note').value.trim()&&okN()>0&&!phs.some(x=>x.st==='up'));return n;};
      p.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{const el=q(`.fa-q[data-sku="${b.dataset.st}"]`);el.value=norm(r4((+el.value||0)+(+b.dataset.d)),el);calc();});
      p.querySelectorAll('[data-fall]').forEach(b=>b.onclick=()=>{const el=q(`.fa-q[data-sku="${b.dataset.fall}"]`);el.value=el.dataset.max;calc();});
      p.querySelectorAll('.fa-q').forEach(el=>el.oninput=calc);
      p.querySelectorAll('[data-rs]').forEach(el=>el.onclick=()=>{reason=el.dataset.rs;
        p.querySelectorAll('[data-rs]').forEach(e=>{const on=e===el;e.style.borderColor=on?'var(--emerald)':'var(--line)';e.style.background=on?'var(--mint-soft)':'#fff';e.style.color=on?'var(--emerald-2)':'#27433A';});calc();});
      q('#fa-note').oninput=calc;
      drawPh();calc();
      q('#fa-sub').onclick=()=>{const b=q('#fa-sub');if(b.disabled||b.classList.contains('loading'))return;
        if(!fnCanAppeal(g))return toast('本单已不能申诉，请刷新后查看');
        b.classList.add('loading');
        setTimeout(()=>{b.classList.remove('loading');
          if(!fnCanAppeal(g))return toast('本单已不能申诉，请刷新后查看');
          g.appeal={no:'FA-'+g.no,at:fnRel(0),reason,note:q('#fa-note').value.trim(),photos:okN(),status:'pending',
            lines:items.map(x=>{const el=q(`.fa-q[data-sku="${x.sku}"]`);return {sku:x.sku,name:x.name,unit:x.unit,qty:norm(el.value,el)};}).filter(l=>l.qty>0)};
          toast(`已提交申诉 ${g.appeal.no}，平台审核期间本单暂不推送财务`);
          setTimeout(()=>{popPage();if(onDone)onDone();},600);},600);};
    }});
}

let _tab='all', _q='';

/* ── 1. 列表 ─────────────────────────────────────── */
function openReplen(){
  _tab='all'; _q='';
  pushPage({title:'平台补采',body:`
    <div class="rp-intro">送货到仓被清点出<b>少货或品质不合格</b>、且平台<b>自营现货可全额覆盖缺口</b>时，由自营现货替你补齐——<b>客户订单不受影响</b>，你的 GMV 与佣金仍按<b>应送数量</b>足额计。缺口视同你向平台采购：单价 = <b>自营商品原定价</b>（<b>不加价</b>），货款在<b>结算单中直接抵扣</b>。少送另有<b>罚款单</b>（品质问题不罚），与本单<b>无关联、各自独立</b>。</div>
    <div class="rp-search"><input id="rp-q" placeholder="搜补采单号 / 送货单号 / 原订单号" value="${_q}"><span class="clr" id="rp-clr">✕</span></div>
    <div class="rp-tabs" id="rp-tabs"></div>
    <div class="rp-list" id="rp-list"></div>`,
    mount:(p)=>{
      const tabs=p.querySelector('#rp-tabs'),list=p.querySelector('#rp-list'),q=p.querySelector('#rp-q');
      function drawTabs(){
        tabs.innerHTML=TABS.map(t=>{const n=t[0]==='all'?LIST.length:LIST.filter(r=>r.status===t[0]).length;
          return `<div class="rp-tab ${_tab===t[0]?'on':''}" data-t="${t[0]}">${t[1]}${n?` ${n}`:''}</div>`;}).join('');
        tabs.querySelectorAll('.rp-tab').forEach(t=>t.onclick=()=>{if(_tab===t.dataset.t)return;_tab=t.dataset.t;drawTabs();drawList();});
      }
      function drawList(){
        const k=_q.trim().toLowerCase();
        const hit=r=>!k||[r.no,r.deliveryNo,r.afterNo,r.subOrderNo].some(v=>String(v||'').toLowerCase().includes(k));
        const rs=LIST.filter(r=>_tab==='all'||r.status===_tab).filter(hit);
        if(!rs.length){list.innerHTML=`<div class="empty"><div class="ei">${svg('swap')}</div><h4>${_q?'没有符合搜索条件的补采单':(_tab==='all'?'暂无补采单':'该状态下暂无单据')}</h4><p>${_q?'换个单号试试，或点 ✕ 清空搜索':(_tab==='all'?'两种情况会生成补采单：① 到仓清点少货或品质不合格、自营补齐；② 客户签收后缺货判你责、自营补发':'切换上方状态查看其它单据')}</p></div>`;return;}
        list.innerHTML=rs.map((r,i)=>{const isAS=src(r)==='aftersale';return `<div class="rp-card" data-no="${r.no}">
          <div class="r1"><span class="no">${r.no}</span>${stChip(r.status)}${srcChip(r)}<span class="rp-chip rp-c-red">${isAS?`缺货 ${gap(r)} ${r.unit}`:gapTxt(r)}</span></div>
          <div class="sub" style="font-family:monospace">${isAS?r.afterNo:r.deliveryNo} · ${r.subOrderNo}</div>
          <div class="sub">${r.warehouse} · ${isAS?'补发出库':'收货清点'} ${r.receiptTime}</div>
          <div class="goods"><span class="nm">${r.name}</span><span class="sk">${r.sku} · ${r.spec}</span></div>
          <div class="qty">
            ${isAS
              ? `<div class="q"><div class="v neg">${gap(r)}</div><div class="l">客户缺货(${r.unit})</div></div>
                 <div class="q"><div class="v">${r.qty}</div><div class="l">自营补发(${r.unit})</div></div>
                 <div class="q"><div class="v ${r.refundQty?'neg':''}">${r.refundQty||0}</div><div class="l">差额退款(${r.unit})</div></div>`
              : `<div class="q"><div class="v">${r.should}</div><div class="l">应送(${r.unit})</div></div>
                 <div class="q"><div class="v neg">${r.received}</div><div class="l">实收(${r.unit})</div></div>
                 <div class="q"><div class="v neg">${gap(r)}</div><div class="l">缺口(${r.unit})</div></div>`}
            <div class="q"><div class="v">${money(unit(r)).slice(2)}</div><div class="l">${isAS?'补发单价':'补采单价'}</div></div>
          </div>
          <div class="r2">${money(unit(r))} × ${r.qty}${r.unit}${isAS&&r.refundQty?` ＋ 退款 ${money(refundAmt(r))}`:''}<span class="amt">-${money(amt(r)+refundAmt(r))}</span></div>
        </div>`;}).join('');
        list.querySelectorAll('.rp-card').forEach(c=>c.onclick=()=>openDetail(LIST.find(r=>r.no===c.dataset.no)));
      }
      let t=null;
      q.oninput=()=>{_q=q.value;clearTimeout(t);t=setTimeout(()=>{drawTabs();drawList();},260);};
      p.querySelector('#rp-clr').onclick=()=>{q.value='';_q='';drawTabs();drawList();};
      drawTabs();
      list.innerHTML=skel(3);
      setTimeout(drawList,420);
    }});
}

/* ── 2. 详情 ─────────────────────────────────────── */
function openDetail(r){
  if(!r)return;
  const isAS=src(r)==='aftersale';
  const rfd=refundAmt(r), total=+(amt(r)+rfd).toFixed(2);
  pushPage({title:'补采单详情',navbar:true,body:`
    <div class="rp-card2">
      <div class="rp-ct">${r.no} <span class="desc">${stChip(r.status)}${srcChip(r)}</span></div>
      ${isAS
        ? `<div class="rp-note">客户签收后发现少送 <b>${gap(r)} ${r.unit}</b>，判<b>你方责任</b>，客户要求<b>补货不退款</b>。平台已用<b>自营现货</b>补发 <b>${r.qty} ${r.unit}</b>${r.refundQty?`，自营库存不足的 <b>${r.refundQty} ${r.unit}</b> 转为<b>退款</b>`:'（<b>全额覆盖</b>）'}。补发部分视同你向平台采购，货款在结算单中抵扣；客户订单商品/金额/发票<b>均未变更</b>。</div>`
        : `<div class="rp-note warn">本单<b>${gapTxt(r)}</b>，已由平台<b>自营现货全额补齐</b>，客户订单未受影响（商品/金额/发票不变）。缺口部分视同你向平台采购，货款在结算单中抵扣。</div>`}
    </div>

    <div class="rp-card2">
      <div class="rp-ct">单据信息</div>
      <div class="rp-row"><span class="k">来源</span><span class="v">${isAS?'售后补货（客户签收后）':`${qualOnly(r)?'到仓品质问题':'到仓少货'}（出库前清点）`}</span></div>
      ${isAS
        ? `<div class="rp-row" id="rp-go-as" style="cursor:pointer"><span class="k">关联售后工单</span><span class="v">${r.afterNo} ›</span></div>
           <div class="rp-row"><span class="k">客户</span><span class="v">${(r.client||'').slice(0,1)}***</span></div>`
        : `<div class="rp-row" id="rp-go-dl" style="cursor:pointer"><span class="k">关联送货单</span><span class="v">${r.deliveryNo} ›</span></div>`}
      <div class="rp-row"><span class="k">关联原订单（供应商子单）</span><span class="v">${r.subOrderNo}</span></div>
      <div class="rp-row"><span class="k">${isAS?'发货仓库':'入库仓库'}</span><span class="v">${r.warehouse}</span></div>
      <div class="rp-row"><span class="k">${isAS?'补发出库时间':'收货清点时间'}</span><span class="v">${r.receiptTime}<br><span style="font-size:11px;font-weight:400;color:var(--sub)">${isAS?'签收后 · 售后补发':'出库前 · 仓内清点'}</span></span></div>
      <div class="rp-row"><span class="k">差异</span><span class="v neg">${isAS?`客户缺货 ${gap(r)} → 自营补发 ${r.qty}${r.refundQty?` ＋ 退款 ${r.refundQty}`:''} ${r.unit}`:`实收 ${r.received} − 应送 ${r.should} = -${gap(r)} ${r.unit}（${gapTxt(r)}）`}</span></div>
    </div>

    <div class="rp-card2">
      <div class="rp-ct">${r.name}<span class="desc">${r.sku} · ${r.spec}</span></div>
      ${isAS
        ? `<div class="rp-row"><span class="k">客户缺货</span><span class="v neg">${gap(r)} ${r.unit}</span></div>
           <div class="rp-row"><span class="k">自营补发</span><span class="v">${r.qty} ${r.unit}</span></div>
           <div class="rp-row"><span class="k">差额退款</span><span class="v ${r.refundQty?'neg':''}">${r.refundQty?r.refundQty+' '+r.unit:'—（全额覆盖）'}</span></div>`
        : `<div class="rp-row"><span class="k">应送 / 实收</span><span class="v">${r.should} / <span style="color:var(--red)">${r.received}</span> ${r.unit}</span></div>
           <div class="rp-row"><span class="k">缺口 · 补货数量</span><span class="v neg">${gap(r)} ${r.unit}</span></div>`}
      <div class="rp-row"><span class="k">单价（含税）<br><span style="font-size:11px">取自营商品原定价，生成时快照</span></span><span class="v">${money(unit(r))} / ${r.unit}</span></div>
      <div class="rp-row"><span class="k">${isAS?'补发金额':'补采金额'} = ${money(unit(r))} × ${r.qty}${r.unit}<br><span style="font-size:11px">不加价</span></span><span class="v">${money(amt(r))}</span></div>
      <div class="rp-row"><span class="k">不含税金额</span><span class="v">${money(net(r))}</span></div>
      <div class="rp-row"><span class="k">GST ${GST}%</span><span class="v">${money(gst(r))}</span></div>
      <div class="rp-row total"><span class="k">${isAS?'售后补货扣款':'补采款'}（含税 · 结算抵扣）</span><span class="v neg">-${money(amt(r))}</span></div>
      ${isAS&&r.refundQty?`<div class="rp-row"><span class="k">差额退款 = ${money(r.custPrice)} × ${r.refundQty}${r.unit}<br><span style="font-size:11px">自营库存不足部分，按<b>客户成交价</b>计价，走逆向扣减科目</span></span><span class="v neg">-${money(rfd)}</span></div>
      <div class="rp-row total"><span class="k">本单合计扣减</span><span class="v neg">-${money(total)}</span></div>`:''}
      ${isAS?`<div class="rp-row"><span class="k">缺货罚款<br><span style="font-size:11px">售后补货场景不计罚款（区别于到仓少货）</span></span><span class="v">${money(0)}</span></div>`:''}
    </div>

    <div class="rp-card2">
      <div class="rp-ct">结算与发票</div>
      <div class="rp-row" ${r.billNo?'id="rp-go-st" style="cursor:pointer"':''}><span class="k">抵扣所属结算单</span><span class="v">${r.billNo?r.billNo+' ›':'预计计入下一期结算单（生成时抵扣）'+(isAS?'，按补发出库时间归期':'')}</span></div>
      <div class="rp-row" ${r.invNo?'id="rp-go-iv" style="cursor:pointer"':''}><span class="k">补采发票</span><span class="v">${r.invNo?r.invNo+' ›':'结算完成后由平台自动开具'}</span></div>
      <div class="rp-note">平台就补采单向你开具<b>补货销售发票</b>（开票方＝平台、收票方＝商家，GST ${GST}%），结算完成后自动开具并推送，你只需查看/下载。${isAS&&r.refundQty?'<b>仅就补发部分开票</b>，退款部分不开票。':''}<br>${isAS?'补货类售后<b>不开放线上申诉</b>，补发在判责后<b>立即执行</b>、不等申诉窗口。对判责结论或补发数量有异议，请在<b>结案后 7 个自然日内</b>联系你的运营对接人（微信群「Food Max 供应商-绿鲜源」/ +65 6123 4567）并提供出库装车凭证；核实有误的由运营发起<b>冲正</b>，下期结算回补并开红冲发票（货已交付客户，<b>不追回</b>）。':'对<b>实收数量</b>有异议，请在<b>收货清点后 7 个自然日内</b>联系你的运营对接人（微信群「Food Max 供应商-绿鲜源」/ +65 6123 4567），并提供<b>装车照片或司机交接单</b>；平台调取仓库收货监控核对，核实有误的由运营发起<b>冲正</b>，下期结算回补并开红冲发票。逾期以清点数量为准。'}</div>
    </div>
    <div style="height:8px"></div>`,
    footer:`<button class="btn primary" style="width:100%" id="rp-close">关闭</button>`,
    mount:(p)=>{
      const c=p.querySelector('#rp-close');if(c)c.onclick=popPage;
      const go=(id,mod,tip)=>{const e=p.querySelector(id);if(e)e.onclick=()=>{window.FM_MOD&&window.FM_MOD[mod]?window.FM_MOD[mod]():toast(tip);};};
      go('#rp-go-dl','signin','送货管理加载中');
      go('#rp-go-as','after','售后管理加载中');
      go('#rp-go-st','settle','结算单模块加载中');
      go('#rp-go-iv','invoice','开票管理加载中');
    }});
}

window.FM_MOD=window.FM_MOD||{};
window.FM_MOD.replen=openReplen;
window.FM_MOD.fine=openFine;
})();
