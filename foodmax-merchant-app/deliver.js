/* Food Max 商家端 v2 · 送货退货组（送货签到 / 装筐送货 / 交货进度 / 退货取回）
   还原快驴卖家App 9 张参考截图；SG 仓(裕廊/兀兰/盛港/大巴窑/淡滨尼/义顺 DC) + S$
   评审修复内建：列表先 skel→数据 / 装筐空态用 .empty / 破坏性(不需要提货·放弃所有权)用 confirmDialog / 可点元素≥44px */
(function(){
const {pushPage,popPage,toast,confirmDialog,sheet,svg,skel,cdSpan,arriveDueMs,giftBlockHtml,GB_HD,GB_OTHER}=window.FM;

const css=document.createElement('style');
css.textContent=`
.dl-bar{display:flex;align-items:center;justify-content:space-between;padding:12px 16px 8px;}
.dl-bar .dt{font-size:20px;font-weight:700;}
.dl-bar .rec{font-size:13.5px;color:var(--emerald);font-weight:700;min-height:44px;display:flex;align-items:center;gap:2px;}
.dl-banner{margin:0 16px 4px;background:var(--red-soft);color:var(--red);font-size:12.5px;line-height:1.55;padding:11px 14px;border-radius:12px;display:flex;gap:10px;align-items:flex-start;}
.dl-banner .x{flex:0 0 auto;color:var(--sub);font-size:16px;min-width:24px;min-height:24px;text-align:right;cursor:pointer;}
.dl-banner .hp{flex:0 0 auto;color:var(--sub);}
.dl-priv{display:flex;align-items:center;justify-content:space-between;margin:8px 16px 4px;background:#fff;border-radius:12px;padding:0 14px;min-height:48px;box-shadow:var(--sh-sm);font-size:13.5px;color:#27433A;}
.dl-priv .ed{color:var(--emerald);font-weight:700;min-height:44px;display:flex;align-items:center;}
.dl-list{padding:10px 16px 16px;}
.dl-card{background:#fff;border-radius:18px;padding:15px;margin-bottom:13px;box-shadow:var(--sh-sm);}
.dl-ch{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--sub);}
.dl-ch .no{font-weight:700;color:#27433A;letter-spacing:.01em;}
.dl-ch .st{margin-left:auto;font-size:13.5px;font-weight:700;display:flex;align-items:center;gap:3px;}
.dl-ch .st.ok{color:var(--emerald);}.dl-ch .st.wait{color:var(--red);}
.dl-tagline{display:flex;align-items:center;gap:9px;margin-top:11px;}
.dl-tag{flex:0 0 auto;font-size:11px;font-weight:700;padding:3px 8px;border-radius:7px;background:var(--mint-soft);color:var(--emerald-2);}
.dl-tagline .v{font-size:15px;font-weight:700;}
.dl-sign{display:flex;align-items:center;gap:6px;margin-top:11px;font-size:12.5px;color:#46604F;flex-wrap:wrap;}
.dl-sign .lb{color:var(--sub);}.dl-sign b{color:var(--emerald);font-weight:700;}
.dl-sign .more{margin-left:auto;color:var(--sub);min-height:30px;display:flex;align-items:center;}
.dl-meta{display:flex;margin-top:10px;font-size:12.5px;line-height:1.5;}
.dl-meta .k{flex:0 0 64px;color:var(--sub);}.dl-meta .vv{flex:1;color:#27433A;}
.dl-kbox{display:flex;background:var(--muted);border-radius:14px;margin-top:13px;padding:14px 0;}
.dl-kbox .k{flex:1;text-align:center;}
.dl-kbox .k+.k{border-left:1px solid var(--line);}
.dl-kbox .k .v{font-size:21px;font-weight:600;font-family:'Lora',serif;}
.dl-kbox .k .l{font-size:11.5px;color:var(--sub);margin-top:2px;}
.dl-acts{display:flex;gap:8px;margin-top:13px;}
.ck-go{margin-top:13px;min-height:46px;border-radius:12px;background:var(--emerald);color:#fff;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;box-shadow:0 6px 16px rgba(5,150,105,.28);}
.ck-go.red{background:var(--red);box-shadow:none;}
.ck-done{margin-top:11px;min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--sub);background:var(--muted);border-radius:11px;padding:0 12px;cursor:pointer;}
.ck-tip{background:var(--mint-soft);color:#27433A;font-size:12.5px;line-height:1.6;padding:11px 14px;border-radius:12px;margin-bottom:10px;}
.ck-tip.red{background:var(--red-soft);color:var(--red);}
.ck-list{background:#fff;border-radius:14px;box-shadow:var(--sh-sm);overflow:hidden;}
.ck-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line);}
.ck-row:last-child{border-bottom:none;}
.ck-row.short{background:#FEF5F5;}
.ck-n{font-weight:700;font-size:14.5px;}
.ck-s{font-size:12px;color:var(--sub);margin-top:3px;}
.ck-ro{font-family:'Lora',serif;font-size:18px;font-weight:700;}
.ck-stp{display:flex;align-items:center;border:1px solid var(--line);border-radius:12px;overflow:hidden;flex:0 0 auto;}
.ck-stp button{width:44px;height:44px;border:none;background:var(--muted);font-size:20px;color:#27433A;cursor:pointer;}
.ck-stp button:disabled{opacity:.35;}
.ck-stp input{width:52px;height:44px;border:none;text-align:center;font-size:16px;font-weight:700;font-family:inherit;}
.ck-stp.sm .v{min-width:40px;text-align:center;font-weight:700;font-size:15px;}
.ck-row.full{background:#F2FBF7;}
.ck-bar{height:4px;border-radius:4px;background:var(--line);margin-top:7px;overflow:hidden;width:150px;}
.ck-bar i{display:block;height:100%;background:var(--emerald);border-radius:4px;}
.ck-seg{display:flex;background:var(--muted);border-radius:12px;padding:4px;margin-bottom:10px;}
.ck-seg .sg{flex:1;min-height:40px;display:flex;align-items:center;justify-content:center;border-radius:9px;font-size:13.5px;font-weight:700;color:var(--sub);cursor:pointer;}
.ck-seg .sg.on{background:#fff;color:var(--emerald-2);box-shadow:var(--sh-sm);}
.ck-tabs{display:flex;gap:18px;border-bottom:1px solid var(--line);margin-bottom:8px;}
.ck-tabs .t{min-height:40px;display:flex;align-items:center;gap:4px;font-size:14px;font-weight:600;color:var(--sub);cursor:pointer;border-bottom:2.5px solid transparent;margin-bottom:-1px;}
.ck-tabs .t.on{color:var(--ink);font-weight:700;border-bottom-color:var(--emerald);}
.ck-tabs .t em{font-style:normal;font-size:12px;color:var(--sub);font-weight:600;}
.ck-scanbtn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:96px;border-radius:16px;background:var(--emerald);color:#fff;margin-bottom:12px;cursor:pointer;box-shadow:0 8px 20px rgba(5,150,105,.3);}
.ck-scanbtn svg{width:28px;height:28px;stroke:#fff;}
.ck-scanbtn span{font-size:18px;font-weight:800;letter-spacing:2px;}
.ck-scanbtn em{font-style:normal;font-size:12px;opacity:.85;}
.ck-cam{position:absolute;inset:0;z-index:300;background:#0B1512;color:#fff;display:flex;flex-direction:column;padding:48px 16px 20px;}
.ck-cam .top{display:flex;align-items:center;justify-content:space-between;font-weight:700;font-size:15px;}
.ck-cam .top .x{width:44px;height:44px;display:flex;align-items:center;justify-content:center;font-size:18px;cursor:pointer;}
.ck-cam .vf{position:relative;width:230px;height:230px;margin:22px auto 14px;}
.ck-cam .vf i{position:absolute;width:30px;height:30px;border-color:#34D399;border-style:solid;}
.ck-cam .c1{top:0;left:0;border-width:4px 0 0 4px;border-radius:8px 0 0 0}.ck-cam .c2{top:0;right:0;border-width:4px 4px 0 0;border-radius:0 8px 0 0}
.ck-cam .c3{bottom:0;left:0;border-width:0 0 4px 4px;border-radius:0 0 0 8px}.ck-cam .c4{bottom:0;right:0;border-width:0 4px 4px 0;border-radius:0 0 8px 0}
.ck-cam .ln{position:absolute;left:12px;right:12px;height:2px;background:#34D399;box-shadow:0 0 12px #34D399;animation:ckscan 1.8s ease-in-out infinite;}
@keyframes ckscan{0%{top:12px}50%{top:214px}100%{top:12px}}
.ck-cam .hint{position:absolute;bottom:-26px;left:-20px;right:-20px;text-align:center;font-size:12px;color:rgba(255,255,255,.65);}
.ck-cam .res{margin-top:22px;min-height:46px;border-radius:12px;padding:11px 14px;font-size:13.5px;background:rgba(255,255,255,.08);text-align:center;}
.ck-cam .res.ok{background:rgba(16,185,129,.22);color:#A7F3D0;}
.ck-cam .res.err{background:rgba(220,38,38,.28);color:#FECACA;}
.ck-cam .tally{margin-top:10px;font-size:13px;color:rgba(255,255,255,.8);display:flex;flex-wrap:wrap;gap:6px 10px;justify-content:center;align-items:baseline;}
.ck-cam .tally b{font-size:22px;color:#fff;font-family:'Lora',serif;}
.ck-cam .tally span{font-size:11.5px;background:rgba(255,255,255,.08);padding:3px 8px;border-radius:20px;}
.ck-cam .demo{margin-top:auto;border:1px dashed rgba(255,255,255,.25);border-radius:12px;padding:10px;}
.ck-cam .dm-t{font-size:11.5px;color:rgba(255,255,255,.6);margin-bottom:8px;}
.ck-cam .dm-b{display:flex;flex-wrap:wrap;gap:6px;}
.ck-cam .dm-b span{font-size:12px;padding:0 10px;min-height:34px;display:flex;align-items:center;border-radius:9px;background:rgba(255,255,255,.12);cursor:pointer;}
.ck-cam .alarm{margin-top:14px;border-radius:12px;padding:10px 12px;background:#DC2626;color:#fff;font-size:13.5px;display:flex;align-items:center;gap:10px;justify-content:space-between;animation:ckpulse 1s ease-in-out infinite alternate;}
.ck-cam .alarm span{flex:0 0 auto;background:#fff;color:#DC2626;font-weight:800;border-radius:10px;padding:0 12px;min-height:40px;display:flex;align-items:center;cursor:pointer;}
@keyframes ckpulse{from{box-shadow:0 0 0 0 rgba(220,38,38,.6)}to{box-shadow:0 0 0 8px rgba(220,38,38,0)}}
.ck-cam .tally span.off{background:#DC2626;color:#fff;}
.ck-cam .done.go{background:#fff;color:#059669;}
.ck-cam .done{margin-top:12px;min-height:48px;border-radius:14px;background:#10B981;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;cursor:pointer;}
.dl-acts .a{flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;border-radius:11px;font-size:13px;font-weight:600;cursor:pointer;background:var(--muted);color:#27433A;padding:0 4px;}
.dl-acts .a.key{background:var(--emerald);color:#fff;box-shadow:0 6px 16px rgba(5,150,105,.28);}
/* 记录行 */
.dl-rec{background:#fff;border-radius:16px;padding:14px 15px;margin-bottom:12px;box-shadow:var(--sh-sm);}
.dl-rec .r1{display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--sub);}
.dl-rec .r1 .no{font-weight:700;color:#27433A;}
.dl-rec .r1 .st{font-weight:700;}.dl-rec .r1 .st.ok{color:var(--emerald);}.dl-rec .r1 .st.wait{color:var(--red);}
.dl-rec .r2{display:flex;align-items:center;justify-content:space-between;margin-top:9px;}
.dl-rec .r2 .ware{font-size:16px;font-weight:700;}.dl-rec .r2 .w{font-size:13px;color:#46604F;}
.dl-rec .r3{display:flex;align-items:center;justify-content:space-between;margin-top:10px;font-size:12.5px;color:#46604F;}
.dl-rec .r3 .d{color:var(--emerald);font-weight:700;min-height:30px;display:flex;align-items:center;}
.dl-rec .r3 .seg{color:var(--sub);}
/* 筛选下拉条 */
.dl-filters{display:flex;gap:18px;padding:12px 16px;overflow-x:auto;}.dl-filters::-webkit-scrollbar{display:none;}
.dl-drop{flex:0 0 auto;font-size:14px;color:#27433A;font-weight:600;min-height:44px;display:flex;align-items:center;gap:4px;cursor:pointer;}
.dl-drop .ca{font-size:10px;color:var(--sub);}
/* Tab 条 */
.dl-tabs{display:flex;gap:26px;padding:6px 16px 0;border-bottom:1px solid var(--line);}
.dl-tabs .t{font-size:15px;color:var(--sub);font-weight:600;padding:10px 0 12px;position:relative;cursor:pointer;min-height:44px;}
.dl-tabs .t.on{color:var(--emerald);font-weight:700;}
.dl-tabs .t.on::after{content:"";position:absolute;left:50%;bottom:-1px;transform:translateX(-50%);width:26px;height:3px;border-radius:3px;background:var(--emerald);}
/* 详情 / 二维码 */
.dl-head{background:var(--mint-soft);margin:0 0 2px;padding:14px 16px 16px;}
.dl-head .no{font-size:12.5px;color:var(--emerald-2);}
.dl-head .ware{font-size:20px;font-weight:800;margin:8px 0 10px;}
.dl-head .ln{display:flex;align-items:center;gap:9px;margin-top:8px;font-size:13px;color:#27433A;}
.dl-head .ln .k{flex:0 0 60px;color:var(--emerald-2);}
.dl-qrcard{background:#fff;border-radius:16px;margin:14px 16px;padding:18px;box-shadow:var(--sh-sm);text-align:center;}
.dl-qrcard .qt{font-size:16px;font-weight:700;margin-bottom:12px;}
.dl-qr{width:188px;height:188px;margin:0 auto;display:grid;grid-template-columns:repeat(25,1fr);grid-template-rows:repeat(25,1fr);}
.dl-qr i{display:block;}.dl-qr i.b{background:var(--ink);}
.dl-tbl{margin:12px 16px;}
.dl-tbl .th,.dl-tbl .tr{display:flex;align-items:flex-start;padding:11px 4px;font-size:13px;}
.dl-tbl .th{color:var(--sub);font-size:12px;border-bottom:1px solid var(--line);}
.dl-tbl .tr{border-bottom:1px solid var(--line);}
.dl-tbl .c1{flex:1;color:#27433A;}.dl-tbl .c1 .sp{font-size:11px;color:var(--sub);margin-top:2px;}
.dl-tbl .c2,.dl-tbl .c3{flex:0 0 56px;text-align:right;font-weight:600;}
/* 交货进度卡 */
.dl-glabel{font-size:15px;font-weight:700;padding:10px 16px 4px;}
.dl-pcard{background:#fff;border-radius:18px;margin:8px 16px 13px;padding:16px;box-shadow:var(--sh-sm);}
.dl-pcard .dept{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:6px;}
.dl-pcard .dept .nm{font-size:18px;font-weight:800;}.dl-pcard .dept .tot{font-size:14px;color:#27433A;font-weight:700;}
.dl-pw{padding:13px 0;border-top:1px solid var(--line);}
.dl-pw .wn{font-size:16px;font-weight:700;display:flex;align-items:baseline;justify-content:space-between;gap:8px;}
.dl-pw .wn .tm{font-size:12px;color:var(--sub);font-weight:500;flex:0 0 auto;}
.dl-pw .mx{display:flex;margin-top:11px;}
.dl-pw .mx .m{flex:1;}
.dl-pw .mx .m .v{font-size:19px;font-weight:600;font-family:'Lora',serif;}
.dl-pw .mx .m .v.wait{color:var(--emerald);}
.dl-pw .mx .m .l{font-size:11.5px;color:var(--sub);margin-top:1px;}
.dl-pw .sub2{display:flex;align-items:center;gap:12px;margin-top:9px;font-size:11.5px;}
.dl-pw .sub2 .bt{color:#B45309;}.dl-pw .sub2 .ud{color:var(--red);font-weight:700;}
.dl-pw .pacts{display:flex;gap:9px;margin-top:12px;}
.dl-pw .pacts .b{flex:1;min-height:42px;display:flex;align-items:center;justify-content:center;border-radius:11px;font-size:13px;font-weight:600;background:var(--muted);color:#27433A;cursor:pointer;}
/* 退货单 */
.dl-rcard{background:#fff;border-radius:16px;padding:15px;margin-bottom:12px;box-shadow:var(--sh-sm);}
.dl-rcard .r1{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--sub);flex-wrap:wrap;}
.dl-rcard .r1 .no{font-weight:700;color:#27433A;}
.dl-rcard .r1 .lbl{font-size:10.5px;border:1px solid var(--line);color:#46604F;padding:1px 6px;border-radius:5px;}
.dl-rcard .r1 .st{margin-left:auto;color:var(--emerald);font-weight:700;min-height:30px;display:flex;align-items:center;}
.dl-rcard .r2{display:flex;align-items:center;justify-content:space-between;margin-top:10px;}
.dl-rcard .r2 .ware{font-size:16px;font-weight:700;display:flex;align-items:center;gap:7px;}
.dl-rcard .r2 .ware .dot{width:7px;height:7px;border-radius:50%;background:var(--red);}
.dl-rcard .r2 .cnt{font-size:14px;font-weight:700;}
.dl-rcard .info{margin-top:9px;font-size:12.5px;color:var(--sub);line-height:1.7;}
.dl-rcard .info .code{color:var(--emerald);font-weight:700;}
.dl-rcard .info .dl-deadline{color:var(--sub);}
.dl-rcard .rb{display:flex;justify-content:flex-end;margin-top:11px;}
.dl-rcard .rb .b{min-height:40px;display:flex;align-items:center;padding:0 18px;border-radius:11px;font-size:13.5px;font-weight:700;border:1px solid var(--emerald);color:var(--emerald);cursor:pointer;}
/* 弹层(底部抽屉式表单) */
.dl-sheet-mask{position:absolute;inset:0;z-index:120;background:rgba(15,23,42,.42);display:flex;align-items:flex-end;animation:fade .2s;}
.dl-sheet{width:100%;background:#fff;border-radius:22px 22px 0 0;animation:rise .25s;display:flex;flex-direction:column;max-height:88%;}
.dl-sheet .sh{display:flex;align-items:center;justify-content:center;position:relative;padding:18px 16px 12px;font-size:17px;font-weight:700;}
.dl-sheet .sh .x{position:absolute;right:16px;top:14px;font-size:20px;color:var(--sub);min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:flex-end;cursor:pointer;}
.dl-sheet .sbody{padding:0 18px 8px;overflow-y:auto;}
.dl-sheet .tip{background:var(--muted);color:#46604F;font-size:12.5px;padding:9px 12px;border-radius:10px;display:flex;gap:7px;align-items:flex-start;}
.dl-sheet .qh{font-size:15px;font-weight:700;margin:18px 0 12px;}
.dl-radios{display:flex;gap:30px;}
.dl-radio{display:flex;align-items:center;gap:8px;font-size:15px;cursor:pointer;min-height:44px;}
.dl-radio .rc{width:22px;height:22px;border-radius:50%;border:2px solid #CBD5C7;flex:0 0 22px;display:flex;align-items:center;justify-content:center;}
.dl-radio.on .rc{border-color:var(--emerald);background:var(--emerald);}
.dl-radio.on .rc::after{content:"✓";color:#fff;font-size:12px;font-weight:700;}
.dl-radio.danger.on .rc{border-color:var(--red);background:var(--red);}
.dl-field{background:var(--muted);border-radius:12px;min-height:50px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font-size:14px;color:var(--sub);margin-top:10px;cursor:pointer;}
.dl-field.has{color:var(--ink);font-weight:600;}
.dl-warn{color:var(--red);font-size:12.5px;margin:12px 0 8px;line-height:1.5;}
.dl-reason{display:flex;flex-direction:column;}
.dl-reason .dl-radio{border-bottom:1px solid var(--line);justify-content:space-between;flex-direction:row-reverse;}
.dl-sheet .sfoot{padding:12px 16px 18px;border-top:1px solid var(--line);}
/* 新建退货单 */
.dl-sec{font-size:15px;font-weight:700;margin:16px 16px 8px;}
.dl-form{background:#fff;border-radius:16px;margin:0 16px;box-shadow:var(--sh-sm);overflow:hidden;}
.dl-frow{display:flex;align-items:center;justify-content:space-between;padding:0 15px;min-height:52px;font-size:14.5px;}
.dl-frow+.dl-frow{border-top:1px solid var(--line);}
.dl-frow .lb{font-weight:600;}.dl-frow .lb .req{color:var(--red);margin-right:2px;}
.dl-frow .sel{color:var(--sub);display:flex;align-items:center;gap:4px;min-height:44px;cursor:pointer;}
.dl-frow .sel.has{color:var(--ink);font-weight:600;}
.dl-add{background:#fff;border-radius:16px;margin:0 16px;box-shadow:var(--sh-sm);min-height:62px;display:flex;align-items:center;justify-content:center;gap:7px;color:var(--emerald);font-size:15px;font-weight:700;cursor:pointer;}
.dl-item{background:#fff;border-radius:14px;margin:10px 16px 0;padding:13px 15px;box-shadow:var(--sh-sm);display:flex;align-items:center;gap:12px;}
.dl-item .ig{font-size:26px;width:48px;height:48px;border-radius:12px;background:var(--mint-soft);display:flex;align-items:center;justify-content:center;}
.dl-item .it{flex:1;}.dl-item .it .nm{font-size:14.5px;font-weight:700;}.dl-item .it .sp{font-size:12px;color:var(--sub);margin-top:2px;}
.dl-item .del{color:var(--red);font-size:13px;min-height:44px;display:flex;align-items:center;cursor:pointer;}
.dl-foot2{display:flex;align-items:center;gap:12px;}
.dl-foot2 .sum{font-size:13.5px;color:#27433A;}.dl-foot2 .sum b{font-family:'Lora',serif;font-size:17px;color:var(--emerald-2);}
.dl-foot2 .btn{flex:0 0 auto;width:auto;padding:0 28px;}
/* 二维码弹窗 */
.dl-qrmask{position:absolute;inset:0;z-index:130;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;padding:34px;animation:fade .2s;}
.dl-qrpop{background:#fff;border-radius:18px;width:100%;max-width:300px;overflow:hidden;animation:rise .25s;}
.dl-qrpop .ph{display:flex;align-items:center;justify-content:space-between;padding:16px 18px 10px;}
.dl-qrpop .ph .t{font-size:15px;font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.dl-qrpop .ph .x{font-size:20px;color:var(--sub);min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:flex-end;cursor:pointer;}
.dl-qrpop .qrwrap{padding:0 22px 8px;}
.dl-qrpop .cap{text-align:center;color:var(--emerald);font-weight:700;font-size:15px;padding:14px;min-height:44px;}
`;
document.head.appendChild(css);

const ADDR={'裕廊DC':'1 Jurong West Ave 1, #01-23 裕廊配送中心三号库','兀兰DC':'30 Woodlands Loop, #01-08 兀兰配送中心','盛港DC':'33 Sengkang West Ave, #01-15 盛港提揽点','大巴窑DC':'5 Toa Payoh Ind Park, #01-02 大巴窑配送中心','淡滨尼DC':'10 Tampines St 92, #01-19 淡滨尼配送中心','义顺DC':'8 Yishun Ind St 1, #01-11 义顺配送中心'};
// 各 DC 收货人 / 入门位置（送货单详情·交货地点信息）
const RECV={'裕廊DC':{d:['王志明 8123****7813','陈伟 8456****6567'],n:['林国强 9012****0250','张海 9035****1866','吴俊 9120****4412'],g:'裕廊西门进，2号库3号闸口，只收不卸'},'兀兰DC':{d:['黄俊 8765****1122','李文 9033****3344','周海 8211****2201','许明 8302****5510','陈强 8433****7781'],n:['李文 9033****3344'],g:'兀兰北门进，8号库1楼9–11号门'},'盛港DC':{d:['吴成 8201****5566'],n:['/ 9111****1111'],g:'东门进，1号平台，只收不卸'},'大巴窑DC':{d:['许尚 8678****7788'],n:['史金超 9158****0250'],g:'中门进，只收不卸'},'淡滨尼DC':{d:['周强 8299****9900'],n:['郑凯 9088****2233'],g:'A门进，3号卸货区'},'义顺DC':{d:['马良 8322****4455'],n:['孙浩 9077****6677'],g:'西门进，2号库'}};
function dvWave(d){const h=parseInt((d.window||'0'),10);return h<12?'上午达':'下午达';}                 // 履约波次(由送达时段派生)
// 商品明细按SKU聚合(件)；demoLines 带 recvQty=仓库收货清点(出库前)回写的实收数量。
// 差异双向：实收<应送=短收；实收>应送=多收（BR-16c 仓库照收不设上限，多收入在仓寄存库存、当日不可卖）
function dvSku(d){
  if(d.demoLines)return d.demoLines.map(l=>({name:l.name,unit:l.unit,code:l.code,qty:l.qty,qualityQty:+l.qualityQty||0,
    inQty:(l.recvQty!=null?l.recvQty:(d.status==='交接完成'?l.qty:0))}));
  const m={};(d.labels||[]).forEach(l=>{const k=l.name;if(!m[k])m[k]={name:k,unit:l.unit,code:l.code,qty:0,inQty:0};m[k].qty+=l.qty;if(l.arrived)m[k].inQty+=l.qty;});return Object.values(m);}
// 少货：实收(清点) < 应送。判责结论不对商家展示，只展示应送/实收与差异
// 差额拆两类：品质问题 = 货送到了但品质不合格、仓库没收(WMS 回传 qualityQty)；少送 = 差额 − 品质问题（与 PC 同口径）
function dvLineGap(r){return Math.max(0,r.qty-r.inQty);}
function dvLineQual(r){return Math.min(dvLineGap(r),r.qualityQty||0);}
function dvLineShort(r){return dvLineGap(r)-dvLineQual(r);}
function dvGapQty(d){return d.status==='交接完成'?dvSku(d).reduce((a,r)=>a+dvLineGap(r),0):0;}
function dvQualQty(d){return dvSku(d).reduce((a,r)=>a+dvLineQual(r),0);}
function dvShortQty(d){return dvSku(d).reduce((a,r)=>a+dvLineShort(r),0);}
// 平台补采：少货缺口由平台自营现货补货的数量（来自补货单）。未补货默认 0
function dvRepl(d){return window.FM_REPL_BY_DELIVERY?window.FM_REPL_BY_DELIVERY(d.id):[];}
function dvReplQty(d){return dvRepl(d).reduce((a,r)=>a+(+r.qty||0),0);}
function dvFine(d){return window.FM_FINE_BY_DELIVERY?window.FM_FINE_BY_DELIVERY(d.id):null;}
// 罚款按计罚件数（缺口 − 平台运营撤销件数）
function dvFineQty(d){const f=dvFine(d);return f?f.items.reduce((a,x)=>a+Math.max(0,x.qty-(x.waived||0)-(x.revoked||0)),0):0;}   // 计罚件数 = 缺口 − 报缺免罚 − 撤销
function dvFineWaived(d){return window.FM_FINE_WAIVED_BY_DELIVERY?window.FM_FINE_WAIVED_BY_DELIVERY(d.id):{all:false,qty:0};}
function dvFineAmt(d){const f=dvFine(d);return f?+(dvFineQty(d)*f.rate).toFixed(2):0;}
function dvReplName(d,name){return dvRepl(d).filter(r=>r.name===name).reduce((a,r)=>a+(+r.qty||0),0);}

/* ============ 送货前核货（2026-10-14，与 PC pc-modules/checkgoods.js 同口径）============
   按店铺开通（运营平台「店铺管理 › 送货前核货」，默认未开通；与 PC DB.merchant.checkMode 同一开关，App 读 CHECK_ON）。
   2026-11-25 改：送货单生成后即可核货，截单前也能核（应送变了照旧需重核）；核货明细 d.ckLog 每扫一次 / 每填一次记一条、进度累加（与 PC 同口径）。
   开通：按送货单逐 SKU 核件数（预填实际打印数，只改装少的行，上限=min(实际打印数,应送)；2026-10-15 改，原预填应送）→ 确认核货 → 仓库才能扫码签到；签到前可撤回/修改，签到后锁定；
         应送数量变化（客户取消/改单）→ 核货失效需重核。装少了 = 少送，缺口照现有少货规则（平台补采优先），罚款按仓库实收计，主动申报不减免。
   未开通：保持现有流程，不出现任何核货入口。 */
const ckOnA=()=>typeof CHECK_ON!=='undefined'&&CHECK_ON;
const ckLocked=d=>d.signed||d.status==='交接完成';
const ckLinesA=d=>dvSku(d).map(r=>{const should=+r.qty||0,printed=ckPrintedA(d,r,should);return {key:r.name,name:r.name,code:r.code,unit:r.unit||'件',should,printed,cap:Math.min(printed,should)};});
/* 实际打印数：该送货单该 SKU 已打印的标签张数（与 PC ckPrinted 同口径：打印标签记录，补打不计）。演示无打印记录时按应送；CK_SEED_PRINTED 预置少打 */
const CK_SEED_PRINTED={};   // 演示：送货单→{商品名:打印张数}
function ckPrintedA(d,r,should){const s=CK_SEED_PRINTED[d.id]&&CK_SEED_PRINTED[d.id][r.name];if(s!=null)return s;return r.printed!=null?r.printed:should;}
const CK_SEED_SHORT={};   // 演示：可按 送货单→{商品名:核货数} 预置少送
function ckNowA(){const d=new Date(),p=n=>String(n).padStart(2,'0');return `${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;}
/* ---------- 核货明细（累计口径，与 PC ckTally / ckPush 同口径）----------
   每扫一张（含扫错的）、每次补录 / 撤回一张、手动填数、完成 / 撤回核货都记一条 d.ckLog；扫码当场记，多人多次多台累加。
   手动「填几就是核了几个」：提交时每个改过的 SKU 记一条 from → to。 */
const CK_WHO=()=>(window.FM.DB.merchant&&window.FM.DB.merchant.contact)||'陈志强';
function ckAddMin(ts,m){const [dd,t]=String(ts).split(' ');const [h,mi]=t.split(':').map(Number);const x=h*60+mi+m;return `${dd} ${String(Math.floor(x/60)%24).padStart(2,'0')}:${String(x%60).padStart(2,'0')}`;}
function ckTallyA(d){
  const per={},sc={},codes={};
  (d.ckLog||[]).forEach(x=>{if(!x.key)return;per[x.key]=per[x.key]||0;sc[x.key]=sc[x.key]||0;codes[x.key]=codes[x.key]||[];
    if(x.kind==='scan'&&x.res==='ok'){per[x.key]++;sc[x.key]++;codes[x.key].push(x.code);}
    else if(x.kind==='adj')per[x.key]++;
    else if(x.kind==='undo'){per[x.key]=Math.max(0,per[x.key]-1);if(x.undoScan){sc[x.key]=Math.max(0,sc[x.key]-1);codes[x.key].pop();}}
    else if(x.kind==='manual'){per[x.key]=x.to;sc[x.key]=Math.min(sc[x.key],x.to);codes[x.key]=codes[x.key].slice(0,x.to);}});
  let done=0,scan=0,tot=0;ckLinesA(d).forEach(l=>{const v=Math.min(per[l.key]||0,l.cap);done+=v;scan+=Math.min(sc[l.key]||0,v);tot+=l.should;});
  return {per,codes,done,scan,manual:done-scan,tot,n:(d.ckLog||[]).length};
}
function ckPushA(d,x){d.ckLog=d.ckLog||[];const t=Object.assign({at:ckNowA(),by:CK_WHO(),src:'App',pre:!dvCutoff(d).passed},x);d.ckLog.push(t);t.cum=ckTallyA(d).done;return t;}
function ckSeedA(d){
  if(d._ckSeeded)return;d._ckSeeded=true;
  if(!ckLocked(d)||d.check)return;
  const lines={},snap={};ckLinesA(d).forEach(l=>{const s=CK_SEED_SHORT[d.id]&&CK_SEED_SHORT[d.id][l.key];lines[l.key]=s!=null?s:l.cap;snap[l.key]=l.should;});
  d.ckLog=[];const mk=x=>{d.ckLog.push(x);x.cum=ckTallyA(d).done;};const t0=`${d.deliver} 23:40`;
  if(d.id==='SH20260628004'){   // 演示累计：截单前李伟先扫 8 件，截单后陈志强接着扫 11 件（含 1 次重复扫），破损补录 1
    const l=ckLinesA(d)[0];let t=ckAddMin(dvCutoff(d).at,-90);
    for(let i=1;i<=8;i++)mk({at:t,by:'李伟（备货员）',src:'App',kind:'scan',key:l.key,code:`x|${i}`,seq:i,res:'ok',pre:true});
    t=ckAddMin(t0,-15);
    for(let i=9;i<=19;i++){mk({at:t,by:CK_WHO(),src:'App',kind:'scan',key:l.key,code:`x|${i}`,seq:i,res:'ok'});if(i===12)mk({at:t,by:CK_WHO(),src:'App',kind:'scan',key:l.key,code:`x|12`,seq:12,res:'dup'});}
    mk({at:ckAddMin(t,2),by:CK_WHO(),src:'App',kind:'adj',key:l.key});
    mk({at:ckAddMin(t,3),by:CK_WHO(),src:'App',kind:'done',short:0});
    d.check={by:CK_WHO(),at:ckAddMin(t,3),lines,snap,method:'scan',manualAdj:1};return;
  }
  ckLinesA(d).forEach(l=>mk({at:t0,by:CK_WHO(),src:'后台',kind:'manual',key:l.key,from:0,to:lines[l.key]}));
  mk({at:t0,by:CK_WHO(),src:'后台',kind:'done',short:ckLinesA(d).reduce((a,l)=>a+Math.max(0,l.should-lines[l.key]),0)});
  d.check={by:CK_WHO(),at:t0,lines,snap,method:'manual',manualAdj:0};
}
function ckStateA(d){            // off / none / todo / stale / done
  if(!ckOnA())return 'off';
  ckSeedA(d);
  if(!ckLinesA(d).some(l=>l.should>0))return 'off';             // 应送全为 0：无需核货（BR-02）
  if(d.check){if(ckLocked(d))return 'done';const cur=ckLinesA(d),snap=d.check.snap||{};
    const ch=cur.length!==Object.keys(snap).length||cur.some(l=>snap[l.key]!==l.should);
    return ch?'stale':'done';}
  return ckLocked(d)?'none':'todo';                              // 已签到但无核货记录（开通前已签到 / 降级放行）=「未核货」
}
const ckBlockedA=d=>{const s=ckStateA(d);return s==='todo'||s==='stale';};
const ckShortA=d=>d.check?ckLinesA(d).reduce((a,l)=>a+Math.max(0,l.should-(d.check.lines[l.key]!=null?d.check.lines[l.key]:l.should)),0):0;
// 角标：已截单、未签到、待核货 / 需重核（BR-15）
window.FM_CK_PENDING=()=>{if(!ckOnA())return 0;if(window.FM.ensureDeliveriesFromPrint)window.FM.ensureDeliveriesFromPrint();return (window.FM.DB.deliveries||[]).filter(d=>!ckLocked(d)&&dvCutoff(d).passed&&ckBlockedA(d)).length;};
function ckChipA(d){const s=ckStateA(d);if(s==='off')return ckOnA()?stChip('无需核货','var(--muted)','var(--sub)'):'';
  const m={none:['未核货','var(--muted)','var(--sub)'],todo:(ckTallyA(d).done?['核货中','#E1EBFF','#2563EB']:['待核货','var(--amber-soft)','#B45309']),stale:['需补核','var(--red-soft)','var(--red)'],done:['已核货','var(--mint-soft)','var(--emerald-2)']}[s];return stChip(m[0],m[1],m[2]);}
/* 核货页：两种方式，同一结果（每 SKU 实装件数）
   ① 扫码核货（App 默认）：扫一张标签 = 该 SKU +1 件。去重键 = 标签二维码（序号标签每张不同）。
      - 同一张重复扫 → 不计数；不是本送货单的标签 → 不计数（只记明细，不判断是哪个仓 / 哪张单）
      - 扫满 min(实际打印数, 应送) 后同 SKU 不再计数（超打 / 补打的标签同理）
      - 标签破损扫不出 → 行内「+」手动补录；「−」先撤回本行最近扫的一张，没扫过的才减补录
      - 修改 / 重核：保留上次已扫的标签，只有应送变少的行按新应送截掉多出的
      - 未提交离开：已扫结果按送货单存草稿，再进来自动恢复
   ② 手动核货：预填实际打印数，只改装少的行。 */
window.FM_CK_DRAFT=window.FM_CK_DRAFT||{};
const skuOfCode=c=>{const m=String(c||'').match(/(\d{4})$/);return m?'SKU'+m[1]:String(c||'');};
function ckUnits(d){   // 本送货单已打印的标签：每 SKU 序号 1..实际打印数；打满应送的另含 2 张超打（序号 > 应送）
  const u=[];ckLinesA(d).forEach(l=>{for(let i=1;i<=l.printed+(l.printed>=l.should?2:0);i++)u.push({code:`${d.pickId}|${skuOfCode(l.code)}|${d.warehouse}|${d.id}|${i}`,key:l.key,seq:i});});return u;}
function ckOpenA(d,forceEdit,mode,autoScan){
  const st=ckStateA(d);if(st==='off'||st==='none')return;
  const ro=ckLocked(d)||(st==='done'&&!forceEdit);
  const ls=ckLinesA(d).filter(l=>l.should>0);
  // 异常SKU = 应送数量 ≠ 实际打印数量；默认停在异常 Tab（没有异常则停在正常 Tab）
  const isAb=l=>l.printed!==l.should,abN=ls.filter(isAb).length,okN=ls.length-abN;
  let tab=abN?'ab':'ok';
  const draft=window.FM_CK_DRAFT[d.id];
  mode=mode||(draft&&draft.mode)||(d.check&&d.check.method)||'scan';
  // 扫码状态：codes[行]=已扫标签，adj[行]=手动补录件数
  const codes={},adj={},qty={};
  ls.forEach(l=>{codes[l.key]=[];adj[l.key]=0;});
  let restored=0;const TL=ckTallyA(d);   /* 已核数取自核货明细（扫一张当场记），换手机 / 隔段时间再进来都接着累加 */
  if(!ro&&mode==='scan'){
    ls.forEach(l=>{const c=(TL.codes[l.key]||[]).slice(0,l.cap);codes[l.key]=c;adj[l.key]=Math.max(0,Math.min((TL.per[l.key]||0)-c.length,l.cap-c.length));});
    if(!d.check)restored=ls.reduce((a,l)=>a+codes[l.key].length+adj[l.key],0);
  }
  const scanCnt=k=>codes[k].length;
  const calc=()=>ls.forEach(l=>{if(ro)return;if(mode==='scan')qty[l.key]=scanCnt(l.key)+adj[l.key];});
  ls.forEach(l=>{const c=d.check&&d.check.lines[l.key];
    if(ro)qty[l.key]=c!=null?c:l.should;
    else if(mode==='manual')qty[l.key]=TL.per[l.key]!=null?Math.min(TL.per[l.key],l.cap):l.cap;});   // 核过的行带出累计已核数，没核过的按实际打印数预填
  calc();
  const saveDraft=()=>{if(ro)return;const t=ls.reduce((a,l)=>a+(mode==='scan'?scanCnt(l.key)+adj[l.key]:0),0);
    if(mode==='scan'&&t===0){delete window.FM_CK_DRAFT[d.id];return;}
    window.FM_CK_DRAFT[d.id]=mode==='scan'?{mode,codes:JSON.parse(JSON.stringify(codes)),adj:{...adj}}:{mode,qty:{...qty}};};
  const allCodes=()=>new Set([].concat(...ls.map(l=>codes[l.key])));
  const tot=()=>({sh:ls.reduce((a,l)=>a+l.should,0),ck:ls.reduce((a,l)=>a+qty[l.key],0),sc:ls.reduce((a,l)=>a+scanCnt(l.key),0)});
  const sumHtml=()=>{const t=tot(),gap=t.sh-t.ck;
    if(!ro&&mode==='scan')return `已核 <b style="color:var(--ink)">${t.ck}</b> / ${t.sh} 件${gap>0?` · 还差 <b style="color:var(--red)">${gap}</b> 件`:' · <b style="color:var(--emerald)">全部扫齐</b>'}`;
    return `应送 <b>${t.sh}</b> · ${ro?'核货':'实际核货'} <b>${t.ck}</b> 件${gap>0?` · <b style="color:var(--red)">少 ${gap} 件</b>`:' · <b style="color:var(--emerald)">与应送一致</b>'}`;};
  const rowHtml=(l,i)=>{const v=qty[l.key],diff=v-l.should,sc=mode==='scan'&&!ro;
    return `<div class="ck-row${(diff<0&&!sc)?' short':''}${(sc&&diff>=0)?' full':''}" data-i="${i}"${(isAb(l)?'ab':'ok')!==tab?' style="display:none"':''}>
      <div class="ck-l"><div class="ck-n">${l.name}</div>
        <div class="ck-s">${sc?`已扫 <b style="color:${diff>=0?'var(--emerald)':'var(--ink)'}">${scanCnt(l.key)}</b>${adj[l.key]?` + 补录 ${adj[l.key]}`:''} / ${l.should} ${l.unit}`:`应送 <b>${l.should}</b> ${l.unit}${ro?'':` · 实际打印 ${l.printed}`}${diff<0?` · <span style="color:var(--red);font-weight:700">少 ${-diff}</span>`:''}`}</div>
        ${sc?`<div class="ck-bar"><i style="width:${Math.min(100,Math.round(v/l.should*100))}%"></i></div>`:''}</div>
      ${ro?`<div class="ck-ro" style="${diff<0?'color:var(--red)':''}">${v}</div>`:`<div class="ck-stp${sc?' sm':''}"><button class="m" ${v<=0?'disabled':''}>−</button>${sc?`<span class="v">${v}</span>`:`<input type="number" inputmode="numeric" min="0" max="${l.cap}" value="${v}">`}<button class="p" ${v>=l.cap?'disabled':''}>+</button></div>`}
    </div>`;};
  const methodTxt=c=>c.method==='scan'?`扫码核货${c.manualAdj?`（手动补录 ${c.manualAdj} 件）`:''}`:'手动核货';
  pushPage({title:ro?'本次核货':'送货核货',subtitle:`${d.warehouse} · ${d.id}`,body:`
    <div style="padding:12px 16px 0">
      ${ro?'':`<div class="ck-seg"><div class="sg ${mode==='scan'?'on':''}" data-m="scan">扫码核货</div><div class="sg ${mode==='manual'?'on':''}" data-m="manual">手动核货</div></div>`}
      ${!ro&&!dvCutoff(d).passed?`<div class="ck-tip">还没到营业截单（${dvCutoff(d).at}），客户还可能下单或改单。现在可以先核，应送变了会提示重新核货。</div>`:''}
      ${st==='stale'&&!ro?`<div class="ck-tip red">核货后<b>应送数量变了</b>（客户下单、取消或改单）。已核的都保留，补齐后再点「确认核货」。</div>`:''}
      ${restored?`<div class="ck-tip">已核 ${restored} 件（含之前在其他手机 / 后台核的），接着扫就行。</div>`:''}
      ${ro?`<div class="ck-tip">${d.check.by} 于 ${d.check.at} ${methodTxt(d.check)}${ckShortA(d)?`，少送 <b style="color:var(--red)">${ckShortA(d)}</b> 件`:'，与应送一致'}。${ckLocked(d)?'仓库已签到，不能再改。':'仓库签到前可以修改或撤回。'}</div>`
        :mode==='scan'?`<div class="ck-scanbtn" id="ck-scan">${svg('scan')||''}<span>扫码</span><em>对着货上的标签逐件扫，扫一张记 1 件</em></div>`
        :`<div class="ck-tip">已按实际打印的标签数带出，对照车上实际装的货，数量对的不用动，只改装少的。</div>`}
      <div class="ck-tabs">${[['ab','异常SKU',abN],['ok','正常SKU',okN]].map(x=>`<div class="t ${x[0]===tab?'on':''}" data-t="${x[0]}">${x[1]} <em>${x[2]}</em></div>`).join('')}</div>
      <div class="ck-abhint" style="${tab==='ab'?'':'display:none;'}margin:2px 0 10px;padding:10px 12px;background:var(--red-soft);border-left:4px solid var(--red);border-radius:10px;font-size:14px;font-weight:700;color:var(--red);line-height:1.5">⚠️ 注：异常SKU表示应送数量和实际打印数量不符</div>
      <div class="ck-list">${ls.map(rowHtml).join('')}<div class="ck-empty" style="${(tab==='ab'?abN:okN)?'display:none;':''}padding:28px 0;text-align:center;font-size:12.5px;color:var(--sub)">暂无</div></div>
      ${ro?'':`<div style="font-size:11.5px;color:var(--sub);line-height:1.65;margin:10px 2px 16px">少送的照现在的少货规则处理，罚款按仓库实际收到的数算。${mode==='scan'?'标签破损扫不出，点该行「+」补上。':''}</div>`}
    </div>`,
    footer:`<div style="width:100%"><div id="ck-sum" style="font-size:12.5px;color:var(--sub);text-align:center;margin-bottom:8px">${sumHtml()}</div>${ro
      ?(ckLocked(d)?`<button class="btn" style="width:100%;background:var(--muted);color:#46604F" disabled>仓库已签到</button>`:`<div style="display:flex;gap:10px"><button class="btn" id="ck-rv" style="flex:1;background:var(--red-soft);color:var(--red)">撤回核货</button><button class="btn primary" id="ck-ed" style="flex:1">修改核货</button></div>`)
      :`<button class="btn primary" style="width:100%" id="ck-ok">确认核货</button>`}</div>`,
    mount:(pg)=>{
      const sumEl=pg.querySelector('#ck-sum');
      const refreshAll=()=>{calc();ls.forEach((_,i)=>refresh(i,true));sumEl.innerHTML=sumHtml();saveDraft();};
      const refresh=(i,noSum)=>{const l=ls[i],row=pg.querySelector(`.ck-row[data-i="${i}"]`);if(!row)return;const w=document.createElement('div');w.innerHTML=rowHtml(l,i);row.replaceWith(w.firstElementChild);bindRow(i);if(!noSum){sumEl.innerHTML=sumHtml();saveDraft();}};
      const bindRow=(i)=>{const row=pg.querySelector(`.ck-row[data-i="${i}"]`);if(!row||ro)return;const l=ls[i];
        row.querySelector('.m').onclick=()=>{
          if(mode==='scan'){if(codes[l.key].length){const c=codes[l.key].pop();ckPushA(d,{kind:'undo',key:l.key,undoScan:true,seq:+String(c).split('|').pop()||null});toast('已撤回最近扫的一张，可重新扫');}else if(adj[l.key]>0){adj[l.key]--;ckPushA(d,{kind:'undo',key:l.key});}else return;calc();}
          else{if(qty[l.key]<=0)return;qty[l.key]--;}refresh(i);};
        row.querySelector('.p').onclick=()=>{if(qty[l.key]>=l.cap)return;if(mode==='scan'){adj[l.key]++;ckPushA(d,{kind:'adj',key:l.key});calc();}else qty[l.key]++;refresh(i);};
        const ip=row.querySelector('input');
        if(ip)ip.onchange=e=>{let v=Math.floor(+e.target.value);if(isNaN(v)||v<0)v=0;if(v>l.cap){v=l.cap;toast(l.cap<l.should?`不能超过实际打印数 ${l.cap}，要多送请先去打印标签`:`不能超过应送 ${l.should}，多带的仓库照收，不用填`);}qty[l.key]=v;refresh(i);};};
      ls.forEach((_,i)=>bindRow(i));
      pg.querySelectorAll('.ck-tabs .t').forEach(b=>b.onclick=()=>{tab=b.dataset.t;
        pg.querySelectorAll('.ck-tabs .t').forEach(x=>x.classList.toggle('on',x===b));
        ls.forEach((l,i)=>{const r=pg.querySelector(`.ck-row[data-i="${i}"]`);if(r)r.style.display=(isAb(l)?'ab':'ok')===tab?'':'none';});
        pg.querySelector('.ck-empty').style.display=(tab==='ab'?abN:okN)?'none':'';
        pg.querySelector('.ck-abhint').style.display=tab==='ab'?'':'none';});
      pg.querySelectorAll('.ck-seg .sg').forEach(b=>b.onclick=()=>{const m=b.dataset.m;if(m===mode)return;
        const t=tot();const go=()=>{delete window.FM_CK_DRAFT[d.id];popPage();setTimeout(()=>ckOpenA(d,true,m),60);};
        if(mode==='manual'&&ls.some(l=>qty[l.key]!==(TL.per[l.key]!=null?Math.min(TL.per[l.key],l.cap):l.cap)))confirmDialog({title:'切换为扫码核货？',body:'这次手动改的数还没提交，切换后不保留；已核的明细都在。',okText:'切换',onOk:go});
        else go();});
      /* ---------- 扫码取景（演示：模拟相机连续扫码）---------- */
      const openScanner=()=>{
        const units=ckUnits(d);
        const m=document.createElement('div');m.className='ck-cam';
        m.innerHTML=`<div class="top"><span class="x">✕</span><span>扫码核货 · ${d.warehouse}</span><span style="width:44px"></span></div>
          <div class="vf"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><div class="ln"></div><div class="hint">把标签二维码放进框内，自动连续识别</div></div>
          <div class="alarm" id="ck-al" style="display:none"></div>
          <div class="res" id="ck-res">准备就绪，开始扫码</div>
          <div class="tally" id="ck-tl"></div>
          <div class="demo"><div class="dm-t">🔬 演示：模拟扫到的标签</div>
            <div class="dm-b"><span data-s="next">下一件</span><span data-s="ten">连扫 10 件</span><span data-s="dup">重复扫</span><span data-s="none">不是本单的标签</span><span data-s="lang">语音：中文</span></div></div>
          <div class="done" id="ck-done">完成，返回核货单</div>`;
        document.querySelector('.phone').appendChild(m);
        const res=m.querySelector('#ck-res'),tl=m.querySelector('#ck-tl'),al=m.querySelector('#ck-al'),dn=m.querySelector('#ck-done');
        const full=()=>ls.every(l=>qty[l.key]>=l.should);
        const paint=()=>{const t=tot();tl.innerHTML=`<b>${t.ck}</b> / ${t.sh} 件`+ls.filter(l=>qty[l.key]<l.should).slice(0,3).map(l=>`<span>${l.name} 差 ${l.should-qty[l.key]}</span>`).join('');
          dn.textContent=full()?'全部扫齐，提交核货':'完成，返回核货单';dn.classList.toggle('go',full());};
        const beep=ok=>{try{navigator.vibrate&&navigator.vibrate(ok?40:[80,60,80]);}catch(e){}};   // 正式实现：成功短提示音 + 震动，报警长提示音 + 双震
        /* 语音提示：计数=「有效」，重复扫=「已扫过」，不是本单 / 非系统标签=「非今日订单标签」；新一次扫码打断上一句。正式实现用 App 内置音频文件，不依赖系统 TTS / 网络 */
        /* 播报语言跟随 App 显示语言（中文 / English），原型用演示区「语音」切换 */
        const VC={};['ok','dup','bad'].forEach(k=>['zh','en'].forEach(l=>{const a=new Audio(`audio/scan_${k}_${l}.mp3?v=20261207f`);a.preload='auto';VC[k+l]=a;}));   // 内置音频 audio/scan_{ok|dup|bad}_{zh|en}.mp3
        let vcCur=null;const voice=k=>{try{if(vcCur){vcCur.pause();vcCur.currentTime=0;}const a=VC[k+(window.FM_VOICE_LANG==='en'?'en':'zh')];a.currentTime=0;vcCur=a;a.play().catch(()=>{});}catch(e){}};   // 新一次打断上一句
        const say=(ok,txt,vc)=>{res.className='res '+(ok?'ok':'err');res.innerHTML=txt;beep(ok);if(vc)voice(vc);};
        const hit=(code)=>{   // 演示协议：备货单|SKU|仓库|送货单|序号（正式以后端 manifest / resolve 为准）
          const p=String(code).split('|');
          const lg=(res,u)=>ckPushA(d,{kind:'scan',key:u?u.key:null,code,seq:u?u.seq:null,res});   /* 每扫一次都记明细，扫错的也记 */
          const u=p[3]===d.id?units.find(x=>x.code===code):null;
          if(!u){lg('not_in');return say(false,'这张不是本送货单的标签，不计数','bad');}
          if(allCodes().has(code)){lg('dup',u);return say(false,`这张已扫过（序号 ${u.seq}），不重复计数`,'dup');}
          const l=ls.find(x=>x.key===u.key);
          if(qty[l.key]>=l.cap){lg('full',u);return say(false,`${l.name} 已扫够 ${l.cap} 件，多带的不用扫`);}
          codes[l.key].push(code);calc();lg('ok',u);say(true,`✓ ${l.name} 序号 ${u.seq} · ${qty[l.key]}/${l.should}`,'ok');};
        const nextUnit=()=>{const s=allCodes();return units.find(u=>!s.has(u.code)&&qty[u.key]<ls.find(x=>x.key===u.key).cap);};
        paint();
        const lb=m.querySelector('[data-s="lang"]');const lt=()=>lb.textContent='语音：'+(window.FM_VOICE_LANG==='en'?'English':'中文');lt();
        m.querySelectorAll('.dm-b span').forEach(b=>b.onclick=()=>{const k=b.dataset.s;
          if(k==='lang'){window.FM_VOICE_LANG=window.FM_VOICE_LANG==='en'?'zh':'en';lt();return;}
          if(k==='next'){const u=nextUnit();if(!u)say(true,'本单已全部扫齐');else hit(u.code);}
          else if(k==='ten'){for(let n=0;n<10;n++){const u=nextUnit();if(!u)break;hit(u.code);}if(!nextUnit())say(true,'本单已全部扫齐');}
          else if(k==='dup'){const c=[...allCodes()].pop();if(!c)say(false,'还没扫过标签，先扫「下一件」');else hit(c);}
          else hit(`${d.pickId}|SKU9999|${d.warehouse}|${d.id}|1`);
          paint();saveDraft();});
        const close=()=>{m.remove();refreshAll();};
        m.querySelector('.x').onclick=close;
        dn.onclick=()=>{const f=full();close();if(f){const ok=pg.querySelector('#ck-ok');ok&&ok.onclick();}};
      };
      const sb=pg.querySelector('#ck-scan');if(sb)sb.onclick=openScanner;
      if(autoScan&&sb&&!restored)setTimeout(openScanner,120);   // 卡片「扫码核货」直接进相机
      const ok=pg.querySelector('#ck-ok');
      if(ok)ok.onclick=()=>{
        if(ckLocked(d)){toast('仓库已签到，不能再修改核货');return;}
        if(mode==='scan'&&tot().sc===0){toast('还没扫任何标签，先点「扫码」开始核货');return;}
        const commit=()=>{const lines={},snap={};ls.forEach(l=>{lines[l.key]=qty[l.key];snap[l.key]=l.should;});
          const manualAdj=mode==='scan'?ls.reduce((a,l)=>a+adj[l.key],0):0;
          ok.classList.add('loading');setTimeout(()=>{const pre=!dvCutoff(d).passed;const tl=ckTallyA(d);if(mode==='manual')ls.forEach(l=>{const cur=Math.min(tl.per[l.key]||0,l.cap);if(tl.per[l.key]==null||cur!==qty[l.key])ckPushA(d,{kind:'manual',key:l.key,from:cur,to:qty[l.key]});});ckPushA(d,{kind:'done',short:ls.reduce((a,l)=>a+Math.max(0,l.should-qty[l.key]),0)});d.check={by:CK_WHO(),at:ckNowA(),lines,snap,method:mode,manualAdj,codes:mode==='scan'?JSON.parse(JSON.stringify(codes)):null,adj:mode==='scan'?{...adj}:null};
            delete window.FM_CK_DRAFT[d.id];const g=ckShortA(d);
            toast(g?`${d.id} 已提交异常核货，少送 ${g} 件，仓库可签到收货`:`${d.id} 已核货，仓库可签到收货`);popPage();rerenderSignin();},350);};
        const gap=ls.reduce((a,l)=>a+l.should-qty[l.key],0);
        if(!gap){commit();return;}
        confirmDialog({title:mode==='scan'?`还有 ${gap} 件没扫到`:`确认少送 ${gap} 件？`,body:ls.filter(l=>qty[l.key]<l.should).map(l=>`${l.name}：应送 ${l.should}，${mode==='scan'?'已核':'实际核货'} ${qty[l.key]}`).join('<br>')+`<br><br>${mode==='scan'?'货在车上只是没扫的，返回接着扫；确实没装的，按少送提交。<br>':''}少送的照现在的少货规则处理：平台有货就替你补上（按自营原价从结算里扣），没货就不补；罚款按仓库实际收到的数算，提前报了也照罚。`,okText:'提交异常核货',onOk:commit});
      };
      const rv=pg.querySelector('#ck-rv');
      if(rv)rv.onclick=()=>confirmDialog({title:'撤回核货？',body:'撤回后变回「核货中」，已扫的明细都保留；要再点确认核货，仓库才能签到收货。',danger:1,okText:'确认撤回',onOk:()=>{ckPushA(d,{kind:'revoke'});delete d.check;toast('已撤回核货');popPage();rerenderSignin();}});
      const ed=pg.querySelector('#ck-ed');
      if(ed)ed.onclick=()=>{popPage();setTimeout(()=>ckOpenA(d,true),60);};
    }});
}
// 伪二维码(25x25 确定性图案)
function qrGrid(seed){let s=(seed||7)+1;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280;};
  const N=25,fin=(r,c)=>{const dr=Math.min(r,N-1-r),dc=Math.min(c,N-1-c);if(r>=N-7&&c<=6)return -1;return -1;};
  let h='';for(let r=0;r<N;r++)for(let c=0;c<N;c++){
    let on;const inFinder=(R,C)=>r>=R&&r<R+7&&c>=C&&c<C+7;
    if(inFinder(0,0)||inFinder(0,N-7)||inFinder(N-7,0)){
      const lr=(inFinder(0,0)?r:inFinder(0,N-7)?r:r-(N-7)),lc=(inFinder(0,0)?c:inFinder(0,N-7)?c-(N-7):c);
      on=(lr===0||lr===6||lc===0||lc===6||(lr>=2&&lr<=4&&lc>=2&&lc<=4));
    }else{on=rnd()>0.52;}
    h+=`<i class="${on?'b':''}"></i>`;}
  return h;}
function qrPopup(title){
  const m=document.createElement('div');m.className='dl-qrmask';
  m.innerHTML=`<div class="dl-qrpop"><div class="ph"><span class="t">${title}</span><span class="x">✕</span></div>
    <div class="qrwrap"><div class="dl-qr">${qrGrid(title.length)}</div></div>
    <div class="cap">向仓库管理人员出示二维码</div></div>`;
  document.querySelector('.phone').appendChild(m);
  m.querySelector('.x').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove();};
}

/* ============ 送货签到（数据源=FM.DB.deliveries；交接归仓库WMS，商家不可点）============ */
function dvStName(d){return {'待送货':'待送货','已预约':'已预约','已签到':'已签到','交接完成':'已入库'}[d.status]||d.status;}
function dvArrived(d){return (d.labels||[]).filter(l=>l.arrived).length;}
const DL_SLOTS=['23:00–02:00','02:00–05:00','06:00–10:00','11:00–14:00','16:00–20:00'];   // 预约送货可选时段
function stChip(t,bg,c){return `<span style="font-size:11px;font-weight:700;padding:2px 9px;border-radius:20px;background:${bg};color:${c}">${t}</span>`;}
// 送货单：预约(booked) 与 签到(signed) 相互独立
// 卡片核货条右侧挂「核货记录」：有记录就出，核货中也能随时查谁扫了什么（与 PC 列表「核货记录」对齐）；操作行已满 4 个按钮，不再往里塞
function ckWithLogA(d,bar){if(!bar||ckStateA(d)==='off'||!(d.ckLog||[]).length)return bar||'';
  bar=bar.replace('<span style="font-weight:500;font-size:12px;opacity:.85">· 核完仓库才能收货</span>','');   // 已开始核货，省掉提示给「核货记录」腾位
  return `<div style="display:flex;gap:8px;align-items:flex-end"><div style="flex:1;min-width:0">${bar}</div><div data-ck="log" style="flex:none;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(5,150,105,.35);color:var(--emerald-2);background:#fff;font-size:13px;font-weight:700;display:flex;align-items:center;cursor:pointer;white-space:nowrap">核货记录</div></div>`;}
function signinCard(d){
  if(d.booked===undefined)d.booked=false;if(d.signed===undefined)d.signed=(d.status==='已签到'||d.status==='交接完成');
  const done=d.status==='交接完成';
  const bkChip=d.booked?stChip('已预约','var(--amber-soft)','var(--amber)'):stChip('未预约','var(--muted)','var(--sub)');
  const sgChip=done?stChip('已入库','var(--mint-soft)','var(--emerald-2)'):(d.signed?stChip('已签到','#E1EBFF','#2563EB'):stChip('未签到','var(--muted)','var(--sub)'));
  return `<div class="dl-card">
    <div class="dl-ch"><span>送货单</span><span class="no">${d.id}</span></div>
    <div style="display:flex;align-items:center;gap:8px;margin:9px 0 3px;flex-wrap:wrap">${ckChipA(d)}${bkChip}${sgChip}${d.booked?`<span style="font-size:11.5px;color:var(--sub)">${d.bookWindow||d.window}</span>`:''}</div>
    <div class="dl-meta"><span class="k">备货单</span><span class="vv" style="font-family:monospace">${d.pickId}</span></div>
    <div class="dl-meta"><span class="k">入库仓库</span><span class="vv">${d.warehouse} · ${d.orderIds.length}单</span></div>
    ${d.signed&&!done?`<div class="dl-meta"><span class="k"></span><span class="vv" style="color:var(--sub)">待仓库扫码交接 <span data-a="wms" style="color:var(--emerald-2);font-weight:600;padding:6px 0 6px 8px;cursor:pointer">🔬 演示：模拟交接</span></span></div>`:''}
    <div class="dl-kbox"><div class="k"><div class="l">应送货(件)</div><div class="v">${dvSku(d).reduce((s,r)=>s+r.qty,0)}</div></div><div class="k"><div class="l">${done?'实收(件)':'已入库(件)'}</div><div class="v" ${dvGapQty(d)?'style="color:var(--red)"':''}>${dvSku(d).reduce((s,r)=>s+r.inQty,0)}</div></div><div class="k"><div class="l">平台补采(件)</div><div class="v" ${dvReplQty(d)>0?'style="color:var(--amber)"':''}>${dvReplQty(d)}</div></div></div>
    ${(()=>{const rs=dvSku(d),ov=rs.reduce((a,r)=>a+Math.max(0,r.inQty-r.qty),0);const err=whrOf(d.id).some(r=>r.type==='送错');
      return (ov||err)?`<div style="display:flex;align-items:center;gap:8px;margin-top:11px;flex-wrap:wrap">${err?stChip('有错货','var(--red-soft)','var(--red)'):''}${ov?stChip('多收 '+ov+' 件·已入寄存','var(--amber-soft)','#B45309'):''}</div>`:'';})()}
    ${done?`<div style="display:flex;align-items:center;gap:8px;margin-top:11px;flex-wrap:wrap">${dvGapQty(d)
      ?(dvShortQty(d)?stChip('少送 '+dvShortQty(d)+' 件','var(--red-soft)','var(--red)'):'')+(dvQualQty(d)?stChip('品质问题 '+dvQualQty(d)+' 件','var(--amber-soft)','#B45309'):'')
      :stChip('收货清点 · 足额收货','var(--mint-soft)','var(--emerald-2)')}</div>`:''}
    ${d.printed?`<div style="display:flex;align-items:center;gap:6px;margin-top:10px;font-size:11.5px;color:var(--emerald-2);font-weight:600">🖨️ 已打印 ${d.printedAt||''}</div>`:''}
    ${ckWithLogA(d,(()=>{const s=ckStateA(d);
      const P=ckTallyA(d);
      if((s==='todo'||s==='stale')&&!d.signed)return `<div class="ck-go${s==='stale'?' red':''}" data-ck="go">${s==='stale'?'应送变了，去补核':(P.done?`继续扫码 · 已核 ${P.done}/${P.tot}`:'扫码核货')}<span style="font-weight:500;font-size:12px;opacity:.85">· 核完仓库才能收货</span></div>`;
      if(s==='done'&&d.check)return `<div class="ck-done" data-ck="view"><span style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${P.scan?stChip('扫码核货','#E1EBFF','#2563EB'):''}${P.manual?stChip('手动核货','var(--muted)','#46604F'):''}<span>已核 <b>${P.done}</b>/${P.tot} · 最后核货 ${((d.ckLog||[]).filter(x=>x.kind!=='revoke').pop()||{}).at||d.check.at}${ckShortA(d)?` · <b style="color:var(--red)">少送 ${ckShortA(d)}</b>`:''}</span></span><span style="color:var(--emerald);font-weight:700;white-space:nowrap">${ckLocked(d)?'查看':'查看/修改'} ›</span></div>`;
      return '';})())}
    <div class="dl-acts">${done
      ?`<div class="a" data-a="detail">查看详情</div>`
      :`${dvCutoff(d).passed
          ?`<div class="a ${ckBlockedA(d)?'':'key'}" data-a="print">${d.printed?'重新打印':'打印'}</div>`
          :`<div class="a" data-a="print-off" style="opacity:.42">打印</div>`
        }${d.signed?'':`<div class="a" data-a="${d.booked?'bookmenu':'book'}">${d.booked?'改约/取消':'预约送货'}</div><div class="a" data-a="sign">签到码</div>`}<div class="a" data-a="detail">详情</div>`}</div>
  </div>`;
}
/* ============================================================
   送货单打印（截单后可打印，打印纸含签到二维码）—— 与 PC pc-modules/delivery.js 同源同口径
   截单口径：送货单内容在【营业截单】后才固定，截单前客户仍可下单/改单，故截单前禁用打印。
   截单时刻 = 送达日【前一日】的营业截止时间（即当日截单时间）。
   营业时间由商家在【PC 端 › 店铺管理 › 营业管理】维护（PC DB.bizCfg）；App 端只读，此处内置同值副本。
============================================================ */
const BIZ_WEEK={'周一':'15:00','周二':'15:00','周三':'15:00','周四':'15:00','周五':'15:00','周六':'12:00','周日':''};
const PLATFORM_CUTOFF='18:00';
const WD=['周日','周一','周二','周三','周四','周五','周六'];
function prevBizDay(mmdd){
  if(!mmdd)return null;
  const m=String(mmdd).match(/(\d{1,2})-(\d{1,2})/); if(!m)return null;
  const dt=new Date(2026,+m[1]-1,+m[2]); dt.setDate(dt.getDate()-1);
  const pad=n=>String(n).padStart(2,'0');
  return {date:pad(dt.getMonth()+1)+'-'+pad(dt.getDate()), wd:WD[dt.getDay()], js:dt};
}
function dvCutoff(d){
  const prev=prevBizDay(d.deliver);
  let end=PLATFORM_CUTOFF, wd='';
  if(prev){wd=prev.wd; const e=BIZ_WEEK[wd]; if(e)end=e;}
  const at=prev?`${prev.date} ${end}`:'—';
  if(window.FM.DB.delivDemoPreCutoff)return {at,wd,end,passed:false};
  let passed=true;
  if(prev){const [hh,mm]=end.split(':').map(Number);const c=new Date(prev.js);c.setHours(hh||0,mm||0,0,0);passed=Date.now()>=c.getTime();}
  return {at,wd,end,passed};
}
// 打印纸商品明细：复用既有 dvSku(d)（已覆盖 demoLines 与 labels 两种来源）。
// ⚠️ 不要单独从 d.labels 聚合：部分单的 labels 只是标签张数占位，无商品名/数量。
function dvPrint(d){
  const cf=dvCutoff(d);
  if(!cf.passed){toast(`未到营业截单时间（${cf.at}），送货单内容可能还会变动，暂不可打印`);return;}
  const items=dvSku(d), totalQty=items.reduce((a,x)=>a+(+x.qty||0),0);
  // dvSku 的 code 是【标签码】(LBL-<订单后5位>-<SKU后4位>)，打印纸要的是 SKU 编码，与 PC 保持一致
  const skuOf=x=>{const m=String(x.code||'').match(/(\d{4})$/);return m?('SKU'+m[1]):(x.code||'—');};
  const now=new Date(),pad=n=>String(n).padStart(2,'0');
  const printedAt=`${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const row=(k,v)=>`<div style="display:flex;padding:6px 0;border-bottom:1px solid #EEE;font-size:12.5px"><span style="width:82px;color:#666;flex:0 0 82px">${k}</span><span style="font-weight:600;color:#111">${v}</span></div>`;
  pushPage({title:'打印送货单',body:`
    <div style="padding:14px 16px 20px">
      <div style="background:#fff;border-radius:10px;padding:20px 18px;box-shadow:var(--sh-sm);color:#111">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:14px">
          <div style="min-width:0">
            <div style="font-size:17px;font-weight:800">Food Max 送货单</div>
            <div style="font-size:10px;color:#666;letter-spacing:1px;margin-top:2px">DELIVERY NOTE</div>
            <div style="font-size:14px;font-weight:700;margin-top:8px;font-family:monospace;word-break:break-all">${d.id}</div>
          </div>
          <div style="text-align:center;flex:0 0 auto;margin-left:10px">
            <div class="dl-qr" style="width:96px;height:96px">${qrGrid((d.id||'').length+3)}</div>
            <div style="font-size:10px;font-weight:700;margin-top:5px">送货签到码</div>
          </div>
        </div>
        ${row('商家','鲜丰食材 Fresh Harvest')}
        ${row('入库仓库',d.warehouse)}
        ${row('营业截单',`${cf.at}${cf.wd?`（${cf.wd}）`:''} · 已截单`)}
        <div style="font-size:12.5px;font-weight:700;margin:16px 0 6px">商品明细</div>
        <table style="width:100%;font-size:11.5px;border-collapse:collapse">
          <thead><tr style="background:#F3F4F6">
            <th style="text-align:left;padding:5px 6px;border:1px solid #ddd">SKU 编码</th>
            <th style="text-align:left;padding:5px 6px;border:1px solid #ddd">商品名称</th>
            <th style="text-align:right;padding:5px 6px;border:1px solid #ddd;width:76px">送货数量</th>
          </tr></thead>
          <tbody>${items.length?items.map(x=>`<tr>
            <td style="padding:5px 6px;border:1px solid #ddd;font-family:monospace">${skuOf(x)}</td>
            <td style="padding:5px 6px;border:1px solid #ddd">${x.name||'—'}</td>
            <td style="padding:5px 6px;border:1px solid #ddd;text-align:right"><b>${x.qty}</b> ${x.unit||'件'}</td>
          </tr>`).join(''):`<tr><td colspan="3" style="padding:12px;border:1px solid #ddd;text-align:center;color:#888">暂无商品明细</td></tr>`}
          <tr style="background:#FAFAFA;font-weight:700"><td colspan="2" style="padding:5px 6px;border:1px solid #ddd">合计</td><td style="padding:5px 6px;border:1px solid #ddd;text-align:right">${totalQty}</td></tr>
          </tbody>
        </table>
        <div style="display:flex;gap:14px;margin-top:20px;font-size:11px;color:#333">
          <div style="flex:1;border-top:1px solid #999;padding-top:5px">送货人签字</div>
          <div style="flex:1;border-top:1px solid #999;padding-top:5px">仓库收货签字</div>
        </div>
        <div style="margin-top:12px;font-size:10px;color:#888;border-top:1px dashed #ccc;padding-top:7px">打印时间 ${printedAt}　|　到仓出示本单由仓库扫码签到</div>
      </div>
    </div>`,
    footer:`<button class="btn primary" style="width:100%" id="dl-doprint">🖨️ 打印</button>`,
    mount:(pg)=>{pg.querySelector('#dl-doprint').onclick=()=>{
      d.printed=true; d.printedAt=printedAt.slice(5);
      toast('送货单已打印（含签到二维码）'); popPage(); rerenderSignin();};}
  });
}
function dvBookSheet(d){sheet(DL_SLOTS.map(s=>({label:`预约 ${s}${(d.bookWindow||d.window)===s?'　✓':''}`,onClick:()=>{d.booked=true;d.bookWindow=s;toast('已预约送货 '+s);rerenderSignin();}})));}
// 签到码：商家出示，由【仓库人员扫码确认】，商家端不做签到确认操作（演示用"模拟仓库扫码"）
/* 仓库白班/夜班联系人（签到码、提货码共用）：一人一行+右侧拨号、标人数、每班超 3 人折叠「还有 N 人」；某班没人显示「—」 */
function shiftContactsA(wh){const rv=RECV[wh]||{};
  const tel='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>';
  // 多人：一人一行（姓名+电话同行、右侧拨号），每班超过 3 人折叠「还有 N 人」，不让联系人把签到码页拉得太长
  const one=v=>{const i=v.indexOf(' ');const nm=i>0?v.slice(0,i):v,ph=i>0?v.slice(i+1):'';
    return `<div style="display:flex;align-items:center;gap:10px;min-height:48px;border-top:1px solid #F1F4EE"><span style="font-size:14px;font-weight:600;min-width:52px">${nm}</span><span style="flex:1;font-size:13px;color:var(--sub);font-family:monospace">${ph}</span>${ph?`<a class="sq-call" data-ph="${ph}" style="flex:none;width:36px;height:36px;border-radius:50%;background:var(--mint-soft);color:var(--emerald-2);display:flex;align-items:center;justify-content:center">${tel}</a>`:''}</div>`;};
  const grp=(ic,label,color,arr)=>{arr=arr||[];const fold=arr.length>3;
    return `<div style="padding:12px 0 4px"><div style="display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:${color};margin-bottom:4px">${ic} ${label}<span style="font-weight:400;color:var(--sub)">· ${arr.length} 人</span></div>${arr.length?arr.slice(0,3).map(one).join('')+(fold?`<div class="sq-more" style="display:none">${arr.slice(3).map(one).join('')}</div><div class="sq-fold" style="min-height:44px;display:flex;align-items:center;justify-content:center;border-top:1px solid #F1F4EE;font-size:13px;color:var(--emerald-2);font-weight:600">还有 ${arr.length-3} 人 ▾</div>`:''):'<div style="font-size:13px;color:var(--sub);padding:8px 0">—</div>'}</div>`;};
  return grp('☀︎','白班联系人','#A9711F',rv.d)+'<div style="height:1px;background:#EDF1E9"></div>'+grp('☾','夜班联系人','#2563EB',rv.n);}
function bindShiftContactsA(root){
  root.querySelectorAll('.sq-call').forEach(a=>a.onclick=()=>toast('拨打 '+a.dataset.ph));
  root.querySelectorAll('.sq-fold').forEach(f=>f.onclick=()=>{f.previousElementSibling.style.display='block';f.remove();});}
// 移动端：全屏页而非弹窗——到仓门口举着手机给仓管扫，二维码要大、单号要醒目；
// 拦截提示置顶；联系人可一键拨号；演示按钮放底部拇指区。字段与 PC 同口径。
function dvSignQR(d){
  const blocked=ckBlockedA(d);
  const stat=(k,v)=>`<div style="flex:1;text-align:center;padding:4px 0"><div style="font-size:22px;font-weight:800;font-family:monospace">${v}</div><div style="font-size:11.5px;color:var(--sub);margin-top:2px">${k}</div></div>`;
  pushPage({title:'到仓签到码',body:`<div style="padding:12px 16px 20px">
    ${blocked?`<div style="display:flex;align-items:center;gap:10px;background:var(--red-soft);color:var(--red);border-radius:14px;padding:10px 10px 10px 14px;margin-bottom:12px"><div style="flex:1;font-size:12.5px;line-height:1.5">本单<b>${ckStateA(d)==='stale'?'应送变了，要重新核货':'还没核货'}</b>，仓库扫码会被拦截</div><button id="sq-ck" style="flex:none;height:36px;padding:0 14px;border:none;border-radius:18px;background:var(--red);color:#fff;font-size:13px;font-weight:700">去核货</button></div>`:''}
    <div style="background:#fff;border-radius:18px;box-shadow:var(--sh-sm);padding:18px 16px 16px;text-align:center">
      <div style="font-size:13px;color:var(--sub)">${d.warehouse}</div>
      <div style="display:inline-block;margin-top:12px;padding:12px;border:1px solid #E3EADF;border-radius:14px;background:#fff"><div class="dl-qr" style="width:232px;height:232px">${qrGrid((d.id||'').length+3)}</div></div>
      <div style="font-size:20px;font-weight:800;font-family:monospace;letter-spacing:.5px;margin-top:12px">${d.id}</div>
      <div style="font-size:12px;color:var(--sub);margin-top:4px">请向仓库人员出示，由其扫码完成签到</div>
      <div style="display:flex;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid #EDF1E9">${stat('应送货(件)',dvSku(d).reduce((s,r)=>s+r.qty,0))}<div style="width:1px;height:32px;background:#EDF1E9"></div>${stat('订单数',d.orderIds.length)}</div>
    </div>
    <div style="background:#fff;border-radius:18px;box-shadow:var(--sh-sm);padding:6px 16px;margin-top:12px">
      ${shiftContactsA(d.warehouse)}
    </div></div>`,
    footer:`<button class="btn ghost" id="sq-sim">🔬 演示：模拟仓库扫码签到</button>`,
    mount:p=>{
      const ck=p.querySelector('#sq-ck');if(ck)ck.onclick=()=>{popPage();ckOpenA(d);};
      bindShiftContactsA(p);
      p.querySelector('#sq-sim').onclick=()=>{
        if(ckBlockedA(d)){confirmDialog({title:'签到被拦截',body:`仓库扫码结果：<b>${ckStateA(d)==='stale'?'应送数量变了，要重新核货':'商家还没核货'}</b>，暂不能签到收货。请打开 App「送货签到」核货，核完仓库再扫码。`,okText:'去核货',onOk:()=>{popPage();ckOpenA(d);}});return;}
        d.signed=true;d.signTime=d.signTime||'00:12';popPage();toast('仓库已扫码确认签到，待逐张核验交接入仓');rerenderSignin();};
    }});
}
function bindSignin(el,d){
  el.querySelectorAll('[data-ck]').forEach(b=>b.onclick=()=>{const k=b.dataset.ck;if(k==='log')return ckRecSheetA(d,'');ckOpenA(d,k==='go',null,k==='go');});
  const wm=el.querySelector('[data-a=wms]');if(wm)wm.onclick=()=>{(d.labels||[]).forEach(l=>l.arrived=true);window.FM.deliveryHandover(d.id);toast('【演示】已交接入仓');rerenderSignin();};
  el.querySelectorAll('.dl-acts .a').forEach(b=>b.onclick=()=>{const a=b.dataset.a;
    // 签到与预约相互独立；签到由仓库扫码确认，商家端只出示签到码
    if(a==='print')dvPrint(d);
    else if(a==='print-off'){const cf=dvCutoff(d);toast(`未到营业截单时间（${cf.at}${cf.wd?' '+cf.wd:''}），截单后送货单内容才固定，届时可打印`);}
    else if(a==='sign')dvSignQR(d);
    else if(a==='book')dvBookSheet(d);
    else if(a==='bookmenu')sheet([{label:'改约时段',onClick:()=>dvBookSheet(d)},{label:'取消预约',danger:1,onClick:()=>{d.booked=false;d.bookWindow='';toast('已取消预约，仍可到仓直接签到');rerenderSignin();}}]);
    else if(a==='detail')openSignDetail(d);

  });
}
let _signList=null;
function rerenderSignin(){if(_signList)renderSigninInto(_signList);}
function renderSigninInto(list){
  const DL=window.FM.DB.deliveries||[];
  list.innerHTML=skel(2);
  setTimeout(()=>{
    if(!DL.length){list.innerHTML=`<div class="empty"><div class="ei">${svg('sign')}</div><h4>暂无送货单</h4><p>电脑端打印首个标签后，系统按入库仓库自动生成送货单</p></div>`;return;}
    list.innerHTML='';
    DL.forEach(d=>{const w=document.createElement('div');w.innerHTML=signinCard(d);const c=w.firstElementChild;list.appendChild(c);bindSignin(c,d);});
  },420);
}
function ensureDelivDemoA(){
  if(window.FM.ensureDeliveriesFromPrint)window.FM.ensureDeliveriesFromPrint(); // 电脑端打印首标签→自动生成送货单(演示)
  if(!window.FM.DB._delivDemo){window.FM.DB._delivDemo=true;const DL=window.FM.DB.deliveries||[];   // 演示预约/签到解耦的各种态
    if(DL[0]){DL[0].booked=true;DL[0].bookWindow='23:00–02:00';}          // 已预约·未签到
    if(DL[1]){DL[1].signed=true;DL[1].signTime='00:12';}                  // 未预约·已签到(仓库已扫码)
    // 已入库并完成收货清点·少货：缺口由平台自营现货补货，对应「平台补采」的补货单（与 PC 同数据）
    DL.push(
      {id:'SH20260628004',pickId:'JH20260628004',warehouse:'盛港DC',deliver:'06-28',window:'02:00–05:00',orderIds:['#SG20260628011'],labels:[],should:20,
       status:'交接完成',booked:true,bookWindow:'02:00–05:00',signed:true,signTime:'00:52',receiptTime:'2026-06-28 01:06',
       demoLines:[{code:'LBL-x-8801',name:'小棠菜',unit:'件',qty:20,recvQty:18}]},
      {id:'SH20260629005',pickId:'JH20260629005',warehouse:'兀兰DC',deliver:'06-29',window:'02:00–05:00',orderIds:['#SG20260629004'],labels:[],should:30,
       status:'交接完成',booked:true,bookWindow:'02:00–05:00',signed:true,signTime:'02:41',receiptTime:'2026-06-29 03:24',
       demoLines:[{code:'LBL-x-8804',name:'空心菜',unit:'件',qty:30,recvQty:34}]},   // 多收 4：商家多送，仓库照收入寄存（BR-16c）
      // 没有少送、只有品质问题 2 件
      {id:'SH20260522001',pickId:'JH20260522001',warehouse:'盛港DC',deliver:'05-22',window:'12:00–16:00',orderIds:['#SG20260522006'],labels:[],should:12,
       status:'交接完成',booked:true,bookWindow:'12:00–16:00',signed:true,signTime:'12:20',receiptTime:'2026-05-22 13:42',
       demoLines:[{code:'LBL-x-8803',name:'菠菜',unit:'件',qty:12,recvQty:10,qualityQty:2}]},
      // 少送 9 件 + 品质问题 3 件
      {id:'SH20260518001',pickId:'JH20260518001',warehouse:'裕廊DC',deliver:'05-18',window:'23:00–02:00',orderIds:['#SG20260518009'],labels:[],should:60,
       status:'交接完成',booked:true,bookWindow:'23:00–02:00',signed:true,signTime:'01:35',receiptTime:'2026-05-18 02:18',
       demoLines:[{code:'LBL-x-8811',name:'鲜鸡蛋',unit:'件',qty:60,recvQty:48,qualityQty:3}]},
      // 截单后取消的退货单关联的送货单（与 PC 同数据）
      retDnA('SH20261213006','#SG20261213018',-6,null,[['8806','上海青','件',10]]),
      retDnA('SH20261211008','#SG20261211015',-49,-48,[['8875','生菜','包',10,6]]),
      retDnA('SH20261212003','#SG20261212009',-21,-20,[['8813','芥蓝','件',6,6],['8806','上海青','件',8,4]]),
      retDnA('SH20261209011','#SG20261209021',-71,-70,[['8866','菜心','件',10,9]])
    );}
}
function retDnA(id,oid,sign,recv,rows){return {id,pickId:id.replace('SH','JH'),warehouse:'裕廊DC',deliver:relTs(sign).slice(5,10),window:'02:00–05:00',orderIds:[oid],labels:[],should:rows.reduce((a,r)=>a+r[3],0),
  status:recv==null?'待送货':'交接完成',booked:true,bookWindow:'02:00–05:00',signed:true,signTime:relTs(sign).slice(11,16),...(recv==null?{}:{receiptTime:relTs(recv)}),
  demoLines:rows.map(r=>({code:'LBL-x-'+r[0],name:r[1],unit:r[2],qty:r[3],...(r[4]==null?{}:{recvQty:r[4]})}))};}
function openSignin(){
  ensureDelivDemoA();
  pushPage({title:'送货签到',body:`
    <div class="dl-banner"><span>送货单由<b>电脑端打印首个标签</b>时按入库仓库自动生成（移动端不打印标签）。<b>预约与签到相互独立</b>；签到由<b>仓库扫码</b>核验交接入仓。${ckOnA()?'<br><b>送货前先核货</b>：送货单生成后就能核货（截单前也能先核，应送变了要重核），对照车上的货逐个 SKU 核数量（按实际打印数带出），核完仓库才能扫码签到；每次核货都留记录。':''}</span></div>
    <div class="dl-list" id="dl-sgl"></div>`,
    mount:(p)=>{
      _signList=p.querySelector('#dl-sgl');renderSigninInto(_signList);
    }});
}

/* ============ 送货单详情（条码逐张 + 交接由仓库WMS，演示占位）============ */
/* 按线上 App 还原：字段 / 文案以 merchant-app origin/main apps/mobile/src/modules/delivery/DeliveryDetailScreen.tsx 为准，不自行加区块。
   本期改动只有三处：「下单/预约」与右侧应送合并为「应送」；单据信息加「收货结果」；商品行加「少送 / 品质问题」。 */
const dvFullA=at=>at?(/^\d{4}-/.test(at)?at:'2026-'+at):'';
function openSignDetail(d){
  const meta=RECV[d.warehouse]||{},rows=dvSku(d),inb=d.status==='交接完成',skuFrom=c=>'SKU'+String(c||'').split('-').pop();
  const tot=rows.reduce((s,r)=>s+r.qty,0),totIn=rows.reduce((s,r)=>s+r.inQty,0);
  const row=(k,v)=>`<div style="display:flex;justify-content:space-between;align-items:center;gap:16px;padding:12px 0;font-size:14px;border-bottom:1px solid #F8FAFC"><span style="color:var(--sub);flex:none">${k}</span><span style="text-align:right;font-weight:500;word-break:break-all">${v}</span></div>`;
  const sec=(t,inner)=>`<div style="margin:12px 16px 0;background:#fff;border-radius:12px;padding:4px 16px"><div style="padding:12px 0;font-size:14px;font-weight:600;border-bottom:1px solid #F1F5F9">${t}</div>${inner}</div>`;
  const cs=ckStateA(d),ck={todo:'待核货',stale:'需重新核货',done:'已核货',none:'未核货'}[cs],canRec=['todo','stale','done'].includes(cs),pg=ck?ckTallyA(d):null;
  const chip=t=>`<span style="background:#F1F5F9;border-radius:4px;padding:2px 6px">${t}</span>`;
  const ckHtml=ck?`<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:12px;font-weight:400;color:var(--sub)"><span style="font-size:14px;font-weight:500;color:#0F172A">${ck}</span>${canRec?`
    <span style="display:flex;align-items:center;gap:8px"><span style="width:64px;height:6px;border-radius:9px;background:#F1F5F9;overflow:hidden"><span style="display:block;height:100%;width:${pg.tot?Math.min(100,pg.done/pg.tot*100):0}%;background:var(--emerald)"></span></span>${pg.done}/${pg.tot}</span>
    <span>扫码 ${pg.scan} · 手动 ${pg.manual}</span>
    ${pg.scan||pg.manual?`<span style="display:flex;gap:4px">${pg.scan?chip('扫码核货'):''}${pg.manual?chip('手动核货'):''}</span>`:''}
    ${d.check?`<span>${d.check.by} 于 ${dvFullA(d.check.at)} 提交</span>`:''}
    <span class="ck-rec" style="color:var(--emerald-2);font-weight:600;cursor:pointer;padding:6px 0">核货记录</span>`:''}</div>`:'';
  const res=!inb?'待清点':dvGapQty(d)?`<span style="display:inline-flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${dvShortQty(d)?stChip('少送 '+dvShortQty(d)+' 件','var(--red-soft)','var(--red)'):''}${dvQualQty(d)?stChip('品质问题 '+dvQualQty(d)+' 件','var(--amber-soft)','#B45309'):''}</span>`:'足额收货';
  const fine=dvFineWaived(d).all?'已免罚':!inb?'—':dvFineAmt(d)>0?`S$${dvFineAmt(d).toFixed(2)}${dvFineWaived(d).qty?`（报缺免罚 ${dvFineWaived(d).qty} 件）`:''}`:'无';
  const foot=inb?'已收货':dvCutoff(d).passed?'待仓库交接':'备货中';
  let codes=[];
  pushPage({title:'送货单详情',navbar:true,body:`
    ${sec('单据信息',
      row('送货单号',d.id)+row('来源单号(备货单)',d.pickId||'—')+row('入库仓库',d.warehouse)+row('送达时段',d.window||'—')+
      row('应送货',tot)+row('已入库',inb?totIn:0)+
      row('清点时间',inb?(d.receiptTime||''):'')+row('收货结果',res)+
      row('补采数量',!inb?'待清点':dvReplQty(d))+row('缺货罚款',fine)+
      row('签到时间',(d.signed||inb)?`${dvFullA(d.deliver)} ${d.signTime||'00:12'}`:'未签到')+
      row('交接时间',inb?(d.receiptTime||dvFullA(d.deliver)):'未交接')+
      (ck?row('核货',ckHtml):''))}
    ${sec('交货地点信息',row('入库仓库',d.warehouse)+row('详细地址',ADDR[d.warehouse]||'—')+`<div class="dl-shift">${shiftContactsA(d.warehouse)}</div>`)}
    ${sec('商品明细 · 按 SKU 件数',`
      <div style="padding-top:8px;font-size:12px;color:var(--sub)">共 ${rows.length} 个 SKU</div>
      <div style="display:flex;gap:8px;padding:12px 0"><input class="dl-q" type="search" placeholder="搜索商品名称 / SKU编码" style="flex:1;min-width:0;box-sizing:border-box;height:40px;border:1px solid #E2E8F0;border-radius:8px;padding:0 12px;font-size:14px;background:#fff"><div class="dl-codes" style="flex:none;height:40px;box-sizing:border-box;display:flex;align-items:center;border:1px solid #E2E8F0;border-radius:8px;padding:0 12px;font-size:13px;color:var(--sub);cursor:pointer">SKU 编码（批量）</div></div>
      ${rows.map(r=>{const v=ck?ckTallyA(d).per[r.name]:null;return `<div class="dl-ln" data-sku="${skuFrom(r.code)}" data-q="${(skuFrom(r.code)+' '+r.name).toLowerCase().replace(/"/g,'')}" style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid #F8FAFC">
        <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:500">${r.name}</div>
          <div style="margin-top:4px;font-size:12px;color:var(--sub)">已入库 ${inb?r.inQty:0}</div>
          ${inb&&dvLineGap(r)?`<div style="margin-top:4px;font-size:12px;font-weight:600;display:flex;gap:12px">${dvLineShort(r)?`<span style="color:var(--red)">少送 ${dvLineShort(r)}</span>`:''}${dvLineQual(r)?`<span style="color:#B45309">品质问题 ${dvLineQual(r)}</span>`:''}</div>`:''}
          ${ck?`<div style="margin-top:4px;font-size:12px;${v!=null&&v<r.qty?'color:var(--red);font-weight:600':'color:var(--sub)'}">实际核货 ${v==null?'—':v}</div>`:''}</div>
        <div style="flex:none;display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between"><span style="font-size:14px;font-weight:600">应送 ${r.qty}</span>${canRec?`<span class="ck-rec" data-k="${r.name}" style="margin-top:8px;min-height:32px;display:flex;align-items:center;border:1px solid rgba(5,150,105,.3);background:var(--mint-soft);border-radius:99px;padding:0 10px;font-size:12px;font-weight:600;color:var(--emerald-2);cursor:pointer">核货记录 ›</span>`:''}</div></div>`;}).join('')}
      <div class="dl-none" style="display:${rows.length?'none':''};padding:24px 0;text-align:center;font-size:14px;color:var(--sub)">${rows.length?'没有匹配的商品':'暂无商品明细'}</div>`)}
    <div style="height:16px"></div>`,
    footer:`<div style="height:44px;border-radius:8px;background:#F1F5F9;color:#64748B;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600">${foot}</div>`,
    mount:p=>{
      bindShiftContactsA(p);
      p.querySelectorAll('.ck-rec').forEach(e=>e.onclick=()=>ckRecSheetA(d,e.dataset.k||''));
      const q=p.querySelector('.dl-q'),cb=p.querySelector('.dl-codes');
      const flt=()=>{const k=q.value.trim().toLowerCase();let n=0;p.querySelectorAll('.dl-ln').forEach(e=>{const hit=(!k||e.dataset.q.includes(k))&&(!codes.length||codes.includes(e.dataset.sku));e.style.display=hit?'flex':'none';if(hit)n++;});p.querySelector('.dl-none').style.display=n?'none':'';};
      q.oninput=flt;
      cb.onclick=()=>dvCodesSheetA(codes,c=>{codes=c;cb.textContent=c.length?`${c.length} 个 SKU`:'SKU 编码（批量）';cb.style.color=cb.style.borderColor=c.length?'var(--emerald)':'';if(!c.length){cb.style.color='var(--sub)';cb.style.borderColor='#E2E8F0';}flt();});
    }});
}
function dvSheetA(html){const m=document.createElement('div');m.className='sheet-mask';m.innerHTML=`<div class="sheet" style="padding:4px 20px 20px;box-sizing:border-box;max-height:85%;display:flex;flex-direction:column">${html}</div>`;
  document.querySelector('.phone').appendChild(m);m.onclick=e=>{if(e.target===m)m.remove();};return m;}
const dvSheetHd=t=>`<div style="flex:none;height:56px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line)"><b style="font-size:16px">${t}</b><span class="x" style="font-size:14px;color:var(--sub);cursor:pointer;padding:12px 0;flex:none">取消</span></div>`;
// 批量输入 SKU 编码（线上 SkuCodesSheet：换行输入、自动去重、最多 10 个）
function dvCodesSheetA(cur,done){
  const m=dvSheetA(dvSheetHd('批量输入 SKU 编码')+`<textarea rows="6" placeholder="批量输入 SKU 编码，换行输入多个。" style="margin-top:12px;width:100%;box-sizing:border-box;border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;font-size:14px;font-family:inherit">${cur.join('\n')}</textarea>
    <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--sub);margin:8px 0"><span>重复内容自动过滤</span><span class="n"></span></div><div class="e" style="display:none;font-size:13px;color:var(--red);margin-bottom:8px">最多支持 10 个 SKU 编码</div>
    <button class="btn primary ok" style="width:100%">确定</button>`);
  const ta=m.querySelector('textarea'),ok=m.querySelector('.ok'),parse=()=>[...new Set(ta.value.split(/[\s,，;；]+/).filter(Boolean))];
  const cnt=()=>{const n=parse().length;m.querySelector('.n').textContent=`已输入 ${n}/10 条`;m.querySelector('.e').style.display=n>10?'':'none';ok.disabled=n>10;};
  ta.oninput=cnt;cnt();m.querySelector('.x').onclick=()=>m.remove();ok.onclick=()=>{const c=parse();m.remove();done(c);};
}
// 核货记录（线上 CheckRecordSheet）：按商品筛选 + 时间正倒序；只列扫码 / 删除扫码 / 手动改数
function ckRecSheetA(d,key){
  let desc=true;const ls=ckLinesA(d);
  const m=dvSheetA(dvSheetHd(`核货记录 · ${d.id}`)+`<div style="flex:none;display:flex;gap:8px;padding:12px 0"><select style="flex:1;min-width:0;height:40px;border:1px solid #E2E8F0;border-radius:8px;padding:0 10px;font-size:14px;background:#fff"><option value="">全部商品</option>${ls.map(l=>`<option value="${l.key}" ${l.key===key?'selected':''}>${l.name}</option>`).join('')}</select><div class="o" style="flex:none;height:40px;box-sizing:border-box;display:flex;align-items:center;border:1px solid #E2E8F0;border-radius:8px;padding:0 12px;font-size:14px;cursor:pointer"></div></div><div class="l" style="height:420px;min-height:0;overflow-y:auto"></div>`);
  const draw=()=>{m.querySelector('.o').textContent=desc?'最新在前':'最早在前';
    const rs=(d.ckLog||[]).filter(x=>x.key&&(!key||x.key===key)).map(x=>({x,act:x.kind==='scan'?(x.res==='ok'?'扫码 +1':''):x.kind==='adj'?'手动 +1':x.kind==='undo'?(x.undoScan?'删除扫码 -1':'手动 -1'):(x.kind==='manual'&&x.to!==x.from)?`手动 ${x.to>x.from?'+':''}${x.to-x.from}`:''})).filter(r=>r.act);
    if(desc)rs.reverse();
    m.querySelector('.l').innerHTML=rs.map(({x,act})=>`<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div style="font-size:12px;color:var(--sub)">${dvFullA(x.at)}</div><div style="font-size:15px">${(ls.find(l=>l.key===x.key)||{name:x.key}).name}</div><div style="display:flex;justify-content:space-between;margin-top:4px;font-size:14px"><b style="font-weight:500">${act}</b><span style="color:var(--sub)">${x.by}</span></div></div>`).join('')||'<div style="padding:40px 0;text-align:center;font-size:14px;color:var(--sub)">暂无核货记录</div>';};
  m.querySelector('select').onchange=e=>{key=e.target.value;draw();};m.querySelector('.o').onclick=()=>{desc=!desc;draw();};m.querySelector('.x').onclick=()=>m.remove();draw();
}

/* ============ 交货进度 ============ */
const PROG=[
 {dept:'新加坡事业部',total:1104,whs:[
   {n:'裕廊DC',time:'06-30 23:00-02:00',type:'recv',should:33,recv:0,wait:33,batch:'早批次10',undeliv:'未送货33件'},
   {n:'兀兰DC（配送商）',time:'06-30 23:00-02:00',type:'print',should:5,print:5,deliv:0,wait:5,batch:'早批次3',undeliv:'未送货5件'},
   {n:'盛港DC（代理人）',time:'06-30 23:00-02:00',type:'print',should:3,print:3,deliv:0,wait:3,batch:'早批次0',undeliv:'未送货3件'},
 ]},
];
const STATIONS=[['中区站',12,12,0],['东区站',11,11,0],['西区站',7,7,0],['北区站',3,3,0]];
function progWh(w){
  const mx=w.type==='recv'
    ? `<div class="m"><div class="v">${w.should}</div><div class="l">应送货</div></div><div class="m"><div class="v">${w.recv}</div><div class="l">已收货</div></div><div class="m"><div class="v wait">${w.wait}</div><div class="l">待交货</div></div>`
    : `<div class="m"><div class="v">${w.should}</div><div class="l">应送货</div></div><div class="m"><div class="v">${w.print}</div><div class="l">已打印</div></div><div class="m"><div class="v">${w.deliv}</div><div class="l">已交货</div></div><div class="m"><div class="v wait">${w.wait}</div><div class="l">待交货</div></div>`;
  return `<div class="dl-pw"><div class="wn"><span>${w.n} ⑦</span><span class="tm">交货时间 ${w.time}</span></div>
    <div class="mx">${mx}</div>
    <div class="sub2"><span class="bt">${w.batch} ⑦</span><span class="ud">${w.undeliv}</span></div>
    <div class="pacts"><div class="b" data-st="${w.n}">站区明细</div><div class="b" data-ar="${w.n}">片区明细</div></div></div>`;
}
function openProgress(){
  pushPage({title:'交货进度',body:`
    <div class="dl-filters"><span class="dl-drop" data-f="date">07月01日 <span class="ca">▾</span></span><span class="dl-drop" data-f="city">全部管理城市 <span class="ca">▾</span></span><span class="dl-drop" data-f="ware">全部仓库 <span class="ca">▾</span></span></div>
    <div id="dl-pgbody"></div>`,
    mount:(p)=>{
      const body=p.querySelector('#dl-pgbody');
      const draw=()=>{
        body.innerHTML=skel(2);
        setTimeout(()=>{
          body.innerHTML=`<div class="dl-glabel">交货进度</div>`+PROG.map(g=>`<div class="dl-pcard">
            <div class="dept"><span class="nm">${g.dept}</span><span class="tot">总销量 ${g.total}</span></div>
            ${g.whs.map(progWh).join('')}</div>`).join('');
          body.querySelectorAll('[data-st]').forEach(e=>e.onclick=()=>stationPopup(e.dataset.st,'站区'));
          body.querySelectorAll('[data-ar]').forEach(e=>e.onclick=()=>stationPopup(e.dataset.ar,'片区'));
        },420);
      };
      draw();
      p.querySelectorAll('.dl-drop').forEach(d=>d.onclick=()=>sheet([{label:'全部',onClick:()=>toast('已筛选')},{label:'裕廊DC',onClick:()=>toast('已筛选')}]));
    }});
}
function stationPopup(ware,kind){
  const m=document.createElement('div');m.className='dl-sheet-mask';
  m.innerHTML=`<div class="dl-sheet"><div class="sh">${ware} · ${kind}明细<span class="x">✕</span></div>
    <div class="sbody"><div class="dl-tbl"><div class="th"><span class="c1">${kind}名称</span><span class="c2">应送货</span><span class="c2">已打印</span><span class="c2">已交货</span></div>
    ${STATIONS.map(s=>`<div class="tr"><span class="c1">${s[0]}</span><span class="c2">${s[1]}</span><span class="c2">${s[2]}</span><span class="c2">${s[3]}</span></div>`).join('')}</div></div></div>`;
  document.querySelector('.phone').appendChild(m);
  m.querySelector('.x').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove();};
}

/* ============ 退货取回 → 退货单（2026-07-21 会议定稿：商家只读；确认由仓库操作。2026-10-14：线上无逾期规则，删除 72h 提货时限 / 逾期未提） ============ */
// 退货单：三方退货到平台仓不入库仅暂存。状态（11-16 二改）待仓库入库 → 待提货 → 已提货 / 部分提货（一次提货结单）；少拿的部分提货当下按差异直接赔付。
// 商家端只读展示状态+提货码，无状态确认/预约/新建权限（三方退款须基于已判责售后工单，禁止商家自建）
// items：retQty=审核通过退款数量（退回数量）；pickQty=WMS 累计出库数量（取回数量），提货前为 null；price=正向订单该行结算单价（退货金额与申诉赔付共用，按正向订单结算同口径：实付+平台补贴−抽佣）
// 口径与 PC scm_商家管理系统_全流程_交互原型.html 的 retQtySum/pickQtyVal/retAppealWin 一致
// 相对当前时刻偏移 h 小时（演示数据用，保证申诉窗口在演示时可用）
function relTs(h){const d=new Date(Date.now()+h*3600000);const p=n=>(''+n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());}
function nowTs(){return relTs(0);}
const RETURN=[
 // 满赠退货（2026-11-11，与 PC 同源）：客服审核时勾了「取回赠品」，退货单带赠品行；赠品 gift={kind,name}、结算单价 0，不产生退货金额
 // 11-16：retQty=应取回、pickQty=实际取回（WMS 提货回传，可为 0；未提货为 null）
 // 12-14 售前退货（与 PC 同源）：商家结单后、波次生成前客服取消订单，货已送到仓 → 仓库分拣后归位退回；pre:true，带关联送货单号 dnNo 与取消信息
 {no:'TKD2026121308271401',pre:true,orderNo:'#SG20261213018',dnNo:'SH20261213006',cancelAt:relTs(-8),cancelBy:'客服',cancelReason:'客户临时不要了',ware:'裕廊DC',st:'待仓库入库',order:relTs(-8),gen:relTs(-4),code:'731401',arrive:'',pickup:'',
  items:[{name:'上海青',sku:'SKU8806',spec:'1kg/件',unit:'件',cxQty:4,retQty:null,pickQty:null,price:5.80}]},
 {no:'TKD2026121108271205',pre:true,orderNo:'#SG20261211015',dnNo:'SH20261211008',cancelAt:relTs(-52),cancelBy:'客服',cancelReason:'客户临时不要了',ware:'裕廊DC',st:'已取消',notArrived:true,order:relTs(-52),gen:relTs(-50),code:'731205',arrive:'',pickup:'',
  items:[{name:'生菜',sku:'SKU8875',spec:'1kg/包',unit:'包',cxQty:4,retQty:0,pickQty:null,price:5.00}]},
 {no:'TKD2026121208271302',pre:true,orderNo:'#SG20261212009',dnNo:'SH20261212003',cancelAt:relTs(-30),cancelBy:'客服',cancelReason:'客户改了菜单',ware:'裕廊DC',st:'待提货',order:relTs(-30),gen:relTs(-26),code:'731302',arrive:relTs(-20),pickup:'',
  items:[{name:'芥蓝',sku:'SKU8813',spec:'10kg/件',unit:'件',cxQty:2,retQty:2,pickQty:null,price:32.50},{name:'上海青',sku:'SKU8806',spec:'1kg/件',unit:'件',cxQty:3,retQty:1,pickQty:null,price:5.50}]},
 {no:'TKD2026121208271303',pre:true,orderNo:'#SG20261212014',dnNo:'SH20261212003',cancelAt:relTs(-28),cancelBy:'客服',cancelReason:'客户临时不要了',ware:'裕廊DC',st:'待提货',order:relTs(-28),gen:relTs(-26),code:'731303',arrive:relTs(-20),pickup:'',
  items:[{name:'芥蓝',sku:'SKU8813',spec:'10kg/件',unit:'件',cxQty:1,retQty:1,pickQty:null,price:32.50},{name:'上海青',sku:'SKU8806',spec:'1kg/件',unit:'件',cxQty:2,retQty:0,pickQty:null,price:5.50}]},
 {no:'TKD2026120908271003',pre:true,orderNo:'#SG20261209021',dnNo:'SH20261209011',cancelAt:relTs(-80),cancelBy:'客服',cancelReason:'客户下错单',ware:'裕廊DC',st:'部分提货',order:relTs(-80),gen:relTs(-76),code:'731003',arrive:relTs(-70),pickup:relTs(-30),done:relTs(-30),
  items:[{name:'菜心',sku:'SKU8866',spec:'10kg/件',unit:'件',cxQty:4,retQty:3,pickQty:2,price:25.20}]},
 {no:'TKD2026070108270015',orderNo:'#SG20260701015',ware:'兀兰DC',st:'待提货',order:relTs(-30),gen:relTs(-30),code:'582716',arrive:relTs(-20),pickup:'',
  items:[{name:'芥蓝',sku:'SKU8813',spec:'10kg/件',unit:'件',retQty:2,pickQty:null,price:32.50,acts:['GF261103']},{name:'白菜',sku:'SKU8802',spec:'1kg/件',unit:'件',retQty:1,pickQty:null,price:0,gift:{kind:'单品满赠',name:'芥蓝满 2 件送白菜 1 件',rule:{buy:2,get:1,max:1},act:'GF261103'}}]},
 {no:'TKD2026063008266685',orderNo:'#SG20260630685',ware:'裕廊DC',st:'待提货',order:relTs(-48),gen:relTs(-48),code:'460439',arrive:relTs(-36),pickup:'',
  items:[{name:'芥蓝',sku:'SKU8813',spec:'10kg/件',unit:'件',retQty:1,pickQty:null,price:32.50}]},
 {no:'TKD2026062908267496',orderNo:'#SG20260629496',ware:'兀兰DC',st:'待仓库入库',order:relTs(-60),gen:relTs(-60),code:'897256',arrive:'',pickup:'',
  items:[{name:'娃娃菜',sku:'SKU8812',spec:'15kg/件',unit:'件',retQty:1,pickQty:null,price:105.00}]},
 {no:'TKD2026062908314280',orderNo:'#SG20260629280',ware:'盛港DC',st:'待提货',order:relTs(-50),gen:relTs(-50),code:'715187',arrive:relTs(-40),pickup:'',
  items:[{name:'上海青',sku:'SKU8806',spec:'1kg/件',unit:'件',retQty:4,pickQty:null,price:5.80}]},   
 // 11-25 按重量退款演示（与 PC AS-26070221/23/24/25 同源）
 {no:'TKD2026110508270221',orderNo:'#SG20261105011',ware:'裕廊DC',st:'待提货',order:relTs(-26),gen:relTs(-26),code:'604221',arrive:relTs(-10),pickup:'',
  items:[{name:'猪前赤',sku:'SKU8901',spec:'22KG/箱',unit:'kg',byWt:true,retQty:21.2,pickQty:null,price:4.36}]},
 {no:'TKD2026110708270223',orderNo:'#SG20261107009',ware:'裕廊DC',st:'待仓库入库',order:relTs(-20),gen:relTs(-20),code:'604223',arrive:'',pickup:'',
  items:[{name:'猪前赤',sku:'SKU8901',spec:'22KG/箱',unit:'kg',byWt:true,retQty:21.2,pickQty:null,price:4.36},{name:'芥蓝',sku:'SKU8813',spec:'10kg/件',unit:'件',retQty:1,pickQty:null,price:32.50},{name:'上海青',sku:'SKU8806',spec:'1kg/件',unit:'件',retQty:1,pickQty:null,price:5.80}]},
 {no:'TKD2026110808270224',orderNo:'#SG20261108012',ware:'裕廊DC',st:'部分提货',order:relTs(-60),gen:relTs(-60),code:'604224',arrive:relTs(-40),pickup:relTs(-12),done:relTs(-12),
  items:[{name:'猪前赤',sku:'SKU8901',spec:'22KG/箱',unit:'kg',byWt:true,retQty:21.2,pickQty:20.8,price:4.36},{name:'芥蓝',sku:'SKU8813',spec:'10kg/件',unit:'件',retQty:1,pickQty:1,price:32.50},{name:'上海青',sku:'SKU8806',spec:'1kg/件',unit:'件',retQty:1,pickQty:1,price:5.80}]},
 {no:'TKD2026110908270225',orderNo:'#SG20261109006',ware:'裕廊DC',st:'部分提货',order:relTs(-70),gen:relTs(-70),code:'604225',arrive:relTs(-46),pickup:relTs(-15),done:relTs(-15),
  items:[{name:'猪三层肉',sku:'SKU8902',spec:'12KG/箱',unit:'kg',byWt:true,retQty:11.6,pickQty:11.2,price:4.69},{name:'芥蓝',sku:'SKU8813',spec:'10kg/件',unit:'件',retQty:2,pickQty:1,price:32.50}]},
 {no:'TKD2026070208270011',orderNo:'#SG20260702011',ware:'大巴窑DC',st:'部分提货',order:relTs(-44),gen:relTs(-44),code:'330301',arrive:relTs(-20),pickup:relTs(-8),done:relTs(-8),
  items:[{name:'西兰花',sku:'SKU8861',spec:'5kg/件',unit:'件',retQty:3,pickQty:3,price:20.00},{name:'番茄',sku:'SKU8862',spec:'5kg/箱',unit:'箱',retQty:3,pickQty:0,price:19.33}]},
 {no:'TKD2026062708201337',orderNo:'#SG20260627337',ware:'大巴窑DC',st:'部分提货',order:relTs(-40),gen:relTs(-40),code:'330218',arrive:relTs(-26),pickup:relTs(-5),done:relTs(-5),
  items:[{name:'西兰花',sku:'SKU8861',spec:'5kg/件',unit:'件',retQty:3,pickQty:3,price:20.00},{name:'番茄',sku:'SKU8862',spec:'5kg/箱',unit:'箱',retQty:2,pickQty:1,price:18.00}]},   // 番茄少拿 1 箱 → 提货当下差异赔付；取回的可申诉
 {no:'TKD2026070508270003',orderNo:'#SG20260705003',ware:'盛港DC',st:'待提货',order:relTs(-100),gen:relTs(-100),code:'330340',arrive:relTs(-80),pickup:'',
  items:[{name:'上海青',sku:'SKU8806',spec:'1kg/件',unit:'件',retQty:12,pickQty:null,price:5.80}]},   // 到仓超 3 天没来提 → 逾期未提
 {no:'TKD2026070308270008',orderNo:'#SG20260703008',ware:'裕廊DC',st:'无法取回',order:relTs(-70),gen:relTs(-70),code:'330320',arrive:relTs(-48),pickup:relTs(-20),done:relTs(-20),
  items:[{name:'菜心',sku:'SKU8866',spec:'10kg/件',unit:'件',retQty:2,pickQty:0,price:25.20}]},   // 取回 0：仓库找不到货
 {no:'TKD2026070408270016',orderNo:'#SG20260704016',ware:'兀兰DC',st:'部分提货',order:relTs(-60),gen:relTs(-60),code:'330330',arrive:relTs(-40),pickup:relTs(-22),done:relTs(-22),
  items:[{name:'娃娃菜',sku:'SKU8812',spec:'15kg/件',unit:'件',retQty:4,pickQty:1,price:94.50}],
  appeal:{kind:'goods',status:'成立',at:relTs(-18),reviewAt:relTs(-6),desc:'取回的 1 件外箱压烂，菜叶烂了不能卖',photos:2,compStatus:'已生成',items:[{name:'娃娃菜',ret:4,sysPick:1,actual:1,damaged:1,short:0,qty:1,cap:1,price:94.50,ok:1}],comp:94.50,compNo:'RC-20261116-615',note:'仓库确认存放时被压'}},   // 只拿到 1 件 → 差异 3 件直接赔；取回的 1 件申诉成立 → 一张退货单 2 张赔付单
 {no:'TKD2026062608200030',orderNo:'#SG20260626030',ware:'大巴窑DC',st:'已提货',order:relTs(-130),gen:relTs(-130),code:'330219',arrive:relTs(-120),pickup:relTs(-100),done:relTs(-100),
  items:[{name:'生菜',sku:'SKU8875',spec:'1kg/包',unit:'包',retQty:6,pickQty:6,price:5.00}]},   // 已过申诉期演示
 {no:'TKD2026062508198820',orderNo:'#SG20260625820',ware:'裕廊DC',st:'已提货',order:relTs(-50),gen:relTs(-50),code:'118904',arrive:relTs(-30),pickup:relTs(-3),done:relTs(-3),
  items:[{name:'芥蓝',sku:'SKU8813',spec:'12kg/件',unit:'件',retQty:1,pickQty:1,price:78.00}]},
 {no:'TKD2026061808190012',orderNo:'#SG20260618012',ware:'淡滨尼DC',st:'部分提货',order:'2026-06-16 09:10',gen:'2026-06-16 09:10',code:'552301',arrive:'2026-06-16 20:00',pickup:'2026-06-18 15:20',done:'2026-06-18 15:20',
  items:[{name:'番茄',sku:'SKU8862',spec:'5kg/箱',unit:'箱',retQty:2,pickQty:1,price:18.00}],
  diffComp:{kind:'diff',compNo:'RC-20260618-317',at:'2026-06-18 15:20',reviewAt:'2026-06-18 15:20',items:[{name:'番茄',ret:2,arr:2,pick:1,qty:1,ok:1,price:18.00}],comp:18.00,
    origin:{'番茄':{orderQty:2,paid:38.00,platSub:2.00,svc:2.40,logi:1.20,chan:0.40}}}},   // 与 PC 同一张差异赔付单，已进 6 月结算单
];
/* 退供单（12-10 沈亮定，与 PC DB.poReturns 同源）：锁价采购单的逆向，与退货单同一层级
   货在平台仓、凭提货码到仓提走，状态/提货截止/申诉同客户退货；关联原采购单 #PA…，没有售后工单；
   金额按采购单价（未税 / 含税 = 未税 × (1+GST 9%)），走 SCM JS 结算。【假设】少取回、申诉成立部分怎么算钱待定 */
const PORET=[
 {no:'PRO20260629001',orderNo:'#PA20260627001',po:true,ware:'裕廊DC',st:'待提货',gen:relTs(-30),code:'640118',arrive:relTs(-20),reason:'客户反馈小棠菜发黄，平台判退供',
  items:[{name:'小棠菜',sku:'SKU8801',spec:'1kg/件',unit:'件',retQty:5,pickQty:null,price:8.00}]},
 {no:'PRO20260629002',orderNo:'#PA20260627001',po:true,ware:'裕廊DC',st:'待仓库入库',gen:relTs(-6),code:'640125',arrive:'',reason:'客户反馈菜心偏老，平台判退供',
  items:[{name:'菜心',sku:'SKU8805',spec:'1kg/件',unit:'件',retQty:4,pickQty:null,price:6.50}]},
 {no:'PRO20260628003',orderNo:'#PA20260627001',po:true,ware:'裕廊DC',st:'已提货',gen:relTs(-50),code:'640133',arrive:relTs(-40),pickup:relTs(-12),done:relTs(-12),reason:'客户反馈规格不符，平台判退供',
  items:[{name:'小棠菜',sku:'SKU8801',spec:'1kg/件',unit:'件',retQty:3,pickQty:3,price:8.00},{name:'菜心',sku:'SKU8805',spec:'1kg/件',unit:'件',retQty:2,pickQty:2,price:6.50}]},
];
PORET.forEach(g=>g._priceLabel='采购单价(未税)');
const GST_PR=9;
const prIncl=n=>Math.round(n*(1+GST_PR/100)*100)/100;
/* 售前退货的应退回数量（2026-12-23 沈亮定）：不按客户取消件数，按仓库实际清点到、要退给商家的件数，到仓清点时就定下
   cxQty 取消件数；retQty 应退回（清点前 null，显示「—」）；没送到 = 取消件数 − 应退回，不赔、不罚缺货、不补采
   不加字段、售后退货不变，只用提示说明（沈亮 2026-12-23）
   多个订单取消同一张送货单的货：每个订单各一张退货单，共用同一批实收；可退总数 = 实收 − 其余客户还要的件数，按取消时间先后分，先取消的先退（各单应退回相加 = 可退总数）
   只取消一部分时先保证客户还要的：应退回 = min(取消件数, max(0, 实收 − 客户还要的件数))；品质不合格的取消货也算应退回，商家一起拉走
   全没送到 → 已取消（货未到仓，无需取回）；退货金额、差异、赔付都按应退回数量算 */
const retWait=g=>!!g.pre&&g.st==='待仓库入库';   // 售前退货：仓库还没清点，应退回数量未定
const naQty=x=>Math.max(0,(x.cxQty||0)-(x.retQty||0));
// 截单后取消的退货单提示（与 PC retPreTip 同文案）
function retPreTip(g){if(!g.pre)return null;
  if(retWait(g))return ['仓库清点后，才能确定退回几件','没送到的不用取，也不罚款'];
  if(g.notArrived)return ['货没送到仓，不用来提货','不赔付，也不罚款'];
  const q=qtyGrp(g.items,x=>x.retQty||0),t=Object.keys(q).filter(u=>q[u]>0).map(u=>q[u]+' '+u).join('、');
  return g.items.some(x=>naQty(x)>0)?[`应退回 ${t}`,'没送到的不用取，不赔付，也不罚款'+(retDnMates(g).length>1?'。多个订单取消同一商品，先取消的先退':'')]:null;
}
// 同一张送货单上、取消了相同商品的退货单（含本单），按取消时间先后
function retDnMates(g){const ks=g.items.map(x=>x.sku);return RETURN.filter(b=>b.pre&&b.dnNo===g.dnNo&&b.items.some(x=>ks.includes(x.sku))).sort((p,q)=>p.cancelAt<q.cancelAt?-1:1);}
/* 提示内容（浮层 / 详情共用，PC 与 App 同结构）：结论 → 送货单号 → 客户取消 / 实收 / 没送到（沈亮 2026-12-23：只看客户取消的件数，不列订单总数、送货单合计和其他订单）
   实收 = 取消的件数里实际送到的 = 应退回；取消 = 实收 + 没送到；仓库按商品整批收货，少送的先从取消的订单里扣（先取消的先退），再落到各订单
   单商品不写商品名；多商品用商品名分组，否则分不清数字 */
function retTipHtml(g,showNo){
  const tip=retPreTip(g);if(!tip)return '';
  const its=g.items,cell=(k,n)=>`<div><i>${k}</i><b>${n}</b></div>`;
  const block=x=>{const u=' '+x.unit;return `<div class="rt-p">${its.length>1?`<div class="rt-n">${x.name}</div>`:''}<div class="rt-g">${cell('客户取消',(x.cxQty||0)+u)}${cell('实收',retWait(g)?'待清点':(x.retQty||0)+u)}${cell('没送到',retWait(g)?'—':naQty(x)+u)}</div></div>`;};
  return `<div class="rt-t">${tip[0]}</div><div class="rt-s">${tip[1]}</div>${showNo&&g.dnNo?`<div class="rt-dn"><span>送货单</span><span>${g.dnNo}</span></div>`:''}<div class="rt-ps">${its.map(block).join('')}</div>`;
}
document.head.insertAdjacentHTML('beforeend','<style>.rt-t{font-size:13.5px;font-weight:700;line-height:1.5}.rt-s{font-size:12px;line-height:1.6;opacity:.68;margin-top:2px}.rt-dn{display:flex;justify-content:space-between;gap:16px;margin-top:10px;padding-top:10px;border-top:1px solid #E5EAE6;font-size:12px}.rt-dn span:first-child{opacity:.68}.rt-ps{display:flex;flex-wrap:wrap;gap:12px 32px;margin-top:10px}.rt-p{flex:1 1 260px;min-width:0}.rt-p+.rt-p{padding-top:0}.rt-n{font-size:12.5px;font-weight:600;margin-bottom:6px}.rt-g{display:grid;grid-template-columns:repeat(3,1fr);background:#F3F7F4;border-radius:8px;padding:8px 0;text-align:center}.rt-g>div+div{border-left:1px solid #DFE7E1}.rt-g i{display:block;font-style:normal;font-size:11.5px;opacity:.68}.rt-g b{display:block;font-size:14px;font-weight:700;margin-top:2px;font-variant-numeric:tabular-nums}</style>');
const retStTxt=g=>g.st==='已取消'&&g.notArrived?'已取消（货未到仓，无需取回）':g.st;
const retSum=g=>g.items.reduce((s,x)=>s+x.retQty,0);
// 取回数量 = 各 SKU WMS 累计出库数量（可分次取）；SKU 无出库记录 = null，退货单进入 已提货 时补 0；
// 单 SKU null 显示「—」；合计全 null 显示「—」、否则 null 按 0 计。纯展示不标色（与 PC 同口径）
const RET_DONE=['已提货','部分提货','无法取回'];
const isDone=g=>RET_DONE.includes(g.st);
const pickOf=(g,x)=>(x.pickQty==null&&isDone(g))?0:x.pickQty;
/* 退货单差异赔付（2026-11-16 沈亮定，当日二改：去掉「部分到仓」，按提货结单；与 PC retRecalc / retSettle 同口径）
   数量只看两个：应取回 retQty / 实际取回 pickQty
   状态：待仓库入库 → 待提货 → 提货一次结单：实际取回 = 应取回 ? 已提货 : 实际取回 = 0 ? 无法取回 : 部分提货
         待仓库入库超时由大仓自己配置，超时后 WMS 推送实际取回 0 → 无法取回（商家端不展示入库倒计时）
         待提货超过提货期限（FM.DB.pickupDays，运营平台配置，默认 3，从到仓算）没来提 → 逾期未提：商家责任，不赔付、不能申诉
   11-16 会议：页面展示提货倒计时、申诉倒计时
   无法取回：整单直接赔付，不走申诉；部分提货：差异直接赔付，取回的部分 N 天内可申诉
   差异 = 应取回 − 实际取回 > 0 → 提货（或超 X 天）当下直接生成差异赔付单，不经人工核实；取不回一律平台承担；按原订单商家应得的钱 × 差异数量 ÷ 下单数量 */
const pickDays=()=>window.FM.DB.pickupDays||3;
const diffOf=x=>Math.round(((x.retQty||0)-(x.pickQty||0))*100)/100;
const diffSum=g=>Math.round(g.items.reduce((s,x)=>s+diffOf(x),0)*100)/100;
// 提货截止在到仓时定死（PRD BR-05），改期限只影响新到仓的单
const pickDeadline=g=>{if(!g.arrive)return 0;if(!g.pickDl)g.pickDl=tsMs(g.arrive)+pickDays()*86400000;return g.pickDl;};
// 倒计时文案：剩 X 天 X 小时（打开 / 刷新时更新，不逐秒跳）
const remainTxt=ms=>{if(ms<=0)return '0 分';const m=Math.floor(ms/60000),d=Math.floor(m/1440),h=Math.floor(m%1440/60),mi=m%60;return d?`${d} 天 ${h} 小时`:(h?`${h} 小时 ${mi} 分`:`${mi} 分`);};
function diffGen(g){
  if(g.diffComp)return;
  const items=g.items.filter(x=>diffOf(x)>0).map(x=>({name:x.name,ret:x.retQty,pick:x.pickQty||0,qty:diffOf(x),ok:diffOf(x),price:x.price}));
  if(!items.length)return;
  const at=g.done||nowTs();
  g.diffComp={kind:'diff',compNo:'RC-'+at.slice(0,10).replace(/-/g,'')+'-'+g.no.slice(-3),at,reviewAt:at,items,comp:r2(items.reduce((s,x)=>s+(x.price==null?0:r2(x.ok*x.price)),0))};
}
function retRecalc(g){
  if(g.st==='已取消')return;
  if(isDone(g)){diffGen(g);return;}
  if(g.st==='待提货'&&pickDeadline(g)&&Date.now()>pickDeadline(g))g.st='逾期未提';   // 商家责任，不赔付、不能申诉
}
const retSweep=()=>RETURN.forEach(retRecalc);
// 一张退货单的全部赔付单（最多 2 张：差异 + 申诉），与退货赔付页同一份数据
const compsOf=g=>(window.FM_MOD.retCompSrc?window.FM_MOD.retCompSrc():[]).filter(r=>r.retNo===g.no);
const compTotal=g=>r2(compsOf(g).reduce((s,r)=>s+r.ra.comp,0));
/* 退货单申诉（scm_退货申诉_prd.md，与 PC retAppealWin / raModal 同口径）：只管取回的实物，不改原售后判责
   11-16：客户退货只在提货后 N 天内可申诉；少拿的已按差异直接赔付，申诉只管 实际取回 里拿到的比记录少 / 坏了不能卖；仓库退回沿用原规则 */
const RA_KIND={goods:'实物问题',noarrive:'未到仓'};
const RA_REVIEW_H=48;
const raKindLabel=a=>a.other?'其他':RA_KIND[a.kind];
// 系统记录数：已提货 / 已取回 → 系统取回数；还在仓里 → 退回数量
const raSys=(g,x)=>!g._whr?(x.pickQty||0):(x._picked?(x.pickQty||0):x.retQty);
// 实际数量上限：客户退货 = 系统取回（没取回的已按差异赔付）；仓库退回 = 退回数量
const raMax=(g,x)=>g._whr?x.retQty:(x.pickQty||0);
const RA_TONE={'平台处理中':['#E8F0FE','#2563EB'],'成立':['var(--mint-soft)','var(--emerald-2)'],'部分成立':['var(--amber-soft)','#B45309'],'不成立':['var(--muted)','var(--sub)']};
const msTs=ms=>relTs((ms-Date.now())/3600000);
const tsMs=v=>{const t=v?Date.parse(String(v).replace(' ','T')):NaN;return isNaN(t)?0:t;};
const fmtS=n=>'S$'+(+n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const r2=n=>Math.round((+n||0)*100)/100;
// 已提货申诉期限 N 天（与 PC DB.pickAppealDays 同，默认 3；运营平台配置）
const raDays=()=>window.FM.DB.pickAppealDays||3;
function raDeadline(g){if(!g._whr){if(!isDone(g))return 0;if(!g.apDl)g.apDl=tsMs(g.done)+raDays()*86400000;return g.apDl;}const at=g._pendingCount?'':g._lastPick;return at?tsMs(at)+raDays()*86400000:0;}   // 申诉截止在结单时定死（PRD BR-09）
function raExpired(g){const d=raDeadline(g);return !!d&&Date.now()>d;}
function raWin(g){
  if(g.appeal)return null;
  if(g._whr&&!window.FM.DB.whrAppealOn)return null;   // 仓库退回申诉入口默认关闭
  if(g._whr){if(raExpired(g))return null;return ['待提货','已提货'].includes(g.st)?{kind:'goods'}:null;}
  // 客户退货（11-16）：只在提货后 N 天内可申诉；少拿的已按差异直接赔付；无法取回（一件没拿到）整单直接赔付、不走申诉
  if(!isDone(g)||raExpired(g))return null;
  if(!g.items.some(x=>(x.pickQty||0)>0))return null;
  return {kind:'goods'};
}
function raOpen(g){return !!raWin(g);}
function raTag(st){const c=RA_TONE[st]||RA_TONE['不成立'];return `<span style="display:inline-block;background:${c[0]};color:${c[1]};font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px">${st==='平台处理中'?'退货申诉·平台处理中':'退货申诉'+st}</span>`;}
// 卡片/详情上的申诉状态一行
function raLine(g){
  if(g.appeal)return raTag(g.appeal.status);
  if(raExpired(g)&&!(g._whr&&!window.FM.DB.whrAppealOn))return `<span style="color:var(--sub)">已过申诉期</span>`;
  if(!raWin(g))return '';
  const d=raDeadline(g);return `<span style="color:var(--emerald-2)">可申诉${d?`（剩 ${remainTxt(d-Date.now())}）`:''}</span>`;
}
function pickVal(g,x){
  const vals=(x?[x]:g.items).map(i=>pickOf(g,i));
  return vals.every(v=>v==null)?null:vals.reduce((s,v)=>s+(v||0),0);
}
// 退货金额：关联正向订单，按正向订单结算单价 × 退回数量（按行四舍五入再求和），与 PC retAmt 同口径
const retAmt=g=>+g.items.reduce((s,x)=>s+(x.price==null?0:Math.round(x.retQty*x.price*100)/100),0).toFixed(2);
function pickHtml(g,x){const v=pickVal(g,x);return v==null?'<span style="color:var(--sub)">—</span>':`${v}`;}
// 数量三格：应取回 / 实际取回 / 差异（差异只在提货后有值）
/* 11-25 按重量退款（与 PC qtyGrp/qtyGrpHtml 同口径）：byWt 行单位 kg，件数行、重量行各自相加不混加
   只有件数 →「3」；只有重量 →「21.2 kg」；两种都有 → 两行「2 件」「21.2 kg」；实际取回全 0 →「0」；差异只显示有差异的单位，都没有 →「0」 */
const retUnit=x=>x.byWt?'kg':(x.unit||'件');
function qtyGrp(list,fn){const g={};list.forEach(x=>{const v=fn(x);if(v==null)return;const u=retUnit(x);g[u]=r2((g[u]||0)+v);});return g;}
// 11-25 二改（与 PC 同）：所有数量带单位，按商品自己的单位分开汇总（件/箱/包…，按重量写 kg），一种单位一行、kg 排最后；差异只显示有差异的单位，都没有 → 各单位 0
function qtyGrpHtml(g,o){o=o||{};
  let ls=Object.keys(g).sort((a,b)=>(a=='kg')-(b=='kg')).map(u=>[g[u],u]);
  if(o.diff){const nz=ls.filter(l=>l[0]>0);if(nz.length)ls=nz;}
  if(!ls.length)return NONE;
  return ls.map(([v,u])=>`<div${o.diff&&v>0?' style="color:var(--red)"':''}>${v} <span style="font-size:.62em">${u}</span></div>`).join('');}
const NONE='<span style="color:var(--sub)">—</span>';
const retAmtHtml=(g,x)=>retWait(g)||(x?[x]:g.items).some(i=>i.price==null)?'—':fmtS(x?Math.round(x.retQty*x.price*100)/100:retAmt(g));
const retQtyTxt=(g,x)=>retWait(g)?'—':`${x.retQty} ${retUnit(x)}`;
const retQtyHtml=(g,x)=>retWait(g)?NONE:qtyGrpHtml(qtyGrp(x?[x]:g.items,i=>i.retQty||0));
const pickQtyHtml=(g,x)=>pickVal(g,x)==null?NONE:qtyGrpHtml(qtyGrp(x?[x]:g.items,i=>pickOf(g,i)||0));
const diffQtyHtml=(g,x)=>isDone(g)?qtyGrpHtml(qtyGrp(x?[x]:g.items,diffOf),{diff:true}):NONE;
function retKbox(g,st){
  return `<div class="dl-kbox" style="${st}"><div class="k"><div class="l">应取回</div><div class="v">${retQtyHtml(g)}</div></div><div class="k"><div class="l">实际取回</div><div class="v">${pickQtyHtml(g)}</div></div><div class="k"><div class="l">差异</div><div class="v">${diffQtyHtml(g)}</div></div></div>`;}
const raBtn=no=>`<span data-ra="${no}" style="min-height:44px;min-width:88px;padding:0 14px;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--emerald);color:var(--emerald-2);border-radius:999px;font-weight:700;font-size:13.5px;cursor:pointer">退货申诉</span>`;
// 12-14 退货类型：售后退货 = 客户签收后售后退货退款（现有）；售前退货 = 商家结单后、波次生成前订单取消，货已送到仓，退回商家
function retKind(g){return g.pre?'售前退货':'售后退货';}
/* 12-15 按线上 apps/mobile ReturnOrderListScreen 卡片还原：单号 + 工单号 / 状态；首件 ×数量 等N件；退回 / 取回 / 退货金额；差异 / 赔付；客户 / 关联订单；提货提示 + 出示提货码；申诉行
   售前退货：工单号位置换成「售前退货」描边标签，客户 / 关联订单后多「送货单」 */
const RET_CUSTS=['金****','鼎****','聚****','小****','翠****','南****','食****','新****'];
function retCust(g){if(g.client)return g.client;let h=0;for(const c of g.no)h=(h*31+c.charCodeAt(0))>>>0;return RET_CUSTS[h%RET_CUSTS.length];}
function retSuit(g){return g.suit||(g.pre?'AS-'+g.no.slice(5,9)+g.no.slice(-4):'AS-'+g.no.slice(-8));}   // 截单后取消的退货单线上同样有工单号
const RET_BADGE={'待仓库入库':['#EFEAFB','#6B4FB8'],'待提货':['#E1EBFF','#2563EB'],'部分提货':['var(--amber-soft)','#B45309'],'已提货':['var(--mint-soft)','var(--emerald-2)'],'无法取回':['var(--red-soft)','var(--red)'],'逾期未提':['var(--muted)','var(--sub)'],'已取消':['var(--muted)','var(--sub)']};
function retBadge(t,c){c=c||['var(--muted)','var(--sub)'];return `<span style="display:inline-block;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:${c[0]};color:${c[1]};white-space:nowrap">${t}</span>`;}
const RET_PRE_TAG='<span style="display:inline-block;font-size:10.5px;font-weight:700;color:var(--emerald-2);border:1px solid var(--emerald);padding:0 6px;border-radius:4px;line-height:16px">售前退货</span>';
function retFirstItem(g){const f=g.items[0];if(!f)return '—';return `${f.name} ×${g.pre?f.cxQty:f.retQty}${g.items.length>1?` 等${g.items.length}件`:''}`;}
const retCompHtml=g=>compsOf(g).length?fmtS(compTotal(g)):'—';
const RET_TIP_I='<span style="display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;margin-left:4px;border:1px solid #B45309;border-radius:50%;color:#B45309;font-size:9.5px;font-weight:700;line-height:1;vertical-align:1px">i</span>';
// 列表卡片不铺开说明，点「退回数量」整格从底部弹出（PC 为悬停浮层），内容同详情
function showRetTip(g){if(!g)return;const m=document.createElement('div');m.className='dl-sheet-mask';
  m.innerHTML=`<div class="dl-sheet"><div class="sh">退回数量<span class="x">✕</span></div><div class="sbody" style="padding-bottom:calc(20px + env(safe-area-inset-bottom))">${retTipHtml(g,1)}</div></div>`;
  document.querySelector('.phone').appendChild(m);m.querySelector('.x').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove();};}
function retCardQty(l,v,danger,tipNo){return `<div${tipNo?` data-tip="${tipNo}"`:''} style="flex:1;text-align:center;min-width:0"><div style="font-size:12px;color:var(--sub)">${l}</div><div style="margin-top:2px;font-size:17px;font-weight:700;${danger?'color:var(--red)':'color:#0F172A'}">${v}</div></div>`;}
function returnCard(g){
  const sum=(l,v,mono)=>`<div style="flex:1;min-width:0"><div style="font-size:12px;color:var(--sub)">${l}</div><div style="margin-top:2px;font-size:13px;color:#1E293B;${mono?'font-family:monospace;':''}overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${v}</div></div>`;
  const diffDanger=isDone(g)&&g.items.some(x=>diffOf(x)>0);
  return `<div data-rno="${g.no}" style="margin:0 16px 12px;background:#fff;border-radius:14px;padding:16px;cursor:pointer">
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
      <div style="min-width:0;flex:1"><div style="font-family:monospace;font-size:14px;font-weight:600;color:#1E293B;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${g.no}</div>
        <div style="margin-top:4px;font-family:monospace;font-size:12px;color:#94A3B8">${retSuit(g)}${g.pre?` <span style="margin-left:4px">${RET_PRE_TAG}</span>`:''}</div></div>
      ${retBadge(g.st,RET_BADGE[g.st])}
    </div>
    <div style="margin-top:12px;background:#F4FAF7;border-radius:12px;padding:12px;font-size:14px;font-weight:600;color:#064E3B;display:flex;align-items:center;gap:8px">${retFirstItem(g)}${g.items.some(x=>x.gift)?'<span style="font-size:10px;color:#7E3AF2;border:1px solid #7E3AF2;border-radius:4px;padding:0 4px;font-weight:400">含赠品</span>':''}</div>
    <div style="margin-top:12px;background:#F4FAF7;border-radius:12px;padding:8px 0;display:flex">${retCardQty('退回数量'+(retPreTip(g)?RET_TIP_I:''),retQtyHtml(g),false,retPreTip(g)?g.no:'')}${retCardQty('取回数量',pickQtyHtml(g))}${retCardQty('退货金额',retAmtHtml(g))}</div>
    <div style="margin-top:8px;background:#F4FAF7;border-radius:12px;padding:8px 0;display:flex">${retCardQty('差异数量',diffQtyHtml(g),diffDanger)}${retCardQty('赔付金额',retCompHtml(g))}</div>
    <div style="margin-top:12px;display:flex;gap:16px">${sum('客户',retCust(g))}${sum('关联订单',g.orderNo||'—',true)}</div>
    <div style="margin-top:12px;padding-top:12px;border-top:1px solid #F1F5F9;display:flex;align-items:center;justify-content:space-between;gap:8px">
      ${g.st==='待提货'?`<div style="flex:1;min-width:0"><div style="font-size:12px;color:var(--sub)">已到仓，凭提货码到仓提货</div><div style="margin-top:4px;font-size:12px;font-weight:600;color:#D97706">提货截止 剩 ${remainTxt(pickDeadline(g)-Date.now())}</div></div><span data-code="${g.no}" style="border:1px solid var(--emerald);color:var(--emerald-2);border-radius:8px;padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer">出示提货码</span>`:'<div style="flex:1"></div>'}
      <span style="color:#64748B">›</span>
    </div>
    ${raLine(g)?`<div style="margin-top:12px;padding-top:12px;border-top:1px solid #F1F5F9;display:flex;align-items:center;justify-content:space-between;font-size:12px"><span>${raLine(g)}</span>${raOpen(g)?`<span data-ra="${g.no}" style="border:1px solid var(--emerald);color:var(--emerald-2);border-radius:8px;padding:6px 12px;font-weight:600;cursor:pointer">退货申诉</span>`:''}</div>`:''}
  </div>`;
}
// 退货明细单行（分区块与逐行两种排法共用）
function retItemHtml(g,x){return `<b style="font-size:14px">${x.name}</b>${x.byWt?'<span style="font-size:10.5px;font-weight:700;color:#2563EB;background:#E8EFFD;padding:1px 7px;border-radius:20px;margin-left:6px">按重量</span>':''}${x.gift?'<span style="font-size:10.5px;font-weight:700;color:#6B4FB8;background:#EFEAFB;padding:1px 7px;border-radius:20px;margin-left:6px">赠品</span>':''}<div style="font-size:11.5px;color:var(--sub);margin-top:3px">${x.sku} · ${x.spec}</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:8px;font-size:12.5px;white-space:nowrap;color:#46604F;font-variant-numeric:tabular-nums"><span>应取回 ${x.retQty} ${retUnit(x)}</span><span>实际取回 ${pickVal(g,x)==null?NONE:pickOf(g,x)+' '+retUnit(x)}</span>${isDone(g)?`<span${diffOf(x)>0?' style="color:var(--red)"':''}>差异 ${diffOf(x)} ${retUnit(x)}</span>`:''}${g.appeal&&!g._whr&&g.appeal.kind==='goods'?`<span>申诉 ${((g.appeal.items||[]).find(i=>i.name===x.name)||{qty:0}).qty} ${retUnit(x)}</span>`:''}<span>单价 ${x.price==null?'—':fmtS(x.price)}</span><span style="margin-left:auto;font-weight:700">${x.price==null?'—':fmtS(Math.round(x.retQty*x.price*100)/100)}</span></div>`;}
// 客户退货详情：单据信息 + 逐商品退回/取回数量（只读）
function openReturnDetail(no){
  const g=RETURN.find(x=>x.no===no); if(!g)return;retRecalc(g);
  const kv=(k,v)=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;font-size:13px;border-bottom:1px solid rgba(0,0,0,.05)"><span style="color:var(--sub);flex-shrink:0">${k}</span><span style="text-align:right;font-weight:500;word-break:break-all">${v||'—'}</span></div>`;
  const sec=t=>`<div style="margin:16px 16px 6px;font-weight:700;font-size:14px">${t}</div>`;
  const box=i=>`<div style="margin:0 16px;background:#fff;border:1px solid rgba(0,0,0,.05);border-radius:12px;padding:2px 14px">${i}</div>`;
  const mono=v=>`<span style="font-family:monospace">${v||'—'}</span>`;
  const pd=g.st==='待提货'&&pickDeadline(g)?`剩 ${remainTxt(pickDeadline(g)-Date.now())}`:'';
  const amt=retAmtHtml(g);
  /* 线上：工单信息 = 工单号 / 关联正向订单 / 客户 / 类型 / 原因 / 金额 / 赔付金额 / 判责 / 退货状态 / 存放仓库 / 提货截止；售前退货改「取消信息」 */
  const info=g.pre
    ?sec('取消信息')+box(kv('工单号',mono(retSuit(g)))+kv('关联正向订单',mono(g.orderNo))+kv('送货单号',mono(g.dnNo))+kv('客户',retCust(g))+kv('取消时间',g.cancelAt)+kv('取消原因',g.cancelReason||'—')+kv('金额',amt)+kv('赔付金额',retCompHtml(g))+kv('退货状态',retStTxt(g))+kv('存放仓库',g.ware)+(pd?kv('提货截止',pd):''))
    :sec('工单信息')+box(kv('工单号',mono(retSuit(g)))+kv('关联正向订单',mono(g.orderNo))+kv('客户',retCust(g))+kv('类型','退货退款')+kv('原因',g.reason||'—')+kv('金额',amt)+kv('赔付金额',retCompHtml(g))+kv('判责',g.liable||'商家责任')+kv('退货状态',retStTxt(g))+kv('存放仓库',g.ware)+(pd?kv('提货截止',pd):''));
  const itemRow=x=>`<div style="padding:11px 0;border-bottom:1px solid rgba(0,0,0,.05)">
      <div><b style="font-size:14px">${x.name}</b>${x.gift?'<span style="font-size:10px;color:#7E3AF2;background:#E9DFFC;border-radius:4px;padding:0 4px;margin-left:6px">赠品</span>':''}</div>
      <div style="font-size:12px;color:var(--sub);margin-top:3px">${x.sku}</div>
      <div style="display:flex;gap:12px;margin-top:8px;font-size:12px;color:var(--sub)"><span>正向订单号 <span style="font-family:monospace;color:#334155">${g.orderNo||'—'}</span></span><span>结算单价 <span style="color:#334155">${x.price==null?'—':fmtS(x.price)}</span></span><span>退货金额 <span style="color:#334155">${retAmtHtml(g,x)}</span></span></div>
      <div style="display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:6px;font-size:12px;color:var(--sub)"><span>退回数量 <b style="color:#334155">${retQtyTxt(g,x)}</b></span><span>取回数量 <b style="color:#334155">${pickVal(g,x)==null?'—':pickOf(g,x)+' '+retUnit(x)}</b></span>${isDone(g)?`<span>差异数量 <b style="color:${diffOf(x)>0?'var(--red)':'#334155'}">${diffOf(x)} ${retUnit(x)}</b></span>`:''}</div>
    </div>`;
  const flowRow=x=>`<div style="padding:11px 0;border-bottom:1px solid rgba(0,0,0,.05);font-size:12px;color:var(--sub)"><div style="display:flex;justify-content:space-between"><b style="font-size:14px;color:#1E293B">${x.name}</b><span>${g.st}</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;margin-top:6px"><span>退回仓库 ${g.ware}</span><span>退回数量 ${x.retQty} ${retUnit(x)}</span><span>退回时间 ${g.arrive||'—'}</span><span>取回数量 ${pickVal(g,x)==null?'—':pickOf(g,x)+' '+retUnit(x)}</span><span>取回时间 ${isDone(g)&&g.pickup?g.pickup:'—'}</span></div></div>`;
  pushPage({title:'退货单详情',navbar:true,body:`
    <div style="background:#C9F5DF;padding:12px 16px 20px">
      <div style="font-size:12px;font-weight:600;color:#065F46">退货单</div>
      <div style="margin-top:4px;font-family:monospace;font-size:18px;font-weight:600;color:#16332E">${g.no}</div>
      <div style="margin-top:4px;font-size:14px;color:#31524C">${retCust(g)}</div>
      <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px">${retBadge(retStTxt(g),RET_BADGE[g.st])}${g.pre?retBadge('售前退货',['#fff','var(--emerald-2)']):retBadge('退货退款',['#E1EBFF','#2563EB'])+retBadge(g.liable||'商家责任',['var(--amber-soft)','#B45309'])}</div>
    </div>
    <div style="margin:-10px 16px 0;background:#fff;border-radius:12px;box-shadow:var(--sh-sm);display:flex;padding:10px 0">${retCardQty('退回数量',retQtyHtml(g))}${retCardQty('取回数量',pickQtyHtml(g))}</div>
    ${retPreTip(g)?`<div style="margin:12px 16px 0;border:1px solid var(--line);border-radius:12px;padding:12px 14px;color:#1E293B;background:#fff">${retTipHtml(g,0)}</div>`:''}
    ${info}
    ${sec('退货明细')}
    ${box(g.items.map(itemRow).join(''))}
    ${g.items.some(x=>x.gift)?`<div style="margin:8px 16px 0;font-size:12px;color:var(--sub);line-height:1.6">标「赠品」的是满赠送出的赠品，跟着退货一起退回，提货时一并提走；赠品结算单价为 0</div>`:''}
    ${g.arrive?sec('退货流水')+box(g.items.filter(x=>!g.pre||x.retQty>0).map(flowRow).join('')):''}
    ${handoverDetail(g,sec,box,kv)}
    ${raDetail(g,sec,box,kv)}
    ${compList(g,sec)}
    <div style="height:8px"></div>`,
    footer:g.st==='待提货'?`<button class="btn primary" id="pc-go">出示提货码</button>`:raOpen(g)?`<button class="btn primary" id="ra-go">退货申诉</button>`:'',
    mount:(p)=>{const c=p.querySelector('#pc-go');if(c)c.onclick=()=>showPickCode(g);const b=p.querySelector('#ra-go');if(b)b.onclick=()=>openRetAppeal(g,()=>{popPage();openReturnDetail(no);});
      p.querySelectorAll('[data-comp]').forEach(el=>el.onclick=()=>{if(window.FM_MOD.retcompDetail)window.FM_MOD.retcompDetail(el.dataset.comp);});}});
}
/* 提货码与拍照交接（11-17 沈亮：一张退货单一个码；与 PC retShowCode / retHandoverBlock 同口径）
   待提货出示二维码 + 6 位数字码 → 仓库 PDA 扫码 → 录实际取回 + 拍交接照片 → 回传结单；商家不二次确认，有异议走申诉 */
function qrSvgApp(text,px){const n=25,c=px/n;let seed=0;for(const ch of text)seed=(seed*131+ch.charCodeAt(0))>>>0;
  const rnd=()=>{seed=(seed*1103515245+12345)>>>0;return (seed>>>16)&1;};let r='';
  const f=(x,y)=>`<rect x="${x*c}" y="${y*c}" width="${7*c}" height="${7*c}" fill="#12271D"/><rect x="${(x+1)*c}" y="${(y+1)*c}" width="${5*c}" height="${5*c}" fill="#fff"/><rect x="${(x+2)*c}" y="${(y+2)*c}" width="${3*c}" height="${3*c}" fill="#12271D"/>`;
  const inF=(x,y)=>(x<8&&y<8)||(x>n-9&&y<8)||(x<8&&y>n-9);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){if(inF(x,y))continue;if(rnd())r+=`<rect x="${x*c}" y="${y*c}" width="${c}" height="${c}" fill="#12271D"/>`;}
  return `<svg width="${px}" height="${px}" viewBox="0 0 ${px} ${px}" style="display:block;margin:0 auto"><rect width="${px}" height="${px}" fill="#fff"/>${r}${f(0,0)}${f(n-7,0)}${f(0,n-7)}</svg>`;}
function showPickCode(g){if(!g)return;const d=pickDeadline(g);
  const m=document.createElement('div');m.className='dl-sheet-mask';
  m.innerHTML=`<div class="dl-sheet"><div class="sh">提货码 · ${g.no}<span class="x">✕</span></div><div class="sbody" style="text-align:center;padding-bottom:calc(16px + env(safe-area-inset-bottom))">
    <div style="font-size:12.5px;color:var(--sub);margin-bottom:10px">到仓后出示给仓库扫码 · ${g.ware}</div>
    <div style="display:inline-block;padding:12px;border:1px solid var(--line);border-radius:14px;background:#fff">${qrSvgApp(g.no+'|'+g.code,190)}</div>
    <div style="font-size:12px;color:var(--sub);margin-top:10px">扫不出来时让仓库手输</div>
    <div style="font-family:monospace;font-size:30px;font-weight:800;letter-spacing:8px">${g.code}</div>
    ${d?`<div style="margin-top:6px;font-size:13px;color:#B45309;font-weight:700">提货截止 ${msTs(d)}（剩 ${remainTxt(d-Date.now())}）</div>`:''}
    <div style="text-align:left;margin-top:14px;font-size:13px">${g.items.filter(x=>!g.pre||x.retQty>0).map(x=>`<div style="display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)"><span>${x.name}</span><span>应取回 ${x.retQty} ${x.unit}</span></div>`).join('')}</div>
    <div style="text-align:left;margin-top:6px;border-top:6px solid var(--muted);margin-left:-18px;margin-right:-18px;padding:0 18px">${shiftContactsA(g.ware)}</div>
  </div></div>`;
  document.querySelector('.phone').appendChild(m);
  m.querySelector('.x').onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove();};bindShiftContactsA(m);
}
// 详情：提货交接记录（仓库扫码提货后才有）
function handoverDetail(g,sec,box,kv){
  if(!isDone(g)||!g.pickup||g.closed)return '';
  const h=g.handover||{by:'仓库 · 李明',photos:2};
  return sec('提货交接')+box(kv('提货码',`<span style="font-family:monospace">${g.code}</span>`)+kv('仓库交接人',h.by)+(h.reason?kv('差异原因',h.reason):'')+kv('交接照片',`<span style="color:var(--emerald-2);font-weight:700">📷 ${h.photos} 张</span>`));
}
// 差异赔付区块（与 PC retDiffBlock 同口径）
function diffDetail(){return '';}   // 11-17 评审：去掉说明横幅，截止时间放「单据信息」
// 赔付单列表：一张退货单所有赔付单 + 合计，点一行进赔付单详情（没有赔付单不显示）
function compList(g,sec){
  const cs=compsOf(g);if(!cs.length)return '';
  return sec(`赔付单 <span style="font-weight:400;font-size:12px;color:var(--sub)">共 ${cs.length} 张</span>`)+`<div style="margin:0 16px;background:#fff;border:1px solid rgba(0,0,0,.05);border-radius:12px;overflow:hidden">
    ${cs.map(r=>`<div data-comp="${r.compNo}" style="display:flex;align-items:center;gap:10px;min-height:56px;padding:10px 14px;border-bottom:1px solid rgba(0,0,0,.05);cursor:pointer">
      <div style="flex:1;min-width:0"><div style="font-family:monospace;font-size:13px">${r.compNo}</div><div style="font-size:12px;color:var(--sub);margin-top:3px">${r.type}</div></div>
      <b style="color:var(--emerald-2);font-size:14px">${fmtS(r.ra.comp)}</b><span style="color:var(--sub);font-size:18px">›</span></div>`).join('')}
    <div style="display:flex;justify-content:space-between;padding:12px 14px;background:var(--mint-soft);font-weight:700;font-size:13.5px"><span>合计</span><span style="color:var(--emerald-2)">${fmtS(compTotal(g))}</span></div></div>`;
}
const raTip=t=>`<div style="margin:0 16px;background:var(--mint-soft);color:var(--emerald-2);font-size:12.5px;line-height:1.6;padding:11px 14px;border-radius:12px">${t}</div>`;
function raDetail(g,sec,box,kv){
  if(!g)return '';
  const a=g.appeal;
  if(!a){
    if(!g._whr)return '';   // 客户退货：未申诉不显示该区块；截止看「单据信息」，入口看底部按钮
    if(raExpired(g)&&!(g._whr&&!window.FM.DB.whrAppealOn))return sec('退货申诉')+raTip(`提货后 ${raDays()} 天内可以申诉，截止时间 ${msTs(raDeadline(g))}，已过申诉期，不能再申诉。`);
    if(!g._whr&&!isDone(g))return sec('退货申诉')+raTip(`提货后 ${raDays()} 天内，取回的货里有问题（如坏了不能卖），可以申诉 1 次，申诉数量不超过实际取回数量。少拿的部分不用申诉，提货时系统直接赔付。`);
    if(!g._whr&&g.st==='逾期未提')return '';
    if(!g._whr&&g.st==='无法取回')return sec('退货申诉')+raTip('货没能取回，已按应取回数量整单直接赔付，不走申诉。');
    if(!g._whr&&!raWin(g))return '';
    const w=raWin(g);if(!w)return '';
    const once=g._whr?'每条退回记录只能申诉 1 次。':'每张退货单只能申诉 1 次。';
    const msg=w.kind==='noarrive'?`货还没到仓。如一直没到仓或有其他问题，可以申诉「未到仓」，不限时间。${once}`
      :!g._whr?`取回的货里有问题（如坏了不能卖），可以申诉，申诉数量不超过实际取回数量，提货后 ${raDays()} 天内有效（截止 ${msTs(raDeadline(g))}，剩 ${remainTxt(raDeadline(g)-Date.now())}）。${once}`
      :(g.st==='已提货'&&!g._pendingCount)?`如发现没拿够、坏了不能卖或有其他问题，可以申诉，提货后 ${raDays()} 天内有效（截止 ${msTs(raDeadline(g))}，剩 ${remainTxt(raDeadline(g)-Date.now())}）。${once}`
      :`货在仓里。如发现数量不对、坏了不能卖或有其他问题，可以申诉，不限时间。${once}`;
    return sec('退货申诉')+raTip(msg);
  }
  const goods=a.kind==='goods',PL=g._priceLabel||'正向订单结算单价';
  const comp=a.compStatus==='已生成'?`<span style="font-family:monospace">${a.compNo}</span>`:(a.compStatus==='待生成'?'<span style="color:#B45309">生成中</span>':'—');
  return sec('退货申诉')+box(kv('申诉状态',raTag(a.status))+kv('申诉类型',raKindLabel(a))+kv('申诉时间',a.at)+(a.status==='平台处理中'?kv('预计出结果时间',msTs(a.reviewDue)):kv('审核时间',a.reviewAt))+kv('照片',a.photos?a.photos+' 张':'未上传')+kv('说明',a.desc)+(!g._whr&&a.status!=='平台处理中'?kv('审核说明',a.note):''))
    +(goods?'':sec('申诉明细')+box(a.items.map(x=>`<div style="padding:11px 0;border-bottom:1px solid rgba(0,0,0,.05)"><b style="font-size:14px">${x.name}</b>
      ${!g._whr&&goods?kv('应取回数量',x.ret)+kv('实际取回数量',x.sysPick)+kv('申诉数量',x.qty):`${goods?kv('系统记录',x.sysPick)+kv('实际数量',x.actual)+kv('坏了不能卖',x.damaged):''}${kv('申诉数量',x.qty)}${kv('核定数量',x.ok==null?'—':x.ok)}`}${!g._whr&&goods?'':kv(PL,x.price==null?'待平台确认':fmtS(x.price))}${g._whr?kv('赔付金额',x.ok==null||x.price==null?'—':fmtS(r2(x.ok*x.price))):''}</div>`).join('')))
    +(g._whr&&a.status!=='平台处理中'?sec('审核结果')+box(kv('赔付合计',a.comp>0?`<span style="color:var(--emerald-2)">${fmtS(a.comp)}</span>`:fmtS(0))+kv('赔付单',comp)+kv('审核说明',a.note)):'');
}
/* 退货申诉表单：按实际情况填写（实际拿到 / 坏了几件，系统算申诉数量与预计赔付）→ 提交 */
function openRetAppeal(g,onDone){
  if(!raOpen(g))return toast('该单不能申诉');
  const w=raWin(g),goods=w.kind==='goods';let photo=false,dirty=false;
  // 列名与 PC 统一「系统记录 / 实际数量 / 其中坏了不能卖」，按状态只换一句提示
  const sysL=()=>'系统记录',actL=()=>'实际数量';let other=false;
  const actTip=g._whr?'已取回的填实际拿到的，待取回的填仓里实际有的':'填你实际拿到的件数，最多为系统取回数';
  const inp=(cls,k,v,mx)=>`<input class="${cls}" data-k="${k}" type="number" inputmode="decimal" min="0" ${mx!=null?`max="${mx}"`:''} step="any" value="${v}" style="width:76px;height:44px;text-align:center;font-size:16px;border:1.5px solid var(--line);border-radius:10px;font-family:inherit">`;
  const line=(l,r)=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0"><span style="font-size:13px;color:#46604F">${l}</span>${r}</div>`;
  pushPage({title:g.po?'退供申诉':'退货申诉',body:`
    <div style="margin:13px 16px 0;background:var(--mint-soft);color:var(--emerald-2);font-size:12.5px;line-height:1.6;padding:11px 14px;border-radius:12px">${raDeadline(g)?`申诉截止 <b>${msTs(raDeadline(g))}</b>（剩 <b>${remainTxt(raDeadline(g)-Date.now())}</b>），过期不能再申诉。`:''}${g._whr?'每条退回记录':(g.po?'每张退供单':'每张退货单')}<b>只能申诉 1 次</b>，平台在 <b>${RA_REVIEW_H} 小时</b>内给出结果。${g.po?'本申诉只针对退供取回的货，申诉数量不能超过实际取回数量。':`本申诉只针对退回的货，不影响原售后单判责。${g._whr?'':'没取回的部分已按差异自动赔付，这里只申诉<b>取回的货里有问题的部分</b>，申诉数量不能超过实际取回数量。'}`}</div>
    ${g._pendingCount?`<div style="margin:10px 16px 0;background:var(--amber-soft);color:#B45309;font-size:12.5px;line-height:1.6;padding:11px 14px;border-radius:12px">本条退回记录还有 <b>${g._pendingCount} 项</b>未取回。每条记录只能申诉 1 次，提交后这些商品取回时<b>不能再申诉</b>。</div>`:''}
    <div class="as-dblock" style="margin-top:13px"><div class="bt"><span>申诉原因</span></div>
      <div style="display:flex;gap:8px">${[[0,goods?'数量不对或有损坏':'货没到仓'],[1,'数量没问题，是其他问题']].map(([v,t])=>`<span data-oth="${v}" style="flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 8px;border-radius:12px;font-size:13px;font-weight:700;cursor:pointer;border:1.5px solid ${v?'var(--line)':'var(--emerald)'};background:${v?'#fff':'var(--mint-soft)'};color:${v?'#27433A':'var(--emerald-2)'}">${t}</span>`).join('')}</div>
      <div id="ra-oth-tip" style="display:none;margin-top:10px;font-size:12.5px;color:var(--sub);line-height:1.6">按「其他」申诉，不用填数量。请在下方说明里写清楚问题，客服核实后定赔付数量。</div></div>
    <div class="as-dblock" id="ra-items"><div class="bt"><span>${goods?'填写申诉数量':'没到仓数量'}</span><span style="font-size:12px;color:var(--sub);font-weight:400">${goods?(g._whr?'已取回的最多为实际取回数量，待取回的最多为应取回数量':'最多为实际取回数量'):goods?actTip:'默认全部，只到了一部分的改小'}</span></div>
      ${g.items.map((x,k)=>{const sp=raSys(g,x);return `<div style="padding:10px 0;border-bottom:1px solid rgba(0,0,0,.05)">
        <b style="font-size:14px">${x.name}</b>${x.byWt?'<span style="font-size:10.5px;font-weight:700;color:#2563EB;background:#E8EFFD;padding:1px 7px;border-radius:20px;margin-left:6px">按重量</span>':''}${g._whr?`<span style="font-size:11.5px;color:var(--sub);margin-left:6px">${x._picked?'已取回':'待取回'}</span>`:''}
        ${goods?line('应取回数量',`<span>${x.retQty} ${x.unit}</span>`)+line('实际取回数量',g._whr&&!x._picked?'<span style="color:var(--sub)">—</span>':`<span>${sp} ${x.unit}</span>`)+line('申诉数量',`<span style="display:flex;align-items:center;gap:8px">${inp('ra-cq',k,0,sp)}<span data-all="${k}" style="min-height:44px;display:flex;align-items:center;padding:0 4px;color:${sp>0?'var(--emerald-2)':'var(--sub)'};font-weight:700;font-size:13.5px;cursor:pointer">全部</span></span>`)+`<b id="ra-q-${k}" style="display:none">0</b>`
        :`${line(g._whr?'退回数量':'应取回数量',`<span>${x.retQty} ${x.unit}</span>`)}
        ${goods?line(sysL(x),`<span>${sp} ${x.unit}</span>`)+line(actL(x),inp('ra-act',k,sp,raMax(g,x)))+line('其中坏了不能卖',inp('ra-dmg',k,0,null)):line('未到仓数量',inp('ra-na',k,x.retQty,x.retQty))}
        ${line('申诉数量',`<b id="ra-q-${k}">0</b>`)}`}
        ${line(g._priceLabel||'正向订单结算单价',`<span>${x.price==null?'<span style="color:#B45309">待平台确认</span>':fmtS(x.price)+'/'+x.unit}</span>`)}
      </div>`;}).join('')}
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:13px"><span style="color:var(--sub)">预计赔付</span><b id="ra-total" style="font-size:17px;color:var(--emerald-2)">—</b></div>
      <div id="ra-nop" style="font-size:12px;color:#B45309;text-align:right"></div></div>
    <div class="as-dblock"><div class="bt"><span>说明</span><span id="ra-descreq" style="font-size:12px;color:var(--sub);font-weight:400">选填，最多 500 字</span></div>
      <textarea id="ra-desc" maxlength="500" placeholder="例：到仓提货时仓库只找到 1 箱番茄" style="width:100%;min-height:80px;border:1.5px solid var(--line);border-radius:12px;padding:11px;font-size:16px;font-family:inherit;outline:none;resize:none"></textarea></div>
    <div class="as-dblock"><div class="bt"><span>照片</span><span id="ra-phreq" style="font-size:12px;font-weight:400;color:var(--sub)">选填</span></div>
      <div class="as-imgs"><div class="im" id="ra-ph" style="width:72px;height:72px;cursor:pointer;display:flex;align-items:center;justify-content:center">${svg('box')}</div></div>
      <div style="font-size:12px;color:var(--sub);margin-top:6px">货物现状 / 提货单 / 包装标签，最多 9 张</div></div>
    <div style="height:6px"></div>`,
    footer:`<button class="btn primary" id="ra-sub">提交申诉</button>`,
    mount:(p)=>{
      const q=sel=>p.querySelector(sel);
      // 有填写时点返回先确认，避免误触丢内容
      const back=p.querySelector('.back');if(back)back.onclick=()=>{if(!dirty)return popPage();confirmDialog({title:'放弃填写？',body:'已填写的内容不会保存。',okText:'放弃',onOk:popPage});};
      const vals=()=>g.items.map((x,k)=>{
        if(other)return {k,ret:x.retQty,sysPick:raSys(g,x),actual:null,damaged:0,short:0,qty:0,price:x.price};
        if(goods){const sp=raSys(g,x);const v=Math.min(Math.max(r2(q(`.ra-cq[data-k="${k}"]`).value),0),sp);return {k,ret:x.retQty,sysPick:sp,actual:sp,damaged:0,short:0,qty:v,price:x.price};}
        if(!goods){const el=q(`.ra-na[data-k="${k}"]`);const v=Math.min(Math.max(r2(el.value),0),x.retQty);return {k,ret:x.retQty,qty:v,price:x.price};}
        const act=Math.min(Math.max(r2(q(`.ra-act[data-k="${k}"]`).value),0),raMax(g,x)),dmg=Math.min(Math.max(r2(q(`.ra-dmg[data-k="${k}"]`).value),0),act);
        const short=r2((g._whr?x.retQty:raSys(g,x))-act);   /* 客户退货：差异已赔，少的只算 系统取回 − 实际 */return {k,ret:x.retQty,sysPick:raSys(g,x),actual:act,damaged:dmg,short,qty:r2(short+dmg),price:x.price};});
      const calc=()=>{const vs=vals();vs.forEach(v=>{q('#ra-q-'+v.k).textContent=v.qty;});
        q('#ra-total').textContent=fmtS(vs.reduce((s,v)=>s+(v.price==null?0:r2(v.qty*v.price)),0));
        const nop=vs.filter(v=>v.price==null&&v.qty>0).reduce((s,v)=>s+v.qty,0);q('#ra-nop').textContent=nop?`另有 ${nop} 件单价待平台确认，按审核结果赔付`:'';
        const dm=vs.some(v=>v.damaged>0);const rq=q('#ra-phreq');rq.textContent=dm?'有损坏，必填，至少 1 张':'选填';rq.style.color=dm?'var(--red)':'var(--sub)';
        const dr=q('#ra-descreq');dr.textContent=other?'必填，最多 500 字':'选填，最多 500 字';dr.style.color=other?'var(--red)':'var(--sub)';};
      // 申诉原因二选一：其他 = 不填数量、说明必填（设计评审 P0：不靠商家逐行清零触发）
      p.querySelectorAll('[data-oth]').forEach(el=>el.onclick=()=>{other=el.dataset.oth==='1';dirty=true;
        p.querySelectorAll('[data-oth]').forEach(e=>{const on=e===el;e.style.borderColor=on?'var(--emerald)':'var(--line)';e.style.background=on?'var(--mint-soft)':'#fff';e.style.color=on?'var(--emerald-2)':'#27433A';});
        q('#ra-items').style.display=other?'none':'';q('#ra-oth-tip').style.display=other?'':'none';calc();});
      // 失焦时把超范围的值改回范围内，看到的 = 提交的
      p.querySelectorAll('.ra-act,.ra-dmg,.ra-na,.ra-cq').forEach(el=>{el.oninput=()=>{dirty=true;calc();};el.onblur=()=>{
        const k=+el.dataset.k,x=g.items[k];let mx=el.classList.contains('ra-cq')?raSys(g,x):raMax(g,x);if(el.classList.contains('ra-dmg'))mx=Math.max(r2(q(`.ra-act[data-k="${k}"]`).value),0);
        let v=r2(el.value);if(v<0)v=0;if(v>mx){v=mx;toast(`最多 ${mx}`);}el.value=v;
        if(el.classList.contains('ra-act')){const d=q(`.ra-dmg[data-k="${k}"]`);if(+d.value>v)d.value=v;}calc();};});
      // 申诉数量「全部」：填成实际取回数量
      p.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{const el=q(`.ra-cq[data-k="${b.dataset.all}"]`);if(!el||!(+el.max>0))return;el.value=el.max;dirty=true;calc();});
      q('#ra-desc').oninput=()=>{dirty=true;};
      calc();
      q('#ra-ph').onclick=()=>{photo=true;dirty=true;q('#ra-ph').innerHTML='<span style="font-size:12px;color:var(--emerald-2);font-weight:700">已传 2 张</span>';};
      q('#ra-sub').onclick=()=>{
        const b=q('#ra-sub');if(b.classList.contains('loading'))return;
        const vs=vals(),desc=q('#ra-desc').value.trim();
        if(other&&!desc)return toast('请在说明里写清楚是什么问题');
        if(!other&&!vs.some(v=>v.qty>0))return toast('数量都没问题，请选「数量没问题，是其他问题」');
        if(vs.some(v=>v.damaged>0)&&!photo)return toast('有损坏的商品请至少上传 1 张照片');
        b.classList.add('loading');
        setTimeout(()=>{b.classList.remove('loading');
          g.appeal={kind:w.kind,other,status:'平台处理中',at:nowTs(),reviewDue:Date.now()+RA_REVIEW_H*3600000,desc,photos:photo?2:0,compStatus:'无需',
            items:vs.filter(v=>other||v.qty>0).map(v=>({name:g.items[v.k].name,ret:v.ret,sysPick:v.sysPick,actual:v.actual,damaged:v.damaged,short:v.short,qty:v.qty,cap:other?(g._whr?v.ret:v.sysPick):v.qty,price:v.price,ok:null}))};
          if(g._save)g._save(g.appeal);
          toast('退货申诉已提交，平台将在 48 小时内给出结果');
          if(g._whr){if(window._whrRedraw)window._whrRedraw();}else if(window._rtRedraw)window._rtRedraw();
          // 从详情进来的：回到刷新后的详情，直接看到「平台处理中」；从列表进来的：回列表
          setTimeout(()=>{popPage();if(onDone)onDone();},600);},600);
      };
    }});
}
/* ============ 仓库退回（错货）—— 2026-08-12 纪要：不新增单据与单号，
   沿用原送货单标记，仓库台账+多角度照片+专属虚拟库位，商家线下取回。
   与 PC pc-modules/delivery.js 的 DB.whReturns 同源同口径。

   ⚠️ 2026-09-15 沈亮拍板（BR-16c）：「送多」不再走退回。商家实送多于应送时仓库
   照收不设上限，多收量在送货单商品明细的「多收」字段展示，并入在仓寄存库存
   （当日不可卖、次日优先抵扣，BR-16d）。本台账只保留「送错」一种类型。 ============ */
