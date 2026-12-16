/* 店铺运营平台 · 同品管理菜单下「虚拟品管理」Tab（PAGES['p-virtual']，由 sameitem.js 的 p-sameitem 页内切换渲染）
   依据 2026-12-16「同品沟通」会：虚拟品与同品同层级维护；虚拟SPU下按主品规格建虚拟SKU，每个虚拟SKU绑定运营确认过的实物SKU。
   - 列表：虚拟SPU → 规格 → 实物SKU 分组展示；上架状态取每个实物SKU自身状态
   - 同品增量识别出的新成员以「待绑定」出现在对应规格下，运营绑定或忽略；已绑定可解绑；绑定/解绑二次确认
   - 新增虚拟品：模糊搜索主品（不限自营）→ 按主品规格带出同品默认全选 → 剔除错误项 → 二次确认创建；已有虚拟品的主品不可再选
   - 预售实物由锁价查询接口过滤，本页不展示预售标识 */
(function(){
  const CSS=`<style>
.vpm table td{vertical-align:middle}
.vpm td.vg{vertical-align:top;padding-top:16px;background:#fff;border-right:1px solid var(--bd2)}
.vpm tr.vfirst td{border-top:2px solid var(--bd)}
.vpm tbody tr:first-child td{border-top:0}
.vpm tr.vsku:not(.vfirst) td.vb,.vpm tr.vsku:not(.vfirst) td.vs{border-top:1px dashed var(--bd)}
.vpm tr.vnew td.vb{background:var(--goldl)}
.vpm tr.vnew td.vb:first-of-type{box-shadow:inset 3px 0 0 var(--gold)}
.vpm tr.vmute td.vb{color:var(--tt)}
.vpm .vcode{color:var(--g);font-weight:600;cursor:pointer}
.vpm .vcode:hover{text-decoration:underline}
.vps{position:relative}
.vps-list{position:absolute;left:0;right:0;top:40px;z-index:5;background:#fff;border:1px solid var(--bd);border-radius:8px;box-shadow:0 10px 26px rgba(16,24,40,.12);max-height:300px;overflow:auto}
.vps-list:empty{display:none}
.vps-it{display:grid;grid-template-columns:150px 1fr 64px 130px 150px;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--bd2);font-size:13px;cursor:pointer}
.vps-it:hover{background:#F1F8F1}
.vps-it.dis{cursor:not-allowed;color:var(--tt)}
.vps-it.dis:hover{background:#fff}
.vps-it em{font-style:normal;font-size:12px;color:var(--gold)}
.vps-empty{padding:14px;color:var(--tt);font-size:13px}
.vpc tr.rm td{color:var(--tt);text-decoration:line-through}
.vpm th:last-child,.vpm td.vb:last-child{position:sticky;right:0;z-index:1;box-shadow:-6px 0 8px -6px rgba(16,24,40,.12)}
.vpm th:last-child{background:inherit}
.vpm td.vb:last-child{background:#fff}
.vpm tr.vnew td.vb:last-child{background:var(--goldl)}
</style>`;

  const SRC={self:'平台',third:'三方',ebuy:'三方'};   /* 同线上同品页来源口径 */
  const MTAG='<span style="display:inline-block;margin-left:6px;padding:0 6px;border-radius:4px;font-size:11.5px;line-height:18px;background:#EAF1FE;color:var(--b)">主品</span>';
  DB.vps=DB.vps||[
    {id:'VSPU261216001',name:'番茄',masterSpu:'SPU260918000312',masterName:'番茄',category:'蔬菜/茄果类',lockOrder:'LP2612160003',createdBy:'李珊',createdAt:'2026-12-16 16:20',skus:[
      {id:'VSKU261216001-01',spec:'5kg/箱',masterSku:'SKU260918000312-01',binds:[
        {sku:'SKU260918000312-01',name:'番茄 5kg/箱',src:'self',mc:'Foodmax 自营',shelf:'on',st:'bound',master:1},
        {sku:'SKU261215009034-01',name:'牛番茄 5kg/箱',src:'third',mc:'金禾生鲜',shelf:'on',st:'new'},
        {sku:'SKU261002004415-01',name:'新鲜大番茄 5kg',src:'third',mc:'鲜丰蔬果',shelf:'on',st:'bound'},
        {sku:'SKU261105007721-02',name:'番茄 5公斤装',src:'third',mc:'绿源农产',shelf:'off',st:'bound'}]},
      {id:'VSKU261216001-02',spec:'8kg/箱',masterSku:'SKU260918000312-02',binds:[
        {sku:'SKU260918000312-02',name:'番茄 8kg/箱',src:'self',mc:'Foodmax 自营',shelf:'off',st:'bound',master:1},
        {sku:'SKU261002004415-02',name:'新鲜大番茄 8kg',src:'third',mc:'鲜丰蔬果',shelf:'on',st:'bound'}]}]},
    {id:'VSPU261216002',name:'可口可乐 1.5L',masterSpu:'SPU260801000158',masterName:'可口可乐 1.5L',category:'饮料/碳酸饮料',lockOrder:'LP2612160005',createdBy:'李珊',createdAt:'2026-12-16 17:05',skus:[
      {id:'VSKU261216002-01',spec:'1.5L/瓶',masterSku:'SKU260801000158-01',binds:[
        {sku:'SKU260801000158-01',name:'可口可乐 1.5L',src:'self',mc:'Foodmax 自营',shelf:'on',st:'bound',master:1},
        {sku:'SKU260920003310-01',name:'Coca-Cola 1.5L 单瓶',src:'third',mc:'优选饮品',shelf:'on',st:'bound'}]},
      {id:'VSKU261216002-02',spec:'12瓶/箱',masterSku:'SKU260801000158-02',binds:[
        {sku:'SKU260801000158-02',name:'可口可乐 1.5L×12',src:'self',mc:'Foodmax 自营',shelf:'on',st:'bound',master:1},
        {sku:'SKU261216010077-01',name:'可乐 1.5L 12支装',src:'ebuy',mc:'EBUY',shelf:'on',st:'new'},
        {sku:'SKU260920003310-02',name:'Coca-Cola 1.5L 整箱12瓶',src:'third',mc:'优选饮品',shelf:'on',st:'bound'}]}]},
    {id:'VSPU261216003',name:'椰树椰汁 245ml',masterSpu:'SPU260924090075',masterName:'椰树椰汁盒装 245ml',category:'饮料/非碳酸类',lockOrder:'LP2612160008',createdBy:'陈广林',createdAt:'2026-12-16 18:32',skus:[
      {id:'VSKU261216003-01',spec:'24盒/箱',masterSku:'SKU260924090075-02',binds:[
        {sku:'SKU260924090075-02',name:'椰树椰汁 245ml×24',src:'self',mc:'Foodmax 自营',shelf:'off',st:'bound',master:1},
        {sku:'SKU261010005521-01',name:'椰树牌椰汁 245ml 整箱',src:'third',mc:'南洋食品',shelf:'on',st:'bound'},
        {sku:'SKU261030006612-01',name:'椰汁 245ml×24 盒',src:'third',mc:'华记贸易',shelf:'on',st:'ignored'}]}]}
  ];
  DB.vpLogs=DB.vpLogs||[
    {t:'2026-12-16 16:20',u:'李珊',spu:'VSPU261216001',a:'锁价创建',sp:'—',sku:'—'},
    {t:'2026-12-16 17:05',u:'李珊',spu:'VSPU261216002',a:'锁价创建',sp:'—',sku:'—'},
    {t:'2026-12-16 18:32',u:'陈广林',spu:'VSPU261216003',a:'锁价创建',sp:'—',sku:'—'},
    {t:'2026-12-17 09:12',u:'陈广林',spu:'VSPU261216003',a:'忽略',sp:'24盒/箱',sku:'SKU261030006612-01'}];
  /* 主品候选池（不限自营） */
  const POOL=[
    {spu:'SPU260715000201',name:'富士苹果',src:'self',mc:'Foodmax 自营',category:'水果/苹果',specs:[
      {sku:'SKU260715000201-01',spec:'6粒/盒',shelf:'on',same:[
        {sku:'SKU260729110007-01',name:'日本富士苹果 6粒装',src:'third',mc:'果园直供',shelf:'on'},
        {sku:'SKU260802120015-01',name:'红富士 6个/盒',src:'third',mc:'鲜丰蔬果',shelf:'on'},
        {sku:'SKU260729110009-01',name:'富士苹果 4粒装',src:'third',mc:'果园直供',shelf:'on'}]},
      {sku:'SKU260715000201-02',spec:'12粒/箱',shelf:'on',same:[
        {sku:'SKU260729110007-02',name:'日本富士苹果 12粒箱',src:'third',mc:'果园直供',shelf:'off'},
        {sku:'SKU261101050021-01',name:'Fuji Apple 12pcs',src:'ebuy',mc:'EBUY',shelf:'on'}]}]},
    {spu:'SPU260923110021',name:'有机香蕉',src:'third',mc:'热带果园',category:'水果/香蕉',specs:[
      {sku:'SKU260923110021-01',spec:'1kg/袋',shelf:'on',same:[
        {sku:'SKU260710000088-01',name:'有机香蕉 1kg/袋',src:'self',mc:'Foodmax 自营',shelf:'on'}]},
      {sku:'SKU260923110021-02',spec:'13kg/箱',shelf:'off',same:[]}]},
    {spu:'SPU260729150021',name:'挪威三文鱼刺身 200g',src:'third',mc:'北洋海产',category:'海鲜水产/三文鱼',specs:[
      {sku:'SKU260729150021-01',spec:'200g/盒',shelf:'on',same:[
        {sku:'SKU260801088031-01',name:'鲜切三文鱼刺身 200g',src:'self',mc:'Foodmax 自营',shelf:'on'}]}]},
    {spu:'SPU260918000312',name:'番茄',src:'self',mc:'Foodmax 自营',category:'蔬菜/茄果类',specs:[]},
    {spu:'SPU260801000158',name:'可口可乐 1.5L',src:'self',mc:'Foodmax 自营',category:'饮料/碳酸饮料',specs:[]}
  ];
  const now=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`};
  const log=(spu,a,sp,sku)=>DB.vpLogs.unshift({t:now(),u:'运营管理员',spu:spu.id,a,sp:sp||'—',sku:sku||'—'});
  const shelfTag=s=>s=='on'?'<span class="tag t-g"><span class="dot"></span>已上架</span>':'<span class="tag t-gr"><span class="dot"></span>未上架</span>';
  const stTag=s=>s=='new'?'<span class="tag t-y"><span class="dot"></span>待绑定</span>':s=='ignored'?'<span class="tag t-gr"><span class="dot"></span>已忽略</span>':s=='unbound'?'<span class="tag t-gr"><span class="dot"></span>已解绑</span>':'<span class="tag t-g"><span class="dot"></span>已绑定</span>';
  const find=(a,b,c)=>{const spu=DB.vps.find(x=>x.id==a),sku=spu&&spu.skus.find(x=>x.id==b),bd=sku&&sku.binds.find(x=>x.sku==c);return {spu,sku,bd}};
  window.vpPendingCount=()=>DB.vps.reduce((t,s)=>t+s.skus.reduce((x,k)=>x+k.binds.filter(b=>b.st=='new').length,0),0);

  window.vp_bind=function(a,b,c){const {spu,sku,bd}=find(a,b,c);confirmBox(`绑定后 <b>${bd.name}</b>（${bd.mc}）将为「${spu.name} ${sku.spec}」供货，按该虚拟品的锁价价格售卖。确认绑定？`,()=>{bd.st='bound';log(spu,'绑定实物',sku.spec,bd.sku);render();toast('已绑定','ok')})};
  window.vp_unbind=function(a,b,c){const {spu,sku,bd}=find(a,b,c);confirmBox(`解绑后 <b>${bd.name}</b>（${bd.mc}）不再为「${spu.name} ${sku.spec}」供货，锁价价格不再作用于该商品。确认解绑？`,()=>{bd.st='unbound';log(spu,'解绑实物',sku.spec,bd.sku);render();toast('已解绑','ok')})};
  window.vp_ignore=function(a,b,c){const {spu,sku,bd}=find(a,b,c);bd.st='ignored';log(spu,'忽略',sku.spec,bd.sku);render();toast('已忽略，该商品不再提醒','info')};

  window.vp_detail=function(id){const s=DB.vps.find(x=>x.id==id);if(!s)return;
    const kv=(k,v)=>`<div><div style="font-size:12px;color:var(--ts);margin-bottom:4px">${k}</div><div style="font-size:13.5px">${v||'—'}</div></div>`;
    const logs=DB.vpLogs.filter(l=>l.spu==id);
    drawer(`<div class="drawer-hd"><div><h3>${s.name}</h3><div style="font-size:12.5px;color:var(--ts);margin-top:2px">${s.id}</div></div><span class="x" onclick="closeDrawer()">×</span></div>
    <div class="drawer-bd">
      <h4 style="font-size:14px;margin-bottom:12px">基础信息</h4>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px 18px;margin-bottom:22px">
        ${kv('类目',s.category)}
        ${kv('主品SPU编码',`<span class="mono">${s.masterSpu}</span>`)}${kv('主品名称',s.masterName)}${kv('来源锁价单',s.lockOrder=='—'?'—':`<span class="mono">${s.lockOrder}</span>`)}
        ${kv('创建人',s.createdBy)}${kv('创建时间',s.createdAt)}
      </div>
      <h4 style="font-size:14px;margin-bottom:12px">虚拟SKU</h4>
      <table class="subtbl" style="margin-bottom:22px"><thead><tr><th>虚拟SKU编码</th><th>规格</th><th>主品SKU编码</th><th style="text-align:right">已绑定实物数</th><th style="text-align:right">待绑定数</th></tr></thead><tbody>
        ${s.skus.map(k=>`<tr><td class="mono">${k.id}</td><td>${k.spec}</td><td class="mono">${k.masterSku}</td><td style="text-align:right">${k.binds.filter(b=>b.st=='bound').length}</td><td style="text-align:right">${k.binds.filter(b=>b.st=='new').length}</td></tr>`).join('')}
      </tbody></table>
      <h4 style="font-size:14px;margin-bottom:12px">操作记录</h4>
      <table class="subtbl"><thead><tr><th>时间</th><th>操作人</th><th>操作</th><th>规格</th><th>实物SKU编码</th></tr></thead><tbody>
        ${logs.map(l=>`<tr><td>${l.t}</td><td>${l.u}</td><td>${l.a}</td><td>${l.sp}</td><td class="mono">${l.sku}</td></tr>`).join('')||'<tr><td colspan="5" style="color:var(--tt)">暂无操作记录</td></tr>'}
      </tbody></table>
    </div>`)};

  /* ---------- 新增虚拟品 ---------- */
  const existFor=spu=>DB.vps.find(x=>x.masterSpu==spu);
  window.vp_searchList=function(q){q=String(q||'').trim().toLowerCase();
    const list=POOL.filter(m=>!q||m.spu.toLowerCase().includes(q)||m.name.toLowerCase().includes(q)||m.mc.toLowerCase().includes(q));
    if(!list.length)return '<div class="vps-empty">没有匹配的商品</div>';
    return list.map(m=>{const ex=existFor(m.spu);return `<div class="vps-it ${ex?'dis':''}" ${ex?'':`onclick="vp_pick('${m.spu}')"`}><span class="mono">${m.spu}</span><b style="font-weight:600">${m.name}</b><span>${SRC[m.src]}</span><span>${m.mc}</span><em>${ex?'已有虚拟品 '+ex.id:''}</em></div>`}).join('')};
  window.vp_searchInput=function(el){const box=document.getElementById('vps-list');if(box)box.innerHTML=vp_searchList(el.value)};
  window.vp_create=function(){DB.vpNew={spu:'',name:'',rm:[],q:''};vp_createDraw();setTimeout(()=>{const i=document.getElementById('vps-in');if(i)i.focus()},50)};
  window.vp_pick=function(spu){const m=POOL.find(x=>x.spu==spu);DB.vpNew={spu,name:m.name,rm:[],q:`${m.spu} ${m.name}`};vp_createDraw()};
  window.vp_rm=function(sku,on){const n=DB.vpNew;n.rm=on?[...n.rm,sku]:n.rm.filter(x=>x!=sku);vp_createDraw()};
  window.vp_createDraw=function(){const n=DB.vpNew,m=POOL.find(x=>x.spu==n.spu),rm=new Set(n.rm);
    let body='';
    if(m)body=`<div class="fg2" style="margin-top:16px"><div class="fr"><div class="fl"><b>*</b>虚拟商品名称</div><input value="${n.name}" oninput="DB.vpNew.name=this.value"></div><div class="fr"><div class="fl">类目</div><div style="line-height:36px">${m.category}</div></div></div>`+
      m.specs.map(sp=>{const rows=[{sku:sp.sku,name:`${m.name} ${sp.spec}`,src:m.src,mc:m.mc,shelf:sp.shelf,master:1},...sp.same];
        return `<h4 style="font-size:14px;margin:18px 0 10px">${sp.spec}</h4><table class="subtbl vpc"><thead><tr><th>实物SKU编码</th><th>实物商品名称</th><th>上架状态</th><th>来源</th><th>商家名称</th><th>操作</th></tr></thead><tbody>
        ${rows.map(r=>{const off=rm.has(r.sku);return `<tr class="${off?'rm':''}"><td class="mono">${r.sku}</td><td>${r.name}${r.master?MTAG:''}</td><td>${shelfTag(r.shelf)}</td><td>${SRC[r.src]}</td><td>${r.mc}</td><td>${r.master?'—':off?`<button class="btn btn-link btn-sm" onclick="vp_rm('${r.sku}',0)">恢复</button>`:`<button class="btn btn-link btn-sm" style="color:var(--r)" onclick="vp_rm('${r.sku}',1)">剔除</button>`}</td></tr>`}).join('')}</tbody></table>`}).join('');
    drawer(`<div class="drawer-hd"><div><h3>新增虚拟品</h3></div><span class="x" onclick="closeDrawer()">×</span></div>
    <div class="drawer-bd">
      <div class="fr"><div class="fl"><b>*</b>主品</div><div class="vps"><input id="vps-in" value="${n.q}" placeholder="输入主品 SPU 编码、商品名称或商家名称搜索" autocomplete="off" oninput="vp_searchInput(this)" onfocus="vp_searchInput(this)" style="width:100%"><div class="vps-list" id="vps-list"></div></div></div>
      ${body}
    </div>
    <div class="drawer-ft" style="display:flex;justify-content:flex-end;gap:10px;padding:14px 22px;border-top:1px solid var(--bd2)"><button class="btn btn-o" onclick="closeDrawer()">取消</button><button class="btn btn-p" ${m?'':'disabled'} onclick="vp_submit()">确认创建</button></div>`);
    setTimeout(()=>{document.addEventListener('click',vp_outside,{once:true})},0)};
  window.vp_outside=function(e){const box=document.getElementById('vps-list');if(!box)return;if(e.target.closest&&e.target.closest('.vps')){document.addEventListener('click',vp_outside,{once:true});return}box.innerHTML=''};
  window.vp_submit=function(){const n=DB.vpNew,m=POOL.find(x=>x.spu==n.spu);if(!m)return;if(!String(n.name).trim()){toast('请填写虚拟商品名称','err');return}
    const cnt=m.specs.reduce((t,sp)=>t+1+sp.same.filter(r=>!n.rm.includes(r.sku)).length,0),ign=n.rm.length;
    confirmBox(`将基于主品 <b>${m.name}</b>（${m.mc}）创建虚拟品「${n.name}」，共 <b>${m.specs.length}</b> 个规格，绑定 <b>${cnt}</b> 个、忽略 <b>${ign}</b> 个实物 SKU。确认创建？`,()=>{
      const id='VSPU261217'+String(DB.vps.length+1).padStart(3,'0');
      const spu={id,name:n.name.trim(),masterSpu:m.spu,masterName:m.name,category:m.category,lockOrder:'—',createdBy:'运营管理员',createdAt:now(),
        skus:m.specs.map((sp,i)=>({id:id.replace('VSPU','VSKU')+'-'+String(i+1).padStart(2,'0'),spec:sp.spec,masterSku:sp.sku,
          binds:[{sku:sp.sku,name:`${m.name} ${sp.spec}`,src:m.src,mc:m.mc,shelf:sp.shelf,st:'bound',master:1},...sp.same.map(r=>({...r,st:n.rm.includes(r.sku)?'ignored':'bound'}))]}))};
      DB.vps.unshift(spu);log(spu,'手动创建');closeDrawer();render();toast('已创建虚拟品 '+id,'ok')})};

  /* ---------- 列表页 ---------- */
  PAGES['p-virtual']=()=>{
    DB.vpF=DB.vpF||{};const f=DB.vpF,kw=v=>String(v||'').trim().toLowerCase();
    const list=DB.vps.filter(s=>{
      if(kw(f.spu)&&!s.id.toLowerCase().includes(kw(f.spu)))return false;
      if(kw(f.name)&&!s.name.toLowerCase().includes(kw(f.name))&&!s.skus.some(k=>k.binds.some(b=>b.name.toLowerCase().includes(kw(f.name)))))return false;
      if(kw(f.mc)&&!s.skus.some(k=>k.binds.some(b=>b.mc.toLowerCase().includes(kw(f.mc)))))return false;
      if(f.st&&!s.skus.some(k=>k.binds.some(b=>b.st==f.st)))return false;
      if(f.shelf&&!s.skus.some(k=>k.binds.some(b=>b.shelf==f.shelf)))return false;
      return true});
    const rank=b=>b.master?0:b.st=='new'?1:b.st=='bound'?2:3;
    const rowOk=b=>(!f.st||b.st==f.st)&&(!f.shelf||b.shelf==f.shelf),stF=f.st||f.shelf;
    const view=list.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).map(s=>({...s,skus:s.skus.map(k=>{if(!stF)return k;const hit=k.binds.filter(rowOk);return hit.length?{...k,binds:k.binds.filter(b=>b.master||rowOk(b))}:null}).filter(Boolean)})).filter(s=>s.skus.length);
    const rows=view.map(s=>{const total=s.skus.reduce((t,k)=>t+k.binds.length,0);let first=true;
      return s.skus.map(k=>[...k.binds].sort((x,y)=>rank(x)-rank(y)).map((b,i)=>{
        const cls=[first?'vfirst':'',i==0?'vsku':'',b.st=='new'?'vnew':'',(b.st=='ignored'||b.st=='unbound')?'vmute':''].join(' ');
        const g=first?`<td class="vg" rowspan="${total}"><span class="vcode mono" onclick="vp_detail('${s.id}')">${s.id}</span></td><td class="vg" rowspan="${total}"><b style="font-weight:600">${s.name}</b></td>`:'';
        const sk=i==0?`<td class="vg vs" rowspan="${k.binds.length}">${k.spec}</td>`:'';first=false;
        const args=`'${s.id}','${k.id}','${b.sku}'`;
        const op=b.st=='new'?`<button class="btn btn-link btn-sm" onclick="vp_bind(${args})">绑定</button><button class="btn btn-link btn-sm" style="color:var(--ts)" onclick="vp_ignore(${args})">忽略</button>`:(b.st=='ignored'||b.st=='unbound')?`<button class="btn btn-link btn-sm" onclick="vp_bind(${args})">绑定</button>`:b.master?'<span style="color:var(--tt)">—</span>':`<button class="btn btn-link btn-sm" style="color:var(--r)" onclick="vp_unbind(${args})">解绑</button>`;
        return `<tr class="${cls}">${g}${sk}<td class="vb mono">${b.sku}</td><td class="vb">${b.name}${b.master?MTAG:''}</td><td class="vb">${shelfTag(b.shelf)}</td><td class="vb">${SRC[b.src]}</td><td class="vb">${b.mc}</td><td class="vb">${stTag(b.st)}</td><td class="vb" style="white-space:nowrap"><div style="display:flex;gap:14px;align-items:center">${op}</div></td></tr>`}).join('')).join('')}).join('');
    const bindCnt=view.reduce((t,s)=>t+s.skus.reduce((x,k)=>x+k.binds.length,0),0);
    const inp=(k,ph,w)=>`<input id="vpf-${k}" value="${f[k]||''}" placeholder="${ph}" style="min-width:${w}px" onkeydown="if(event.key=='Enter')vp_query()">`;
    return CSS+`<div class="vpm"><div class="card" style="margin-bottom:14px"><div class="card-bd">
      <div style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap">
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">虚拟SPU编码</div>${inp('spu','如 VSPU261216001',170)}</div>
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">商品名称</div>${inp('name','虚拟商品或实物商品名称',190)}</div>
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">商家名称</div>${inp('mc','请输入',150)}</div>
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">绑定状态</div><select id="vpf-st" style="min-width:120px"><option value="">全部</option>${[['new','待绑定'],['bound','已绑定'],['ignored','已忽略'],['unbound','已解绑']].map(([v,n])=>`<option value="${v}" ${f.st==v?'selected':''}>${n}</option>`).join('')}</select></div>
        <div><div style="font-size:12px;color:var(--ts);margin-bottom:5px">上架状态</div><select id="vpf-shelf" style="min-width:110px"><option value="">全部</option><option value="on" ${f.shelf=='on'?'selected':''}>已上架</option><option value="off" ${f.shelf=='off'?'selected':''}>未上架</option></select></div>
        <button class="btn btn-p btn-sm" onclick="vp_query()">查询</button>
        <button class="btn btn-o btn-sm" onclick="DB.vpF={};render()">重置</button>
      </div></div></div>
    <div class="card"><div class="card-hd"><h3>虚拟品列表</h3><div style="margin-left:auto"><button class="btn btn-p btn-sm" onclick="vp_create()">新增虚拟品</button></div></div>
    <div class="card-bd flush"><div style="overflow-x:auto"><table style="white-space:nowrap">
      <thead><tr><th>虚拟SPU编码</th><th>虚拟商品名称</th><th>规格</th><th>实物SKU编码</th><th>实物商品名称</th><th>上架状态</th><th>来源</th><th>商家名称</th><th>绑定状态</th><th>绑定操作</th></tr></thead>
      <tbody>${rows||`<tr><td colspan="10"><div class="empty"><div class="e-ic">📦</div><div class="e-t">${DB.vps.length?'该条件下暂无虚拟品':'暂无虚拟品'}</div></div></td></tr>`}</tbody></table></div>
      <div style="display:flex;align-items:center;padding:12px 18px;font-size:12.5px;color:var(--ts);border-top:1px solid var(--bd2)"><span>共 <b>${view.length}</b> 个虚拟品 / <b>${bindCnt}</b> 条实物</span><span style="margin-left:auto">每页 <select style="width:auto;padding:2px 6px"><option>20</option><option>50</option><option>100</option></select> 条</span></div></div></div></div>`;
  };
  window.vp_query=function(){const g=k=>(document.getElementById('vpf-'+k)||{}).value||'';DB.vpF={spu:g('spu').trim(),name:g('name').trim(),mc:g('mc').trim(),st:g('st'),shelf:g('shelf')};render()};
})();
