/* 店铺运营平台 · 商品列表 / 商货品库存列表（p-goods-list / p-goods-inv）
   2026-12-17：自营商货品统一建品原型挂到运营平台。源文件只有一份：采购/Goods Center/prototype design/scm_商货品统一建品_交互原型.html，
   这里用 iframe 以 ?embed=1 嵌入（隐藏其自身外框），改原型只改源文件，两处同步生效。
   部署仓里两者是兄弟目录：merchant-management/ 与 goods-center/。 */
(function(){
  const FILE='scm_商货品统一建品_交互原型.html';
  const base=()=>location.pathname.includes('/merchant-management/')?'../goods-center/':'../../Goods%20Center/prototype%20design/';
  const frame=hash=>`<iframe src="${base()}${encodeURIComponent(FILE)}?embed=1#${hash}" title="商货品统一建品" style="display:block;width:100%;height:calc(100vh - 110px);min-height:640px;border:1px solid #ebeef5;border-radius:4px;background:#f5f7fa"></iframe>`;
  PAGES['p-goods-list']=()=>frame('product-list');
  PAGES['p-goods-inv']=()=>frame('item-inventory');
  PAGES['p-raw-share']=()=>frame('raw-share-list');   // 不逆向共享原料名单
  PAGES['p-share-white']=()=>frame('share-whitelist');   // 共享库存白名单（小规格凑大规格）+ 规格设置
  PAGES['p-virtual-stock']=()=>frame('virtual-stock');   // 虚拟库存记录 + 自动开黑名单
})();