window.FM.DB.whReturns = window.FM.DB.whReturns || [
  {returnNo:'WR20260628001',deliveryNo:'SH20260628004',warehouse:'盛港DC',skuCode:'SKU8899',name:'上海青',spec:'1kg/件',unit:'件',
   type:'送错',qty:6,photos:3,slot:'SG-VIRT-01',registeredAt:'2026-06-28 01:22',status:'待取回',pickedQty:null,pickedAt:'',price:3.20,
   note:'与本单小棠菜串货，实物为上海青'},
  {returnNo:'WR20260628001',deliveryNo:'SH20260628004',warehouse:'盛港DC',skuCode:'SKU8871',name:'菜心',spec:'1kg/件',unit:'件',
   type:'送错',qty:3,photos:2,slot:'SG-VIRT-01',registeredAt:'2026-06-28 01:25',status:'已取回',pickedQty:2,pickedAt:relTs(-4),price:2.80,
   note:'应送清单无此 SKU，实物为菜心'},
  {returnNo:'WR20260629001',deliveryNo:'SH20260629005',warehouse:'兀兰DC',skuCode:'SKU8806',name:'芥兰',spec:'1kg/件',unit:'件',
   type:'送错',qty:4,photos:2,slot:'WD-VIRT-03',registeredAt:'2026-06-29 03:40',status:'待取回',pickedQty:null,pickedAt:'',price:3.50,
   note:'应送清单无此 SKU，实物为芥兰'},
  {returnNo:'WR20260628002',deliveryNo:'SH20260628004',warehouse:'盛港DC',skuCode:'SKU8875',name:'生菜',spec:'1kg/件',unit:'件',
   type:'送错',qty:4,photos:2,slot:'SG-VIRT-01',registeredAt:'2026-06-28 09:10',status:'已取回',pickedQty:4,pickedAt:relTs(-6),price:2.50,
   note:'同一送货单第二次推送的退回记录'},
  {returnNo:'SH20260518001',deliveryNo:'SH20260518001',warehouse:'裕廊DC',skuCode:'SKU8812',name:'咸鸭蛋',spec:'30枚/盘',unit:'盘',
   type:'送错',qty:2,photos:3,slot:'JR-VIRT-07',registeredAt:'2026-05-18 02:30',status:'已取回',pickedQty:2,pickedAt:'2026-05-20 10:15',price:9.00,
   note:'与本单鲜鸡蛋串货'},
];
const WHR=()=>window.FM.DB.whReturns||[];
/* 仓库退回申诉（scm_退货申诉_prd.md，与 PC pc-modules/delivery.js whrAdapter 同口径）：
   以【退回单号 returnNo】为单位（一张送货单可多条退回记录），每条 1 次；2026-10-27 起待取回 / 已取回都能申诉、不限时间；
   赔付 = 核定数量 × 商品售价（10-27 会议：仓库丢损按售价赔、不扣佣金）→ 赔付单推送进结算单 */
