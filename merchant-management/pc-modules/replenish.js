/* PC · 平台补采（商家端）+ 缺货罚款标准配置（运营平台端）+ 罚款单（商家端）
   ▍补采单有【两种来源】，共用同一单据模型（source 字段区分），计价/结算/发票口径一致：
   ① source='receipt'  到仓少货：出库前·仓内收货清点，实收 < 应送。自营全额覆盖才补，且【少送部分照计缺货罚款】；品质问题（货到但不合格）照补、不罚（沈亮 2026-12-23 拍板）。
   ② source='aftersale' 售后补货：客户签收后（次日）发现缺货、判【商家责】、客户要货不要退款，
      平台以自营现货补发给客户，挂在售后工单上。【允许部分补发】，不足部分转退款（按客户成交价走逆向扣减）；
      【不计缺货罚款】（沈亮 2026-08-31 拍板）。补发立即执行、不等申诉窗口，补货类不开放线上申诉。
      归期按【补发出库时间】，不按缺货发生时间。
   两来源的共同点：补采单价 = 自营商品原定价（不加价）；结算抵扣；平台开补采销售发票；客户订单金额/发票不变。
   适用范围（场景①）：仅【出库前·仓内收货清点】场景；差异只有一种——实收数量 < 应送数量（数量少了），无原因分类。
   业务链：商家送货到仓 → 收货清点发现少货 → 自营现货可【全额覆盖】缺口 → 自营出库补齐
           → 同时生成【平台补采单】与【缺货罚款单】两张单 → 均计入当期结算单扣减项
           → 平台就补采部分向商家开【补采销售发票】(TAX INVOICE)；罚款不开发票。
   口径（2026-08-13 流程变更）：
   - 客户订单完全无感：商品/金额/发票不变；商家 GMV 与平台佣金按【应送数量】足额计，不因少货下调。
   - 补采单价(含税) = 【自营商品原定价】，**不做加价**（原 30% 加价方案作废）。
   - 缺货罚款 = 少送件数（应送 − 实收 − 品质问题）× 罚款标准（默认 S$40/件），全平台统一、平台可配、生成时快照；
     按件计罚、与货值无关；罚款【不开发票】，仅作结算扣减项。
   - 补采单与罚款单【同时生成、各自独立】：1 张补采单 ↔ 1 张罚款单。
   - 自营现货不足以【全额覆盖】缺口 → 两张单都不生成，按实收数量出库并标缺货。
   - 支付方式固定 = 结算抵扣，商家无支付动作。
   - 应清算 = 汇总总额 − 逆向扣减 − 服务佣金 − 物流佣金 − 耗材采购扣款 − 平台补采扣款 − 缺货罚款。
   - 异议走线下：不设线上申诉入口。判责结论不对商家展示，只展示应送/实收数量与差异。
   依赖主文件全局：DB / money / toast / drawer / closeDrawer / nav / render / flowTip / GST_DEFAULT。 */
