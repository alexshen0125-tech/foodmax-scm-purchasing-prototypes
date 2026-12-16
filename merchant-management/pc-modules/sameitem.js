/* 店铺运营平台 · 同品管理（p-sameitem）
   字段/交互沿用锁价项目原型「同品管理」（待审核关系 / 已确认同品 / 非同品 三个 Tab，按同品组合并展示，规格组审核）。
   2026-12-16「同品沟通」会新增：
   - 数据层保留全量同品，应用层按「商家状态」过滤：已停止合作商家的商品默认不显示，运营可切换筛选查看（营业中商家的下架商品不过滤）
   - 同品关系变动记操作日志（组详情抽屉内查看） */
(function(){
  const CSS=`<style>
.sim table td{vertical-align:middle}
.sim td.sim-g{vertical-align:top;padding-top:16px;background:#fff;border-right:1px solid var(--bd2)}
.sim tr.sim-first td{border-top:2px solid var(--bd)}
.sim tbody tr:first-child td{border-top:0}
.sim tr.sim-self td.sim-b{background:#FAFCF9}
.sim tr.sim-pend td.sim-b{background:var(--goldl)}
.sim tr.sim-pend td.sim-b:first-of-type{box-shadow:inset 3px 0 0 var(--gold)}
.sim .sim-code{color:var(--g);font-weight:600;cursor:pointer}
.sim .sim-code:hover{text-decoration:underline}
.sim .sim-acts{display:flex;gap:14px;align-items:center}
</style>`;
  const SRC={self:'平台',third:'三方',ebuy:'三方'};   /* 同线上 same_source_platform / same_source_supplier */
  const SRC_TAG={self:'t-g',third:'t-b',ebuy:'t-b'};
  DB.simGroups=DB.simGroups||[
    {id:'TP000003',spec:'pending',members:[
      {code:'SPU-1209',name:'富士苹果 6粒装',src:'self',mc:'Foodmax 自营',mcSt:'on',conf:95,rel:'self',skus:[['SKU-1209-01','6粒/盒'],['SKU-1209-02','12粒/箱']]},
      {code:'SPU260729110007',name:'日本富士苹果 6粒装',src:'third',mc:'果园直供',mcSt:'on',conf:98,rel:'confirmed',skus:[['SKU260729110007-01','6粒/盒'],['SKU260729110007-02','12粒/箱']]},
      {code:'SPU260729110009',name:'富士苹果 4粒装',src:'third',mc:'果园直供',mcSt:'on',conf:95,rel:'confirmed',skus:[['SKU260729110009-01','4粒/盒']]},
      {code:'SPU260802120015',name:'红富士 6个/盒',src:'third',mc:'鲜丰蔬果',mcSt:'on',conf:91,rel:'pending',skus:[['SKU260802120015-01','6粒/盒']]}]},
    {id:'TP000004',spec:'pending',members:[
      {code:'SPU-8831',name:'鲜切三文鱼刺身',src:'self',mc:'Foodmax 自营',mcSt:'on',conf:94,rel:'self',skus:[['SKU-8831-01','200g/盒']]},
      {code:'SPU260729150021',name:'挪威三文鱼刺身 200g',src:'third',mc:'北洋海产',mcSt:'on',conf:94,rel:'confirmed',skus:[['SKU260729150021-01','200g/盒']]},
      {code:'SPU260611030044',name:'三文鱼刺身 200克',src:'third',mc:'海港鲜品',mcSt:'off',conf:89,rel:'pending',skus:[['SKU260611030044-01','200g/盒']]}]},
    {id:'TP000005',spec:'done',members:[
      {code:'SPU-5520',name:'有机香蕉 1kg',src:'self',mc:'Foodmax 自营',mcSt:'on',conf:97,rel:'self',skus:[['SKU-5520-01','1kg/袋']]},
      {code:'SPU260923110021',name:'有机香蕉 5根装',src:'third',mc:'热带果园',mcSt:'on',conf:97,rel:'confirmed',skus:[['SKU260923110021-01','1kg/袋']]}]},
    {id:'TP000006',spec:'none',members:[
      {code:'SPU-3307',name:'番茄 5kg/箱',src:'self',mc:'Foodmax 自营',mcSt:'on',conf:96,rel:'self',skus:[['SKU-3307-01','5kg/箱']]},
      {code:'SPU261215009034',name:'牛番茄 5kg/箱',src:'third',mc:'金禾生鲜',mcSt:'on',conf:93,rel:'pending',skus:[['SKU261215009034-01','5kg/箱']]},
      {code:'SPU261216010077',name:'番茄 8kg/箱',src:'ebuy',mc:'EBUY',mcSt:'on',conf:72,rel:'pending',skus:[['SKU261216010077-01','8kg/箱']]},
      {code:'SPU260415002288',name:'大番茄 5公斤',src:'third',mc:'青禾果蔬',mcSt:'off',conf:90,rel:'rejected',skus:[['SKU260415002288-01','5kg/箱']]}]}
  ];
  DB.simLogs=DB.simLogs||[
    {t:'2026-12-15 10:02',u:'李珊',g:'TP000003',a:'确认同品',o:'SPU260729110007、SPU260729110009'},
    {t:'2026-12-15 10:05',u:'李珊',g:'TP000004',a:'确认同品',o:'SPU260729150021'},
    {t:'2026-12-15 10:20',u:'陈广林',g:'TP000006',a:'标记非同品',o:'SPU260415002288'},
    {t:'2026-12-16 09:30',u:'李珊',g:'TP000005',a:'确认规格组',o:'1kg/袋'}];
  const LAST_RUN='2026-12-17 02:10';
  const now=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`};
  const log=(g,a,o)=>DB.simLogs.unshift({t:now(),u:'运营管理员',g,a,o});
  const relTag=r=>r=='pending'?'<span class="tag t-y"><span class="dot"></span>待审核关系</span>':r=='rejected'?'<span class="tag t-gr"><span class="dot"></span>非同品</span>':'<span class="tag t-g"><span class="dot"></span>已确认同品</span>';
  const mcTag=s=>s=='on'?'<span class="tag t-g"><span class="dot"></span>合作中</span>':'<span class="tag t-gr"><span class="dot"></span>已停止合作</span>';
  const srcTag=s=>`<span class="tag ${SRC_TAG[s]}">${SRC[s]}</span>`;
  const grp=id=>DB.simGroups.find(g=>g.id==id);
  const mem=(id,code)=>grp(id).members.find(m=>m.code==code);
  window.simPendingCount=()=>DB.simGroups.reduce((n,g)=>n+g.members.filter(m=>m.rel=='pending'&&m.mcSt=='on').length,0);
  const tabRel={pending:'pending',confirmed:'confirmed',rejected:'rejected'};

  function visible(){
    const f=DB.simF||{},t=DB.simTab||'pending',kw=v=>String(v||'').trim().toLowerCase(),mcSt=f.mcSt===undefined?'on':f.mcSt;
    return DB.simGroups.map(g=>{
      const cand=g.members.filter(m=>m.rel==tabRel[t]&&(!mcSt||m.mcSt==mcSt)&&(!kw(f.mc)||m.mc.toLowerCase().includes(kw(f.mc))));
      if(!cand.length)return null;
      if(kw(f.gid)&&!g.id.toLowerCase().includes(kw(f.gid)))return null;
      if(kw(f.code)&&!g.members.some(m=>m.code.toLowerCase().includes(kw(f.code))))return null;
      if(kw(f.name)&&!g.members.some(m=>m.name.toLowerCase().includes(kw(f.name))))return null;
      return {g,rows:[...g.members.filter(m=>m.rel=='self'),...cand]};
    }).filter(Boolean);
  }
  const count=t=>{const sv=DB.simTab;DB.simTab=t;const v=visible();DB.simTab=sv;return {rows:v.reduce((n,x)=>n+x.rows.length-1,0),groups:v.length}};

  window.sim_sel=function(key,on){const s=new Set(DB.simSel||[]);on?s.add(key):s.delete(key);DB.simSel=[...s];render()};
  window.sim_selAll=function(on){DB.simSel=on?visible().flatMap(x=>x.rows.filter(m=>m.rel=='pending').map(m=>x.g.id+'|'+m.code)):[];render()};
  window.sim_set=function(keys,rel){const label=rel=='confirmed'?'确认同品':'排除';
    const run=()=>{const by={};keys.forEach(k=>{const [g,c]=k.split('|');mem(g,c).rel=rel;(by[g]=by[g]||[]).push(c);if(rel=='confirmed'&&grp(g).spec=='done')grp(g).spec='pending';});Object.entries(by).forEach(([g,cs])=>log(g,label,cs.join('、')));DB.simSel=(DB.simSel||[]).filter(k=>!keys.includes(k));render();toast(`已${label} ${keys.length} 个商品`,'ok')};
    if(rel=='rejected')confirmBox('确定将所选候选标记为非同品？',run);else confirmBox('确定将所选候选确认为同品？',run)};
  window.sim_one=function(g,c,rel){sim_set([g+'|'+c],rel)};
  window.sim_remove=function(g,c){const m=mem(g,c);confirmBox('移出后将不再属于当前同品组，相关规格结果会重新计算。确定移出？',()=>{m.rel='rejected';log(g,'移出同品',c);render();toast('已移出同品','ok')})};
  window.sim_restore=function(g,c){const m=mem(g,c);confirmBox('恢复后将回到待审核关系，仍需人工确认。是否继续？',()=>{m.rel='pending';log(g,'恢复到待审核',c);render();toast('已恢复到待审核关系','ok')})};
  window.sim_run=function(){confirmBox('将对全部商品执行 AI 同品识别，识别结果会进入“待审核关系”。是否继续？',()=>toast('全量 AI 识别已提交，结果将进入待审核关系','ok'))};
  window.sim_export=function(){toast('已导出当前筛选下的已确认同品明细','ok')};

  window.sim_detail=function(id){const g=grp(id),logs=DB.simLogs.filter(l=>l.g==id);
    const specs={};g.members.filter(m=>m.rel=='self'||m.rel=='confirmed').forEach(m=>m.skus.forEach(([sku,sp])=>(specs[sp]=specs[sp]||[]).push({sku,m})));
    const specHtml=Object.keys(specs).length?Object.entries(specs).map(([sp,list])=>`<h4 style="font-size:13.5px;margin:14px 0 8px">${sp}</h4><table class="subtbl"><thead><tr><th>SKU编码</th><th>商品名称</th><th>来源</th><th>商家名称</th></tr></thead><tbody>${list.map(x=>`<tr><td class="mono">${x.sku}</td><td>${x.m.name}</td><td>${srcTag(x.m.src)}</td><td>${x.m.mc}</td></tr>`).join('')}</tbody></table>`).join(''):'<div style="color:var(--tt);font-size:13px">暂无已确认成员</div>';
    const specSt=g.spec=='pending'?'<span class="tag t-y"><span class="dot"></span>待处理</span>':g.spec=='done'?'<span class="tag t-g"><span class="dot"></span>已完成</span>':'<span class="tag t-gr"><span class="dot"></span>无需处理</span>';
    drawer(`<div class="drawer-hd"><div><h3>同品组 ${g.id}</h3><div style="font-size:12.5px;color:var(--ts);margin-top:2px">${g.members.find(m=>m.rel=='self').name}</div></div><span class="x" onclick="closeDrawer()">×</span></div>
    <div class="drawer-bd">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px"><h4 style="font-size:14px;margin:0">规格组</h4>${specSt}${g.spec=='pending'?`<button class="btn btn-p btn-sm" style="margin-left:auto" onclick="sim_specOk('${g.id}')">确认规格组</button>`:''}</div>
      <div style="font-size:12.5px;color:var(--ts);margin-bottom:4px">按规格归组组内自营及已确认同品的全部 SKU，相同规格合并为一组。</div>
      ${specHtml}
      <h4 style="font-size:14px;margin:22px 0 12px">操作记录</h4>
      <table class="subtbl"><thead><tr><th>时间</th><th>操作人</th><th>操作</th><th>对象</th></tr></thead><tbody>
        ${logs.map(l=>`<tr><td>${l.t}</td><td>${l.u}</td><td>${l.a}</td><td class="mono">${l.o}</td></tr>`).join('')||'<tr><td colspan="4" style="color:var(--tt)">暂无操作记录</td></tr>'}
      </tbody></table>
    </div>`)};
  window.sim_specOk=function(id){confirmBox(`确认同品组 ${id} 的规格分组？`,()=>{grp(id).spec='done';log(id,'确认规格组','—');sim_detail(id);render();toast('已确认规格组','ok')})};

  window.sim_selGroup=function(gid,on){const keys=DB.simGroups.find(g=>g.id==gid).members.filter(m=>m.rel=='pending').map(m=>gid+'|'+m.code);const s2=new Set(DB.simSel||[]);keys.forEach(k=>on?s2.add(k):s2.delete(k));DB.simSel=[...s2];render()};
  const RUNS=[
    {b:'LPR20261217001',tr:'定时',t:'2026-12-16 18:10:00',sc:'全部商品',v:'—',p:5,sk:12,st:'成功'},
    {b:'LPR20261216001',tr:'定时',t:'2026-12-15 18:10:00',sc:'全部商品',v:'—',p:3,sk:9,st:'成功'},
    {b:'LPR20261215002',tr:'手动',t:'2026-12-15 06:32:11',sc:'全部商品',v:'—',p:0,sk:0,st:'已放弃'}];
  let runsPage;
  const samePage=()=>{
    DB.simTab=DB.simTab||'pending';DB.simF=DB.simF||{};const f=DB.simF,t=DB.simTab,mcSt=f.mcSt===undefined?'on':f.mcSt;
    if(t=='runs')return CSS+runsPage(f,mcSt);
    const v=visible(),sel=new Set(DB.simSel||[]),pendKeys=v.flatMap(x=>x.rows.filter(m=>m.rel=='pending').map(m=>x.g.id+'|'+m.code));
    const allOn=pendKeys.length&&pendKeys.every(k=>sel.has(k)),selN=pendKeys.filter(k=>sel.has(k)).length;
    const head=`<tr>${t=='pending'?`<th style="width:44px">选择</th>`:''}<th>同品组编号</th><th>商品编码</th><th>商品名称</th><th>来源</th><th>商家名称</th><th>商家状态</th><th style="text-align:right">AI置信度</th><th>同品关系</th><th>操作</th>${t=='confirmed'?'<th>规格操作</th>':''}</tr>`;
    const cols=t=='pending'?10:t=='confirmed'?11:10;
    const body=v.map(({g,rows})=>rows.map((m,i)=>{
      const key=g.id+'|'+m.code,self=m.rel=='self';
      const ck=t=='pending'?`<td class="sim-b">${m.rel=='pending'?`<input type="checkbox" ${sel.has(key)?'checked':''} onchange="sim_sel('${key}',this.checked)">`:'<input type="checkbox" disabled>'}</td>`:'';
      const gc=i==0?`<td class="sim-g" rowspan="${rows.length}"><span class="sim-code mono" onclick="sim_detail('${g.id}')">${g.id}</span>${t=='pending'?`<div style="margin-top:8px"><label style="font-size:12px;color:var(--ts)"><input type="checkbox" ${(()=>{const ks=g.members.filter(x=>x.rel=='pending').map(x=>g.id+'|'+x.code);return ks.length&&ks.every(k=>sel.has(k))?'checked':''})()} onchange="sim_selGroup('${g.id}',this.checked)"> 选择本组</label></div>`:''}</td>`:'';
      const op=self?(t=='confirmed'?`<button class="btn btn-link btn-sm" style="color:var(--r)" onclick="sim_remove('${g.id}','${m.code}')">移出同品组</button>`:'<span style="color:var(--tt)">—</span>')
        :m.rel=='pending'?`<button class="btn btn-link btn-sm" onclick="sim_one('${g.id}','${m.code}','confirmed')">确认同品</button><button class="btn btn-link btn-sm" style="color:var(--ts)" onclick="sim_one('${g.id}','${m.code}','rejected')">排除</button>`
        :m.rel=='confirmed'?`<button class="btn btn-link btn-sm" style="color:var(--r)" onclick="sim_remove('${g.id}','${m.code}')">移出同品组</button>`
        :`<button class="btn btn-link btn-sm" onclick="sim_restore('${g.id}','${m.code}')">恢复待审核</button>`;
      const spec=t=='confirmed'&&i==0?`<td class="sim-g" rowspan="${rows.length}" style="border-left:1px solid var(--bd2);border-right:0">${g.spec=='pending'?`<div style="margin-bottom:8px"><span class="tag t-y"><span class="dot"></span>待处理</span></div><button class="btn btn-p btn-sm" onclick="sim_detail('${g.id}')">审核规格组</button>`:`<div style="margin-bottom:8px">${g.spec=='done'?'<span class="tag t-g"><span class="dot"></span>已完成</span>':'<span class="tag t-gr"><span class="dot"></span>无需处理</span>'}</div><button class="btn btn-o btn-sm" onclick="sim_detail('${g.id}')">查看规格组</button>`}</td>`:'';
      return `<tr class="${i==0?'sim-first':''} ${self?'sim-self':''} ${m.rel=='pending'?'sim-pend':''}">${ck}${gc}<td class="sim-b mono">${m.code}</td><td class="sim-b"><b style="font-weight:600">${m.name}</b></td><td class="sim-b">${srcTag(m.src)}</td><td class="sim-b">${m.mc}</td><td class="sim-b">${mcTag(m.mcSt)}</td><td class="sim-b" style="text-align:right;color:var(--tt)" title="接口暂未提供">—</td><td class="sim-b">${self?relTag('confirmed'):relTag(m.rel)}</td><td class="sim-b" style="white-space:nowrap"><div class="sim-acts">${op}</div></td>${spec}</tr>`}).join('')).join('');
    const c={pending:count('pending'),confirmed:count('confirmed'),rejected:count('rejected')};
    const inp=(k,ph,w)=>`<input id="simf-${k}" value="${f[k]||''}" placeholder="${ph}" style="min-width:${w}px" onkeydown="if(event.key=='Enter')sim_query()">`;
    const toolbar=t=='pending'?`<label style="font-size:12.5px;color:var(--ts);margin-right:auto"><input type="checkbox" ${allOn?'checked':''} ${pendKeys.length?'':'disabled'} onchange="sim_selAll(this.checked)"> 选择当前页</label><span style="font-size:12.5px;color:var(--ts)">已选 <b>${selN}</b> 条关系</span><button class="btn btn-o btn-sm" ${selN?'':'disabled'} onclick="sim_set(${JSON.stringify(pendKeys.filter(k=>sel.has(k))).replace(/"/g,'&quot;')},'rejected')">批量排除</button><button class="btn btn-p btn-sm" ${selN?'':'disabled'} onclick="sim_set(${JSON.stringify(pendKeys.filter(k=>sel.has(k))).replace(/"/g,'&quot;')},'confirmed')">批量确认同品</button>`:t=='confirmed'?'<button class="btn btn-o btn-sm" onclick="sim_export()">导出全部已同品</button>':'';
    return CSS+`<div class="sim"><div class="card" style="margin-bottom:14px"><div class="card-bd">
      <div style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap">
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">同品组编号</div>${inp('gid','如 TP000003',140)}</div>
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">商品编码</div>${inp('code','请输入',160)}</div>
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">商品名称</div>${inp('name','请输入',180)}</div>
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">商家名称</div>${inp('mc','请输入',150)}</div>
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">商家状态</div><select id="simf-mcSt" style="min-width:120px"><option value="on" ${mcSt=='on'?'selected':''}>合作中</option><option value="off" ${mcSt=='off'?'selected':''}>已停止合作</option><option value="" ${mcSt==''?'selected':''}>全部</option></select></div>
        <button class="btn btn-p btn-sm" onclick="sim_query()">查询</button>
        <button class="btn btn-o btn-sm" onclick="DB.simF={};DB.simSel=[];render()">重置</button>
      </div></div></div>
    <div class="card"><div class="card-hd" style="padding-bottom:0"><div class="tabs" style="margin:0;border:none">
      ${[['pending','待审核关系'],['confirmed','已确认同品'],['rejected','非同品'],['runs','识别记录']].map(([k,n])=>`<div class="tab ${t==k?'active':''}" onclick="DB.simTab='${k}';DB.simSel=[];render()">${n}</div>`).join('')}
    </div><div style="margin-left:auto;display:flex;align-items:center;gap:12px"><button class="btn btn-p btn-sm" onclick="sim_run()">全量 AI 识别</button></div></div>
    ${toolbar?`<div style="display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:12px 18px;border-bottom:1px solid var(--bd2)">${toolbar}</div>`:''}
    <div class="card-bd flush"><div style="overflow-x:auto"><table style="white-space:nowrap"><thead>${head}</thead>
      <tbody>${body||`<tr><td colspan="${cols}"><div class="empty"><div class="e-ic">📭</div><div class="e-t">暂无同品组</div></div></td></tr>`}</tbody></table></div>
      <div style="padding:12px 18px;font-size:12.5px;color:var(--ts);border-top:1px solid var(--bd2)">共 <b>${v.length}</b> 个同品组 / <b>${v.reduce((n,x)=>n+x.rows.length-1,0)}</b> 条关系</div></div></div></div>`;
  };
  runsPage=(f,mcSt)=>{const tabs=[['pending','待审核关系'],['confirmed','已确认同品'],['rejected','非同品'],['runs','识别记录']].map(([k,n])=>`<div class="tab ${DB.simTab==k?'active':''}" onclick="DB.simTab='${k}';DB.simSel=[];render()">${n}</div>`).join('');
    return `<div class="sim"><div class="card"><div class="card-hd" style="padding-bottom:0"><div class="tabs" style="margin:0;border:none">${tabs}</div><div style="margin-left:auto"><button class="btn btn-p btn-sm" onclick="sim_run()">全量 AI 识别</button></div></div>
    <div class="card-bd flush"><div style="overflow-x:auto"><table style="white-space:nowrap"><thead><tr><th>识别批次</th><th>触发方式</th><th>识别时间</th><th>识别范围</th><th>算法版本</th><th style="text-align:right">待确认</th><th style="text-align:right">跳过已确认</th><th>运行状态</th></tr></thead><tbody>
    ${RUNS.map(x=>`<tr><td class="mono">${x.b}</td><td>${x.tr}</td><td>${x.t}</td><td>${x.sc}</td><td>${x.v}</td><td style="text-align:right">${x.p}</td><td style="text-align:right">${x.sk}</td><td>${x.st=='成功'?'<span class="tag t-g"><span class="dot"></span>成功</span>':'<span class="tag t-gr"><span class="dot"></span>已放弃</span>'}</td></tr>`).join('')}
    </tbody></table></div></div></div></div>`};
  /* 一个菜单两个 Tab：虚拟品管理（第一个、默认）/ 同品管理（虚拟品页由 pc-modules/virtual.js 定义为 PAGES['p-virtual']） */
  PAGES['p-sameitem']=()=>{
    DB.simTop=DB.simTop||'virtual';const n1=simPendingCount(),n2=typeof vpPendingCount=='function'?vpPendingCount():0;
    const badge=n=>n?`<span style="display:inline-block;margin-left:6px;min-width:18px;padding:0 6px;border-radius:9px;background:var(--goldl);color:var(--gold);font-size:11.5px;line-height:18px;text-align:center">${n}</span>`:'';
    const top=`<div class="tabs" style="margin-bottom:14px">${[['virtual','虚拟品管理',n2],['same','同品管理',n1]].map(([k,nm,n])=>`<div class="tab ${DB.simTop==k?'active':''}" onclick="DB.simTop='${k}';render()">${nm}${n?`<span onclick="event.stopPropagation();DB.simTop='${k}';${k=='virtual'?"DB.vpF={st:'new'};":''}render()">${badge(n)}</span>`:''}</div>`).join('')}</div>`;
    return top+(DB.simTop=='same'||!PAGES['p-virtual']?samePage():PAGES['p-virtual']());
  };
  window.sim_query=function(){const g=k=>(document.getElementById('simf-'+k)||{}).value;DB.simF={gid:(g('gid')||'').trim(),code:(g('code')||'').trim(),name:(g('name')||'').trim(),mc:(g('mc')||'').trim(),mcSt:g('mcSt')};DB.simSel=[];render()};
})();