window.FM.DB.whrAppeals = window.FM.DB.whrAppeals || {
  'SH20260518001':{kind:'goods',status:'成立',at:'2026-05-20 16:40',reviewAt:'2026-05-21 10:05',desc:'取回时 1 盘蛋壳大面积破裂',photos:3,compStatus:'已生成',
    items:[{name:'咸鸭蛋',ret:2,sysPick:2,actual:2,damaged:1,short:0,qty:1,price:9.00,ok:1}],comp:9.00,compNo:'RC-20260521-208',note:'仓库虚拟库位叠放压损，平台承担'}
};
function whrAdapter(no){
  const g=whrGroups().find(x=>x.no===no); if(!g)return null;
  const pc=g.list.filter(x=>x.status==='已取回').length;
  return {_whr:true,_priceLabel:'商品售价',_pendingCount:g.list.length-pc,_lastPick:g.list.map(x=>x.pickedAt||'').sort().pop()||'',no,st:pc?'已提货':'待提货',appeal:window.FM.DB.whrAppeals[no]||null,
    items:g.list.map(r=>({name:r.name,sku:r.skuCode,spec:r.spec,unit:r.unit,retQty:r.qty,pickQty:r.pickedQty,price:r.price,_picked:r.status==='已取回'})),
    _save:ra=>{window.FM.DB.whrAppeals[no]=ra;}};
}
function whrOf(id){return WHR().filter(r=>r.deliveryNo===id);}
window.whrOfDelivery=whrOf;
function whrGroups(){
  const map={};WHR().forEach(r=>{const k=r.returnNo||r.deliveryNo;(map[k]=map[k]||[]).push(r);});
  return Object.keys(map).map(no=>{
    const list=map[no].slice().sort((a,b)=>(a.type==='送错'?0:1)-(b.type==='送错'?0:1));
    const wait=list.filter(x=>x.status==='待取回').length;
    return {no,deliveryNo:list[0].deliveryNo,list,warehouse:list[0].warehouse,slot:[...new Set(list.map(x=>x.slot))].join(' / '),
      at:list.map(x=>x.registeredAt).sort()[0],qty:list.reduce((a,x)=>a+x.qty,0),
      // 取回数量 = Σ 已取回项 pickedQty；整单未取 → null（「—」）
      pickedQty:wait===list.length?null:list.filter(x=>x.status==='已取回').reduce((a,x)=>a+(x.pickedQty||0),0),wait,
      status:wait===0?'已取回':(wait===list.length?'待取回':'部分取回')};
  }).sort((a,b)=>b.at.localeCompare(a.at));
}
function whrSum(list){
  return [...new Set(list.map(x=>x.type))]
    .map(t=>`${t} ${list.filter(x=>x.type===t).reduce((a,x)=>a+x.qty,0)}${list.find(x=>x.type===t).unit}`).join(' · ');
}
function whrTypeChip(t){return stChip(t,t==='送错'?'var(--red-soft)':'var(--amber-soft)',t==='送错'?'var(--red)':'#B45309');}
function whrStChip(g){
  if(g.status==='已取回')return stChip('已取回','var(--mint-soft)','var(--emerald-2)');
  if(g.status==='部分取回')return stChip(`部分取回 ${g.list.length-g.wait}/${g.list.length}`,'var(--amber-soft)','#B45309');
  return stChip(`待取回 ${g.list.length} 项`,'#E1EBFF','#2563EB');
}
// 列表：一张卡片=一条退回记录（退回单号）；一张送货单可能有多条
function whrCard(g){
  return `<div class="dl-card" data-whr="${g.no}" data-dno="${g.deliveryNo}">
    <div class="dl-ch"><span>退回单号</span><span class="no">${g.no}</span></div>
    <div class="dl-meta"><span class="k">来源送货单</span><span class="vv">${g.deliveryNo}</span></div>
    <div style="display:flex;align-items:center;gap:8px;margin:9px 0 3px;flex-wrap:wrap">
      ${[...new Set(g.list.map(x=>x.type))].map(whrTypeChip).join('')}${whrStChip(g)}
    </div>
    <div class="dl-meta"><span class="k">退回商品</span><span class="vv">${g.list.map(x=>x.name).join('、')} · 共 ${g.list.length} 个 SKU</span></div>
    <div class="dl-meta"><span class="k">类型合计</span><span class="vv">${whrSum(g.list)}</span></div>
    <div class="dl-meta"><span class="k">存放</span><span class="vv">${g.warehouse} · ${g.slot}</span></div>
    <div class="dl-meta"><span class="k">登记</span><span class="vv">${g.at}</span></div>
    <div class="dl-kbox"><div class="k"><div class="l">应取回</div><div class="v">${g.qty}</div></div><div class="k"><div class="l">实际取回</div><div class="v">${g.pickedQty==null?'<span style="color:var(--sub)">—</span>':g.pickedQty}</div></div></div>
    ${(()=>{const ad=whrAdapter(g.no),l=ad?raLine(ad):'';return l?`<div style="margin-top:10px;font-size:12.5px">${l}</div>`:'';})()}
    <div class="dl-acts"><div class="a key" data-a="whrdetail">详情</div>${(()=>{const ad=whrAdapter(g.no);return ad&&raOpen(ad)?'<div class="a" data-a="whrappeal">退货申诉</div>':'';})()}<div class="a" data-a="whrdeliv">送货单</div></div>
  </div>`;
}
// 详情：逐 SKU 区分
function openWhrDetail(no){
  const g=whrGroups().find(x=>x.no===no); if(!g)return;
  const kv=(k,v)=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;font-size:13px;border-bottom:1px solid rgba(0,0,0,.05)"><span style="color:var(--sub);flex-shrink:0">${k}</span><span style="text-align:right;font-weight:500;word-break:break-all">${v||'—'}</span></div>`;
  const sec=t=>`<div style="margin:16px 16px 6px;font-weight:700;font-size:14px">${t}</div>`;
  const box=i=>`<div style="margin:0 16px;background:#fff;border:1px solid rgba(0,0,0,.05);border-radius:12px;padding:2px 14px">${i}</div>`;
  pushPage({title:'仓库退回详情',navbar:true,body:`
    <div style="margin:12px 16px 0;background:var(--amber-soft);color:#B45309;font-size:12.5px;line-height:1.6;padding:11px 14px;border-radius:12px">
      本单被清点出 <b>${whrSum(g.list)}</b>，仓库已登记台账、留存实物照片并放入专属虚拟库位暂存。这批货<b>不计入结算、不产生扣款也不付款</b>，请线下与仓库约时间取回。
    </div>
    ${sec('单据信息')}
    ${box(
      kv('退回单号',`<span style="font-family:monospace">${g.no}</span>`)+
      kv('来源送货单',`<span style="font-family:monospace">${g.deliveryNo}</span>`)+
      kv('存放仓库',g.warehouse)+
      kv('虚拟库位',`<span style="font-family:monospace">${g.slot}</span>`)+
      kv('首次登记时间',g.at)+
      kv('退回商品',`${g.list.length} 个 SKU`)+
      kv('应取回数量',`${g.qty}`)+
      kv('实际取回数量',g.pickedQty==null?'—':`${g.pickedQty}`)
    )}
    ${sec('退回商品明细 · 逐 SKU')}
    ${box(g.list.map(r=>`<div style="padding:11px 0;border-bottom:1px solid rgba(0,0,0,.05)">
      <div style="display:flex;align-items:center;gap:8px"><b style="font-size:14px">${r.name}</b>${whrTypeChip(r.type)}${r.status==='已取回'?stChip('已取回','var(--mint-soft)','var(--emerald-2)'):stChip('待取回','#E1EBFF','#2563EB')}</div>
      <div style="font-size:11.5px;color:var(--sub);margin-top:3px">${r.skuCode} · ${r.spec}</div>
      ${r.note?`<div style="font-size:11.5px;color:var(--sub);margin-top:3px">${r.note}</div>`:''}
      <div style="display:flex;gap:16px;margin-top:8px;font-size:12.5px;color:#46604F;flex-wrap:wrap">
        <span>应取回 <b>${r.qty}</b> ${r.unit}</span><span>实际取回 ${r.status==='已取回'?`<b>${r.pickedQty}</b> ${r.unit}`:'<b style="color:var(--sub)">—</b>'}</span>${(window.FM.DB.whrAppeals||{})[g.no]?`<span>申诉 <b>${((window.FM.DB.whrAppeals[g.no].items||[]).find(i=>i.name===r.name)||{qty:0}).qty}</b></span>`:''}<span>库位 <span style="font-family:monospace">${r.slot}</span></span><span>登记 ${r.registeredAt}</span>${r.pickedAt?`<span>取回时间 ${r.pickedAt}</span>`:''}
      </div>
      <div class="whr-ph" data-sku="${r.skuCode}" style="margin-top:8px;color:var(--emerald);font-weight:700;font-size:12.5px;min-height:32px;display:flex;align-items:center;cursor:pointer">📷 ${r.photos} 张实物照片</div>
    </div>`).join(''))}
    <div style="margin:12px 16px 0;font-size:11.5px;color:var(--sub);line-height:1.6">状态由<b>仓库</b>在交接时<b>按项</b>回写，同单可分批取回；商家端只读，无编辑与线上预约入口。</div>
    ${raDetail(whrAdapter(g.no),sec,box,kv)}
    <div style="height:8px"></div>`,
    footer:(()=>{const ad=whrAdapter(g.no);return ad&&raOpen(ad)?`<div style="display:flex;gap:10px;width:100%"><button class="btn" style="flex:1" id="whr-go">查看送货单</button><button class="btn primary" style="flex:1" id="whr-ra">退货申诉</button></div>`:`<button class="btn primary" style="width:100%" id="whr-go">查看送货单</button>`;})(),
    mount:(p)=>{
      const ra=p.querySelector('#whr-ra');if(ra)ra.onclick=()=>openRetAppeal(whrAdapter(g.no),()=>{popPage();openWhrDetail(no);});
      p.querySelectorAll('.whr-ph').forEach(e=>e.onclick=()=>openWhrPhotos(g.deliveryNo,e.dataset.sku));
      const b=p.querySelector('#whr-go');if(b)b.onclick=()=>{popPage();window.FM.DB.delivView=g.deliveryNo;openSignin();};
    }});
}
function openWhrPhotos(no,sku){
  const r=WHR().find(x=>x.deliveryNo===no&&x.skuCode===sku); if(!r)return;
  pushPage({title:'仓库留存照片',navbar:true,body:`
    <div style="margin:12px 16px;background:#E1EBFF;color:#2563EB;font-size:12.5px;line-height:1.6;padding:11px 14px;border-radius:12px">
      照片由仓库在登记台账时<b>多角度拍摄留存</b>，作为错货的实物凭证；商家端只读。
    </div>
    <div style="margin:0 16px;display:grid;grid-template-columns:repeat(2,1fr);gap:10px">
      ${Array.from({length:r.photos}).map((_,i)=>`<div style="aspect-ratio:4/3;background:var(--muted);border-radius:12px;display:flex;align-items:center;justify-content:center;color:var(--sub);font-size:12.5px">实物照片 ${i+1}</div>`).join('')}
    </div>
    <div style="margin:12px 16px;font-size:12.5px;color:var(--sub)">${r.name} · ${r.type} ${r.qty}${r.unit} · 存放 ${r.warehouse} · <span style="font-family:monospace">${r.slot}</span>（专属虚拟库位，不计入正常库存）</div>`});
}