(function(){

/* ================= 平台可配：缺货罚款标准（全平台统一单值） ================= */
DB.replCfg = DB.replCfg || { finePerUnit: 40, appealDays: 3 };   // appealDays：罚款单生成后 N 天内商家可申诉（1~30，默认 3），截止时间在生成罚款单时写入   // 缺货罚款 SGD/件，全平台统一，不分商家/品类/site
window.replFineRate = function(){ return DB.replCfg.finePerUnit; };

/* ================= 演示数据（挂 DB，跨 render 持久） ================= */
DB.replOrders = DB.replOrders || [
  {no:'RPL-20260628-003', deliveryNo:'SH20260628004', subOrderNo:'#SG20260628011', warehouse:'盛港DC',
   receiptTime:'2026-06-28 01:06', sku:'SKU8801', name:'小棠菜', spec:'1kg/件', unit:'件',
   should:20, received:18, qty:2, selfPrice:2.90,
   source:'receipt', status:'pending', billNo:'', invNo:''},
  {no:'RPL-20260628-006', deliveryNo:'SH20260628004', subOrderNo:'#SG20260628014', warehouse:'盛港DC',
   receiptTime:'2026-06-28 01:09', sku:'SKU8805', name:'菜心', spec:'1kg/件', unit:'件',
   should:15, received:12, qty:3, selfPrice:3.60,
   source:'receipt', status:'pending', billNo:'', invNo:''},
  {no:'RPL-20260629-004', deliveryNo:'SH20260629005', subOrderNo:'#SG20260629004', warehouse:'兀兰DC',
   receiptTime:'2026-06-29 03:24', sku:'SKU8804', name:'空心菜', spec:'1kg/件', unit:'件',
   should:30, received:22, qty:8, selfPrice:3.50,
   source:'receipt', status:'pending', billNo:'', invNo:''},
  {no:'RPL-20260630-005', deliveryNo:'SH20260630007', subOrderNo:'#SG20260630012', warehouse:'大巴窑DC',
   receiptTime:'2026-06-30 04:11', sku:'SKU8802', name:'白菜', spec:'1kg/件', unit:'件',
   should:40, received:37, qty:3, selfPrice:2.30,
   source:'receipt', status:'deducted', billNo:'ST202606-M0815', invNo:''},
  {no:'RPL-20260522-002', deliveryNo:'SH20260522001', subOrderNo:'#SG20260522006', warehouse:'盛港DC',
   receiptTime:'2026-05-22 13:42', sku:'SKU8803', name:'菠菜', spec:'1kg/件', unit:'件',
   should:12, received:10, quality:2, qty:2, selfPrice:4.10,
   source:'receipt', status:'invoiced', billNo:'ST202605-M0815-R3', invNo:'RPL-INV-2026-302'},
  {no:'RPL-20260518-001', deliveryNo:'SH20260518001', subOrderNo:'#SG20260518009', warehouse:'裕廊DC',
   receiptTime:'2026-05-18 02:18', sku:'SKU8811', name:'鲜鸡蛋', spec:'30枚/盘', unit:'盘',
   should:60, received:48, quality:3, qty:12, selfPrice:9.20,
   source:'receipt', status:'invoiced', billNo:'ST202605-M0815-R3', invNo:'RPL-INV-2026-301'},
  // ↓ source='aftersale' 售后补货：挂售后工单，无「应送/实收」概念，缺口数记在 gap；归期按补发出库时间
  {no:'RPL-20260518-002', source:'aftersale', afterNo:'AS-26051801', subOrderNo:'#SG20260517022', client:'新味坊', warehouse:'裕廊DC',
   receiptTime:'2026-05-18 15:40', sku:'SKU8811', name:'鲜鸡蛋', spec:'30枚/盘', unit:'盘',
   gap:6, qty:6, selfPrice:9.20, refundQty:0,
   status:'invoiced', billNo:'ST202605-M0815-R3', invNo:'RPL-INV-2026-303'},
  {no:'RPL-20260702-011', source:'aftersale', afterNo:'AS-26070206', subOrderNo:'#SG20260702006', client:'丰盛轩', warehouse:'盛港DC',
   receiptTime:'2026-07-02 14:20', sku:'SKU8806', name:'上海青', spec:'1kg/件', unit:'件',
   gap:12, qty:12, selfPrice:4.10, refundQty:0,
   status:'pending', billNo:'', invNo:''},
  {no:'RPL-20260702-012', source:'aftersale', afterNo:'AS-26070207', subOrderNo:'#SG20260702018', client:'食为天餐厅', warehouse:'兀兰DC',
   receiptTime:'2026-07-02 16:05', sku:'SKU8803', name:'菠菜', spec:'1kg/件', unit:'件',
   gap:20, qty:12, selfPrice:4.10, refundQty:8, custPrice:5.80,
   status:'pending', billNo:'', invNo:''},
];
DB.replInvoices = DB.replInvoices || [
  {no:'RPL-INV-2026-303', repl:'RPL-20260518-002', date:'2026-06-06', status:'已开票'},
  {no:'RPL-INV-2026-302', repl:'RPL-20260522-002', date:'2026-06-06', status:'已开票'},
  {no:'RPL-INV-2026-301', repl:'RPL-20260518-001', date:'2026-06-06', status:'已开票'},
];
DB.replTab = DB.replTab || 'all';

/* ===== 罚款单：独立数据源，与补采单【无关联】=====
   罚款针对的是「到仓少货」这一事实本身，只要清点出少送就罚，品质问题不算少货、不罚；
   补采只在自营现货可全额覆盖缺口时才发生 —— 因此存在「有罚款单、无补采单」的情况
   （如下 FN20260701008：自营无货未补采，但缺货照罚）。两者不互为前置、不互相引用。 */
// 演示用：距现在 h 小时的时间（YYYY-MM-DD HH:mm），让申诉截止时间落在「还没过期」的范围
function fnRelTs(h){const d=new Date(Date.now()+h*3600000);const p=n=>(''+n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());}
DB.fineOrders = DB.fineOrders || [
  {no:'FN20260628004', merchant:'M2026-0815', merchantName:'绿鲜源蔬果', deliveryNo:'SH20260628004', warehouse:'盛港DC', at:'2026-06-28 01:06', rate:40, push:'pending', pushedAt:'', batchNo:'',
   items:[{sku:'SKU8801',name:'小棠菜',spec:'1kg/件',unit:'件',should:20,received:18,qty:2},
          {sku:'SKU8805',name:'菜心',  spec:'1kg/件',unit:'件',should:15,received:12,qty:3,revoked:1}],
   status:'pending', billNo:'',
   // 部分撤销：菜心缺口 3 撤 1，按 2 件计罚；单据仍待推送，可继续撤
   // 商家申诉菜心 2 件，运营核定 1 件（部分成立）→ 自动生成撤销记录
   appeal:{no:'FA-FN20260628004',at:'2026-06-28 09:40',reason:'实际已送足',note:'装车时菜心点了 15 件，附装车视频截图和司机交接单',photos:3,
     lines:[{sku:'SKU8805',name:'菜心',unit:'件',qty:2,ok:1}],status:'partial',reviewAt:'2026-06-28 15:20',reviewBy:'林晓',reviewNote:'调监控核对，菜心实装 13 件，仓库少记 1 件；另 1 件确实少送'},
   revokes:[{at:'2026-06-28 15:20',by:'林晓',reason:'罚款减免申请通过',note:'商家提供装车视频，菜心实装 13 件，仓库少记 1 件',lines:[{sku:'SKU8805',name:'菜心',unit:'件',qty:1}],amt:40,appealNo:'FA-FN20260628004'}]},
  {no:'FN20260629005', merchant:'M2026-0815', merchantName:'绿鲜源蔬果', deliveryNo:'SH20260629005', warehouse:'兀兰DC', at:'2026-06-29 03:24', rate:40, push:'pending', pushedAt:'', batchNo:'',
   // 部分免罚：空心菜缺口 8，其中 5 件截单前已报缺 → 免罚 5，按 3 件计罚
   items:[{sku:'SKU8804',name:'空心菜',spec:'1kg/件',unit:'件',should:30,received:22,qty:8,waived:5,reportedAt:'2026-06-28 15:12'}],
   status:'pending', billNo:'', apDl:fnRelTs(30),
   // 申诉中（平台处理中）：本单暂不能推送财务、运营不能直接撤销，只能审核
   appeal:{no:'FA-FN20260629005',at:fnRelTs(-20),reason:'截单前已报缺',note:'28 号下午 3 点在 App 报缺 7 件，系统只免了 5 件',photos:2,
     lines:[{sku:'SKU8804',name:'空心菜',unit:'件',qty:2}],status:'pending'}},
  {no:'FN20260701008', merchant:'M2026-0815', merchantName:'绿鲜源蔬果', deliveryNo:'SH20260701008', warehouse:'淡滨尼DC', at:'2026-07-01 02:40', rate:40, push:'pending', pushedAt:'', batchNo:'',
   items:[{sku:'SKU8807',name:'芥蓝',  spec:'1kg/件',unit:'件',should:25,received:20,qty:5}],
   status:'pending', billNo:'', noRepl:1, apDl:fnRelTs(52)},   // 申诉期内、未申诉 → 商家可申诉
  {no:'FN20260630007', merchant:'M2026-0815', merchantName:'绿鲜源蔬果', deliveryNo:'SH20260630007', warehouse:'大巴窑DC', at:'2026-06-30 04:11', rate:40, push:'pushed', pushedAt:'2026-07-01 02:05', batchNo:'FB-20260701-001',
   items:[{sku:'SKU8802',name:'白菜',  spec:'1kg/件',unit:'件',should:40,received:37,qty:3}],
   status:'deducted', billNo:'ST202606-M0815'},
  {no:'FN20260518001', merchant:'M2026-0815', merchantName:'绿鲜源蔬果', deliveryNo:'SH20260518001', warehouse:'裕廊DC', at:'2026-05-18 02:18', rate:40, push:'pushed', pushedAt:'2026-06-01 02:05', batchNo:'FB-20260601-001',
   items:[{sku:'SKU8811',name:'鲜鸡蛋',spec:'30枚/盘',unit:'盘',should:60,received:48,quality:3,qty:9}],
   status:'deducted', billNo:'ST202605-M0815-R3'},
  // 全部撤销：所有 SKU 缺口都撤完 → 整单「已撤销」，罚款 0，不再推送、不进结算
  {no:'FN20260627003', merchant:'M2026-0815', merchantName:'绿鲜源蔬果', deliveryNo:'SH20260627003', warehouse:'裕廊DC', at:'2026-06-27 02:15', rate:40, push:'pending', pushedAt:'', batchNo:'',
   items:[{sku:'SKU8806',name:'生菜',  spec:'1kg/件',unit:'件',should:18,received:15,qty:3,revoked:3}],
   status:'revoked', billNo:'',
   revokes:[{at:'2026-06-27 10:32',by:'林晓',reason:'仓库收货有误',note:'复核监控实收 18 件，清点漏录 3 件',lines:[{sku:'SKU8806',name:'生菜',unit:'件',qty:3}],amt:120}]},
  // 整单免罚：缺口全部在截单前报缺 → 罚款 0，状态「已免罚」，不推送、不进结算
  {no:'FN20260703012', merchant:'M2026-0815', merchantName:'绿鲜源蔬果', deliveryNo:'SH20260703012', warehouse:'盛港DC', at:'2026-07-03 01:48', rate:40, push:'pending', pushedAt:'', batchNo:'',
   items:[{sku:'SKU8808',name:'油麦菜',spec:'1kg/件',unit:'件',should:16,received:12,qty:4,waived:4,reportedAt:'2026-07-02 15:36'}],
   status:'waived', billNo:''},
  // ↓ 其他商家（仅运营平台可见，商家端按 merchantCode 过滤）
  {no:'FN20260702011', merchant:'M2026-0902', merchantName:'海丰水产', deliveryNo:'SH20260702011', warehouse:'裕廊DC', at:'2026-07-02 01:52', rate:40, push:'pending', pushedAt:'', batchNo:'',
   items:[{sku:'SKU9101',name:'冰鲜三文鱼',spec:'1kg/袋',unit:'袋',should:40,received:34,qty:6}],
   status:'pending', billNo:'',
   // 申诉不成立：罚款不变，可正常推送
   appeal:{no:'FA-FN20260702011',at:'2026-07-02 10:05',reason:'其他',note:'三文鱼路上有 2 袋破损被司机拒收，不算少送',photos:1,
     lines:[{sku:'SKU9101',name:'冰鲜三文鱼',unit:'袋',qty:2,ok:0}],status:'reject',reviewAt:'2026-07-02 16:30',reviewBy:'林晓',reviewNote:'破损拒收属于商家包装问题，按少送计罚'}},
  {no:'FN20260702015', merchant:'M2026-1103', merchantName:'万丰肉禽', deliveryNo:'SH20260702015', warehouse:'兀兰DC', at:'2026-07-02 03:18', rate:40, push:'pending', pushedAt:'', batchNo:'',
   items:[{sku:'SKU9201',name:'鸡胸肉',spec:'2kg/袋',unit:'袋',should:30,received:28,qty:2},
          {sku:'SKU9202',name:'鸡全腿',spec:'2kg/袋',unit:'袋',should:20,received:16,qty:4}],
   status:'pending', billNo:'', apDl:fnRelTs(40),
   appeal:{no:'FA-FN20260702015',at:fnRelTs(-5),reason:'实际已送足',note:'鸡全腿装车 20 袋，有司机签字的交接单；鸡胸肉确实少 2 袋',photos:2,
     lines:[{sku:'SKU9202',name:'鸡全腿',unit:'袋',qty:4}],status:'pending'}},
  {no:'FN20260620009', merchant:'M2026-0902', merchantName:'海丰水产', deliveryNo:'SH20260620009', warehouse:'盛港DC', at:'2026-06-20 02:44', rate:40, push:'pushed', pushedAt:'2026-07-01 02:05', batchNo:'FB-20260701-001',
   items:[{sku:'SKU9105',name:'鲜活白虾',spec:'500g/盒',unit:'盒',should:24,received:21,qty:3}],
   status:'deducted', billNo:'ST202606-M0902'},
];
DB.fineSel = DB.fineSel || [];   // 运营端批量勾选
DB.fineFilter = DB.fineFilter || {merchant:'',no:'',dl:'',bn:'',push:'pending'};  // 默认「待推送」：运营进这页主要是来推本期的
DB.siteCode  = DB.siteCode  || 'SG';
DB.fineBatchSeq = DB.fineBatchSeq || 1;

/* ================= 口径计算 ================= */
const gst  = ()=> (typeof GST_DEFAULT=='number'?GST_DEFAULT:9);
/* 到仓差额的构成：少送 / 品质问题（与送货单详情同口径） */
function rGapTxt(r){const q=r.quality||0,s=rGap(r)-q;return [s?`少送 ${s} ${r.unit}`:'',q?`品质问题 ${q} ${r.unit}`:''].filter(Boolean).join('、');}
// 缺口数量：到仓少货 = 应送−实收；售后补货无应送/实收概念，缺口直接记在 gap
const rGap  = r => r.source=='aftersale' ? (r.gap||r.qty) : Math.max(0, r.should - r.received);
const rSrc  = r => r.source||'receipt';                                   // 兼容存量数据，缺省视为到仓少货
const R_SRC = {receipt:['到仓少货','t-gr'], aftersale:['售后补货','t-b']};
const rQualOnly=r=>rSrc(r)=='receipt'&&(+r.quality||0)>0&&rGap(r)<=(+r.quality||0);   // 差额全是品质问题：不算少货
function srcTag(r){const[t,c]=rQualOnly(r)?['到仓品质问题','t-y']:(R_SRC[rSrc(r)]||R_SRC.receipt);return `<span class="tag ${c}" style="font-size:10.5px"><span class="dot"></span>${t}</span>`;}
window.replSrc=rSrc;
window.replByAfter=function(no){return DB.replOrders.filter(r=>r.afterNo==no);};
const rUnit = r => +(r.selfPrice).toFixed(2);                             // 补采单价（含税）= 自营商品原定价，无加价
const rAmt  = r => +(rUnit(r)*r.qty).toFixed(2);                          // 补采金额（含税）
const rNet  = r => +(rAmt(r)/(1+gst()/100)).toFixed(2);                   // 不含税
const rGst  = r => +(rAmt(r)-rNet(r)).toFixed(2);                         // GST
const rOf   = no => DB.replOrders.find(x=>x.no==no);
window.replOf = rOf; window.replAmt = rAmt; window.replUnit = rUnit; window.replNet = rNet; window.replGst = rGst;
// 送货单 → 补采单（送货单详情联动用）
window.replByDelivery = function(id){return DB.replOrders.filter(r=>r.deliveryNo==id);};

const R_ST = {pending:['待结算','t-y'], deducted:['已结算','t-b'], invoiced:['已开票','t-g'], voided:['已作废','t-gr'], reversed:['已冲正','t-gr']};
const R_TABS = [['all','全部'],['pending','待结算'],['deducted','已结算'],['invoiced','已开票']];   // 已作废/已冲正不设独立 Tab（运营侧极少发生），单据仍在「全部」中按状态标签展示
function rTag(s){const[t,c]=R_ST[s]||['—','t-gr'];return `<span class="tag ${c}"><span class="dot"></span>${t}</span>`;}

/* 结算联动：待结算的补采单按含税金额汇总为当期结算单扣减项。
   两种来源分属【两个独立清分科目】，不合并——商家要能看出这笔钱是「到仓少货」还是「售后补货」造成的。
   线上结算科目是可扩展数组（contracts/reconciliation.ts:29-36 SettlementClearing{clearingType,clearingTypeLabel,amount,sortNo}），
   新增科目不需要改结算主表结构。 */
// 应清算 = 汇总总额 − 逆向扣减 − 服务佣金 − 物流佣金 − 耗材 − 平台补采 − 缺货罚款 − 售后补货 ± 业务调整
// 每个 sync 都用这一条完整公式（缺席科目 ||0 兜底），谁最后跑结果都一致，避免互相覆盖漏项
window.recalcBillNet=function(){
  DB.bill.net=+(DB.bill.gross-DB.bill.reverse-(DB.bill.feeSvc||0)-(DB.bill.feeLogi||0)
    -(DB.bill.supply||0)-(DB.bill.repl||0)-(DB.bill.fine||0)-(DB.bill.fill||0)-(DB.bill.pick||0)   // pick = 取货运费（pickfee.js 同步）
    +(DB.bill.adjust||[]).reduce((s,a)=>s+a.dir*a.amt,0)).toFixed(2);
};
window.replSettleSync=function(){
  // 仅统计 source='receipt'（到仓少货）；售后补货走 fillSettleSync 的独立科目
  const pend=DB.replOrders.filter(r=>r.status=='pending'&&rSrc(r)=='receipt');
  const amt=+(pend.reduce((a,r)=>a+rAmt(r),0)).toFixed(2);
  DB.bill.repl=amt; DB.bill.replCnt=pend.length;
  DB.bill.items=DB.bill.items.filter(it=>it[0]!='平台补采扣款（含税）');
  if(amt>0)DB.bill.items.push(['平台补采扣款（含税）',pend.length,-amt]);
  recalcBillNet();
};
/* 售后补货扣款（含税）—— 独立科目。
   注意：一张售后补货单可能同时产生两笔钱，分属两个科目、计价基准不同：
   ① 补发部分 → 本科目，按【自营商品原定价】计价
   ② 差额退款部分 → 既有【逆向扣减】科目，按【客户成交价】计价
   不可混算成一笔。 */
window.fillSettleSync=function(){
  const pend=DB.replOrders.filter(r=>r.status=='pending'&&rSrc(r)=='aftersale');
  const amt=+(pend.reduce((a,r)=>a+rAmt(r),0)).toFixed(2);
  DB.bill.fill=amt; DB.bill.fillCnt=pend.length;
  DB.bill.items=DB.bill.items.filter(it=>it[0]!='售后补货扣款（含税）');
  if(amt>0)DB.bill.items.push(['售后补货扣款（含税）',pend.length,-amt]);
  // 差额退款并入逆向扣减：以首次载入值为基线，保证反复调用幂等
  if(typeof DB.bill.reverseBase!='number'){DB.bill.reverseBase=DB.bill.reverse;DB.bill.reverseBaseCnt=2;}
  const refund=+(pend.reduce((a,r)=>a+(r.refundQty||0)*(r.custPrice||0),0)).toFixed(2);
  const refundCnt=pend.filter(r=>r.refundQty>0).length;
  DB.bill.fillRefund=refund;
  DB.bill.reverse=+(DB.bill.reverseBase+refund).toFixed(2);
  const iv=DB.bill.items.findIndex(it=>String(it[0]).indexOf('逆向扣减')===0);
  if(iv>=0){DB.bill.items[iv][1]=DB.bill.reverseBaseCnt+refundCnt;DB.bill.items[iv][2]=-DB.bill.reverse;}
  recalcBillNet();
};
replSettleSync();
fillSettleSync();

/* ================= 商家端 · 平台补采 ================= */
PAGES['m-replenish']=()=>{
  const t=DB.replTab;
  const all=DB.replOrders;
  const hit=(v,k)=>!k||String(v||'').toLowerCase().includes(String(k).trim().toLowerCase());
  const ff=DB.replFilter||{};
  const rows=all
    .filter(r=>t=='all'||r.status==t)
    .filter(r=>!ff.src||(rQualOnly(r)?'quality':rSrc(r))==ff.src)
    .filter(r=>hit(r.no,ff.no)
             && (!ff.dl||hit(r.deliveryNo,ff.dl)||hit(r.afterNo,ff.dl))   // 关联单据号：送货单 或 售后工单
             && hit(r.subOrderNo,ff.od));

  const tabs=`<div class="tabs">${R_TABS.map(x=>{
    const n=x[0]=='all'?all.length:all.filter(r=>r.status==x[0]).length;
    return `<div class="tab ${t==x[0]?'active':''}" onclick="DB.replTab='${x[0]}';render()">${x[1]}${n?`<span class="tb">${n}</span>`:''}</div>`;
  }).join('')}</div>`;

  const f=DB.replFilter=DB.replFilter||{no:'',dl:'',od:'',src:''};
  if(typeof f.src!='string')f.src='';
  const filt=`<div class="card" style="margin-bottom:14px"><div class="card-bd" style="padding:16px 20px 12px">
    <div class="fg3" style="grid-template-columns:repeat(4,1fr)">
      <div class="fr"><label class="fl">补采单号</label><input id="rf-no" value="${f.no}" placeholder="如 RPL-20260628-003"></div>
      <div class="fr"><label class="fl">来源</label><select id="rf-src"><option value=""${f.src?'':' selected'}>全部来源</option><option value="receipt"${f.src=='receipt'?' selected':''}>到仓少货</option><option value="quality"${f.src=='quality'?' selected':''}>到仓品质问题</option><option value="aftersale"${f.src=='aftersale'?' selected':''}>售后补货</option></select></div>
      <div class="fr"><label class="fl">关联单据号（送货单 / 售后工单）</label><input id="rf-dl" value="${f.dl}" placeholder="如 SH20260628004 或 AS-26070206"></div>
      <div class="fr"><label class="fl">原订单号（供应商子单）</label><input id="rf-od" value="${f.od}" placeholder="如 #SG20260628011"></div>
    </div>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:2px">
      <button class="btn btn-o" onclick="repl_resetFilter()">重置</button>
      <button class="btn btn-p" onclick="repl_doFilter()">查询</button>
    </div>
  </div></div>`;

  const tip=flowTip('');

  if(!rows.length) return tip+filt+tabs+`<div class="empty"><div class="e-ic">🔁</div><div class="e-t">${(f.no||f.dl||f.od||f.src)?'没有符合筛选条件的补采单':(t=='all'?'暂无平台补采单':'该状态下暂无补采单')}</div><div class="e-s">${(f.no||f.dl||f.od||f.src)?'换个条件试试，或点「重置」查看全部。':(t=='all'?'两种情况会生成补采单：① 送货到仓清点少货或品质不合格、自营有货补齐；② 客户签收后缺货判你责、客户要补货不要退款，由自营补发。':'切换上方状态查看其它补采单。')}</div></div>`;

  return tip+filt+tabs+`
  <div class="card">
  <div class="card-bd flush"><div style="overflow-x:auto"><table>
    <thead><tr><th>补采单号</th><th>来源</th><th>关联单据 / 原订单</th><th>商品</th><th style="text-align:right">应送 / 实收</th><th style="text-align:right">缺口·补货</th><th style="text-align:right">单价（含税）</th><th style="text-align:right">补采扣款（含税）</th><th>状态</th><th>操作</th></tr></thead><tbody>
    ${rows.map(r=>`<tr>
      <td class="mono" style="white-space:nowrap">${r.no}</td>
      <td style="white-space:nowrap">${srcTag(r)}</td>
      <td class="mono" style="font-size:12px;white-space:nowrap">${rSrc(r)=='aftersale'?r.afterNo:r.deliveryNo}<div style="color:var(--ts);margin-top:2px">${r.subOrderNo}</div></td>
      <td style="white-space:nowrap"><b>${r.name}</b><div style="font-size:11px;color:var(--ts);margin-top:2px">${r.sku} · ${r.spec}</div></td>
      <td style="text-align:right">${rSrc(r)=='aftersale'?`<span style="color:var(--ts)">缺货</span> <b style="color:var(--r)">${rGap(r)}</b>`:`${r.should} <span style="color:var(--ts)">/</span> <b style="color:var(--r)">${r.received}</b>`}</td>
      <td style="text-align:right"><b>${r.qty}</b> ${r.unit}${r.refundQty?`<div style="font-size:11px;color:var(--ts);margin-top:2px">另退款 ${r.refundQty} ${r.unit}</div>`:''}</td>
      <td style="text-align:right">${money(rUnit(r))}</td>
      <td style="text-align:right;color:var(--r);font-weight:600">-${money(rAmt(r))}</td>
      <td style="white-space:nowrap">${rTag(r.status)}${r.billNo?`<div style="font-size:11px;color:var(--ts);margin-top:2px">${r.billNo}</div>`:''}</td>
      <td style="white-space:nowrap"><button class="btn btn-o btn-sm" onclick="repl_detail('${r.no}')">详情</button></td>
    </tr>`).join('')}
    </tbody></table></div></div>
  <div class="card-bd" style="border-top:1px solid var(--bd2);font-size:12.5px;color:var(--ts)">口径：<b>平台补采单</b>＝缺口由平台<b>自营现货</b>补齐的部分，按<b>自营商品原定价</b>计价（<b>不加价</b>），视同你向平台采购，在当期结算单中扣减。客户订单按<b>应送数量</b>足额计入 GMV 与平台佣金，缺口部分不冲减。<br><b>两种来源规则不同：</b>① <b>到仓少货</b>——送货到仓清点实收少于应送（含品质不合格没收的）；自营现货<b>不足以全额覆盖</b>时不生成补采单，按实收出库并标缺货；<b>少送部分另计缺货罚款</b>（见「财务 › 罚款单」，与本单各自独立），<b>品质问题不罚款</b>；客户已取消又没送到的，<b>不罚款也不补采</b>。② <b>售后补货</b>——客户签收后发现缺货、判你责且客户要补货不退款；<b>允许部分补发</b>，自营不足的部分转<b>退款</b>（按客户成交价走逆向扣减）；<b>不计缺货罚款</b>；归期按<b>补发出库时间</b>。</div>
  </div>`;
};

window.repl_doFilter=function(){
  const g=id=>(document.getElementById(id)||{}).value||'';
  DB.replFilter={no:g('rf-no').trim(),dl:g('rf-dl').trim(),od:g('rf-od').trim(),src:g('rf-src')};
  render();
};
window.repl_resetFilter=function(){DB.replFilter={no:'',dl:'',od:'',src:''};render();toast('筛选条件已重置','info');};

/* ---------- 详情（右侧抽屉 · 三段式）---------- */
window.repl_detail=function(no){
  const r=rOf(no); if(!r) return;
  const inv=(DB.replInvoices||[]).find(x=>x.repl==no);
  const isAS=rSrc(r)=='aftersale';                                     // 售后补货 vs 到仓少货
  const refundAmt=+(((r.refundQty||0)*(r.custPrice||0))).toFixed(2);   // 差额退款（按客户成交价）
  const total=+(rAmt(r)+refundAmt).toFixed(2);
  const kv=(k,v)=>`<div style="min-width:0"><div style="font-size:12px;color:var(--ts);margin-bottom:4px">${k}</div><div style="font-size:13.5px;color:var(--tp);font-weight:500;word-break:break-word">${v||'—'}</div></div>`;
  const sec=t=>`<div style="display:flex;align-items:center;gap:10px;margin:2px 0 14px"><span style="width:4px;height:16px;background:var(--g);border-radius:2px"></span><h3 style="font-size:14.5px;font-weight:700">${t}</h3></div>`;

  drawer(`<div class="drawer-hd"><div><h3>${r.no} · 补采单</h3><div style="font-size:12.5px;color:var(--ts);margin-top:2px">${r.warehouse} · ${isAS?'补发出库':'收货清点'} ${r.receiptTime}</div></div><span class="x" onclick="closeDrawer()">×</span></div>
  <div class="drawer-bd">
    <div class="row" style="gap:8px;margin-bottom:14px">${rTag(r.status)}${srcTag(r)}<span class="tag t-r"><span class="dot"></span>${isAS?`缺货 ${rGap(r)} ${r.unit}`:rGapTxt(r)}</span></div>
    ${isAS
      ? `<div class="ib ib-b" style="margin-bottom:16px"><span class="i">📦</span>客户签收后发现少送 <b>${rGap(r)} ${r.unit}</b>，判<b>你方责任</b>，客户要求<b>补货不退款</b>。平台已用<b>自营现货</b>补发 <b>${r.qty} ${r.unit}</b>${r.refundQty?`，自营库存不足的 <b>${r.refundQty} ${r.unit}</b> 转为<b>退款</b>`:'（<b>全额覆盖</b>）'}。补发部分视同你向平台采购，货款在结算单中抵扣；客户订单商品/金额/发票<b>均未变更</b>。</div>`
      : `<div class="ib ib-y" style="margin-bottom:16px"><span class="i">🔁</span>本单<b>${rGapTxt(r)}</b>，已由平台<b>自营现货全额补齐</b>，客户订单未受影响（商品/金额/发票不变）。缺口部分视同你向平台采购，货款在结算单中抵扣。</div>`}

    ${sec('单据信息')}
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px 24px;margin-bottom:20px">
      ${kv('补采单号',`<span class="mono">${r.no}</span>`)}
      ${kv('来源',srcTag(r))}
      ${isAS
        ? kv('关联售后工单',`<span class="mono">${r.afterNo}</span> <button class="btn btn-link btn-sm" style="padding:0 0 0 4px" onclick="closeDrawer();nav('m-aftersale')">查看</button>`)
        : kv('关联送货单',`<span class="mono">${r.deliveryNo}</span> <button class="btn btn-link btn-sm" style="padding:0 0 0 4px" onclick="closeDrawer();DB.delivTab='sign';DB.delivView='${r.deliveryNo}';nav('m-delivery')">查看</button>`)}
      ${kv('关联原订单（供应商子单）',`<span class="mono">${r.subOrderNo}</span>`)}
      ${kv(isAS?'客户':'入库仓库',isAS?(typeof ord_mask=='function'?ord_mask(r.client||''):(r.client||'—')):r.warehouse)}
      ${kv(isAS?'补发出库时间':'收货清点时间',`${r.receiptTime}（${isAS?'签收后·售后补发':'出库前·仓内清点'}）`)}
      ${kv('差异',isAS
        ? `客户缺货 <b style="color:var(--r)">${rGap(r)}</b> ${r.unit} → 自营补发 <b>${r.qty}</b>${r.refundQty?` ＋ 退款 <b>${r.refundQty}</b>`:''} ${r.unit}`
        : `实收 ${r.received} − 应送 ${r.should} = <b style="color:var(--r)">-${rGap(r)}</b> ${r.unit}（${rGapTxt(r)}）`)}
    </div>

    ${sec('商品明细')}
    <div style="overflow-x:auto;margin-bottom:10px"><table>
      ${isAS
        ? `<thead><tr><th>商品</th><th style="text-align:right">客户缺货</th><th style="text-align:right">自营补发</th><th style="text-align:right">差额退款</th></tr></thead><tbody>
          <tr><td style="white-space:nowrap"><b>${r.name}</b><div style="font-size:11px;color:var(--ts);margin-top:2px">${r.sku} · ${r.spec}</div></td>
            <td style="text-align:right;color:var(--r);font-weight:600">${rGap(r)}</td>
            <td style="text-align:right"><b>${r.qty}</b> ${r.unit}</td>
            <td style="text-align:right">${r.refundQty?`<b>${r.refundQty}</b> ${r.unit}`:'—'}</td></tr>`
        : `<thead><tr><th>商品</th><th style="text-align:right">应送</th><th style="text-align:right">实收</th><th style="text-align:right">缺口</th><th style="text-align:right">补货数量</th></tr></thead><tbody>
          <tr><td style="white-space:nowrap"><b>${r.name}</b><div style="font-size:11px;color:var(--ts);margin-top:2px">${r.sku} · ${r.spec}</div></td>
            <td style="text-align:right">${r.should}</td>
            <td style="text-align:right;color:var(--r);font-weight:600">${r.received}</td>
            <td style="text-align:right;color:var(--r);font-weight:600">${rGap(r)}</td>
            <td style="text-align:right"><b>${r.qty}</b> ${r.unit}</td></tr>`}
    </tbody></table></div>
    <div style="overflow-x:auto;margin-bottom:20px"><table>
      <tbody>
        <tr><td style="color:var(--ts)">单价（含税）<div style="font-size:11px;margin-top:2px">取自营商品原定价，生成时快照</div></td><td style="text-align:right">${money(rUnit(r))} / ${r.unit}</td></tr>
        <tr><td style="color:var(--ts)">${isAS?'补发金额':'补采金额'}（含税） = ${money(rUnit(r))} × ${r.qty}${r.unit}<div style="font-size:11px;margin-top:2px"><b>不加价</b></div></td><td style="text-align:right;font-weight:600">${money(rAmt(r))}</td></tr>
        <tr><td style="color:var(--ts)">不含税金额</td><td style="text-align:right">${money(rNet(r))}</td></tr>
        <tr><td style="color:var(--ts)">GST ${gst()}%</td><td style="text-align:right">${money(rGst(r))}</td></tr>
        <tr style="font-weight:700;background:var(--gl)"><td>${isAS?'售后补货扣款':'补采扣款'}（含税 · 结算抵扣）</td><td style="text-align:right;color:var(--r)">-${money(rAmt(r))}</td></tr>
        ${isAS&&r.refundQty?`<tr><td style="color:var(--ts)">差额退款 = ${money(r.custPrice)} × ${r.refundQty}${r.unit}<div style="font-size:11px;margin-top:2px">自营库存不足部分，按<b>客户成交价</b>计价，走<b>逆向扣减</b>科目（与上方补货货款分属两笔）</div></td><td style="text-align:right;color:var(--r);font-weight:600">-${money(refundAmt)}</td></tr>
        <tr style="font-weight:700;background:var(--gl)"><td>本单合计扣减</td><td style="text-align:right;color:var(--r)">-${money(total)}</td></tr>`:''}
        ${isAS?`<tr><td style="color:var(--ts)">缺货罚款<div style="font-size:11px;margin-top:2px">售后补货场景<b>不计罚款</b>（区别于到仓少货）</div></td><td style="text-align:right;color:var(--ts)">${money(0)}</td></tr>`:''}
      </tbody>
    </table></div>

    ${sec('结算与发票')}
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px 24px">
      ${kv('抵扣所属结算单',r.billNo?`<span class="mono">${r.billNo}</span> <button class="btn btn-link btn-sm" style="padding:0 0 0 4px" onclick="closeDrawer();nav('m-settle')">查看</button>`:`待本期结算单生成时抵扣${isAS?'（按<b>补发出库时间</b>归期）':''}`)}
      ${kv('补采发票',inv?`<span class="mono">${inv.no}</span> <button class="btn btn-link btn-sm" style="padding:0 0 0 4px" onclick="closeDrawer();DB.invTab='repl';nav('m-invoice')">查看</button>`:`结算完成后由平台自动开具${isAS&&r.refundQty?'（<b>仅就补发部分</b>开票，退款部分不开票）':''}`)}
    </div>
    ${isAS
      ? `<div class="ib ib-b" style="margin-top:16px"><span class="i">ℹ️</span>补货类售后<b>不开放线上申诉</b>，补发在判责后<b>立即执行</b>、不等申诉窗口。对判责结论或补发数量有异议，请在<b>结案后 7 个自然日内</b>联系你的运营对接人（微信群「Food Max 供应商-绿鲜源」/ +65 6123 4567）并提供出库装车凭证；核实有误的由运营发起<b>冲正</b>，在下期结算回补并开红冲发票（货已交付客户，<b>不追回</b>）。</div>`
      : `<div class="ib ib-b" style="margin-top:16px"><span class="i">ℹ️</span>对<b>实收数量</b>有异议，请在<b>收货清点后 7 个自然日内</b>联系你的运营对接人（微信群「Food Max 供应商-绿鲜源」/ +65 6123 4567），并提供<b>装车照片或司机交接单</b>；平台将调取仓库收货监控核对，核实有误的由运营发起<b>冲正</b>，在下期结算回补并开红冲发票。逾期以清点数量为准。本期不设线上申诉入口。</div>`}
  </div>
  <div class="drawer-ft"><button class="btn btn-o" onclick="closeDrawer()">关闭</button>${inv?`<button class="btn btn-p" onclick="repl_invDownload('${inv.no}')">下载发票 PDF</button>`:''}</div>`);
};

/* ================= 发票管理 Tab ④ · 补采发票（平台开具） ================= */
window.replInvoiceContent=function(){
  const rows=(DB.replInvoices||[]).map(iv=>({iv,r:rOf(iv.repl)})).filter(x=>x.r);
  return `${flowTip(`<b>补采发票</b>由平台在与你<b>结算完成后自动开具</b>并推送给你——平台就<b>自营现货补货的数量</b>向你开具销售发票（TAX INVOICE, GST ${gst()}%），<b>无需你申请</b>。<b>到仓少货</b>与<b>售后补货</b>两种来源共用同一发票序列；售后补货中<b>转退款的部分不开票</b>。此处仅供<b>查看与下载</b>。`)}
  <div class="card"><div class="card-hd"><h3>自营补采发票记录</h3><span class="sub">平台开具 · 共 ${rows.length} 张</span></div><div class="card-bd ${rows.length?'flush':''}">
    ${rows.length?`<table><thead><tr><th>发票号</th><th>关联补采单</th><th>来源</th><th>商品 / 数量</th><th style="text-align:right">不含税</th><th style="text-align:right">GST ${gst()}%</th><th style="text-align:right">价税合计</th><th>开票日期</th><th>状态</th><th>操作</th></tr></thead><tbody>
      ${rows.map(({iv,r})=>`<tr>
        <td class="mono">${iv.no}</td>
        <td class="mono" style="font-size:12px">${r.no}</td>
        <td style="white-space:nowrap">${srcTag(r)}</td>
        <td>${r.name} <span style="color:var(--ts)">× ${r.qty} ${r.unit}</span></td>
        <td style="text-align:right">${money(rNet(r))}</td>
        <td style="text-align:right">${money(rGst(r))}</td>
        <td style="text-align:right;font-weight:600">${money(rAmt(r))}</td>
        <td style="font-size:12.5px;color:var(--ts)">${iv.date}</td>
        <td><span class="tag t-g"><span class="dot"></span>已开票</span></td>
        <td style="white-space:nowrap"><button class="btn btn-o btn-sm" onclick="repl_invPreview('${iv.no}')">预览</button> <button class="btn btn-link" onclick="repl_invDownload('${iv.no}')">下载</button></td>
      </tr>`).join('')}
    </tbody></table>`
    :`<div class="empty" style="padding:20px"><div class="e-ic">🧾</div><div class="e-t">暂无自营补采发票</div><div class="e-s">产生平台补采且结算完成后，平台会开具补货销售发票并显示在此。</div></div>`}
  </div></div>`;
};
window.repl_invDownload=function(no){toast('发票 '+no+' 已下载 (PDF)','ok');};
window.repl_invPreview=function(no){
  const iv=(DB.replInvoices||[]).find(x=>x.no==no); if(!iv) return;
  const r=rOf(iv.repl); if(!r) return;
  drawer(`<div class="drawer-hd"><div><h3>补采发票预览</h3><div style="font-size:12.5px;color:var(--ts);margin-top:2px">${iv.no} · 平台已开具</div></div><span class="x" onclick="closeDrawer()">×</span></div>
  <div class="drawer-bd">
    <div class="ib ib-b" style="margin-bottom:12px"><span class="i">ℹ️</span>本发票由<b>平台</b>就补采单 <span class="mono">${r.no}</span>（${rSrc(r)=='aftersale'?'售后补货·自营现货补发给客户':(rQualOnly(r)?'到仓品质问题·自营现货补齐':'到仓少货·自营现货补齐')} ${r.qty} ${r.unit}）向<b>你（商家）</b>开具，开票方＝平台、收票方＝商家。</div>
    <div class="card" style="box-shadow:none;border:1px solid var(--bd)"><div class="card-bd">
      <div style="text-align:center;font-size:18px;font-weight:700;margin-bottom:2px">平台补采销售发票 · TAX INVOICE</div>
      <div style="text-align:center;font-size:12px;color:var(--ts);margin-bottom:16px">Food Max 平台就平台补采商品向商家开具（GST ${gst()}%）</div>
      <dl class="dl">
        <dt>发票号</dt><dd class="mono">${iv.no}</dd>
        <dt>开票日期</dt><dd>${iv.date}</dd>
        <dt>开票方（平台）</dt><dd>10X AI Technology Pte Ltd · GST Reg 202412345K</dd>
        <dt>收票方（商家）</dt><dd>绿鲜源蔬果 Green Fresh Produce Pte Ltd</dd>
        <dt>关联补采单</dt><dd class="mono">${r.no}</dd>
        <dt>${rSrc(r)=='aftersale'?'关联售后工单 / 原订单':'关联送货单 / 原订单'}</dt><dd class="mono">${rSrc(r)=='aftersale'?r.afterNo:r.deliveryNo} / ${r.subOrderNo}</dd>
        <dt>抵扣结算单</dt><dd class="mono">${r.billNo||'—'}</dd>
      </dl>
      <table style="margin-top:12px"><thead><tr><th>#</th><th>项目</th><th style="text-align:right">数量</th><th style="text-align:right">单价(含税)</th><th style="text-align:right">金额</th></tr></thead><tbody>
        <tr><td>1</td><td>${r.name}（${r.spec}）<div style="font-size:11px;color:var(--ts);margin-top:2px">自营商品原定价，不加价</div></td><td style="text-align:right">${r.qty} ${r.unit}</td><td style="text-align:right">${money(rUnit(r))}</td><td style="text-align:right">${money(rAmt(r))}</td></tr>
      </tbody></table>
      <table style="margin-top:10px"><tbody>
        <tr><td style="color:var(--ts)">小计（不含税 / Subtotal）</td><td style="text-align:right">${money(rNet(r))}</td></tr>
        <tr><td style="color:var(--ts)">GST ${gst()}%</td><td style="text-align:right">${money(rGst(r))}</td></tr>
        <tr style="font-weight:700;background:var(--gl)"><td>价税合计（Total）</td><td style="text-align:right;color:var(--gd)">${money(rAmt(r))}</td></tr>
      </tbody></table>
      <dl class="dl" style="margin-top:14px">
        <dt>结算方式</dt><dd>结算抵扣（已在结算单 ${r.billNo||'—'} 中扣减，无需另行付款）</dd>
        <dt>备注</dt><dd style="color:var(--ts)">本发票就平台自营现货补货商家少送数量开具；对应客户订单商品/金额/发票均未变更。</dd>
      </dl>
    </div></div>
  </div>
  <div class="drawer-ft"><button class="btn btn-o" onclick="closeDrawer()">关闭</button><button class="btn btn-p" onclick="repl_invDownload('${iv.no}')">下载 PDF</button></div>`);
};

/* ================= 运营平台端 · 罚款单（全平台 · 按商家查询 · 推送财务结算） ================= */
// 运营视角看全平台罚款单；支持按商家/单号/推送状态筛选；勾选后批量推送至清结算平台（PMS）
// 状态 Tab：待推送（不含申诉中 / 已撤销 / 已免罚）/ 已推送 / 已撤销·已免罚 / 全部（''）；申诉中的单在侧栏「罚款申诉」审核
window.fnAppealing=g=>!!(g.appeal&&g.appeal.status=='pending');
window.fineTabHit=(g,t)=>!t||(t=='revoked'?(g.status=='revoked'||g.status=='waived'):t=='appeal'?fnAppealing(g):t=='pending'?g.push=='pending'&&g.status=='pending'&&!fnAppealing(g):g.push==t);
window.FINE_TABS=[['pending','待推送'],['pushed','已推送'],['revoked','已撤销 / 已免罚'],['','全部']];   // 12-18：申诉中的单改到侧栏「罚款申诉」处理，本页不再单列 Tab（在「全部」里可见）
function fineOpsBase(){
  const f=DB.fineFilter||{};
  const hit=(v,k)=>!k||String(v||'').toLowerCase().includes(String(k).trim().toLowerCase());
  return fineGroups(true)
    .filter(g=>hit(g.merchantName+' '+g.merchant, f.merchant) && hit(g.no,f.no) && hit(g.deliveryNo,f.dl) && hit(g.batchNo,f.bn));
}
function fineOpsRows(){return fineOpsBase().filter(g=>fineTabHit(g,(DB.fineFilter||{}).push));}
// 罚款单生成即「待推送 + 待结算」，无判责中状态；可撤与可推送同条件，推送后（含推送失败）不可撤
// 商家申诉中（平台处理中）：不能推送、不能直接撤销，运营走「审核申诉」
window.fineCanRevoke=g=>g.push=='pending'&&g.status=='pending'&&!fnAppealing(g);
window.fineCanPush=window.fineCanRevoke;
// 推送财务结算状态：并入「状态」列展示，不另立字段列——字段集与商家端一致，运营端只多「商家」一列
function pushTag(g){if(g.status=='revoked'||g.status=='waived')return '';
  return g.push=='pushed'
  ? `<span class="tag t-g" style="font-size:10.5px"><span class="dot"></span>已推送财务</span><div style="font-size:11px;color:var(--ts);margin-top:2px">${g.pushedAt} · <span class="mono" style="color:var(--b);cursor:pointer;text-decoration:underline" title="查看该批次全部单据" onclick="fineOps_byBatch('${g.batchNo}')">${g.batchNo}</span></div>`
  : fnAppealing(g)?''
  : '<span class="tag t-y" style="font-size:10.5px"><span class="dot"></span>待推送财务</span>';}
PAGES['p-fine']=()=>{
  const f=DB.fineFilter, rows=fineOpsRows();
  const selectable=rows.filter(fineCanPush);
  DB.fineSel=DB.fineSel.filter(no=>selectable.some(g=>g.no==no));
  const allSel=selectable.length&&selectable.every(g=>DB.fineSel.includes(g.no));
  const merchants=[...new Set(fineGroups(true).map(g=>g.merchantName))];

  return `${flowTip('')}
  <div class="card" style="margin-bottom:14px"><div class="card-bd" style="padding:16px 20px 12px">
    <div class="fg3">
      <div class="fr"><label class="fl">商家</label><input id="ff-mc" value="${f.merchant}" placeholder="商家名称或编码，如 绿鲜源 / M2026-0815" list="ff-mclist"><datalist id="ff-mclist">${merchants.map(m=>`<option>${m}</option>`).join('')}</datalist></div>
      <div class="fr"><label class="fl">罚款单号</label><input id="ff-no" value="${f.no}" placeholder="如 FN20260628004"></div>
      <div class="fr"><label class="fl">来源送货单号</label><input id="ff-dl" value="${f.dl}" placeholder="如 SH20260628004"></div>
    </div>
    <div class="fg3">
      <div class="fr"><label class="fl">批次号</label><input id="ff-bn" value="${f.bn||''}" placeholder="如 FB-SG-20260817-001"></div>
      <div class="fr"></div><div class="fr"></div>
    </div>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:2px">
      <button class="btn btn-o" onclick="fineOps_reset()">重置</button>
      <button class="btn btn-p" onclick="fineOps_query()">查询</button>
    </div>
  </div></div>

  <div class="card">
    <div class="card-hd" style="padding-bottom:0"><div class="tabs" style="margin:0;border:none">
      ${FINE_TABS.map(([k,n])=>`<div class="tab ${(f.push||'')==k?'active':''}" onclick="fineOps_tab('${k}')">${n}（${fineOpsBase().filter(g=>fineTabHit(g,k)).length}）</div>`).join('')}
    </div></div>
    <div class="selbar" style="display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:10px 16px;background:#F0FBF4;border-bottom:1px solid var(--bd);font-size:13px">
      ${DB.fineSel.length?`<button class="btn btn-link" onclick="DB.fineSel=[];render()">取消选择</button>`:''}
      <button class="btn btn-p btn-sm" ${DB.fineSel.length?'':'disabled'} onclick="fineOps_pushAsk()">推送财务结算${DB.fineSel.length?` (${DB.fineSel.length})`:''}</button>
    </div>
    <div class="card-bd flush"><div style="overflow-x:auto"><table>
      <thead><tr>
        <th style="width:34px"><input type="checkbox" class="skuchk" title="全选待推送" ${allSel?'checked':''} onclick="fineOps_selAll()"></th>
        <th>罚款单号</th><th>商家编码</th><th>商家名称</th><th>事由</th><th>来源送货单</th><th>缺货商品</th><th style="text-align:right">少送件数</th><th style="text-align:right">报缺免罚</th><th>报缺时间<span class="fn-tip" tabindex="0">i<span class="fn-tip-b">截单前报缺的件数才免罚，截单后报缺照罚</span></span></th><th style="text-align:right">撤销件数</th><th style="text-align:right">计罚件数</th><th style="text-align:right">罚款标准</th><th style="text-align:right">罚款金额</th><th>状态</th><th>申诉</th><th>操作</th>
      </tr></thead><tbody>
      ${rows.map(g=>`<tr>
        <td>${fineCanPush(g)?`<input type="checkbox" class="skuchk" ${DB.fineSel.includes(g.no)?'checked':''} onclick="fineOps_toggle('${g.no}')">`:''}</td>
        <td class="mono" style="white-space:nowrap">${g.no}</td>
        <td class="mono" style="white-space:nowrap">${g.merchant}</td>
        <td style="white-space:nowrap"><b>${g.merchantName}</b></td>
        <td style="white-space:nowrap"><span class="tag t-r" style="font-size:10.5px"><span class="dot"></span>到仓少货</span><div style="font-size:11px;color:var(--ts);margin-top:2px">${g.at}</div></td>
        <td class="mono" style="font-size:12px;white-space:nowrap">${g.deliveryNo}<div style="color:var(--ts);margin-top:2px">${g.warehouse}</div></td>
        <td style="white-space:nowrap">${g.items.map(x=>`<b>${x.name}</b>`).join('、')}<div style="font-size:11px;color:var(--ts);margin-top:2px">共 ${g.items.length} 个 SKU</div></td>
        <td style="text-align:right"><b>${g.qty}</b></td>
        <td style="text-align:right">${g.wq||'—'}</td>
        <td style="white-space:nowrap">${g.wAt||'—'}</td>
        <td style="text-align:right">${g.rq||'—'}</td>
        <td style="text-align:right"><b>${g.lq}</b></td>
        <td style="text-align:right;white-space:nowrap">${money(g.rate)} / 件</td>
        <td style="text-align:right;white-space:nowrap">${fineAmtCell(g)}</td>
        <td style="white-space:nowrap">${fnTag(g.status)}${g.billNo?`<div style="font-size:11px;color:var(--ts);margin-top:2px">${g.billNo}</div>`:''}<div style="margin-top:4px">${pushTag(g)}</div></td>
        <td style="white-space:nowrap">${fnAppealCell(g)}</td>
        <td style="white-space:nowrap"><button class="btn btn-o btn-sm" onclick="fine_detail('${g.no}')">详情</button>${fnAppealing(g)?` <button class="btn btn-p btn-sm" onclick="fine_reviewAsk('${g.no}')">审核</button>`:''}${fineCanRevoke(g)?` <button class="btn btn-o btn-sm" style="color:var(--r)" onclick="fine_revokeAsk('receipt','${g.no}')">撤销</button>`:''}</td>
      </tr>`).join('')||`<tr><td colspan="17" style="text-align:center;color:var(--ts);padding:22px">${fineGroups(true).length?'没有符合筛选条件的罚款单':'暂无罚款单 —— 商家足额送货到仓即不会产生罚款单'}</td></tr>`}
      </tbody></table></div>
      <div class="card-bd" style="border-top:1px solid var(--bd2);font-size:12.5px;color:var(--ts)">推送财务结算 = 将勾选的罚款单作为<b>结算减项清单</b>推送至清结算平台（PMS），由其纳入对应商家当期结算扣减。<b>已推送的单不可重复推送</b>；推送后仍可在此查询批次号与推送时间。罚款<b>不开发票</b>。当前罚款标准 <b>${money(replFineRate())}/件</b>（全平台统一，生成单据时快照）<button class="btn btn-link btn-sm" style="padding:0 0 0 4px" onclick="nav('p-replcfg')">去配置</button>。</div>
    </div>`;
};
window.fineOps_query=function(){
  const g=id=>(document.getElementById(id)||{}).value||'';
  DB.fineFilter={merchant:g('ff-mc').trim(),no:g('ff-no').trim(),dl:g('ff-dl').trim(),bn:g('ff-bn').trim(),push:DB.fineFilter.push};
  DB.fineSel=[];render();
};
// 切 Tab 保留筛选条件、清空勾选（勾选只对「待推送」有效）
window.fineOps_tab=function(k){DB.fineFilter.push=k;DB.fineSel=[];render();};
window.fineOps_reset=function(){DB.fineFilter={merchant:'',no:'',dl:'',bn:'',push:DB.fineFilter.push};DB.fineSel=[];render();toast('筛选条件已重置','info');};
window.fineOps_byBatch=function(bn){DB.fineFilter={merchant:'',no:'',dl:'',bn:bn,push:''};DB.fineSel=[];render();};
window.fineOps_toggle=function(no){const i=DB.fineSel.indexOf(no);i<0?DB.fineSel.push(no):DB.fineSel.splice(i,1);render();};
window.fineOps_selAll=function(){
  const sel=fineOpsRows().filter(fineCanPush).map(g=>g.no);
  DB.fineSel=(sel.length&&sel.every(n=>DB.fineSel.includes(n)))?[]:sel.slice();render();
};
window.fineOps_pushAsk=function(){
  const rows=fineOpsRows().filter(g=>DB.fineSel.includes(g.no));
  if(!rows.length){toast('请先勾选待推送的罚款单','err');return;}
  const byM={};rows.forEach(g=>{(byM[g.merchantName]=byM[g.merchantName]||[]).push(g);});
  const total=+(rows.reduce((a,g)=>a+g.amt,0)).toFixed(2);
  modal(`<div class="mc-hd"><h3>推送财务结算</h3><p>将 ${rows.length} 张罚款单作为结算减项清单推送至清结算平台（PMS）</p><button class="mc-x" onclick="closeModal()">×</button></div>
  <div class="mc-bd">
    <div class="ib ib-y"><span class="i">⚠️</span>推送后该批罚款单<b>不可重复推送</b>，也<b>不可在本页撤回</b>；如需调整请在清结算平台侧处理。请核对商家与金额。</div>
    ${(()=>{const inWin=rows.filter(g=>!g.appeal&&!fnAppealExpired(g));return inWin.length?`<div class="ib ib-b" style="margin-top:8px"><span class="i">📣</span><div>其中 <b>${inWin.length} 张</b>还在商家申诉期内（${inWin.map(g=>g.no).join('、')}），推送后商家<b>不能再申诉</b>。</div></div>`:'';})()}
    <div style="border:1px solid var(--bd);border-radius:8px;overflow:hidden;margin:10px 0 12px"><table style="margin:0"><thead><tr><th>商家</th><th style="text-align:right">单数</th><th style="text-align:right">罚款合计</th></tr></thead><tbody>
      ${Object.keys(byM).map(m=>`<tr><td><b>${m}</b><div style="font-size:11px;color:var(--ts);margin-top:2px" class="mono">${byM[m][0].merchant}</div></td><td style="text-align:right">${byM[m].length}</td><td style="text-align:right;color:var(--r);font-weight:600">-${money(byM[m].reduce((a,g)=>a+g.amt,0))}</td></tr>`).join('')}
      <tr style="background:#F7FBF8;font-weight:700"><td>合计 ${Object.keys(byM).length} 个商家</td><td style="text-align:right">${rows.length}</td><td style="text-align:right;color:var(--r)">-${money(total)}</td></tr>
    </tbody></table></div>
    <div style="font-size:12.5px;color:var(--ts)">推送内容：罚款单号 / 商家编码 / 来源送货单 / 逐 SKU 计罚件数 / 罚款标准 / 罚款金额 / 归属结算周期。<b>罚款不开发票</b>，清结算平台按减项处理。截单前报缺的免罚件数、已撤完的 SKU 不推送，其余 SKU 按计罚件数推送。</div>
  </div>
  <div class="mc-ft"><button class="btn btn-o" onclick="closeModal()">取消</button><button class="btn btn-p" onclick="fineOps_pushDo()">确认推送</button></div>`);
};
window.fineOps_pushDo=function(){
  const batch='FB-'+(DB.siteCode||'SG')+'-'+ts().slice(0,10).replace(/-/g,'')+'-'+String(DB.fineBatchSeq++).padStart(3,'0');
  const now=ts();
  let n=0,amt=0;
  DB.fineOrders.forEach(o=>{if(DB.fineSel.includes(o.no)&&fineCanPush(o)){o.push='pushed';o.pushedAt=now;o.batchNo=batch;n++;amt+=o.items.reduce((a,x)=>a+fnLiable(x),0)*o.rate;}});
  DB.fineSel=[];closeModal();
  // 推完这批就从「待推送」结果集里消失了，直接切到本批次，让运营看得见刚推的是哪几张
  DB.fineFilter={merchant:'',no:'',dl:'',bn:batch,push:''};
  render();
  toast(`已推送 ${n} 张罚款单至清结算平台，批次 ${batch}，合计 -${money(amt)}`,'ok');
};

/* ================= 运营平台端 · 缺货罚款标准配置 ================= */
PAGES['p-replcfg']=()=>{
  const c=DB.replCfg;
  return `${flowTip('')}
  <div class="card" style="margin-bottom:14px"><div class="card-hd"><h3>缺货罚款标准</h3><span class="sub">全平台统一 · 所有商家一致</span></div><div class="card-bd">
    <div class="fg2">
      <div class="fr"><label class="fl"><b>*</b>罚款标准（S$ / 件）</label><input id="rcfg-fine" type="number" min="0" max="999" step="1" value="${c.finePerUnit}"></div>
      <div class="fr"><label class="fl">效果预览（缺 3 件）</label><input value="罚款 S$${(3*c.finePerUnit).toFixed(2)}" readonly style="background:#F3F4F6;color:var(--ts)"></div>
    </div>
    <div class="ib ib-y"><span class="i">⚠️</span>缺货罚款<b>按件计罚、与货值无关</b>——低货值 SKU 的罚金可能是货值的十几倍（如 S$2.60/件的叶菜，缺 1 件罚 S$${c.finePerUnit.toFixed(2)}）。调整影响<b>全平台所有供应商</b>，改前须与商务确认。</div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn btn-p" onclick="repl_saveFine()">保存罚款标准</button></div>
  </div></div>
  <div class="card" style="margin-bottom:14px"><div class="card-hd"><h3>罚款申诉期限</h3><span class="sub">全平台统一</span></div><div class="card-bd">
    <div class="fg2">
      <div class="fr"><label class="fl"><b>*</b>罚款单生成后可申诉天数</label><input id="rcfg-apd" type="number" min="1" max="30" step="1" value="${c.appealDays||3}"></div>
      <div class="fr"><label class="fl">说明</label><input value="截止时间 = 罚款单生成时间 + 天数 × 24 小时" readonly style="background:#F3F4F6;color:var(--ts)"></div>
    </div>
    <div class="ib ib-b"><span class="i">ℹ️</span>只对<b>之后生成</b>的罚款单生效，已生成的按原截止时间。推送财务后的罚款单即使在期限内也不能再申诉。</div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn btn-p" onclick="repl_saveApd()">保存申诉期限</button></div>
  </div></div>
  <div class="card"><div class="card-bd" style="font-size:12.5px;color:var(--ts)">缺货同时产生两张单：<b>平台补采单</b>（按自营商品原定价计价，<b>不加价</b>）与<b>缺货罚款单</b>（少送件数 × 本罚款标准，到仓品质问题、客户已取消的不罚）。本期<b>不支持</b>按商家 / 品类 / SKU / 货值分档配置；已生成的罚款单按其快照标准结算，不受此处调整影响。</div></div>`;
};
window.repl_saveApd=function(){
  const raw=String((document.getElementById('rcfg-apd')||{}).value||'').trim(), v=+raw;
  if(raw===''||!Number.isInteger(v)||v<1||v>30){toast('申诉期限需为 1–30 之间的整数','err');return;}
  DB.replCfg.appealDays=v;render();toast(`罚款申诉期限已保存为 ${v} 天（仅对之后生成的罚款单生效）`,'ok');
};
window.repl_saveFine=function(){
  const raw=String((document.getElementById('rcfg-fine')||{}).value||'').trim();
  if(raw===''){toast('请输入罚款标准','err');return;}          // 空值≠0：0 是「有意停罚」，空是漏填
  const v=+raw;
  if(!(v>=0&&v<=999)||!Number.isInteger(v)){toast('罚款标准需为 0–999 之间的整数','err');return;}
  DB.replCfg.finePerUnit=v;render();toast(`全平台缺货罚款标准已保存为 S$${v}/件（仅对之后生成的罚款单生效）`,'ok');
};


/* ================= 商家端 · 罚款单 ================= */
// 罚款单由缺货补采同时生成（1 张补采单 ↔ 1 张罚款单），独立进清结算；本期仅「缺货」一种罚款事由
// 罚款单 = 【一张送货单一张】，金额 = 该单各 SKU 缺口件数合计 × 罚款标准；与补采单【无任何关联】
// 计罚件数 = 缺口 − 报缺免罚件数 − 已撤销件数（免罚 = 截单前有效报缺件数，罚款单生成时快照，封顶缺口；撤销按 SKU、按件）
window.fnLiable=x=>Math.max(0,Math.round(((+x.qty||0)-(+x.waived||0)-(+x.revoked||0))*1e4)/1e4);
// SKU 撤销状态（运营端 / 商家端同口径）：未撤 —；部分撤销；已撤销（该 SKU 不再推送财务）
window.fnSkuRevokeTag=x=>!(+x.revoked)?'<span style="color:var(--tt)">—</span>':fnLiable(x)==0?'<span class="tag t-gr"><span class="dot"></span>已撤销</span>':'<span class="tag t-y"><span class="dot"></span>部分撤销</span>';
function fineGroups(all){
  return (DB.fineOrders||[]).filter(g=>all?true:g.merchant==(DB.merchant.code||'M2026-0815')).map(g=>{
    const qty=g.items.reduce((a,x)=>a+x.qty,0), wq=g.items.reduce((a,x)=>a+(+x.waived||0),0), rq=g.items.reduce((a,x)=>a+(+x.revoked||0),0);
    const wAt=g.items.filter(x=>+x.waived>0&&x.reportedAt).map(x=>x.reportedAt).sort().pop()||'';   // 报缺时间 = 本单截单前有效报缺中最近一次提交时间
    return Object.assign({},g,{qty, wq, wAt, rq, lq:qty-wq-rq, amt:+((qty-wq-rq)*g.rate).toFixed(2)});
  }).sort((a,b)=>b.at.localeCompare(a.at));
}
function fnTag(st){return st=='pending'?'<span class="tag t-y"><span class="dot"></span>待结算</span>'
  :st=='revoked'?'<span class="tag t-gr"><span class="dot"></span>已撤销</span>'
  :st=='waived'?'<span class="tag t-gr"><span class="dot"></span>已免罚</span>'
  :'<span class="tag t-b"><span class="dot"></span>已结算</span>';}
window.fnTag=fnTag;
// 罚款金额 = 计罚件数 × 标准；全部撤销后为 0，弱色显示
window.fineAmtCell=g=>+g.amt>0
  ?`<span style="color:var(--r);font-weight:700;font-size:15px">-${money(g.amt)}</span>`
  :`<span style="color:var(--tt);font-size:14px">${money(0)}</span>`;
// 详情顶部说明句（PRD 第 6 章五行表；运营 / 商家同口径）
window.fineNoteText=g=>{
  if(g.lq>0)return g.wq
    ?`本单到仓少货 <b>${g.qty}</b> 件，其中 <b>${g.wq}</b> 件截单前已报缺，免罚${g.rq?`；平台运营撤销 <b>${g.rq}</b> 件`:''}，按 <b>${g.lq}</b> 件计罚，罚款 <b>${money(g.amt)}</b>。`
    :`本单到仓少货 <b>${g.qty}</b> 件，${g.rq?`平台运营撤销 <b>${g.rq}</b> 件，`:''}按 <b>${g.lq}</b> 件计罚，罚款 <b>${money(g.amt)}</b>。`;
  if(!g.wq)return '本单缺口已由平台运营<b>全部撤销</b>，罚款为 0，<b>不扣款</b>，也不会出现在结算单中。';
  if(!g.rq)return '本单缺口均在<b>截单前报缺</b>，全部免罚，<b>不扣款</b>，也不会出现在结算单中。';
  return `本单到仓少货 <b>${g.qty}</b> 件：截单前报缺免罚 <b>${g.wq}</b> 件，其余 <b>${g.rq}</b> 件已由平台运营撤销，罚款为 0，<b>不扣款</b>。`;
};
window.fineNoteBox=g=>g.lq>0
  ?`<div class="ib ib-r" style="margin-bottom:16px"><span class="i">⚖️</span><div>${fineNoteText(g)}${g.noRepl?'<br>本单缺口未由自营补采（自营无货），但缺货照常计罚——罚款与补采互不关联。':''}</div></div>`
  :`<div class="ib ib-b" style="margin-bottom:16px"><span class="i">ℹ️</span><div>${fineNoteText(g)}</div></div>`;
// 撤销记录（运营 / 商家详情共用）：一次撤销可含多个 SKU，逐 SKU 一行
window.fineRevokeSec=(g,sec)=>{
  const rs=g.revokes||[]; if(!rs.length)return '';
  const rows=[]; rs.forEach(r=>(r.lines&&r.lines.length?r.lines:[{name:'整单',qty:'',unit:''}]).forEach((l,i)=>rows.push({r,l,first:i==0,span:(r.lines&&r.lines.length)||1})));
  return `${sec('撤销记录')}
    <div style="overflow-x:auto;margin-bottom:20px"><table>
      <thead><tr><th>撤销时间</th><th>撤销人</th><th>撤销原因</th><th>撤销说明</th><th>商品</th><th style="text-align:right">撤销件数</th><th style="text-align:right">撤销金额</th></tr></thead><tbody>
      ${rows.map(({r,l,first,span})=>`<tr>
        ${first?`<td rowspan="${span}" style="white-space:nowrap">${r.at}</td><td rowspan="${span}" style="white-space:nowrap">${DB.role=='shop_ops'?r.by:'平台运营'}</td><td rowspan="${span}" style="white-space:nowrap">${r.reason}</td><td rowspan="${span}" style="color:var(--ts);max-width:220px">${(r.note||'')+(r.appealNo?`（申诉 ${r.appealNo}）`:'')||'—'}</td>`:''}
        <td style="white-space:nowrap">${l.name}</td><td style="text-align:right">${l.qty===''?'—':l.qty+' '+l.unit}</td>
        <td style="text-align:right;white-space:nowrap">${l.qty===''?money(r.amt):money(+(l.qty*(g.rate||0)).toFixed(2))}</td></tr>`).join('')}
      </tbody></table></div>`;
};
/* 运营撤销罚款单：仅「待推送」可撤。
   到仓少货按 SKU + 件数撤（可分多次，罚款按剩余件数重算，全部撤完 → 已撤销）；
   客诉罚款无 SKU 维度，整单撤。原因必选，选「其他」时说明必填；撤销不可恢复 */
const FINE_REVOKE_REASONS={receipt:['仓库收货有误','罚款减免申请通过','其他'],cp:['仓库收货有误','罚款减免申请通过','其他']};
function fineRevokeFind(kind,no){return kind=='cp'?(DB.cpFines||[]).find(x=>x.no==no):(DB.fineOrders||[]).find(x=>x.no==no);}
(function(){if(document.getElementById('frv-css'))return;const st=document.createElement('style');st.id='frv-css';st.textContent=`
.fn-tip{position:relative;display:inline-block;width:14px;height:14px;line-height:14px;margin-left:4px;border:1px solid var(--tt);border-radius:50%;font-size:10px;font-weight:700;font-style:normal;text-align:center;color:var(--tt);cursor:help;vertical-align:-2px}
.fn-tip-b{display:none;position:absolute;top:20px;left:50%;transform:translateX(-50%);z-index:30;width:max-content;max-width:240px;padding:6px 10px;border-radius:6px;background:#1F2A24;color:#fff;font-size:12px;font-weight:400;line-height:1.5;white-space:normal;text-align:left;box-shadow:0 4px 12px rgba(0,0,0,.15)}
.fn-tip:hover .fn-tip-b,.fn-tip:focus .fn-tip-b{display:block}
.frv-meta{display:flex;gap:20px;flex-wrap:wrap;margin-top:8px;font-size:12.5px;color:var(--ts)}
.frv-meta span b{color:var(--tp);font-weight:600;margin-left:6px}
.frv-st{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px}
.frv-st h4{font-size:14px;font-weight:700;color:var(--tp)}
.frv-st .h{font-size:12px;color:var(--tt);font-weight:400;margin-left:8px}
.frv-tb{border:1px solid var(--bd);border-radius:12px;overflow:hidden}
.frv-tb table{margin:0}.frv-tb td{vertical-align:middle;transition:background .15s}
.frv-tb th:not(:first-child),.frv-tb td:not(:first-child){text-align:right;font-feature-settings:"tnum" 1}
.frv-tb tr.on td{background:#F1F8F1}
.frv-q{display:inline-flex;align-items:center;gap:8px;justify-content:flex-end}
.frv-step{display:inline-flex;align-items:center;border:1px solid var(--bd);border-radius:9px;overflow:hidden;background:#fff;transition:border-color .15s}
.frv-step:focus-within{border-color:var(--g);box-shadow:0 0 0 3px rgba(14,122,82,.1)}
.frv-step button{width:30px;height:32px;border:none;background:#F6F8F4;color:var(--ts);font-size:16px;line-height:1;cursor:pointer;padding:0}
.frv-step button:hover:not(:disabled){color:var(--g);background:var(--gl)}.frv-step button:disabled{color:var(--bd);cursor:not-allowed}
.frv-step input{width:52px;height:32px;border:none!important;border-left:1px solid var(--bd2)!important;border-right:1px solid var(--bd2)!important;border-radius:0!important;text-align:center;padding:0!important;font-feature-settings:"tnum" 1;font-weight:600;box-shadow:none!important}
.frv-step input::-webkit-inner-spin-button,.frv-step input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.frv-unit{font-size:12px;color:var(--ts);min-width:14px;text-align:left}
.frv-all{font-size:12px!important;font-weight:600}
.frv-after{font-weight:600}.frv-after.zero{color:var(--tt);font-weight:400}
.frv-sum{display:grid;grid-template-columns:repeat(3,1fr);margin:14px 0 22px;border:1px solid var(--bd);border-radius:12px;background:linear-gradient(180deg,#F8FBF6,#F1F6EE)}
.frv-sum>div{padding:12px 18px}.frv-sum>div+div{border-left:1px solid var(--bd)}
.frv-sum .k{font-size:12px;color:var(--ts)}
.frv-sum .v{font-size:19px;font-weight:700;margin-top:3px;color:var(--tp);font-feature-settings:"tnum" 1;display:flex;align-items:center;gap:8px}
.frv-sum .v small{font-size:12px;font-weight:500;color:var(--ts)}
.frv-sum .v.r{color:var(--r)}
.frv-sum .tag{font-size:11px}
.frv-chips{display:flex;gap:8px;flex-wrap:wrap}
.frv-chip{border:1px solid var(--bd);border-radius:20px;padding:7px 15px;font-size:13px;cursor:pointer;background:#fff;color:var(--tp);user-select:none;transition:.15s}
.frv-chip:hover{border-color:var(--g)}.frv-chip.on{border-color:var(--g);background:var(--gl);color:var(--g);font-weight:600}
.frv-cnt{text-align:right;font-size:11.5px;color:var(--tt);margin-top:4px}
.frv-warn{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;color:#8A5A12;background:var(--goldl);border-radius:10px;padding:10px 14px;line-height:1.6}
.frv-warn svg{flex:none;margin-top:2px}
.btn-p.frv-ok:not(:disabled){background:var(--r);background-image:none;box-shadow:0 2px 8px rgba(192,69,59,.25)}
.btn-p.frv-ok:not(:disabled):hover{filter:brightness(.95)}
`;document.head.appendChild(st);})();
// 原因：选择优于输入，做成单选胶囊；选「其他」时说明必填
function frvReasonBlock(kind){
  return `<div class="fr"><label class="fl"><b>*</b>撤销原因</label><input type="hidden" id="fr-reason" value="">
      <div class="frv-chips">${FINE_REVOKE_REASONS[kind].map(r=>`<span class="frv-chip" onclick="fine_revokePick(this,'${r}')">${r}</span>`).join('')}</div></div>
    <div class="fr" style="margin-bottom:14px"><label class="fl"><b id="fr-note-star" style="display:none">*</b>撤销说明<span style="color:var(--tt);font-weight:400;margin-left:6px">商家可见</span></label>
      <textarea id="fr-note" maxlength="200" rows="2" placeholder="写给商家看的撤销依据，如：复核后实收 18 件" oninput="document.getElementById('fr-cnt').textContent=this.value.length;fine_revokeCalc()"></textarea>
      <div class="frv-cnt"><span id="fr-cnt">0</span> / 200</div></div>`;
}
const FRV_WARN_IC='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>';
window.fine_revokePick=function(el,r){
  document.querySelectorAll('.frv-chip').forEach(c=>c.classList.toggle('on',c===el));
  document.getElementById('fr-reason').value=r;
  document.getElementById('fr-note-star').style.display=r=='其他'?'':'none';
  fine_revokeCalc();
};
let FRV_NO='', FRV_KIND='';
window.fine_revokeAsk=function(kind,no){
  const o=fineRevokeFind(kind,no); if(!o)return;
  if(!fineCanRevoke(o)){toast('该罚款单已推送财务，不可撤销','err');return;}
  FRV_NO=no; FRV_KIND=kind;
  const meta=`<div class="frv-meta"><span>罚款单<b class="mono">${no}</b></span><span>商家<b>${o.merchantName}</b></span>${kind=='cp'?'':`<span>来源送货单<b class="mono">${o.deliveryNo}</b></span><span>罚款标准<b>${money(o.rate)}/件</b></span>`}</div>`;
  const foot=`<div class="mc-ft"><button class="btn btn-o" onclick="closeModal()">取消</button><button class="btn btn-p frv-ok" id="fr-ok" disabled onclick="fine_revokeDo('${kind}','${no}')">确认撤销</button></div>`;
  if(kind=='cp'){
    modal(`<div class="mc-hd"><h3>撤销罚款单</h3>${meta}<button class="mc-x" onclick="closeModal()">×</button></div>
    <div class="mc-bd">
      <div class="frv-sum" style="grid-template-columns:1fr 1fr;margin-top:0"><div><div class="k">罚款金额</div><div class="v r">${money(o.amt)}</div></div><div><div class="k">撤销后</div><div class="v">${money(0)}<span class="tag t-gr">整单撤销</span></div></div></div>
      ${frvReasonBlock('cp')}
      <div class="frv-warn">${FRV_WARN_IC}<div>客诉罚款按商家 × 周合并计罚，只能<b>整单撤销</b>；撤销<b>不可恢复</b>，撤销后不再推送、不进结算。</div></div></div>${foot}`);
    return;
  }
  const items=o.items.filter(x=>fnLiable(x)>0);
  modalWide(`<div class="mc-hd"><h3>撤销罚款</h3>${meta}<button class="mc-x" onclick="closeModal()">×</button></div>
  <div class="mc-bd">
    <div class="frv-st"><h4>撤销件数<span class="h">按 SKU 填写本次要撤销的件数，罚款按剩余件数重算</span></h4><button class="btn btn-link btn-sm" onclick="document.querySelectorAll('.fr-q').forEach(i=>i.value=i.dataset.max);fine_revokeCalc()">整单全部撤销</button></div>
    <div class="frv-tb"><table>
      <thead><tr><th>商品</th><th>缺口</th><th>报缺免罚</th><th>已撤销</th><th>计罚件数</th><th style="width:210px">本次撤销</th><th style="width:120px">撤销后罚款</th></tr></thead><tbody>
      ${items.map(x=>`<tr data-row="${x.sku}">
        <td style="white-space:nowrap"><b>${x.name}</b><div style="font-size:11.5px;color:var(--ts);margin-top:3px">${x.sku} · ${x.spec}</div></td>
        <td>${x.qty}</td><td>${x.waived||'—'}</td><td>${x.revoked||'—'}</td><td>${fnLiable(x)}</td>
        <td><div class="frv-q">
          <div class="frv-step"><button type="button" onclick="fine_revokeStep('${x.sku}',-1)">−</button><input class="fr-q" data-sku="${x.sku}" data-max="${fnLiable(x)}" type="number" min="0" max="${fnLiable(x)}" step="1" value="0" oninput="fine_revokeCalc()"><button type="button" onclick="fine_revokeStep('${x.sku}',1)">+</button></div>
          <span class="frv-unit">${x.unit}</span>
          <button type="button" class="btn btn-link frv-all" onclick="document.querySelector('.fr-q[data-sku=&quot;${x.sku}&quot;]').value='${fnLiable(x)}';fine_revokeCalc()">全部</button>
        </div></td>
        <td><span class="frv-after" id="fr-after-${x.sku}">${money(+(fnLiable(x)*o.rate).toFixed(2))}</span></td></tr>`).join('')}
      </tbody></table></div>
    <div class="frv-sum">
      <div><div class="k">本次撤销</div><div class="v" id="fr-s-n">0<small>件</small></div></div>
      <div><div class="k">撤销金额</div><div class="v" id="fr-s-amt">${money(0)}</div></div>
      <div><div class="k">撤销后本单罚款</div><div class="v r" id="fr-s-left">${money(+(o.items.reduce((a,x)=>a+fnLiable(x),0)*o.rate).toFixed(2))}</div></div>
    </div>
    ${frvReasonBlock('receipt')}
    <div class="frv-warn">${FRV_WARN_IC}<div>撤销<b>不可恢复</b>。全部件数撤完后本单变为「已撤销」，不再推送财务、不进结算。商家端可看到撤销的商品、件数、原因与说明。</div></div>
  </div>${foot}`);
  fine_revokeCalc();
};
window.fine_revokeStep=function(sku,d){
  const i=document.querySelector(`.fr-q[data-sku="${sku}"]`); if(!i)return;
  i.value=Math.min(+i.dataset.max,Math.max(0,(Math.floor(+i.value)||0)+d)); fine_revokeCalc();
};
// 输入即算：行底色、行撤销后罚款、汇总三项；未填件数或未选原因时「确认撤销」置灰
window.fine_revokeCalc=function(){
  const kind=FRV_KIND, o=fineRevokeFind(kind,FRV_NO); if(!o)return;
  const reason=(document.getElementById('fr-reason')||{}).value||'', note=((document.getElementById('fr-note')||{}).value||'').trim();
  let n=0, left=0;
  if(kind=='receipt'){
    o.items.filter(x=>fnLiable(x)>0).forEach(x=>{
      const inp=document.querySelector(`.fr-q[data-sku="${x.sku}"]`); if(!inp)return;
      const max=fnLiable(x); let v=Math.floor(+inp.value||0);
      if(v>max){v=max;inp.value=max;} if(v<0){v=0;inp.value=0;}
      n+=v; left+=max-v;
      const tr=document.querySelector(`tr[data-row="${x.sku}"]`); if(tr)tr.classList.toggle('on',v>0);
      const st=inp.parentNode.querySelectorAll('button'); st[0].disabled=v<=0; st[1].disabled=v>=max;
      const cell=document.getElementById('fr-after-'+x.sku);
      if(cell){cell.textContent=money(+((max-v)*o.rate).toFixed(2));cell.classList.toggle('zero',max-v==0);}
    });
    const set=(id,h)=>{const e=document.getElementById(id);if(e)e.innerHTML=h;};
    set('fr-s-n',`${n}<small>件</small>`);
    set('fr-s-amt',money(+(n*o.rate).toFixed(2)));
    set('fr-s-left',left>0?money(+(left*o.rate).toFixed(2)):`${money(0)}${n>0?'<span class="tag t-gr">整单撤销</span>':''}`);
    const l=document.getElementById('fr-s-left'); if(l)l.classList.toggle('r',left>0);
  }
  const ok=document.getElementById('fr-ok');
  if(ok&&kind=='receipt')ok.textContent=(n>0&&left==0)?'确认整单撤销':'确认撤销';
  if(ok)ok.disabled=!(reason&&(reason!='其他'||note)&&(kind=='cp'||n>0));
};
window.fine_revokeDo=function(kind,no){
  const reason=(document.getElementById('fr-reason')||{}).value||'', note=((document.getElementById('fr-note')||{}).value||'').trim();
  let lines=[];
  if(kind=='receipt'){
    const ins=[...document.querySelectorAll('.fr-q')];
    for(const i of ins){const raw=String(i.value).trim(); if(raw==='')continue; const v=+raw;
      if(!Number.isInteger(v)||v<0){toast('撤销件数须为非负整数','err');return;}
      if(v>+i.dataset.max){toast('撤销件数不能超过该商品的计罚件数','err');return;}
      if(v>0)lines.push({sku:i.dataset.sku,qty:v});}
    if(!lines.length){toast('请至少填写一个商品的撤销件数','err');return;}
  }
  if(!reason){toast('请选择撤销原因','err');return;}
  if(reason=='其他'&&!note){toast('原因选「其他」时请填写撤销说明','err');return;}
  const o=fineRevokeFind(kind,no);
  // 提交时再校验一次：弹窗打开期间可能已被他人推送 / 撤销
  if(!o||!fineCanRevoke(o)){closeModal();render();toast('该罚款单已被推送或撤销，请刷新后查看','err');return;}
  const rec={at:ts(),by:'林晓',reason,note,lines:[],amt:0};
  if(kind=='receipt'){
    for(const l of lines){const x=o.items.find(i=>i.sku==l.sku); if(!x||l.qty>fnLiable(x)){toast('计罚件数已变化，已刷新为最新可撤件数','err');fine_revokeAsk(kind,no);return;}}
    lines.forEach(l=>{const x=o.items.find(i=>i.sku==l.sku); x.revoked=(+x.revoked||0)+l.qty; rec.lines.push({sku:x.sku,name:x.name,unit:x.unit,qty:l.qty});});
    rec.amt=+(lines.reduce((a,l)=>a+l.qty,0)*o.rate).toFixed(2);
    if(o.items.every(x=>fnLiable(x)==0))o.status='revoked';
  } else { rec.amt=o.amt; o.amt=0; o.status='revoked'; }
  (o.revokes=o.revokes||[]).push(rec);
  const full=o.status=='revoked';
  DB.fineSel=(DB.fineSel||[]).filter(n=>n!=no); DB.cpSel=(DB.cpSel||[]).filter(n=>n!=no);
  const fromDrawer=!!document.querySelector('#drawerc.open');
  closeModal();
  if(kind=='cp'){if(typeof cpSettleSync=='function')cpSettleSync();}else fineSettleSync();
  render();
  // 从抽屉发起的部分撤销：原地刷新抽屉，直接看到刚生成的撤销记录；整单撤销关闭抽屉
  if(fromDrawer){if(!full&&kind=='receipt')fine_detail(no);else closeDrawer();}
  toast(full?`已撤销 ${no}（整单）`:`已撤销 ${no} 中 ${rec.lines.reduce((a,l)=>a+l.qty,0)} 件，罚款按剩余件数重算`,'ok');
};
/* ================= 罚款申诉：商家发起 · 运营审核 =================
   可申诉 = 待推送 + 待结算 + 还有计罚件数 + 本单没申诉过 + 未过申诉截止（罚款单生成时间 + N 天，生成时写入，改配置不追溯）
   按 SKU 填申诉件数（≤ 计罚件数）；原因 + 说明 + 凭证（1~9 张）都必填；每张罚款单只能申诉 1 次
   申诉中：本单不能推送财务，运营不能直接撤销，只能审核；审核可改小核定件数，核定 > 0 的部分自动撤销（原因「罚款减免申请通过」） */
const FA_REASONS=['实际已送足','截单前已报缺','其他'];
const FA_ST={pending:['平台处理中','t-b'],full:['申诉成立','t-g'],partial:['部分成立','t-y'],reject:['申诉不成立','t-gr']};
(DB.fineOrders||[]).forEach(g=>{if(!g.apDl)g.apDl=msTs(tsMs(g.at)+(DB.replCfg.appealDays||3)*86400000);});
window.fnAppealDl=g=>g.apDl;
window.fnAppealExpired=g=>Date.now()>tsMs(g.apDl);
window.fnCanAppeal=g=>g.push=='pending'&&g.status=='pending'&&!g.appeal&&g.items.some(x=>fnLiable(x)>0)&&!fnAppealExpired(g);
window.fnAppealTag=a=>{let[t,c]=FA_ST[a.status]||['—','t-gr'];if(a.status=='pending'&&DB.role=='shop_ops')t='待审核';return `<span class="tag ${c}" style="font-size:10.5px"><span class="dot"></span>${t}</span>`;};
// 列表「申诉」列：有申诉显示申诉状态；没申诉显示 可申诉 / 已过申诉期 / —（不做倒计时，截止时间在弹窗和详情里写）
window.fnAppealCell=g=>{
  if(g.appeal)return fnAppealTag(g.appeal);
  if(fnCanAppeal(g))return '<span style="color:var(--g)">可申诉</span>';
  if(g.push=='pending'&&g.status=='pending'&&fnAppealExpired(g))return '<span style="color:var(--tt)">已过申诉期</span>';
  return '<span style="color:var(--tt)">—</span>';
};
const FA_PH_IC='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-9 7"/></svg>';
/* —— 申诉共用：凭证缩略图 / 全屏预览 / 小数件数 / 放弃填写确认 —— */
(function(){if(document.getElementById('fa-css'))return;const st=document.createElement('style');st.id='fa-css';st.textContent=`
.fa-th{position:relative;width:64px;height:64px;border:1px solid var(--bd);border-radius:8px;color:#8A9A90;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:10.5px;cursor:zoom-in;flex:none}
.fa-th.up{cursor:default;color:var(--ts);background:#F6F8F4}
.fa-th .x{position:absolute;top:-7px;right:-7px;width:18px;height:18px;border-radius:50%;background:rgba(17,25,40,.72);color:#fff;font-size:12px;line-height:18px;text-align:center;cursor:pointer}
.fa-th .x:hover{background:var(--r)}
.fa-spin{display:inline-block;width:14px;height:14px;border:2px solid rgba(14,122,82,.25);border-top-color:var(--g);border-radius:50%;animation:faSpin .7s linear infinite;vertical-align:-2px}
.btn .fa-spin{border-color:rgba(255,255,255,.45);border-top-color:#fff;margin-right:6px}
@keyframes faSpin{to{transform:rotate(360deg)}}
.fa-ph-grid{display:flex;flex-wrap:wrap;gap:10px;padding-top:6px}
.fa-ph-add{width:64px;height:64px;border:1.5px dashed var(--bd);border-radius:8px;background:#FAFBFC;color:var(--ts);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;cursor:pointer;flex:none}
.fa-ph-add:hover{border-color:var(--g);color:var(--g)}
.fa-ph-add b{font-size:20px;line-height:1;font-weight:400}
.fa-ph-meta{display:flex;justify-content:space-between;font-size:12px;color:var(--ts);margin-top:6px}
.fa-pv{position:fixed;inset:0;z-index:700;background:rgba(10,14,20,.88);display:none;align-items:center;justify-content:center}
.fa-pv.open{display:flex}
.fa-pv-top{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:16px 22px;color:#fff;font-size:14px}
.fa-pv-x{width:36px;height:36px;border:none;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:22px;line-height:1;cursor:pointer}
.fa-pv-img{width:min(560px,80vw);height:min(420px,62vh);border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#6B7C72;font-size:15px}
.fa-pv-img svg{width:72px;height:72px}
.fa-pv-nav{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border:none;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font-size:26px;line-height:1;cursor:pointer}
.fa-pv-nav.l{left:24px}.fa-pv-nav.r{right:24px}.fa-pv-nav:disabled{opacity:.25;cursor:not-allowed}
.fa-cf{position:fixed;inset:0;z-index:650;background:rgba(17,25,40,.45);display:flex;align-items:center;justify-content:center}
.fa-cf-box{width:360px;background:#fff;border-radius:14px;padding:22px 22px 16px;box-shadow:var(--sh3)}
.fa-cf-box h4{font-size:15.5px;font-weight:700;margin-bottom:8px}
.fa-cf-box p{font-size:13.5px;color:var(--ts);margin-bottom:18px}
.fa-cf-box .ft{display:flex;justify-content:flex-end;gap:10px}
`;document.head.appendChild(st);})();
const FA_PH_BG=['#E8F1EA','#FDF1E1','#E6EEF9','#F5E9EE','#EEF0E2','#E5F3F3','#F1ECF8','#FBEFE6','#E9EFE4'];
const faBg=seed=>FA_PH_BG[(seed-1)%FA_PH_BG.length];
// 只读缩略图（审核抽屉 / 详情申诉小节）：点击全屏预览
window.faThumbs=n=>`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px">${Array.from({length:n||0},(_,i)=>`<div class="fa-th" title="凭证 ${i+1}" style="background:${faBg(i+1)}" onclick="fa_preview(${n||0},${i})">${FA_PH_IC}</div>`).join('')}</div>`;
// 全屏预览：深色遮罩 + 凭证 i / n + 左右切换；点遮罩或 × 关闭
let FA_PV={n:0,i:0,seeds:[]};
window.fa_preview=function(n,i,seeds){
  if(!n)return;
  FA_PV={n,i:Math.max(0,Math.min(n-1,i||0)),seeds:seeds||Array.from({length:n},(_,k)=>k+1)};
  let el=document.getElementById('fa-pv');
  if(!el){el=document.createElement('div');el.id='fa-pv';el.className='fa-pv';el.addEventListener('click',e=>{if(e.target===el)fa_previewClose();});document.body.appendChild(el);}
  faPvDraw(); el.classList.add('open');
};
function faPvDraw(){
  const el=document.getElementById('fa-pv'); if(!el)return;
  const {n,i,seeds}=FA_PV;
  el.innerHTML=`<div class="fa-pv-top"><span>凭证 ${i+1} / ${n}</span><button class="fa-pv-x" onclick="fa_previewClose()">×</button></div>
    <button class="fa-pv-nav l" ${i<=0?'disabled':''} onclick="fa_previewGo(-1)">‹</button>
    <div class="fa-pv-img" style="background:${faBg(seeds[i]||i+1)}">${FA_PH_IC}<div>凭证 ${i+1}</div></div>
    <button class="fa-pv-nav r" ${i>=n-1?'disabled':''} onclick="fa_previewGo(1)">›</button>`;
}
window.fa_previewGo=function(d){FA_PV.i=Math.max(0,Math.min(FA_PV.n-1,FA_PV.i+d));faPvDraw();};
window.fa_previewClose=function(){const el=document.getElementById('fa-pv');if(el)el.classList.remove('open');};
document.addEventListener('keydown',e=>{
  const el=document.getElementById('fa-pv'); if(!el||!el.classList.contains('open'))return;
  if(e.key=='Escape')fa_previewClose(); else if(e.key=='ArrowLeft')fa_previewGo(-1); else if(e.key=='ArrowRight')fa_previewGo(1);
});
// 件数：该 SKU 缺口为整数只收整数；缺口含小数可手输最多 4 位小数。步进器按 1 加减，结果夹在 0 ~ 上限
const faR4=v=>Math.round(v*1e4)/1e4;
const faDec=x=>!Number.isInteger(+(x&&x.qty));
function faNorm(raw,max,dec){let v=+raw;if(!isFinite(v)||v<0)v=0;v=dec?faR4(v):Math.floor(v);return v>max?max:v;}
function faFix(inp){const raw=inp.value,v=faNorm(raw,+inp.dataset.max,inp.dataset.dec=='1');if(raw!==''&&+raw!==v)inp.value=v;return v;}
function faStepInp(inp,d){inp.value=faNorm(faR4((+inp.value||0)+d),+inp.dataset.max,inp.dataset.dec=='1');}
const faQtyAttr=(x,max,def)=>`data-max="${max}" data-def="${def}" data-dec="${faDec(x)?1:0}" type="number" min="0" max="${max}" step="${faDec(x)?'any':'1'}" inputmode="${faDec(x)?'decimal':'numeric'}" value="${def}"`;
// 放弃填写确认（叠在弹窗之上，不替换弹窗内容）
window.fa_confirmDiscard=function(onOk){
  const m=document.createElement('div');m.className='fa-cf';
  m.innerHTML=`<div class="fa-cf-box"><h4>放弃填写？</h4><p>已填写的内容不会保存。</p><div class="ft"><button class="btn btn-o" data-k="no">继续填写</button><button class="btn btn-p" data-k="ok">放弃</button></div></div>`;
  m.addEventListener('click',e=>{const k=e.target.dataset&&e.target.dataset.k;if(e.target===m||k=='no')m.remove();else if(k=='ok'){m.remove();onOk&&onOk();}});
  document.body.appendChild(m);
};
// 申诉 / 审核弹窗：填过内容后点 ×、取消或遮罩，先确认
window.fine_modalClose=function(k){const dirty=k=='fa'?faDirty():fvDirty();const close=k=='fv'?()=>document.getElementById('mo').classList.remove('open'):closeModal;if(!dirty){close();return;}fa_confirmDiscard(close);};   /* 审核二次弹窗关闭后留在审核抽屉 */
(function(){const mo=document.getElementById('mo');if(!mo||mo._faGuard)return;mo._faGuard=1;
  mo.addEventListener('click',e=>{if(e.target.id!='mo')return;const k=document.getElementById('fa-ok')?'fa':document.getElementById('fv-ok')?'fv':'';if(!k)return;e.stopImmediatePropagation();fine_modalClose(k);},true);})();
const faQtyChanged=sel=>[...document.querySelectorAll(sel)].some(i=>faNorm(i.value,+i.dataset.max,i.dataset.dec=='1')!=+i.dataset.def);
// 详情抽屉「申诉」小节（运营 / 商家共用；商家端审核人显示「平台运营」）
window.fineAppealSec=(g,sec)=>{
  const a=g.appeal, ops=DB.role=='shop_ops';
  if(!a){
    if(fnCanAppeal(g))return `<div class="ib ib-b" style="margin-bottom:16px"><span class="i">📣</span><div>${ops?`商家可在 <b>${g.apDl}</b> 前对本单申诉。商家提交后到「罚款申诉」审核，审核完才能推送财务。`:`对少送件数有异议可在 <b>${g.apDl}</b> 前申诉；每张罚款单只能申诉 1 次，申诉期间本单暂不推送财务。`}</div></div>`;
    return '';
  }
  const done=a.status!='pending', rate=g.rate||0;
  const kv=(k,v)=>`<div style="min-width:0"><div style="font-size:12px;color:var(--ts);margin-bottom:4px">${k}</div><div style="font-size:13.5px;color:var(--tp);font-weight:500;word-break:break-word">${v||'—'}</div></div>`;
  return `${sec('罚款申诉')}
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px 24px;margin-bottom:14px">
      ${kv('申诉单号',`<span class="mono">${a.no}</span>`)}${kv('申诉状态',fnAppealTag(a))}
      ${kv('申诉时间',a.at)}${kv('申诉原因',a.reason)}
      <div style="grid-column:1/-1">${kv('申诉说明',a.note)}</div>
      <div style="grid-column:1/-1">${kv('凭证',faThumbs(a.photos))}</div>
      ${done?kv('审核时间',a.reviewAt)+kv('审核人',ops?a.reviewBy:'平台运营')+(a.status=='full'?'':`<div style="grid-column:1/-1">${kv('驳回原因',a.reviewNote)}</div>`):''}
    </div>
    <div style="overflow-x:auto;margin-bottom:20px"><table>
      <thead><tr><th>商品</th><th style="text-align:right">申诉件数</th><th style="text-align:right">核定件数</th><th style="text-align:right">减少罚款</th></tr></thead><tbody>
      ${a.lines.map(l=>`<tr><td style="white-space:nowrap"><b>${l.name}</b></td><td style="text-align:right">${l.qty} ${l.unit}</td>
        <td style="text-align:right">${done?l.ok+' '+l.unit:'<span style="color:var(--tt)">待审核</span>'}</td>
        <td style="text-align:right">${done?(l.ok?money(+(l.ok*rate).toFixed(2)):`<span style="color:var(--tt)">${money(0)}</span>`):'<span style="color:var(--tt)">—</span>'}</td></tr>`).join('')}
      </tbody></table></div>`;
};

/* —— 商家：提交申诉（按 SKU 填件数 → 原因 → 说明 + 凭证 → 提交）—— */
let FA_NO='', FA_PH=[], FA_PH_SEQ=0;
const FA_PH_MAX=9;
function faFind(no){return (DB.fineOrders||[]).find(x=>x.no==no);}
const faPhOk=()=>FA_PH.filter(p=>p.st=='ok').length;
function faDirty(){const r=(document.getElementById('fa-reason')||{}).value,n=((document.getElementById('fa-note')||{}).value||'').trim();return faQtyChanged('.fa-q')||!!r||!!n||FA_PH.length>0;}
window.fine_appealAsk=function(no){
  const o=faFind(no); if(!o)return;
  if(!fnCanAppeal(o)){toast(o.appeal?'每张罚款单只能申诉 1 次':'本单已不能申诉，请刷新后查看','err');return;}
  FA_NO=no; FA_PH=[];
  const items=o.items.filter(x=>fnLiable(x)>0), lq=items.reduce((a,x)=>a+fnLiable(x),0);
  const def=x=>items.length==1?fnLiable(x):0;   // 只有 1 个可申诉 SKU 时默认填满
  modalWide(`<div class="mc-hd"><h3>罚款申诉</h3><div class="frv-meta"><span>罚款单<b class="mono">${no}</b></span><span>来源送货单<b class="mono">${o.deliveryNo}</b></span><span>罚款标准<b>${money(o.rate)}/件</b></span></div><button class="mc-x" onclick="fine_modalClose('fa')">×</button></div>
  <div class="mc-bd">
    <div class="ib ib-b" style="margin-bottom:14px"><span class="i">📣</span><div>申诉截止 <b>${o.apDl}</b>。每张罚款单<b>只能申诉 1 次</b>；申诉期间本单<b>暂不推送财务</b>，平台审核后按核定件数减少罚款。</div></div>
    <div class="frv-st"><h4>申诉件数<span class="h">按商品填你认为不该罚的件数，最多为计罚件数</span></h4><button class="btn btn-link btn-sm" onclick="document.querySelectorAll('.fa-q').forEach(i=>i.value=i.dataset.max);fine_appealCalc()">全部申诉</button></div>
    <div class="frv-tb"><table>
      <thead><tr><th>商品</th><th>缺口</th><th>报缺免罚</th><th>已撤销</th><th>计罚件数</th><th style="width:210px">申诉件数</th><th style="width:130px">预计减少罚款</th></tr></thead><tbody>
      ${items.map(x=>`<tr data-farow="${x.sku}">
        <td style="white-space:nowrap"><b>${x.name}</b><div style="font-size:11.5px;color:var(--ts);margin-top:3px">${x.sku} · ${x.spec}</div></td>
        <td>${x.qty}</td><td>${x.waived||'—'}</td><td>${x.revoked||'—'}</td><td>${fnLiable(x)}</td>
        <td><div class="frv-q">
          <div class="frv-step"><button type="button" onclick="fine_appealStep('${x.sku}',-1)">−</button><input class="fa-q" data-sku="${x.sku}" ${faQtyAttr(x,fnLiable(x),def(x))} oninput="fine_appealCalc()"><button type="button" onclick="fine_appealStep('${x.sku}',1)">+</button></div>
          <span class="frv-unit">${x.unit}</span>
          <button type="button" class="btn btn-link frv-all" onclick="document.querySelector('.fa-q[data-sku=&quot;${x.sku}&quot;]').value='${fnLiable(x)}';fine_appealCalc()">全部</button>
        </div></td>
        <td><span class="frv-after" id="fa-cut-${x.sku}">${money(0)}</span></td></tr>`).join('')}
      </tbody></table></div>
    <div class="frv-sum">
      <div><div class="k">申诉件数</div><div class="v" id="fa-s-n">0<small>件</small></div></div>
      <div><div class="k">预计减少罚款</div><div class="v" id="fa-s-amt">${money(0)}</div></div>
      <div><div class="k">申诉成立后本单罚款</div><div class="v r" id="fa-s-left">${money(+(lq*o.rate).toFixed(2))}</div></div>
    </div>
    <div class="fr"><label class="fl"><b>*</b>申诉原因</label><input type="hidden" id="fa-reason" value="">
      <div class="frv-chips">${FA_REASONS.map(r=>`<span class="frv-chip fa-chip" onclick="fine_appealPick(this,'${r}')">${r}</span>`).join('')}</div></div>
    <div class="fr"><label class="fl"><b>*</b>申诉说明</label>
      <textarea id="fa-note" maxlength="500" rows="3" placeholder="写清楚情况，如：装车时菜心点了 15 件，司机签了交接单" oninput="document.getElementById('fa-cnt').textContent=this.value.length;fine_appealCalc()"></textarea>
      <div class="frv-cnt"><span id="fa-cnt">0</span> / 500</div></div>
    <div class="fr"><label class="fl"><b>*</b>凭证 <span style="font-weight:400;font-size:12px;color:var(--ts)">（至少 1 张，最多 9 张）</span></label>
      <div class="fa-ph-grid" id="fa-ph-grid"></div>
      <div class="fa-ph-meta"><span>支持 jpg/png · 装车照片 / 司机交接单 / 报缺截图</span><span id="fa-ph-cnt">0 / ${FA_PH_MAX}</span></div></div>
  </div>
  <div class="mc-ft"><button class="btn btn-o" onclick="fine_modalClose('fa')">取消</button><button class="btn btn-p" id="fa-ok" disabled onclick="fine_appealDo('${no}')">提交申诉</button></div>`);
  faPhDraw(); fine_appealCalc();
};
// 凭证宫格：每点一次上传框新增 1 张，先「上传中」约 600ms 再成功；右上角 × 删除；满 9 张隐藏上传框
function faPhDraw(){
  const w=document.getElementById('fa-ph-grid'); if(!w)return;
  let k=0;
  w.innerHTML=FA_PH.map(p=>p.st=='up'
    ?`<div class="fa-th up"><span class="fa-spin"></span><span>上传中</span><span class="x" onclick="fine_appealPhotoDel(${p.id},event)">×</span></div>`
    :(k++,`<div class="fa-th" title="凭证 ${k}" style="background:${faBg(p.id)}" onclick="fine_appealPhotoView(${p.id})">${FA_PH_IC}<span class="x" onclick="fine_appealPhotoDel(${p.id},event)">×</span></div>`)).join('')
    +(FA_PH.length<FA_PH_MAX?`<div class="fa-ph-add" onclick="fine_appealPhoto()"><b>+</b><span>上传凭证</span></div>`:'');
  const c=document.getElementById('fa-ph-cnt'); if(c)c.textContent=`${FA_PH.length} / ${FA_PH_MAX}`;
}
window.fine_appealPhoto=function(){
  if(FA_PH.length>=FA_PH_MAX)return;
  const p={id:++FA_PH_SEQ,st:'up'}; FA_PH.push(p); faPhDraw(); fine_appealCalc();
  setTimeout(()=>{if(!FA_PH.includes(p))return;p.st='ok';faPhDraw();fine_appealCalc();},600);
};
window.fine_appealPhotoDel=function(id,ev){if(ev)ev.stopPropagation();FA_PH=FA_PH.filter(p=>p.id!=id);faPhDraw();fine_appealCalc();};
window.fine_appealPhotoView=function(id){const ok=FA_PH.filter(p=>p.st=='ok'),i=ok.findIndex(p=>p.id==id);if(i>=0)fa_preview(ok.length,i,ok.map(p=>p.id));};
window.fine_appealPick=function(el,r){document.querySelectorAll('.fa-chip').forEach(c=>c.classList.toggle('on',c===el));document.getElementById('fa-reason').value=r;fine_appealCalc();};
window.fine_appealStep=function(sku,d){const i=document.querySelector(`.fa-q[data-sku="${sku}"]`);if(!i)return;faStepInp(i,d);fine_appealCalc();};
// 输入即算：行底色、行减少罚款、汇总三项；件数 / 原因 / 说明 / 凭证缺一项或凭证上传中，「提交申诉」置灰
window.fine_appealCalc=function(){
  const o=faFind(FA_NO); if(!o)return;
  let n=0,left=0;
  o.items.filter(x=>fnLiable(x)>0).forEach(x=>{
    const inp=document.querySelector(`.fa-q[data-sku="${x.sku}"]`); if(!inp)return;
    const max=fnLiable(x), v=faFix(inp);
    n+=v; left+=max-v;
    const tr=document.querySelector(`tr[data-farow="${x.sku}"]`); if(tr)tr.classList.toggle('on',v>0);
    const st=inp.parentNode.querySelectorAll('button'); st[0].disabled=v<=0; st[1].disabled=v>=max;
    const c=document.getElementById('fa-cut-'+x.sku); if(c){c.textContent=money(+(v*o.rate).toFixed(2));c.classList.toggle('zero',v==0);}
  });
  n=faR4(n); left=faR4(left);
  const set=(id,h)=>{const e=document.getElementById(id);if(e)e.innerHTML=h;};
  set('fa-s-n',`${n}<small>件</small>`); set('fa-s-amt',money(+(n*o.rate).toFixed(2)));
  set('fa-s-left',left>0?money(+(left*o.rate).toFixed(2)):`${money(0)}${n>0?'<span class="tag t-gr">整单免罚</span>':''}`);
  const l=document.getElementById('fa-s-left'); if(l)l.classList.toggle('r',left>0);
  const reason=(document.getElementById('fa-reason')||{}).value, note=((document.getElementById('fa-note')||{}).value||'').trim();
  const busy=FA_PH.some(p=>p.st=='up');
  const ok=document.getElementById('fa-ok'); if(ok)ok.disabled=!(n>0&&reason&&note&&faPhOk()>0&&!busy);
};
window.fine_appealDo=function(no){
  const o=faFind(no);
  if(!o||!fnCanAppeal(o)){closeModal();render();toast('本单已不能申诉，请刷新后查看','err');return;}
  const lines=[...document.querySelectorAll('.fa-q')].map(i=>({sku:i.dataset.sku,qty:faNorm(i.value,+i.dataset.max,i.dataset.dec=='1')})).filter(l=>l.qty>0);
  for(const l of lines){const x=o.items.find(i=>i.sku==l.sku); if(!x||l.qty>fnLiable(x)){toast('计罚件数已变化，已刷新为最新件数','err');fine_appealAsk(no);return;}}
  const reason=document.getElementById('fa-reason').value, note=document.getElementById('fa-note').value.trim();
  if(!lines.length||!reason||!note||!faPhOk()||FA_PH.some(p=>p.st=='up')){toast('请填写申诉件数、原因、说明并上传凭证','err');return;}
  o.appeal={no:'FA-'+no,at:ts(),reason,note,photos:faPhOk(),status:'pending',
    lines:lines.map(l=>{const x=o.items.find(i=>i.sku==l.sku);return {sku:x.sku,name:x.name,unit:x.unit,qty:l.qty};})};
  const fromDrawer=!!document.querySelector('#drawerc.open');
  closeModal(); render(); if(fromDrawer)fine_detail(no);
  toast(`已提交申诉 ${o.appeal.no}，平台审核期间本单暂不推送财务`,'ok');
};

/* —— 运营：审核申诉 —— 右侧抽屉只看申诉信息；底部「驳回」「通过」各弹二次确认
   通过 = 全部通过，不填内容；驳回 = 驳回件数默认全部、可改小为部分驳回，驳回原因必填 */
let FV_NO='';
function fvDirty(){const n=((document.getElementById('fv-note')||{}).value||'').trim();return faQtyChanged('.fv-q')||!!n;}
window.fine_reviewAsk=function(no){
  const o=faFind(no); if(!o||!fnAppealing(o)){toast('该申诉已审核，请刷新后查看','err');return;}
  const a=o.appeal;
  const kv=(k,v)=>`<div style="min-width:0"><div style="font-size:12px;color:var(--ts);margin-bottom:4px">${k}</div><div style="font-size:13.5px;color:var(--tp);font-weight:500;word-break:break-word">${v||'—'}</div></div>`;
  const sec=t=>`<div style="display:flex;align-items:center;gap:10px;margin:2px 0 14px"><span style="width:4px;height:16px;background:var(--g);border-radius:2px"></span><h3 style="font-size:14.5px;font-weight:700">${t}</h3></div>`;
  drawer(`<div class="drawer-hd"><h3>审核罚款申诉</h3><span class="x" onclick="closeDrawer()">×</span></div>
  <div class="drawer-bd" id="fv-drawer">
    ${sec('单据信息')}
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px 24px;margin-bottom:24px">
      ${kv('申诉单号',`<span class="mono">${a.no}</span>`)}${kv('申诉状态',fnAppealTag(a))}
      ${kv('罚款单号',`<span class="mono">${o.no}</span>`)}${kv('来源送货单',`<span class="mono">${o.deliveryNo}</span>`)}
      ${kv('商家',o.merchantName)}${kv('申诉时间',a.at)}
    </div>
    ${sec('申诉内容')}
    <div style="display:grid;gap:14px;margin-bottom:24px">
      ${kv('申诉原因',a.reason)}${kv('申诉说明',a.note)}${kv('凭证',faThumbs(a.photos))}
    </div>
    ${sec('申诉商品')}
    <div style="overflow-x:auto"><table>
      <thead><tr><th>商品</th><th style="text-align:right">计罚件数</th><th style="text-align:right">申诉件数</th><th style="text-align:right">罚款标准</th></tr></thead><tbody>
      ${a.lines.map(l=>{const x=o.items.find(i=>i.sku==l.sku)||{};return `<tr><td style="white-space:nowrap"><b>${l.name}</b><div style="font-size:11.5px;color:var(--ts);margin-top:3px">${l.sku}</div></td>
        <td style="text-align:right">${fnLiable(x)} ${l.unit}</td><td style="text-align:right">${l.qty} ${l.unit}</td><td style="text-align:right">${money(o.rate)} / 件</td></tr>`;}).join('')}
      </tbody></table></div>
  </div>
  <div class="drawer-ft"><button class="btn btn-o" style="color:var(--r);border-color:var(--r)" onclick="fine_rejectAsk('${no}')">驳回</button><button class="btn btn-p" onclick="fine_passAsk('${no}')">通过</button></div>`);
};
const fvNote=(label,hint,ph)=>`<div class="fr" style="margin-bottom:14px"><label class="fl"><b id="fv-note-star">*</b>${label}<span style="color:var(--tt);font-weight:400;margin-left:6px">${hint}</span></label>
      <textarea id="fv-note" maxlength="200" rows="3" placeholder="${ph}" oninput="document.getElementById('fv-cnt').textContent=this.value.length;fine_reviewCalc()"></textarea>
      <div class="frv-cnt"><span id="fv-cnt">0</span> / 200</div></div>`;
const fvLeft=(o,ok)=>{const left=faR4(o.items.reduce((s,x)=>s+fnLiable(x),0)-ok);return `罚款减少 ${money(+(ok*o.rate).toFixed(2))}，本单罚款${left>0?`剩 <b style="color:var(--tp)">${money(+(left*o.rate).toFixed(2))}</b>`:'<b style="color:var(--tp)">全部撤销</b>'}`;};
/* 二次弹窗：通过 = 全部通过，不填任何内容 */
window.fine_passAsk=function(no){
  const o=faFind(no); if(!o||!fnAppealing(o)){closeModal();render();toast('该申诉已审核，请刷新后查看','err');return;}
  FV_NO=no; const a=o.appeal, ask=faR4(a.lines.reduce((s,l)=>s+l.qty,0));
  modal(`<div class="mc-hd"><h3>通过申诉</h3><button class="mc-x" onclick="fine_modalClose('fv')">×</button></div>
  <div class="mc-bd" style="font-size:14px;line-height:1.7;color:var(--ts)">申诉的 <b style="color:var(--tp)">${ask} 件</b>全部通过，${fvLeft(o,ask)}。确认后不可修改。</div>
  <div class="mc-ft"><button class="btn btn-o" onclick="fine_modalClose('fv')">取消</button><button class="btn btn-p" id="fv-ok" data-kind="pass" onclick="fine_reviewDo('${no}')">确认通过</button></div>`);
};
/* 二次弹窗：驳回 = 驳回件数默认全部，可改小为部分驳回；驳回原因必填 */
window.fine_rejectAsk=function(no){
  const o=faFind(no); if(!o||!fnAppealing(o)){closeModal();render();toast('该申诉已审核，请刷新后查看','err');return;}
  FV_NO=no; const a=o.appeal;
  modal(`<div class="mc-hd"><h3>驳回申诉</h3><button class="mc-x" onclick="fine_modalClose('fv')">×</button></div>
  <div class="mc-bd">
    <div style="font-size:12.5px;color:var(--ts);margin-bottom:12px">驳回件数<span style="color:var(--tt);margin-left:6px">默认全部驳回，只驳回一部分就改小</span></div>
    ${a.lines.map(l=>{const x=o.items.find(i=>i.sku==l.sku)||{};return `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:14px">
      <span style="font-size:14px">${l.name}</span>
      <div class="frv-q"><div class="frv-step"><button type="button" onclick="fine_reviewStep('${l.sku}',-1)">−</button><input class="fv-q" data-sku="${l.sku}" data-ask="${l.qty}" ${faQtyAttr(x,l.qty,l.qty)} oninput="fine_reviewCalc()"><button type="button" onclick="fine_reviewStep('${l.sku}',1)">+</button></div><span class="frv-unit">${l.unit}</span></div></div>`;}).join('')}
    <div id="fv-sum" style="font-size:13.5px;color:var(--ts);line-height:1.6;margin-bottom:16px"></div>
    ${fvNote('驳回原因','商家可见','写清楚不认的依据，如：监控显示装车 12 件')}
  </div>
  <div class="mc-ft"><button class="btn btn-o" onclick="fine_modalClose('fv')">取消</button><button class="btn btn-p frv-ok" id="fv-ok" data-kind="reject" disabled onclick="fine_reviewDo('${no}')">确认驳回</button></div>`);
  fine_reviewCalc();
};
window.fine_reviewStep=function(sku,d){const i=document.querySelector(`.fv-q[data-sku="${sku}"]`);if(!i)return;faStepInp(i,d);fine_reviewCalc();};
/* 弹窗里填的是驳回件数 no；核定件数 ok = 申诉件数 − 驳回件数 */
function fvResult(){let no=0,ask=0;document.querySelectorAll('.fv-q').forEach(i=>{no+=faNorm(i.value,+i.dataset.max,i.dataset.dec=='1');ask+=+i.dataset.ask;});no=faR4(no);ask=faR4(ask);const ok=faR4(ask-no);return {no,ok,ask,st:no>=ask?'reject':no>0?'partial':'none'};}
window.fine_reviewCalc=function(){
  const o=faFind(FV_NO), b=document.getElementById('fv-ok'); if(!o||!b||b.dataset.busy||b.dataset.kind!='reject')return;
  document.querySelectorAll('.fv-q').forEach(inp=>{
    const v=faFix(inp), st=inp.parentNode.querySelectorAll('button'); st[0].disabled=v<=0; st[1].disabled=v>=+inp.dataset.max;
  });
  const r=fvResult(), note=document.getElementById('fv-note').value.trim();
  document.getElementById('fv-sum').innerHTML=(r.st=='reject'?'全部驳回，罚款不变':`通过 ${r.ok} 件，${fvLeft(o,r.ok)}`)+'。确认后不可修改，商家不能再次申诉。';
  b.textContent=r.st=='partial'?`确认部分驳回（${r.no}/${r.ask} 件）`:r.st=='none'?'驳回件数不能全为 0':'确认驳回';
  b.disabled=r.st=='none'||!note;
};
window.fine_reviewDo=function(no){
  const b=document.getElementById('fv-ok'); if(!b||b.dataset.busy||b.disabled)return;
  const o=faFind(no); if(!o||!fnAppealing(o)){closeModal();render();toast('该申诉已审核，请刷新后查看','err');return;}
  const a0=o.appeal, pass=b.dataset.kind=='pass', ask=faR4(a0.lines.reduce((s,l)=>s+l.qty,0));
  const r=pass?{ok:ask,no:0,ask,st:'full'}:fvResult(), note=pass?'':document.getElementById('fv-note').value.trim();
  const oks={}; a0.lines.forEach(l=>{const i=document.querySelector(`.fv-q[data-sku="${l.sku}"]`);oks[l.sku]=pass?l.qty:faR4(l.qty-faNorm(i.value,+i.dataset.max,i.dataset.dec=='1'));});
  b.dataset.busy='1';b.disabled=true;b.innerHTML='<span class="fa-spin"></span>提交中';
  setTimeout(()=>{
    if(!fnAppealing(o)){closeModal();render();toast('该申诉已审核，请刷新后查看','err');return;}
    const a=o.appeal, now=ts();
    a.lines.forEach(l=>{l.ok=oks[l.sku]||0;});
    Object.assign(a,{status:r.st,reviewAt:now,reviewBy:'林晓',reviewNote:note});
    if(r.ok>0){   // 核定部分走撤销：写撤销记录，计罚件数扣减，罚款重算
      const rec={at:now,by:'林晓',reason:'罚款减免申请通过',note:note||`申诉 ${a.no} 核定通过`,lines:[],amt:+(r.ok*o.rate).toFixed(2),appealNo:a.no};
      a.lines.filter(l=>l.ok>0).forEach(l=>{const x=o.items.find(i=>i.sku==l.sku); x.revoked=faR4((+x.revoked||0)+l.ok); rec.lines.push({sku:x.sku,name:x.name,unit:x.unit,qty:l.ok});});
      (o.revokes=o.revokes||[]).push(rec);
      if(o.items.every(x=>fnLiable(x)==0))o.status='revoked';
    }
    closeModal(); fineSettleSync(); render();
    const tail=o.status=='revoked'?'，本单已撤销':'，本单已回到待推送';
    toast((r.st=='full'?`已通过申诉 ${a.no}，撤销 ${r.ok} 件`:r.st=='partial'?`已部分驳回申诉 ${a.no}，驳回 ${r.no} 件，撤销 ${r.ok} 件`:`已驳回申诉 ${a.no}，罚款不变`)+tail,'ok');
  },600);
};

/* ================= 运营平台端 · 罚款申诉（侧栏单独菜单） =================
   一条申诉一行；Tab 待审核 / 已审核 / 全部，默认待审核、按申诉时间先到先审（升序）；其余 Tab 按申诉时间倒序
   审核沿用 fine_reviewAsk；详情沿用罚款单详情抽屉 */
DB.faFilter = DB.faFilter || {merchant:'',no:'',tab:'pending'};
const FA_TABS=[['pending','待审核'],['done','已审核'],['','全部']];
function faRows(){
  const f=DB.faFilter, hit=(v,k)=>!k||String(v||'').toLowerCase().includes(String(k).trim().toLowerCase());
  return fineGroups(true).filter(g=>g.appeal)
    .filter(g=>hit(g.merchantName+' '+g.merchant,f.merchant)&&hit(g.appeal.no+' '+g.no,f.no));
}
const faTabHit=(g,t)=>!t||(t=='pending'?g.appeal.status=='pending':g.appeal.status!='pending');
PAGES['p-fineappeal']=()=>{
  const f=DB.faFilter, base=faRows();
  const rows=base.filter(g=>faTabHit(g,f.tab)).sort((x,y)=>f.tab=='pending'?x.appeal.at.localeCompare(y.appeal.at):y.appeal.at.localeCompare(x.appeal.at));
  const merchants=[...new Set(fineGroups(true).map(g=>g.merchantName))];
  const sumQ=(a,k)=>a.lines.reduce((s,l)=>s+(+l[k]||0),0);
  return `${flowTip('')}
  <div class="ib ib-b" style="margin-bottom:14px"><span class="i">📣</span><div>商家可在<b>罚款单生成后 ${DB.replCfg.appealDays||3} 天内、推送财务前</b>申诉，每张罚款单只能申诉 1 次；过了期限或已推送财务的单不能再申诉。<b>申诉中的罚款单不能推送、不能撤销</b>，审核后回到罚款单「待推送」。<button class="btn btn-link btn-sm" style="padding:0 0 0 4px" onclick="nav('p-replcfg')">修改申诉期限</button></div></div>
  <div class="card" style="margin-bottom:14px"><div class="card-bd" style="padding:16px 20px 12px">
    <div class="fg3">
      <div class="fr"><label class="fl">商家</label><input id="fa-f-mc" value="${f.merchant}" placeholder="商家名称或编码" list="fa-f-mclist"><datalist id="fa-f-mclist">${merchants.map(m=>`<option>${m}</option>`).join('')}</datalist></div>
      <div class="fr"><label class="fl">申诉单号 / 罚款单号</label><input id="fa-f-no" value="${f.no}" placeholder="如 FA-FN20260629005"></div>
      <div class="fr"></div>
    </div>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:2px">
      <button class="btn btn-o" onclick="DB.faFilter={merchant:'',no:'',tab:DB.faFilter.tab};render()">重置</button>
      <button class="btn btn-p" onclick="DB.faFilter={merchant:document.getElementById('fa-f-mc').value.trim(),no:document.getElementById('fa-f-no').value.trim(),tab:DB.faFilter.tab};render()">查询</button>
    </div>
  </div></div>
  <div class="card">
    <div class="card-hd" style="padding-bottom:0"><div class="tabs" style="margin:0;border:none">
      ${FA_TABS.map(([k,n])=>`<div class="tab ${(f.tab||'')==k?'active':''}" onclick="DB.faFilter.tab='${k}';render()">${n}（${base.filter(g=>faTabHit(g,k)).length}）</div>`).join('')}
    </div></div>
    <div class="card-bd flush"><div style="overflow-x:auto"><table>
      <thead><tr><th>申诉单号</th><th>申诉状态</th><th>申诉时间</th><th>罚款单号</th><th>商家编码</th><th>商家名称</th><th>来源送货单</th><th>申诉商品</th><th style="text-align:right">申诉件数</th><th style="text-align:right">核定件数</th><th>申诉原因</th><th>审核时间</th><th style="position:sticky;right:0;background:#F4F7F2;box-shadow:-6px 0 8px -6px rgba(0,0,0,.12)">操作</th></tr></thead><tbody>
      ${rows.map(g=>{const a=g.appeal,done=a.status!='pending';return `<tr>
        <td class="mono" style="white-space:nowrap">${a.no}</td>
        <td style="white-space:nowrap">${fnAppealTag(a)}</td>
        <td style="white-space:nowrap">${a.at}</td>
        <td class="mono" style="white-space:nowrap">${g.no}</td>
        <td class="mono" style="white-space:nowrap">${g.merchant}</td>
        <td style="white-space:nowrap"><b>${g.merchantName}</b></td>
        <td class="mono" style="white-space:nowrap">${g.deliveryNo}</td>
        <td style="white-space:nowrap">${a.lines.map(l=>l.name).join('、')}</td>
        <td style="text-align:right">${sumQ(a,'qty')}</td>
        <td style="text-align:right">${done?sumQ(a,'ok'):'<span style="color:var(--tt)">—</span>'}</td>
        <td style="white-space:nowrap">${a.reason}</td>
        <td style="white-space:nowrap">${done?(a.reviewAt||'—'):'<span style="color:var(--tt)">—</span>'}</td>
        <td style="white-space:nowrap;position:sticky;right:0;background:#fff;box-shadow:-6px 0 8px -6px rgba(0,0,0,.12)">${done?'':`<button class="btn btn-p btn-sm" onclick="fine_reviewAsk('${g.no}')">审核</button> `}<button class="btn btn-o btn-sm" onclick="fine_detail('${g.no}')">详情</button></td></tr>`;}).join('')
      ||`<tr><td colspan="13" style="text-align:center;color:var(--ts);padding:22px">${f.tab=='pending'?'暂无待审核的罚款申诉':'没有符合条件的罚款申诉'}</td></tr>`}
      </tbody></table></div></div>
  </div>`;
};
PAGES['m-fine']=()=>{
  const gs=fineGroups();
  if(!gs.length) return `<div class="empty"><div class="e-ic">⚖️</div><div class="e-t">暂无罚款单</div><div class="e-s">足额送货到仓即不会产生罚款单。到仓清点少货时，按少送件数计罚并在此生成单据。</div></div>`;
  const pendCnt=gs.filter(g=>g.status=='pending').length;
  return `<div class="ib ib-r" style="margin-bottom:12px"><span class="i">⚖️</span><div>
    <b>罚款单</b>＝你送货到仓被清点出<b>少货</b>时，按 <b>计罚件数 × 罚款标准（${money(replFineRate())}/件）</b>计罚；计罚件数 = 少送 − 截单前报缺件数 − 平台运营撤销件数。<b>一张送货单一张罚款单</b>，同单多个 SKU 缺货合并计罚、点详情看逐个商品。罚款<b>按件计、与货值无关</b>，<b>不开发票</b>，作为独立扣减项进当期结算单。
    <br><b>罚款与平台补采互不关联</b>——只要清点出少送就计罚；是否由自营现货补齐是另一回事，<b>自营无货未补采时同样计罚</b>。到仓后<b>品质不合格</b>、<b>客户已取消</b>的件数不算少货，<b>不罚款</b>。
    <br>对少送件数有异议，可在<b>罚款单生成后 ${DB.replCfg.appealDays||3} 天内、推送财务前</b>在线申诉（按商品填件数，附说明和凭证）；申诉期间本单暂不推送财务，平台审核后按核定件数减少罚款。
  </div></div>
  <div class="card"><div class="card-hd"><h3>罚款单</h3><span class="sub">待结算 ${pendCnt} 单 · 共 ${gs.length} 单 / ${DB.replOrders.length} 项 · 按送货单合并</span></div>
  <div class="card-bd flush"><div style="overflow-x:auto"><table>
    <thead><tr><th>罚款单号</th><th>事由</th><th>来源送货单</th><th>缺货商品</th><th style="text-align:right">少送件数</th><th style="text-align:right">报缺免罚</th><th>报缺时间<span class="fn-tip" tabindex="0">i<span class="fn-tip-b">截单前报缺的件数才免罚，截单后报缺照罚</span></span></th><th style="text-align:right">撤销件数</th><th style="text-align:right">计罚件数</th><th style="text-align:right">罚款标准</th><th style="text-align:right">罚款金额</th><th>状态</th><th>申诉</th><th>操作</th></tr></thead><tbody>
    ${gs.map(g=>`<tr>
      <td class="mono" style="white-space:nowrap">${g.no}</td>
      <td style="white-space:nowrap"><span class="tag t-r" style="font-size:10.5px"><span class="dot"></span>到仓少货</span><div style="font-size:11px;color:var(--ts);margin-top:2px">${g.at}</div></td>
      <td class="mono" style="font-size:12px;white-space:nowrap">${g.deliveryNo}<div style="color:var(--ts);margin-top:2px">${g.warehouse}</div></td>
      <td style="white-space:nowrap">${g.items.map(x=>`<b>${x.name}</b>`).join('、')}<div style="font-size:11px;color:var(--ts);margin-top:2px">共 ${g.items.length} 个 SKU</div></td>
      <td style="text-align:right"><b>${g.qty}</b></td>
      <td style="text-align:right">${g.wq||'—'}</td>
      <td style="white-space:nowrap">${g.wAt||'—'}</td>
      <td style="text-align:right">${g.rq||'—'}</td>
      <td style="text-align:right"><b>${g.lq}</b></td>
      <td style="text-align:right;white-space:nowrap">${money(g.rate)} / 件</td>
      <td style="text-align:right;white-space:nowrap">${fineAmtCell(g)}</td>
      <td style="white-space:nowrap">${fnTag(g.status)}${g.billNo?`<div style="font-size:11px;color:var(--ts);margin-top:2px">${g.billNo}</div>`:''}</td>
      <td style="white-space:nowrap">${fnAppealCell(g)}</td>
      <td style="white-space:nowrap"><button class="btn btn-o btn-sm" onclick="fine_detail('${g.no}')">详情</button>${fnCanAppeal(g)?` <button class="btn btn-p btn-sm" onclick="fine_appealAsk('${g.no}')">申诉</button>`:''} <button class="btn btn-o btn-sm" onclick="DB.delivTab='sign';DB.delivView='${g.deliveryNo}';nav('m-delivery')">送货单</button></td>
    </tr>`).join('')}
    </tbody></table></div>
    <div class="card-bd" style="border-top:1px solid var(--bd2);font-size:12.5px;color:var(--ts)">本期罚款事由仅「<b>到仓少货</b>」一种；罚款标准由平台统一配置，生成单据时快照，后续调整不追溯。罚款<b>不开发票</b>，作为结算扣减项在结算单中体现。</div>
  </div>`;
};
// 罚款单详情（右侧抽屉）：同送货单多个 SKU 缺货逐项区分
window.fine_detail=function(no){
  // 全平台集合里查：运营端会点到其它商户的单，用按商户过滤的集合会查不到
  const g=fineGroups(true).find(x=>x.no==no); if(!g)return;
  const kv=(k,v)=>`<div style="min-width:0"><div style="font-size:12px;color:var(--ts);margin-bottom:4px">${k}</div><div style="font-size:13.5px;color:var(--tp);font-weight:500;word-break:break-word">${v||'—'}</div></div>`;
  const sec=t=>`<div style="display:flex;align-items:center;gap:10px;margin:2px 0 14px"><span style="width:4px;height:16px;background:var(--g);border-radius:2px"></span><h3 style="font-size:14.5px;font-weight:700">${t}</h3></div>`;
  drawer(`<div class="drawer-hd"><div><h3>${g.no} · 罚款单</h3><div style="font-size:12.5px;color:var(--ts);margin-top:2px">${g.warehouse} · 共 ${g.items.length} 个 SKU 缺货 · 合计 ${g.qty} 件</div></div><span class="x" onclick="closeDrawer()">×</span></div>
  <div class="drawer-bd">
    <div class="row" style="gap:8px;margin-bottom:14px">${fnTag(g.status)}<span class="tag t-r"><span class="dot"></span>到仓少货</span></div>
    ${fineNoteBox(g)}

    ${sec('单据信息')}
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px 24px;margin-bottom:20px">
      ${kv('罚款单号',`<span class="mono">${g.no}</span>`)}
      ${DB.role=='shop_ops'?kv('商家',`<b>${g.merchantName}</b> <span class="mono" style="color:var(--ts)">${g.merchant}</span>`):''}
      ${kv('罚款事由','到仓少货')}
      ${kv('来源送货单',`<span class="mono">${g.deliveryNo}</span>${DB.role=='shop_ops'?'':` <button class="btn btn-link btn-sm" style="padding:0 0 0 4px" onclick="closeDrawer();DB.delivTab='sign';DB.delivView='${g.deliveryNo}';nav('m-delivery')">查看</button>`}`)}
      ${kv('入库仓库',g.warehouse)}
      ${kv('收货清点时间',g.at)}
      ${kv('抵扣所属结算单',g.billNo?`<span class="mono">${g.billNo}</span>${DB.role=='shop_ops'?'':` <button class="btn btn-link btn-sm" style="padding:0 0 0 4px" onclick="closeDrawer();nav('m-settle')">查看</button>`}`:g.status=='revoked'?'已撤销，不抵扣':g.status=='waived'?'已免罚，不抵扣':'待本期结算单生成时抵扣')}
    </div>

    ${sec('缺货明细 · 逐 SKU')}
    <div style="overflow-x:auto;margin-bottom:14px"><table>
      <thead><tr><th>商品</th><th style="text-align:right">应送</th><th style="text-align:right">实收</th><th style="text-align:right">品质问题</th><th style="text-align:right">少送</th><th style="text-align:right">报缺免罚</th><th>报缺时间<span class="fn-tip" tabindex="0">i<span class="fn-tip-b">截单前报缺的件数才免罚，截单后报缺照罚</span></span></th><th>撤销状态</th><th style="text-align:right">撤销件数</th><th style="text-align:right">计罚件数</th><th style="text-align:right">罚款标准</th><th style="text-align:right">罚款金额</th></tr></thead><tbody>
      ${g.items.map(x=>`<tr>
        <td style="white-space:nowrap"><b>${x.name}</b><div style="font-size:11px;color:var(--ts);margin-top:2px">${x.sku} · ${x.spec}</div></td>
        <td style="text-align:right">${x.should}</td>
        <td style="text-align:right;color:var(--r);font-weight:600">${x.received}</td>
        <td style="text-align:right">${x.quality?x.quality+' '+x.unit:'—'}</td>
        <td style="text-align:right;color:var(--r);font-weight:600">${x.qty} ${x.unit}</td>
        <td style="text-align:right">${x.waived?x.waived+' '+x.unit:'—'}</td>
        <td style="white-space:nowrap">${x.waived&&x.reportedAt?x.reportedAt:'—'}</td>
        <td style="white-space:nowrap">${fnSkuRevokeTag(x)}</td>
        <td style="text-align:right">${x.revoked?x.revoked+' '+x.unit:'—'}</td>
        <td style="text-align:right;font-weight:600">${fnLiable(x)} ${x.unit}</td>
        <td style="text-align:right">${money(g.rate)}</td>
        <td style="text-align:right;white-space:nowrap">${fnLiable(x)?`<span style="color:var(--r);font-weight:700">-${money(+(fnLiable(x)*g.rate).toFixed(2))}</span>`:`<span style="color:var(--tt)">${money(0)}</span>`}</td>
      </tr>`).join('')}
      <tr style="font-weight:700;background:var(--gl)"><td>合计</td><td style="text-align:right">—</td><td style="text-align:right">—</td><td style="text-align:right">${g.items.reduce((a,x)=>a+(+x.quality||0),0)||'—'}</td><td style="text-align:right;color:var(--r)">${g.qty}</td><td style="text-align:right">${g.wq||'—'}</td><td></td><td></td><td style="text-align:right">${g.rq||'—'}</td><td style="text-align:right">${g.lq}</td><td style="text-align:right">—</td><td style="text-align:right;font-size:15px">${fineAmtCell(g)}</td></tr>
      </tbody></table></div>
    ${fineAppealSec(g,sec)}
    ${fineRevokeSec(g,sec)}
    <div class="ib ib-b"><span class="i">ℹ️</span>罚款标准在<b>生成单据时快照</b>，后续平台调整不追溯本单。</div>
  </div>
  <div class="drawer-ft"><button class="btn btn-o" onclick="closeDrawer()">关闭</button>${DB.role=='shop_ops'?(fnAppealing(g)?`<button class="btn btn-p" onclick="fine_reviewAsk('${g.no}')">审核申诉</button>`:fineCanRevoke(g)?`<button class="btn btn-o" style="color:var(--r);border-color:var(--r)" onclick="fine_revokeAsk('receipt','${g.no}')">撤销罚款</button>`:''):`<button class="btn btn-o" onclick="closeDrawer();DB.delivTab='sign';DB.delivView='${g.deliveryNo}';nav('m-delivery')">查看送货单</button>${fnCanAppeal(g)?`<button class="btn btn-p" onclick="fine_appealAsk('${g.no}')">申诉</button>`:''}`}</div>`);
};
// 结算联动：把罚款并入当期结算单扣减项
window.fineSettleSync=function(){
  const pend=fineGroups().filter(g=>g.status=='pending');
  const amt=+(pend.reduce((a,g)=>a+g.amt,0)).toFixed(2);
  DB.bill.fine=amt; DB.bill.fineCnt=pend.length;
  DB.bill.fine=amt; DB.bill.fineCnt=pend.length;
  DB.bill.items=DB.bill.items.filter(it=>it[0]!='缺货罚款');
  if(amt>0)DB.bill.items.push(['缺货罚款',pend.length,-amt]);
  recalcBillNet();
};
fineSettleSync();
})();