function poCard(g){const amt=retAmt(g);
  return `<div class="dl-rcard" data-prno="${g.no}" style="cursor:pointer">
    <div class="r1"><span class="no">${g.no}</span><span class="lbl">退供单</span><span class="st">${g.st}</span></div>
    <div class="r2"><span class="ware">${g.ware}<span class="dot"></span></span><span style="font-family:monospace;font-size:12px;color:var(--sub);margin-left:auto">${g.orderNo}</span></div>
    ${retKbox(g,'margin-top:10px;padding:10px 0')}
    <div class="info">退供金额(未税) ${fmtS(amt)} · 含税 ${fmtS(prIncl(amt))}<br><span class="dl-deadline">${g.st==='待提货'?`已到仓，凭提货码到仓提货 · <b style="color:#B45309">剩 ${remainTxt(pickDeadline(g)-Date.now())}</b>`:g.st==='待仓库入库'?'待仓库确认到货':g.st==='逾期未提'?'<span style="color:var(--red)">超过提货期限没来提</span>':`提货时间：${g.pickup||'—'}`}</span></div>
    ${g.st==='待提货'?`<div style="display:flex;justify-content:flex-end;margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><span data-prcode="${g.no}" style="min-height:44px;padding:0 18px;display:flex;align-items:center;background:var(--emerald);color:#fff;border-radius:999px;font-weight:700;font-size:13.5px;cursor:pointer">出示提货码</span></div>`:''}
    ${raLine(g)?`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding-top:10px;border-top:1px solid var(--line);font-size:12.5px"><span>${raLine(g)}</span>${raOpen(g)?`<span data-prra="${g.no}" style="min-height:44px;min-width:88px;padding:0 14px;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--emerald);color:var(--emerald-2);border-radius:999px;font-weight:700;font-size:13.5px;cursor:pointer">退供申诉</span>`:''}</div>`:''}
  </div>`;
}
// 退供单详情：单据信息 + 退供明细（采购单价 未税/含税）+ 提货交接 + 申诉
function openPoReturnDetail(no){
  const g=PORET.find(x=>x.no===no);if(!g)return;retRecalc(g);
  const kv=(k,v)=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;font-size:13px;border-bottom:1px solid rgba(0,0,0,.05)"><span style="color:var(--sub);flex-shrink:0">${k}</span><span style="text-align:right;font-weight:500;word-break:break-all">${v||'—'}</span></div>`;
  const sec=t=>`<div style="margin:16px 16px 6px;font-weight:700;font-size:14px">${t}</div>`;
  const box=i=>`<div style="margin:0 16px;background:#fff;border:1px solid rgba(0,0,0,.05);border-radius:12px;padding:2px 14px">${i}</div>`;
  const amt=retAmt(g),pd=g.st==='待提货'?pickDeadline(g):0,ad=raWin(g)?raDeadline(g):0;
  pushPage({title:'退供单详情',navbar:true,body:`
    ${retKbox(g,'margin:12px 16px 0;background:#fff;box-shadow:var(--sh-sm)')}
    ${sec('单据信息')}
    ${box(kv('退供单号',`<span style="font-family:monospace">${g.no}</span>`)+kv('采购单号',`<span style="font-family:monospace">${g.orderNo}</span>`)+kv('采购方','Foodmax')+kv('状态',g.st)+kv('存放仓库',g.ware)+kv('到仓时间',g.arrive)+kv('提货截止',pd?`${msTs(pd)} · 剩 ${remainTxt(pd-Date.now())}`:'—')+kv('提货时间',g.pickup)+kv('申诉截止',ad?`${msTs(ad)} · 剩 ${remainTxt(ad-Date.now())}`:'—')+kv('退供原因',g.reason))}
    ${sec('金额')}
    ${box(kv('退供金额(未税)',fmtS(amt))+kv(`退供金额(含税)<span style="font-size:11px;color:var(--sub)"> · GST ${GST_PR}%</span>`,fmtS(prIncl(amt))))}
    ${sec('退供明细')}
    ${box(g.items.map(x=>`<div style="padding:11px 0;border-bottom:1px solid rgba(0,0,0,.05)">${retItemHtml(g,x)}
      <div style="display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:6px;font-size:12.5px;color:#46604F;white-space:nowrap"><span>采购单价(未税) ${fmtS(x.price)}</span><span>退供金额(未税) ${fmtS(r2(x.retQty*x.price))}</span></div></div>`).join(''))}
    ${handoverDetail(g,sec,box,kv)}
    ${raDetail(g,sec,box,kv)}
    <div style="height:8px"></div>`,
    footer:g.st==='待提货'?`<button class="btn primary" id="pc-go">出示提货码</button>`:raOpen(g)?`<button class="btn primary" id="ra-go">退供申诉</button>`:'',
    mount:(p)=>{const c=p.querySelector('#pc-go');if(c)c.onclick=()=>showPickCode(g);const b=p.querySelector('#ra-go');if(b)b.onclick=()=>openRetAppeal(g,()=>{popPage();openPoReturnDetail(no);if(window._poRedraw)window._poRedraw();});}});
}
function openReturn(todo){
  pushPage({title:'退货单',body:`
    <div class="iv-seg" id="rt-seg" style="display:flex;gap:6px;background:var(--muted);border-radius:14px;margin:10px 16px 4px;padding:4px">
      <span class="s on" data-s="cust" style="flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;font-size:14.5px;font-weight:700;color:var(--emerald-2);border-radius:11px;background:#fff;box-shadow:var(--sh-sm);cursor:pointer">客户退货</span>
      <span class="s" data-s="whr" style="flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;font-size:14.5px;font-weight:700;color:var(--sub);border-radius:11px;cursor:pointer">仓库退回</span>
      <span class="s" data-s="po" style="flex:1;min-height:44px;display:flex;align-items:center;justify-content:center;font-size:14.5px;font-weight:700;color:var(--sub);border-radius:11px;cursor:pointer">退供</span>
    </div>
    <div id="rt-cust">
    <div id="rt-panel" style="margin:8px 16px 0;background:#fff;border-radius:10px;padding:12px"><div id="dl-rtab" style="display:flex;gap:8px;overflow-x:auto;scrollbar-width:none"></div></div>
    <div id="rt-total" style="padding:8px 16px;font-size:12px;color:var(--sub)"></div>
    <div class="dl-list" id="dl-rtl"></div></div>
    <div id="rt-whr" style="display:none"></div>
    <div id="rt-po" style="display:none"></div>`,
    mount:(p)=>{
      const list=p.querySelector('#dl-rtl');
      // 来源分段：客户退货（客户售后退回）/ 仓库退回（送货单里送错；送多自 2026-09-15 起照收不退）
      const segs=p.querySelectorAll('#rt-seg .s'), cust=p.querySelector('#rt-cust'), whr=p.querySelector('#rt-whr');
      let whrSt=typeof todo==='string'&&todo.indexOf('whr:')===0?todo.slice(4):'';   /* 工作台待办进来：仓库退回直接落在对应状态 */
      function drawWhr(){
        const all=whrGroups(),gs=all.filter(g=>!whrSt||g.status===whrSt);
        const T=(k,t)=>`<span class="t${whrSt===k?' on':''}" data-wt="${k}" style="white-space:nowrap;flex-shrink:0">${t}${(k?all.filter(g=>g.status===k).length:all.length)?` ${k?all.filter(g=>g.status===k).length:all.length}`:''}</span>`;
        const tabs=`<div class="dl-tabs" style="overflow-x:auto;flex-wrap:nowrap;scrollbar-width:none">${T('','全部')}${T('待取回','待取回')}${T('部分取回','部分取回')}${T('已取回','已取回')}</div>`;
        whr.innerHTML=!all.length?'':tabs;
        whr.innerHTML+=gs.length?`
          <div style="margin:8px 16px 10px;background:var(--amber-soft);color:#B45309;font-size:12.5px;line-height:1.6;padding:11px 14px;border-radius:12px">
            <b>仓库退回</b>＝你送到仓的商品中被清点出<b>送错</b>（应送清单外的 SKU）的部分。这批货<b>不计入结算、不产生扣款也不付款</b>，仓库已放入专属虚拟库位暂存，请<b>线下联系仓库约时间取回</b>。每条退回记录有自己的<b>退回单号</b>，一张送货单可能有多条。<br><b>多送同一 SKU 不进这里</b>：仓库照收，计入你的在仓寄存库存，当日不参与售卖、次日优先抵扣应送量。
          </div>
          <div class="dl-list">${gs.map(whrCard).join('')}</div>`
          :all.length?`<div class="empty"><div class="ei">${svg('box')}</div><h4>没有「${whrSt}」的退回记录</h4><p>切换状态看看</p></div>`:`<div class="empty"><div class="ei">${svg('box')}</div><h4>暂无待退回商品</h4><p>送货到仓被清点出送错（应送清单外的 SKU）时，仓库登记台账后在此生成取货通知；多送同一 SKU 仓库照收，不在这里</p></div>`;
        whr.querySelectorAll('[data-wt]').forEach(t=>t.onclick=()=>{whrSt=t.dataset.wt;drawWhr();});
        whr.querySelectorAll('[data-whr]').forEach(c=>{
          const no=c.dataset.whr;
          c.querySelectorAll('[data-a]').forEach(b=>b.onclick=e=>{e.stopPropagation();
            if(b.dataset.a==='whrdetail')openWhrDetail(no); else if(b.dataset.a==='whrappeal')openRetAppeal(whrAdapter(no)); else {window.FM.DB.delivView=c.dataset.dno;openSignin();}});
        });
      }
      window._whrRedraw=drawWhr;
      // 退供：状态页签同客户退货（无「已取消」），卡片进退供单详情
      const po=p.querySelector('#rt-po');let poSt='all';
      function drawPo(){
        PORET.forEach(retRecalc);
        const PT=['all','待仓库入库','待提货','部分提货','已提货','无法取回','逾期未提'];
        const gs=poSt==='all'?PORET:PORET.filter(g=>g.st===poSt);
        po.innerHTML=`<div class="dl-tabs" style="overflow-x:auto;flex-wrap:nowrap;scrollbar-width:none">${PT.map(k=>{const n=k==='all'?PORET.length:PORET.filter(g=>g.st===k).length;return `<span class="t${poSt===k?' on':''}" data-pt="${k}" style="white-space:nowrap;flex-shrink:0">${k==='all'?'全部':k}${n?` ${n}`:''}</span>`;}).join('')}</div>`
          +(gs.length?`<div class="dl-list">${gs.map(poCard).join('')}</div>`:`<div class="empty"><div class="ei">${svg('box')}</div><h4>暂无${poSt==='all'?'':poSt}退供单</h4><p>采购订单发生退货时会在此生成退供单</p></div>`);
        po.querySelectorAll('[data-pt]').forEach(t=>t.onclick=()=>{poSt=t.dataset.pt;drawPo();});
        po.querySelectorAll('[data-prno]').forEach(e=>e.onclick=()=>openPoReturnDetail(e.dataset.prno));
        po.querySelectorAll('[data-prcode]').forEach(e=>e.onclick=ev=>{ev.stopPropagation();showPickCode(PORET.find(x=>x.no===e.dataset.prcode));});
        po.querySelectorAll('[data-prra]').forEach(e=>e.onclick=ev=>{ev.stopPropagation();openRetAppeal(PORET.find(x=>x.no===e.dataset.prra),drawPo);});
      }
      window._poRedraw=drawPo;
      segs.forEach(sg=>sg.onclick=()=>{
        segs.forEach(x=>{const on=x===sg;x.style.background=on?'#fff':'transparent';x.style.color=on?'var(--emerald-2)':'var(--sub)';x.style.boxShadow=on?'var(--sh-sm)':'none';});
        const isWhr=sg.dataset.s==='whr',isPo=sg.dataset.s==='po';
        cust.style.display=(isWhr||isPo)?'none':'block'; whr.style.display=isWhr?'block':'none'; po.style.display=isPo?'block':'none';
        if(isWhr)drawWhr();
        if(isPo)drawPo();
      });
      // 状态页签：8 个、带单数（与 PC 同序，0 不显示）
      const RT=['all','待仓库入库','待提货','部分提货','已提货','无法取回','逾期未提','已取消'];
      // 状态页签下的一行说明（与 PC retStDesc 同文案）；全部不显示
      const RT_DESC={'待仓库入库':'货正在送往平台仓或等仓库清点放好，仓库确认后变为待提货。客户取消的订单，应退回数量以仓库清点到的为准。','待提货':'货已到仓，请在提货截止前凭提货码到仓提货；超过截止没来提会变为逾期未提（只适用于去仓库取货的商家，司机送货上门的没有提货截止）。',
        '部分提货':`已提货但少拿了一部分，少拿的部分已按原订单你应得的钱直接赔付；取回的货有问题可在提货后 ${raDays()} 天内申诉。`,'已提货':`应取回的货已全部拿走；取回的货有问题可在提货后 ${raDays()} 天内申诉。`,
        '无法取回':'货没能取回，已按应取回数量整单直接赔付，不需要申诉。','逾期未提':'超过提货截止没来提货，责任在你，不赔付、不能申诉。','已取消':'客户退款被驳回，或取消的货没有送到仓，退货单作废，不需要提货，也没有赔付。'};
      /* 12-15 按线上 ReturnOrderListScreen：状态 chip + 「可申诉」开关 chip；本期加「售前退货」「售后退货」互斥 chip（再点取消 = 全部） */
      let kind='',ap=false;const RK=()=>RETURN.filter(g=>!kind||retKind(g)===kind);
      const chip=(on,txt,attr)=>`<span ${attr} style="flex-shrink:0;height:32px;display:flex;align-items:center;padding:0 14px;border-radius:999px;border:1px solid ${on?'#059669':'#E2E8F0'};background:${on?'#ECFDF5':'#fff'};color:${on?'#047857':'#475569'};font-size:12px;font-weight:600;white-space:nowrap;cursor:pointer">${txt}</span>`;
      const drawTabs=()=>{retSweep();const box=p.querySelector('#dl-rtab');
        if(cur==='appeal'){ap=true;cur='all';}
        box.innerHTML=RT.map(k=>{const n=k==='all'?RK().length:RK().filter(g=>g.st===k).length;return chip(cur===k,`${k==='all'?'全部':k}${n?` ${n}`:''}`,`data-t="${k}"`);}).join('')
          +chip(ap,'可申诉','data-ap="1"')+['售前退货','售后退货'].map(k=>chip(kind===k,k,`data-k="${k}"`)).join('');
        box.querySelectorAll('[data-t]').forEach(t=>t.onclick=()=>{cur=t.dataset.t;drawTabs();draw(cur);});
        box.querySelector('[data-ap]').onclick=()=>{ap=!ap;drawTabs();draw(cur);};
        box.querySelectorAll('[data-k]').forEach(c=>c.onclick=()=>{kind=kind===c.dataset.k?'':c.dataset.k;drawTabs();draw(cur);});
        let tip=p.querySelector('#dl-rtip');if(!tip){tip=document.createElement('div');tip.id='dl-rtip';p.querySelector('#rt-panel').after(tip);}
        // 状态说明块：底色随状态色（与 PC .ib 同口径），线性图标 + 状态名加粗
        const TONE={'待仓库入库':['var(--muted)','var(--sub)'],'待提货':['#E1EBFF','#2563EB'],'部分提货':['var(--amber-soft)','#B45309'],'已提货':['var(--mint-soft)','var(--emerald-2)'],'无法取回':['var(--red-soft)','var(--red)'],'逾期未提':['var(--muted)','var(--sub)'],'已取消':['var(--muted)','var(--sub)']};
        const IC={'待仓库入库':'<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>','待提货':'<path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4M12 20v-8"/>','部分提货':'<path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z"/><path d="M9 13h6"/>','已提货':'<circle cx="12" cy="12" r="8"/><path d="M8.5 12.2l2.4 2.4 4.6-4.8"/>','无法取回':'<path d="M12 4l9 16H3L12 4Z"/><path d="M12 10v4M12 17h.01"/>','逾期未提':'<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/>','已取消':'<circle cx="12" cy="12" r="8"/><path d="M9 9l6 6M15 9l-6 6"/>'};
        if(cur==='appeal'){tip.style.cssText='display:flex;gap:10px;align-items:center;margin:10px 16px 2px;padding:12px 14px;border-radius:12px;font-size:13px;line-height:1.6;background:var(--amber-soft);color:#B45309';
          tip.innerHTML=`<div style="flex:1">只看还能申诉的退货单（${RETURN.filter(raOpen).length} 单），过了申诉截止不能再申诉。</div><span id="rt-all" style="min-height:44px;display:flex;align-items:center;font-weight:700;color:var(--emerald-2);cursor:pointer;white-space:nowrap">看全部 ›</span>`;
          tip.querySelector('#rt-all').onclick=()=>{cur='all';drawTabs();draw(cur);};return;}
        const c=TONE[cur];
        if(!RT_DESC[cur]){tip.style.display='none';return;}
        tip.style.cssText=`display:flex;gap:10px;align-items:flex-start;margin:10px 16px 2px;padding:12px 14px;border-radius:12px;font-size:13px;line-height:1.6;background:${c[0]};color:${c[1]}`;
        tip.innerHTML=`<svg viewBox="0 0 24 24" fill="none" style="width:20px;height:20px;flex:none;margin-top:1px;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round">${IC[cur]}</svg><div><b style="margin-right:6px">${cur}</b>${RT_DESC[cur]}</div>`;};
      const draw=(t)=>{
        list.innerHTML=skel(2);
        setTimeout(()=>{
          retSweep();const data=(t==='all'?RK():RK().filter(g=>g.st===t)).filter(g=>!ap||raOpen(g));   /* ap：「可申诉」chip，工作台「今日待办」进来默认打开 */
          const tot=p.querySelector('#rt-total');if(tot)tot.textContent=`共 ${data.length} 条退货单`;
          if(!data.length){list.innerHTML=`<div class="empty"><div class="ei">${svg('refund')}</div><h4>暂无${t==='all'?'':t}${kind||'退货单'}</h4><p>售后退货判责后、客户截单后取消订单的，会在此展示到仓提货进度</p></div>`;return;}
          list.innerHTML=data.map(returnCard).join('');
          list.querySelectorAll('[data-rno]').forEach(e=>e.onclick=()=>openReturnDetail(e.dataset.rno));
          list.querySelectorAll('[data-ra]').forEach(e=>e.onclick=ev=>{ev.stopPropagation();openRetAppeal(RETURN.find(x=>x.no===e.dataset.ra));});
          list.querySelectorAll('[data-tip]').forEach(e=>e.onclick=ev=>{ev.stopPropagation();showRetTip(RETURN.find(x=>x.no===e.dataset.tip));});
          list.querySelectorAll('[data-code]').forEach(e=>e.onclick=ev=>{ev.stopPropagation();showPickCode(RETURN.find(x=>x.no===e.dataset.code));});
        },420);
      };
      let cur=todo===1&&RETURN.some(raOpen)?'appeal':todo==='pick'?'待提货':'all';
      window._rtRedraw=()=>draw(cur);
      draw(cur);
      if(todo==='po'){const w=p.querySelector('#rt-seg [data-s="po"]');if(w)w.click();}
      if(todo==='whr'||(typeof todo==='string'&&todo.indexOf('whr:')===0)){const w=p.querySelector('#rt-seg [data-s="whr"]');if(w)w.click();}
      drawTabs();

    }});
}
// 预约提货 / 新建退货单 已按 2026-07-21 会议移除：提货确认统一由仓库操作、商家端只读；三方退款须基于已判责售后工单，商家不可自建退货单。

window.FM_MOD=window.FM_MOD||{};
window.FM_MOD.signin=openSignin;
window.FM_MOD.progress=openProgress;
window.FM_MOD.return=openReturn;
window.FM_MOD.poRetOf=po=>PORET.filter(g=>g.orderNo===po);
window.FM_MOD.poRetDetail=openPoReturnDetail;
// 退货赔付（财务 › 退货赔付，retcomp.js）取数：核定成立/部分成立且赔付>0 的申诉，一笔一行
window.FM_MOD.retCompSrc=()=>{
  const out=[];
  retSweep();
  RETURN.forEach(g=>{const open=()=>openReturnDetail(g.no);
    const dc=g.diffComp;if(dc&&dc.comp>0)out.push({compNo:dc.compNo,type:'差异赔付',src:'客户退货',retNo:g.no,order:g.orderNo,ra:dc,priceLabel:'正向订单结算单价',open,closed:!!g.closed});
    const ra=g.appeal;if(ra&&ra.comp>0)out.push({compNo:ra.compNo,type:'申诉赔付',src:'客户退货',retNo:g.no,order:g.orderNo,ra,priceLabel:'正向订单结算单价',open});});
  const wa=window.FM.DB.whrAppeals||{};
  Object.keys(wa).forEach(no=>{const ra=wa[no];if(ra&&ra.comp>0)out.push({compNo:ra.compNo,type:'申诉赔付',src:'仓库退回',retNo:no,ra,priceLabel:'商品售价',open:()=>openWhrDetail(no)});});
  return out;
};
window.FM_MOD.raKindLabel=raKindLabel;
/* 工作台「今日待办」：还能申诉的退货单（客户退货 + 仓库退回，后者开关打开才有），口径同 raOpen */
window.FM_MOD.retAppealTodo=()=>{retSweep();const c=RETURN.filter(raOpen),w=whrGroups().map(g=>whrAdapter(g.no)).filter(a=>a&&raOpen(a));return {cust:c,wh:w,all:c.concat(w)};};
window.FM_MOD.raDeadline=raDeadline;
/* 工作台「今日待办」：退货待取回 = 客户退货「待提货」（截止 = 到仓 + 提货期限）+ 仓库退回还有货没取回（待取回 / 部分取回，不限时间） */
window.FM_MOD.retPickTodo=()=>{retSweep();const c=RETURN.filter(g=>g.st==='待提货'),w=whrGroups().filter(g=>g.status!=='已取回');return {cust:c,wh:w,all:c.concat(w)};};
window.FM_MOD.pickDeadline=pickDeadline;
// 金刚区「退货单」磁贴角标 = 客户退货待提货单数 + 仓库退回待取回项数（与 PC 侧栏角标同源同口径）
window.FM_MOD.returnBadge=()=>RETURN.filter(g=>g.st==='待提货').length+(window.FM.DB.whReturns||[]).filter(r=>r.status==='待取回').length;
})();

