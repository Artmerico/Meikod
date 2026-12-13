/* Meikam — camera de cena para lives e OmeTV
   designed by Matheus Américo
   Componente unico: roda na aba Meikam do site MeikodRJ e no painel offline do programa.
   Fala com o programa Meikam (motor) em http://127.0.0.1:8777. */
(function () {
'use strict';
const DL_URL = 'https://github.com/Artmerico/Meikod/releases/download/meikam/Meikam.zip';
const LATEST = '1.22.0';            // versao mais nova do Meikam.exe (atualize junto com o VERSION do meikam.py)

const CSS = `
:host{display:block;height:100%;min-height:0;min-width:0;color:var(--tx,#f1f1f1);font-family:var(--fb,'Ubuntu',system-ui,sans-serif);font-size:13px;
  --a:var(--am,#c3f02b);--ln:var(--line,#2a2a2a);--ln2:var(--line2,#4a4a4a);--st:var(--steel,#a0a0a0);--dm:var(--dim,#666);--ok2:var(--ok,#63e0a3);--rd:var(--red,#ff3b47);
  --ez:cubic-bezier(.22,1,.36,1);--mono:var(--fm,'Ubuntu Mono',ui-monospace,monospace);--disp:var(--fd,'Ubuntu',system-ui,sans-serif)}
*{box-sizing:border-box;margin:0;padding:0}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
input,select{font:inherit;color:inherit}
svg{display:block}
.root{height:100%;min-height:0;position:relative;user-select:none;-webkit-user-select:none}
[contenteditable=true],input{user-select:text;-webkit-user-select:text}
.view{position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity .45s var(--ez),transform .45s var(--ez);transform:translateY(6px)}
.view.on{opacity:1;pointer-events:auto;transform:none}

/* ---------- cards no estilo do site ---------- */
.card{position:relative;min-height:0;min-width:0;display:flex;flex-direction:column;background:linear-gradient(180deg,var(--mkp,#101010),var(--mkp,#0a0a0a));border:1px solid var(--ln);
  clip-path:polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px)}
.card::before,.card::after{content:"";position:absolute;width:20px;height:20px;pointer-events:none;z-index:3;
  background:linear-gradient(135deg,transparent calc(50% - 5.5px),var(--a) calc(50% - 5.5px),var(--a) calc(50% - 4.5px),transparent calc(50% - 4.5px))}
.card::before{top:-1px;left:-1px}.card::after{bottom:-1px;right:-1px}
.lbl{display:flex;align-items:center;gap:10px;font-family:var(--mono);font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--tx)}
.lbl::before{content:"";width:14px;height:2px;background:var(--a);flex:none}
.lbl .n{color:var(--dm);letter-spacing:.1em}

.app{height:100%;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:8px;min-height:0}

/* barra de cima */
.bar{display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;border-bottom:1px solid var(--ln);min-height:56px;flex-wrap:nowrap}
.brand{display:flex;flex-direction:column;line-height:1.05;margin-right:6px}
.brand b{font-family:var(--disp);font-weight:500;font-size:19px;letter-spacing:-.2px}
.brand small{font-family:var(--mono);font-size:9.5px;letter-spacing:.24em;color:var(--dm);text-transform:uppercase;margin-top:3px}
.grow{flex:1}
.chip{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 12px;border:1px solid var(--ln);border-radius:999px;background:rgba(12,12,12,.8);
  font-family:var(--mono);font-size:10.5px;letter-spacing:.08em;color:var(--st);text-transform:uppercase;white-space:nowrap;transition:.2s}
.chip:hover{border-color:var(--ln2);color:var(--mktx,#fff)}
.chip .dot{width:7px;height:7px;border-radius:50%;background:var(--dm);flex:none;transition:.3s}
.chip.live{color:var(--ok2);border-color:rgba(99,224,163,.35)}
.chip.live .dot{background:var(--ok2);box-shadow:0 0 8px var(--ok2);animation:pulse 1.6s infinite}
.chip.warn{color:#ffb547;border-color:rgba(255,181,71,.35)}.chip.warn .dot{background:#ffb547}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(99,224,163,.6)}70%{box-shadow:0 0 0 7px rgba(99,224,163,0)}100%{box-shadow:0 0 0 0 rgba(99,224,163,0)}}
.tog{display:inline-flex;align-items:center;gap:10px;height:34px;padding:0 10px 0 14px;border:1px solid var(--ln);border-radius:999px;font-family:var(--mono);font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--st);transition:.25s}
.tog:hover{border-color:var(--ln2);color:var(--mktx,#fff)}
.tog.on{border-color:var(--a);color:var(--mktx,#fff)}
.sw{width:30px;height:17px;border-radius:99px;background:var(--mkp3,#2a2a2a);position:relative;transition:.3s var(--ez);flex:none;cursor:pointer}
.sw::after{content:"";position:absolute;left:2px;top:2px;width:13px;height:13px;border-radius:50%;background:#8a8a8a;transition:.3s var(--ez)}
.on>.sw,.sw.on{background:var(--a)}
.on>.sw::after,.sw.on::after{transform:translateX(13px);background:var(--mkp,#0a0a0a)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:34px;padding:0 18px;border-radius:999px;background:var(--a);color:#0a0a0a;
  font-family:var(--mono);font-weight:700;font-size:11px;letter-spacing:.14em;text-transform:uppercase;transition:.25s var(--ez);white-space:nowrap}
.btn:hover{transform:translateY(-1px);box-shadow:0 8px 22px rgba(var(--amr,195,240,43),.28)}
.btn:active{transform:none}
.btn.ghost{background:transparent;color:var(--tx);border:1px solid var(--ln2)}
.btn.ghost:hover{border-color:var(--a);color:var(--a);box-shadow:none}
.live{min-width:150px}
.live i{width:8px;height:8px;border-radius:50%;background:var(--mkp,#0a0a0a);flex:none}
.live.on{background:transparent;color:var(--ok2);border:1px solid rgba(99,224,163,.5)}
.live.on i{background:var(--ok2);animation:pulse 1.6s infinite}
.live .a2{display:none}.live.on:hover .a1{display:none}.live.on:hover .a2{display:inline}
.live.on:hover{color:var(--rd);border-color:rgba(255,59,71,.5)}.live.on:hover i{background:var(--rd);animation:none}
.live.busy{pointer-events:none;opacity:.75}
.live.busy i{width:11px;height:11px;background:none;border:2px solid rgba(0,0,0,.25);border-top-color:#000;animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.ib{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--ln);color:var(--st);transition:.2s;flex:none}
.ib:hover,.ib.act{border-color:var(--a);color:var(--a)}

/* palco */
.wrap{position:relative;flex:1;display:grid;place-items:center;padding:18px;min-height:0;min-width:0}
.stage{position:relative;background:var(--mkp,#050505);border:1px solid var(--ln);
  background-image:linear-gradient(45deg,#0b0b0b 25%,transparent 25%),linear-gradient(-45deg,#0b0b0b 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#0b0b0b 75%),linear-gradient(-45deg,transparent 75%,#0b0b0b 75%);
  background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0;transition:box-shadow .5s}
.stage.live{box-shadow:0 0 0 1px rgba(99,224,163,.25),0 0 40px rgba(99,224,163,.06)}
.stage .cut{position:absolute;top:0;bottom:0;width:0;background:rgba(0,0,0,.55);pointer-events:none;z-index:1}.stage .cut.l{left:0;border-right:1px dashed rgba(255,255,255,.35)}.stage .cut.r{right:0;border-left:1px dashed rgba(255,255,255,.35)}
.stage #prev{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.ov{position:absolute;inset:0;touch-action:none}
.ov.pen{cursor:crosshair}
.ov.pen.t-pen{cursor:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cpath d='M2 2 L14 7 L25 18 L18 25 L7 14 Z' fill='white' stroke='black' stroke-width='1.6' stroke-linejoin='round'/%3E%3Cpath d='M2 2 L10.5 10.5' stroke='black' stroke-width='1.4'/%3E%3Ccircle cx='11.8' cy='11.8' r='1.8' fill='black'/%3E%3Cpath d='M20.5 15.5 L15.5 20.5' stroke='black' stroke-width='1.4'/%3E%3C/svg%3E") 2 2,crosshair}
.ov.pen.t-pen.close{cursor:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cpath d='M2 2 L14 7 L25 18 L18 25 L7 14 Z' fill='white' stroke='black' stroke-width='1.6' stroke-linejoin='round'/%3E%3Cpath d='M2 2 L10.5 10.5' stroke='black' stroke-width='1.4'/%3E%3Ccircle cx='11.8' cy='11.8' r='1.8' fill='black'/%3E%3Cpath d='M20.5 15.5 L15.5 20.5' stroke='black' stroke-width='1.4'/%3E%3Ccircle cx='26' cy='7' r='3.6' fill='white' stroke='black' stroke-width='1.6'/%3E%3C/svg%3E") 2 2,crosshair}
.hover{position:absolute;border:1px solid rgba(255,255,255,.4);pointer-events:none;opacity:0;transition:opacity .2s}
.hover.on{opacity:1}
.selbox{position:absolute;border:1.5px solid var(--a);pointer-events:none;box-shadow:0 0 0 1px rgba(0,0,0,.5)}
.selbox.pop{animation:selIn .25s var(--ez)}
.selbox.hid{border-style:dashed}
@keyframes selIn{from{opacity:0;transform:scale(1.015)}to{opacity:1;transform:none}}
.selbox .h{position:absolute;width:11px;height:11px;background:var(--mkp,#0a0a0a);border:1.5px solid var(--a);pointer-events:auto;transition:transform .15s}
.selbox .h:hover{transform:scale(1.3);background:var(--a)}
.selbox .h.rt{left:50%;top:-30px;margin-left:-6px;border-radius:50%;cursor:grab}.selbox .h.rt::after{content:'';position:absolute;left:50%;top:10px;width:1.5px;height:17px;background:var(--a);transform:translateX(-50%)}
.updbar{display:none;align-items:center;gap:12px;justify-content:space-between;padding:8px 14px;border-bottom:1px solid var(--ln);font-size:12px;background:rgba(195,240,43,.07)}.updbar.on{display:flex}.updbar small{color:var(--dm)}
.stp{display:flex;align-items:center;gap:6px;margin:0 0 8px}.stp input[type=range]{flex:1;min-width:60px}.stp em{font:10px var(--mono);color:var(--dm);min-width:38px}.stp select{background:var(--mkp,#0d0d0d);color:inherit;border:1px solid var(--ln);font:10px var(--mono);padding:3px}.stp .key{min-width:44px}.stp .stl{flex:1;font-size:11px;color:var(--dm)}
.cksw{display:inline-block;width:18px;height:18px;border:1px solid rgba(255,255,255,.3);margin-right:6px;vertical-align:middle}
.h.tl{left:-6px;top:-6px;cursor:nwse-resize}.h.tr{right:-6px;top:-6px;cursor:nesw-resize}
.h.bl{left:-6px;bottom:-6px;cursor:nesw-resize}.h.br{right:-6px;bottom:-6px;cursor:nwse-resize}
.selbox .tag{position:absolute;left:-1.5px;top:-24px;height:20px;padding:0 8px;background:var(--a);color:#0a0a0a;font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;display:flex;align-items:center;white-space:nowrap}
.selbox .tag.below{top:auto;bottom:-24px}
svg.mk{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
svg.mk .poly{fill:rgba(var(--amr,195,240,43),.06);stroke:var(--a);stroke-width:1.5;stroke-dasharray:5 4}
svg.mk .draw{fill:none;stroke:#fff;stroke-width:1.5}
svg.mk .rub{fill:none;stroke:rgba(255,255,255,.5);stroke-width:1;stroke-dasharray:3 4}
svg.mk .pt{fill:#0a0a0a;stroke:var(--a);stroke-width:1.5;pointer-events:auto;cursor:move}
svg.mk .pt.first{fill:var(--a)}
svg.mk .hd{fill:var(--a);stroke:#0a0a0a;stroke-width:1;pointer-events:auto;cursor:crosshair}
svg.mk .hl{stroke:var(--a);stroke-width:1;opacity:.8}
svg.mk .shape{fill:rgba(var(--amr,195,240,43),.06);stroke:#fff;stroke-width:1.5;stroke-dasharray:4 4}
.empty{position:absolute;inset:0;display:grid;place-items:center;opacity:0;pointer-events:none;transition:.5s var(--ez)}
.empty.on{opacity:1;pointer-events:auto}
.empty .box{text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px;max-width:380px}
.empty h2{font-family:var(--mono);font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--a);font-weight:700}
.empty p{color:var(--st);line-height:1.55}
.empty .acts{display:flex;gap:8px}
.hint{position:absolute;left:50%;top:14px;transform:translate(-50%,-8px);padding:8px 14px;background:rgba(10,10,10,.95);border:1px solid var(--ln2);color:var(--st);font-family:var(--mono);font-size:10.5px;letter-spacing:.06em;
  opacity:0;pointer-events:none;transition:.35s var(--ez);display:flex;gap:14px;z-index:4;white-space:nowrap}
.hint.on{opacity:1;transform:translate(-50%,0)}
.hint b{color:var(--a);font-weight:700}
kbd{display:inline-block;min-width:18px;padding:0 5px;border:1px solid var(--ln2);color:var(--tx);font:700 10px var(--mono);text-align:center;line-height:16px}
.guide{position:absolute;left:50%;bottom:28px;width:min(560px,86%);transform:translate(-50%,20px);opacity:0;pointer-events:none;padding:16px 18px;
  background:linear-gradient(180deg,var(--mkp2,#121212),var(--mkp,#0a0a0a));border:1px solid var(--a);clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px);transition:.5s var(--ez);z-index:4}
.guide.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
.steps{display:flex;flex-direction:column;gap:9px;margin:12px 0 14px}
.step{display:flex;gap:11px;align-items:flex-start;color:var(--st);line-height:1.45}
.step span{flex:none;width:20px;height:20px;display:grid;place-items:center;font:700 10px var(--mono);border:1px solid var(--ln2);color:var(--tx)}
.step.done span{background:var(--a);border-color:var(--a);color:#0a0a0a}
.step b{color:var(--tx);font-weight:500}
.row-end{display:flex;justify-content:flex-end;gap:8px}

/* lateral */
.side .head{display:flex;align-items:center;justify-content:space-between;padding:16px 14px 10px 16px}
.addw{position:relative}
.menu{position:absolute;right:0;top:40px;width:220px;padding:6px;background:var(--mkp,#0e0e0e);border:1px solid var(--ln2);box-shadow:0 20px 50px rgba(0,0,0,.7);
  opacity:0;transform:translateY(-6px);pointer-events:none;transition:.25s var(--ez);z-index:20}
.menu.on{opacity:1;transform:none;pointer-events:auto}
.menu button{width:100%;display:flex;align-items:center;gap:10px;padding:9px 10px;text-align:left;transition:.15s}
.menu button:hover{background:var(--mkp2,#181818)}
.menu .msep{height:1px;margin:5px 4px;background:var(--ln2)}
#scMenu{width:260px}
.menu small{display:block;color:var(--dm);font:10px var(--mono);letter-spacing:.06em;margin-top:2px}
.menu .ic{width:30px;height:30px;display:grid;place-items:center;border:1px solid var(--ln);color:var(--a);flex:none}
.list{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:2px 10px 10px;scrollbar-width:none;position:relative}
.list::-webkit-scrollbar{display:none}
.fold{--fc:var(--a);display:flex;align-items:center;gap:7px;height:36px;margin:10px 0 6px;padding:0 4px 0 6px;background:var(--mkp2,#111);border:1px solid var(--ln);border-left:3px solid var(--fc);cursor:pointer;user-select:none}
.fold .fc{width:20px;height:20px;display:grid;place-items:center;color:var(--st);transition:transform .25s var(--ez);transform:rotate(90deg)}
.fold.shut .fc{transform:none}
.fold .fi{color:var(--fc);display:grid}
.fold .fn{flex:1;min-width:0;font:700 11px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--mktx,#fff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;outline:none}
.fold .fn[contenteditable=true]{background:var(--mkp,#000);padding:2px 4px;text-transform:none;letter-spacing:0}
.fold .fk{font:9px var(--mono);color:var(--dm);padding:1px 6px;border:1px solid var(--ln2)}
.fold .ibs{opacity:0;transition:.2s}.fold:hover .ibs{opacity:1}
.fold.off{opacity:.55}.fold.off .fn{text-decoration:line-through}
.item.inf{margin-left:12px;border-left:2px solid var(--fc)}
.item.inf.sel::before{display:none}
.item.shut{display:none}
.item.lo{opacity:.45}
.item{position:relative;margin-bottom:6px;border:1px solid transparent;background:transparent;transition:background .25s,border-color .25s,transform .32s var(--ez),box-shadow .3s;will-change:transform}
.item.in{animation:itemIn .55s var(--ez) both}
@keyframes itemIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.item:hover{background:var(--mkp2,#121212)}
.item.sel{background:var(--mkp2,#141414);border-color:var(--ln)}
.item.msel{background:rgba(200,255,46,.08);border-color:rgba(200,255,46,.45)}
.item.swipe{transition:none!important}
.item.swipe.kill{background:rgba(255,70,70,.18);border-color:#ff4646}
.item.sel::before{content:"";position:absolute;left:-1px;top:-1px;bottom:-1px;width:2px;background:var(--a);box-shadow:0 0 10px var(--a)}
.item.lift{z-index:10;background:var(--mkp2,#191919);border-color:var(--ln2);box-shadow:0 18px 40px rgba(0,0,0,.6);transition:background .2s,box-shadow .2s}
.list.dragging .item:not(.lift){pointer-events:none}
.noanim,.noanim *{transition:none!important;animation:none!important}
.row{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 6px;cursor:pointer}
.grip{color:var(--dm);cursor:grab;opacity:0;transition:.2s}
.item:hover .grip,.item.sel .grip{opacity:1}
.th{width:44px;height:30px;flex:none;overflow:hidden;background:var(--mkp2,#141414);border:1px solid var(--ln);display:grid;place-items:center;color:var(--a)}
.th img{width:100%;height:100%;object-fit:cover}
.meta{flex:1;min-width:0}
.nm{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;outline:none}
.nm[contenteditable=true]{background:var(--mkp,#000);box-shadow:0 0 0 1px var(--a);padding:0 4px;text-overflow:clip}
.sub{display:flex;gap:6px;align-items:center;margin-top:3px;color:var(--dm);font:10px var(--mono);letter-spacing:.08em;text-transform:uppercase}
.sub .k{color:#0a0a0a;background:var(--a);padding:0 5px;font-weight:700;line-height:14px}
.sub .bg{color:var(--a)}
.eye{width:30px;height:30px;display:grid;place-items:center;color:var(--st);border-radius:50%;transition:.2s}
.eye:hover{color:var(--a);background:var(--mkp2,#1a1a1a)}
.eye.off{color:var(--dm)}.eye.play{color:var(--a)}
.insp{display:grid;grid-template-rows:0fr;transition:grid-template-rows .42s var(--ez)}
.insp>div{overflow:hidden;min-height:0}
.item.open .insp{grid-template-rows:1fr}
.ii{padding:2px 12px 12px 14px;opacity:0;transform:translateY(-6px);transition:.35s var(--ez)}
.item.open .ii{opacity:1;transform:none;transition-delay:.08s}
.f{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:36px;border-top:1px solid var(--ln,#1c1c1c)}
.mka{padding:4px 0 10px;display:flex;flex-direction:column;gap:8px}
.mkr{display:flex;align-items:center;gap:8px}.mkr.b{gap:5px}.mkr .grow{flex:1}
.mkt{position:relative;flex:1;height:22px;display:flex;align-items:center}.mkt input{width:100%}
.mkk{position:absolute;left:0;right:0;bottom:-3px;height:8px;pointer-events:none}
.mkk i{position:absolute;bottom:0;width:7px;height:7px;margin-left:-3.5px;background:var(--a);transform:rotate(45deg)}
.mkl{font:10px var(--mono);font-style:normal;color:var(--st);width:38px;text-align:right}
[data-a=mkkey].on{border-color:var(--a);color:var(--a)}
.gx{font:700 9px var(--mono);letter-spacing:.08em;color:var(--a);text-transform:lowercase}
.gxi{width:120px;height:26px;padding:0 8px;background:var(--mkp,#0c0c0c);border:1px solid var(--ln2);color:var(--tx);font:11px var(--mono);outline:none}
.gxi:focus{border-color:var(--a)}
select.gxi{width:150px;padding:0 4px}
.lc.pk{border-color:var(--a)}.lc.pk .ty{background:var(--a);color:#0a0a0a}
.pkv{width:100%;height:100%;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:14px;background:var(--mkp,#0a0a0a)}
.pkl{display:flex;gap:12px;align-items:center;border:1px solid var(--ln);padding:8px;background:var(--mkp,#101010)}
.pkl .im{flex:none;width:160px;aspect-ratio:16/9;background:var(--mkp,#000) center/cover no-repeat}
.pkl b{display:block;font-size:14px;color:var(--mktx,#fff);margin-bottom:4px}.pkl small{font:10px var(--mono);letter-spacing:.06em;color:var(--st)}
.pkl kbd{background:var(--a);color:#0a0a0a;padding:0 5px;font:700 10px var(--mono)}
.mkh{font-size:10.5px;line-height:1.45;color:var(--dm)}.mkh.mln{margin:-2px 0 8px;color:var(--a);opacity:.85}
.f:first-child{border-top:0}
.f>span{font:10.5px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--st)}
.f .r{display:flex;align-items:center;gap:5px}
.seg{display:flex;padding:2px;border:1px solid var(--ln);border-radius:999px;position:relative}
.seg b{position:relative;z-index:1;padding:4px 11px;font:500 11px var(--fb,inherit);color:var(--st);cursor:pointer;transition:color .25s;border-radius:999px}
.seg b.on{color:#0a0a0a}
.seg.wide{display:flex}.seg.wide b{flex:1;text-align:center;padding:4px 4px}
.kmod{position:absolute;inset:0;z-index:9;display:grid;place-items:center;padding:18px;background:rgba(5,5,5,.86);backdrop-filter:blur(8px);opacity:0;pointer-events:none;transition:.3s var(--ez)}
.kmod.on{opacity:1;pointer-events:auto}
.kmod .bx{width:min(560px,100%);max-height:100%;display:flex;flex-direction:column;background:var(--mkp,#0e0e0e);border:1px solid var(--ln2);box-shadow:0 24px 70px rgba(0,0,0,.8)}
.kmod .tt{display:flex;align-items:center;padding:14px 16px;border-bottom:1px solid var(--ln);font:700 11px var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--mktx,#fff)}
.kmod .tt span{flex:1}
.kmod .bd{overflow:auto;padding:6px 16px 16px}
.kmod h4{margin:14px 0 6px;font:10px var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--dm);font-weight:500}
.kmod .kr{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--ln);font-size:12.5px;color:var(--tx)}
.kmod .kr .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kmod .how{font-size:12px;color:var(--st);line-height:1.45;margin-top:12px}
.seg i{position:absolute;top:2px;bottom:2px;border-radius:999px;background:#fff;transition:.35s var(--ez)}
.mini{height:24px;padding:0 10px;white-space:nowrap;border:1px solid var(--ln2);border-radius:999px;font:10px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--st);display:inline-flex;align-items:center;gap:6px;transition:.2s}
.mini:hover{border-color:var(--a);color:var(--a)}
.mini.key{color:#0a0a0a;background:var(--a);border-color:var(--a);font-weight:700;min-width:46px;justify-content:center}
.mini.wait{background:transparent;color:var(--a);animation:blink 1s infinite}
@keyframes blink{50%{opacity:.45}}
.mini.dot::after{content:"";width:6px;height:6px;border-radius:50%;background:var(--a)}
.tb{width:30px;height:26px;display:grid;place-items:center;border:1px solid var(--ln);color:var(--st);transition:.2s}
.tb:hover{border-color:var(--a);color:var(--a)}
.tb.del:hover{border-color:var(--rd);color:var(--rd)}
.rng{display:flex;align-items:center;gap:8px}
.rng em{font:10px var(--mono);font-style:normal;color:var(--st);width:38px;text-align:right}
input[type=range]{-webkit-appearance:none;appearance:none;width:110px;height:3px;background:var(--mkp3,#2a2a2a);outline:none}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;border-radius:50%;background:var(--a);cursor:pointer;box-shadow:0 0 0 3px #0a0a0a}
input[type=range]:disabled{opacity:.35}
.cbox{display:grid;grid-template-rows:0fr;transition:grid-template-rows .38s var(--ez)}
.cbox>div{overflow:hidden;min-height:0}
.cbox.on{grid-template-rows:1fr}
.cbox .f{border-top:0;min-height:30px;padding-left:10px}
.foot{display:flex;align-items:center;gap:5px;padding-top:10px;border-top:1px solid var(--ln,#1c1c1c);margin-top:2px}
.foot .grow{flex:1}
.ibs{width:28px;height:26px;display:grid;place-items:center;color:var(--st);transition:.2s}
.ibs:hover{color:var(--rd)}
.sfoot{padding:12px 16px 14px;border-top:1px solid var(--ln);display:flex;align-items:center;justify-content:space-between;gap:10px;white-space:nowrap;font:9px var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--dm)}
.sfoot b{color:var(--tx)}

/* cenas */
.scbox{padding:14px 14px 12px 16px;border-bottom:1px solid var(--ln)}
.scbox .head2{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.ib.sm{width:28px;height:28px}
.scl{display:flex;flex-wrap:wrap;gap:6px;max-height:76px;overflow-y:auto;scrollbar-width:none}
.scl::-webkit-scrollbar{display:none}
.sc{height:28px;padding:0 12px;border:1px solid var(--ln2);border-radius:999px;color:var(--st);font-size:12px;display:inline-flex;align-items:center;gap:6px;transition:.25s var(--ez);white-space:nowrap;outline:none}
.sc:hover{border-color:var(--a);color:var(--mktx,#fff)}
.sc.on{background:var(--a);border-color:var(--a);color:#0a0a0a;font-weight:500}
.sc .k{font:700 9px var(--mono);letter-spacing:.06em;opacity:.7}
.sc[contenteditable=true]{background:var(--mkp,#000);color:var(--mktx,#fff);box-shadow:0 0 0 1px var(--a)}
.sc.in{animation:itemIn .45s var(--ez) both}
.scact{display:flex;align-items:center;gap:5px;margin-top:10px;flex-wrap:wrap}
.scact .t{font:10px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--dm);margin-right:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}

/* abas laterais + biblioteca */
.tabs2{display:flex;gap:2px;margin:12px 14px 0 16px;padding:3px;border:1px solid var(--ln);position:relative}
.tabs2 b{flex:1;height:28px;display:grid;place-items:center;font:700 10px var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--dm);cursor:pointer;position:relative;z-index:1;transition:color .25s}
.tabs2 b.on{color:#0a0a0a}
.tabs2 i{position:absolute;top:3px;bottom:3px;left:3px;width:calc(50% - 4px);background:var(--a);transition:transform .35s var(--ez)}
.tabs2.lib i{transform:translateX(calc(100% + 2px))}
.side.lib .head,.side.lib #list{display:none}
.libw{display:none;flex:1;min-height:0;overflow-y:auto;scrollbar-width:none;padding:12px 10px 12px 14px}
.libw::-webkit-scrollbar{display:none}
.side.lib .libw{display:block}
.lgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.lc{position:relative;border:1px solid var(--ln);background:var(--mkp,#0c0c0c);cursor:pointer;transition:.25s var(--ez);overflow:hidden;animation:itemIn .45s var(--ez) both}
.lc:hover{border-color:var(--ln2);transform:translateY(-2px)}
.lc.on{border-color:var(--a)}
.lc .im{aspect-ratio:16/9;background:var(--mkp,#050505) center/cover no-repeat;position:relative}
.lc .ty{position:absolute;left:6px;top:6px;height:16px;padding:0 5px;background:rgba(0,0,0,.7);font:700 8px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--a);display:flex;align-items:center}
.lc .nm{padding:7px 8px 8px;font-size:11.5px;line-height:1.25;color:var(--tx)}
.lc .ad{position:absolute;right:6px;top:6px;width:24px;height:24px;display:grid;place-items:center;background:var(--a);color:#0a0a0a;opacity:0;transform:scale(.8);transition:.2s var(--ez)}
.lc:hover .ad{opacity:1;transform:none}
.lc .ad.busy{opacity:1;animation:pulse 1s infinite}
.lcats{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.lcats b{height:26px;padding:0 10px;display:flex;align-items:center;gap:7px;border:1px solid var(--ln2);font:700 10px var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--dm);cursor:pointer;transition:.2s}
.lcats b span{color:inherit;opacity:.6;font-weight:400}
.lcats b.on{background:var(--a);border-color:var(--a);color:#0a0a0a}
.lgs{margin:0 0 16px;padding:0 0 10px;border:1px solid var(--ln2);background:var(--mkp,#0b0b0b)}
.lgh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px;padding:9px 10px;background:var(--mkp2,#151515);border-bottom:1px solid var(--ln2);border-left:3px solid var(--a)}
.lgh b{font:700 12px var(--mono);letter-spacing:.18em;text-transform:uppercase;color:var(--mktx,#fff)}
.lgh span{font:9px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--dm)}
.lgs .lgrid{padding:0 8px}
.lpo{flex:none;display:flex;flex-wrap:wrap;gap:8px}
.lpo .f{flex:1 1 220px;border:1px solid var(--ln);padding:0 10px;min-height:38px}
.lmsg{font:10px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--dm);padding:18px 4px;line-height:1.7}
.lpv{position:absolute;inset:0;z-index:8;display:grid;place-items:center;padding:18px;background:rgba(5,5,5,.86);backdrop-filter:blur(8px);opacity:0;pointer-events:none;transition:.35s var(--ez)}
.lpv.on{opacity:1;pointer-events:auto}
.lpv .bx{display:flex;flex-direction:column;gap:10px;width:min(100%,1100px);height:100%;transform:scale(.97);transition:.35s var(--ez)}
.lpv.on .bx{transform:none}
.lpv .md{flex:1 1 auto;min-height:120px;display:grid;place-items:center;border:1px solid var(--ln2);background:var(--mkp,#000);overflow:hidden}
.lpv img,.lpv video{display:block;width:100%;height:100%;object-fit:contain}
.lpv .ft{flex:none}
.lpv .ft{display:flex;align-items:center;gap:10px}
.lpv .ft .t{margin-right:auto;font-size:14px;color:var(--mktx,#fff)}
.lpv .ft small{display:block;font:9px var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--dm);margin-top:3px}
@keyframes pulse{50%{opacity:.5}}

/* gravar */
.tog.rec .rd{width:9px;height:9px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 0 rgba(255,77,77,.6)}
.tog.rec.on{border-color:#ff4d4d;color:var(--mktx,#fff)}
.tog.rec.on .rd{animation:recp 1.2s infinite}
@keyframes recp{0%{box-shadow:0 0 0 0 rgba(255,77,77,.6)}70%{box-shadow:0 0 0 8px rgba(255,77,77,0)}100%{box-shadow:0 0 0 0 rgba(255,77,77,0)}}
.stage.recording::after{content:"";position:absolute;inset:0;border:2px solid #ff4d4d;pointer-events:none;z-index:5}

/* configuracoes */
.pop{position:absolute;top:60px;right:356px;width:330px;padding:16px;max-height:calc(100vh - 80px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;background:linear-gradient(180deg,var(--mkp2,#121212),var(--mkp,#0a0a0a));border:1px solid var(--ln2);
  box-shadow:0 30px 80px rgba(0,0,0,.7);z-index:30;opacity:0;transform:translateY(-8px);pointer-events:none;transition:.3s var(--ez);
  clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px)}
.pop.on{opacity:1;transform:none;pointer-events:auto}
.pf{display:flex;flex-direction:column;gap:6px;padding:10px 0;border-top:1px solid var(--ln,#1c1c1c)}
.pf:first-of-type{border-top:0}
.pf label{font:10px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--st)}
.pf .r{display:flex;gap:6px;align-items:center}
.sel2{flex:1;height:32px;background:var(--mkp,#000);border:1px solid var(--ln);padding:0 10px;outline:none;color:var(--tx);appearance:none;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23a0a0a0' fill='none' stroke-width='1.5'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center}
.sel2 option{background:var(--mkp2,#111)}
.note{font:10.5px var(--mono);color:var(--dm);line-height:1.6}
.note.ok{color:var(--ok2)}.note.bad{color:#ffb547}

/* avisos e soltar arquivo */
.toasts{position:absolute;top:12px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;z-index:50;pointer-events:none;align-items:center;width:max-content;max-width:90%}
.toast{padding:10px 16px 10px 14px;background:rgba(10,10,10,.97);border:1px solid var(--ln2);border-left:2px solid var(--a);box-shadow:0 16px 40px rgba(0,0,0,.6);
  display:flex;align-items:center;gap:10px;animation:tIn .45s var(--ez) both;max-width:560px;line-height:1.5}
.toast.out{animation:tOut .35s var(--ez) both}
.toast.bad{border-left-color:var(--rd)}.toast.ok{border-left-color:var(--ok2)}
@keyframes tIn{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}
@keyframes tOut{to{opacity:0;transform:translateY(-8px)}}
.drop{position:absolute;inset:0;border:1.5px dashed var(--a);background:rgba(var(--amr,195,240,43),.05);display:grid;place-items:center;
  font:700 12px var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--a);z-index:60;opacity:0;pointer-events:none;transition:.25s}
.drop.on{opacity:1}

/* tela de instalar: por cima do painel normal */
.setup-v{z-index:30;background:rgba(6,6,6,.28);backdrop-filter:blur(1.5px);-webkit-backdrop-filter:blur(1.5px)}
.setup-v.known .setup p.lead{margin-bottom:20px}
.setup-v.known .sgrid{display:none}
.setup-v.known .setup .card{width:min(560px,100%)}
.setup{height:100%;display:grid;place-items:center;padding:20px}
.setup .card{width:min(760px,100%);padding:34px 36px 30px;gap:0;position:relative}
.setup .sux{position:absolute;right:14px;top:14px;font-size:14px}
.root.off .chip{cursor:pointer}
.setup h2{font-family:var(--disp);font-weight:500;font-size:30px;letter-spacing:-.4px;margin:14px 0 8px}
.setup h2 em{font-style:normal;color:var(--a)}
.setup p.lead{color:var(--st);line-height:1.6;max-width:560px}
.sgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:24px 0 22px}
.sstep{border:1px solid var(--ln);padding:14px;display:flex;flex-direction:column;gap:8px;background:var(--mkp,#0b0b0b);min-height:150px}
.sstep i{font:700 11px var(--mono);color:var(--a);letter-spacing:.15em}
.sstep b{font-weight:500}
.sstep small{color:var(--st);line-height:1.5;font-size:12px}
.seek{display:flex;align-items:center;gap:10px;font:10.5px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--st)}
.seek .rad{width:10px;height:10px;border-radius:50%;background:var(--a);position:relative}
.seek .rad::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:1px solid var(--a);animation:ping 1.6s infinite}
@keyframes ping{from{transform:scale(.5);opacity:1}to{transform:scale(1.8);opacity:0}}
.sacts{display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:space-between}
.perm{display:none;margin:-6px 0 20px;padding:14px 16px;border:1px solid var(--a);background:rgba(var(--amr,195,240,43),.06);line-height:1.6;color:var(--tx)}
.perm.on{display:block;animation:itemIn .45s var(--ez)}
.perm b{color:var(--a);font-weight:500}
.perm .lbl{margin-bottom:6px}
.small{font:10px var(--mono);color:var(--dm);letter-spacing:.06em;line-height:1.6;margin-top:16px}
@media (max-width:1100px){.app{grid-template-columns:minmax(0,1fr) 300px}.pop{right:316px}.sgrid{grid-template-columns:1fr}}
`;

const HTML = `
<div class="root">
 <div class="view setup-v" id="vSetup"><div class="setup"><div class="card">
   <button class="ib sux" id="suX" title="Fechar">✕</button>
   <div class="lbl">Meikam <span class="n">// câmera de cena</span></div>
   <h2 id="suT">Abra o <em>Meikam</em> neste PC</h2>
   <p class="lead" id="suP">O Meikam é o programa que monta a cena (sua webcam + fundo + sustos) e cria a câmera <b>HD Pro Webcam C920</b> pro OmeTV e pras lives. Esta página é o painel de controle: ela conecta sozinha quando o programa estiver aberto.</p>
   <div class="sgrid">
     <div class="sstep"><i>01</i><b>Baixe o Meikam</b><small>Programa pra Windows. Não precisa instalar nada além dele.</small></div>
     <div class="sstep"><i>02</i><b>Abra o Meikam.exe</b><small>Extraia o zip e dê dois cliques. Se o Windows avisar, clique em <b>Mais informações → Executar assim mesmo</b>, e depois <b>Sim</b>.</small></div>
     <div class="sstep"><i>03</i><b>Volte pra cá</b><small>O painel conecta sozinho. Se o navegador perguntar sobre <b>dispositivos da rede local</b>, clique em <b>Permitir</b>.</small></div>
   </div>
   <div class="perm" id="suPerm"></div>
   <div class="sacts">
     <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" id="suOpen" href="meikam://abrir">Abrir Meikam</a><a class="btn" id="suDl" target="_blank" rel="noopener">Baixar Meikam para Windows</a>
     <a class="btn ghost" id="suOff" href="http://127.0.0.1:8777" target="_blank" rel="noopener" title="Painel direto do programa: só funciona com o Meikam.exe aberto" style="display:none">Abrir painel offline</a></div>
     <div class="seek"><span class="rad"></span><span id="suSeek">procurando o Meikam neste PC…</span></div>
   </div>
   <div class="small">Sua webcam e seus arquivos ficam só no seu PC: nada é enviado pra internet.</div>
 </div></div></div>

 <div class="view" id="vApp"><div class="app">
  <section class="card">
   <div class="bar">
    <div class="brand"><b>Meikam</b><small>câmera de cena</small></div>
    <span class="chip" id="pill"><i class="dot"></i><span>desligado</span></span>
    <span class="grow"></span>
    <button class="tog rec" id="recBtn" title="Grava sua webcam e vira uma camada de vídeo (ex.: reflexo no espelho)"><i class="rd"></i><span>Gravar</span></button>
    <button class="tog" id="omePrev" title="Mostra como a sua câmera aparece no OmeTV (ele corta as laterais)">Ver no OmeTV</button>
    <button class="tog" id="omeBtn" title="Desliga a webcam real, abre o OmeTV e devolve a webcam sozinho">Abrir OmeTV<span class="sw"></span></button>
    <button class="btn live" id="liveBtn"><i></i><span class="a1">Ligar câmera</span><span class="a2">Desligar</span></button>
    <button class="ib" id="setBtn" title="Configurações"></button>
   </div>
   <div class="updbar" id="updBar"></div>
   <div class="wrap" id="wrap">
    <div class="stage" id="stage">
     <canvas id="prev"></canvas><div class="cut l" id="cutL"></div><div class="cut r" id="cutR"></div>
     <div class="ov" id="ov"><div class="hover" id="hov"></div><svg class="mk" id="mk"></svg></div>
     <div class="empty" id="empty"><div class="box">
       <h2>Monte sua cena</h2>
       <p>Adicione sua webcam e as imagens ou vídeos do fundo. Depois arraste e redimensione direto aqui na tela.</p>
       <div class="acts"><button class="btn" data-add="cam"></button><button class="btn ghost" data-add="file"></button></div>
       <p style="font:10px var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--dm)">ou arraste arquivos pra cá</p>
     </div></div>
    </div>
    <div class="lpv" id="lpv"><div class="bx"><div class="md" id="lpvM"></div>
      <div class="lpo" id="lpvO"></div>
      <div class="ft"><div class="t" id="lpvT"></div><button class="btn ghost" id="lpvX">Fechar</button><button class="btn" id="lpvA"></button></div></div></div>
    <div class="hint" id="hint"></div>
    <div class="kmod" id="smod"><div class="bx">
      <div class="tt"><span>Sequência de susto</span><button class="mini" id="smodX">Fechar</button></div>
      <div class="bd">
        <div class="how">Na tecla que você escolher, toca a <b>transição</b> e logo depois o <b>vídeo</b>, com o primeiro quadro parado por 1 s. Os dois cobrem a sua webcam.</div>
        <h4>1 · Transição (tela de pular)</h4><div class="kr"><span class="n" id="sqN1">nenhum arquivo</span><button class="mini" id="sqP1">Escolher</button></div>
        <h4>2 · Vídeo do susto</h4><div class="kr"><span class="n" id="sqN2">nenhum arquivo</span><button class="mini" id="sqP2">Escolher</button></div>
        <div style="margin-top:18px;text-align:right"><button class="btn" id="sqGo" disabled>Criar sequência</button></div>
        <input type="file" id="sqF1" accept="video/*" hidden><input type="file" id="sqF2" accept="video/*" hidden>
      </div></div></div>
    <div class="guide" id="guide">
      <div class="lbl">Modo OmeTV ativo</div>
      <div class="steps">
        <div class="step done"><span>✓</span><div>Sua webcam real foi desligada e o <b>OmeTV</b> abriu numa aba nova. Sua imagem fica congelada por alguns segundos.</div></div>
        <div class="step"><span>2</span><div>No OmeTV, permita a câmera. Se perguntar qual, escolha <b>HD Pro Webcam C920</b>.</div></div>
        <div class="step"><span>3</span><div>Sua webcam volta sozinha em <b id="omeLeft">20</b>s. Se a imagem já apareceu no OmeTV, clique em <b>Concluir</b>.</div></div>
      </div>
      <div class="row-end"><button class="btn ghost" id="omeMore">+15s</button><button class="btn" id="omeDone">Concluir</button></div>
    </div>
   </div>
  </section>
  <aside class="card side">
   <div class="scbox">
    <div class="head2"><div class="lbl">Cenas <span class="n" id="scn"></span></div>
     <div class="addw"><button class="ib sm" id="scAdd" title="Nova cena"></button>
      <div class="menu" id="scMenu">
       <button data-sc="new"><span class="ic" data-ico="plus"></span><span>Cena vazia<small>começar do zero</small></span></button>
       <button data-sc="copy"><span class="ic" data-ico="img"></span><span>Duplicar esta cena<small>mesmas camadas e posições</small></span></button>
       <div class="msep"></div>
       <button data-sx="all"><span class="ic" data-ico="save"></span><span>Salvar todas as cenas<small>arquivo .meikam com tudo, pra outro PC</small></span></button>
       <button data-sx="cur"><span class="ic" data-ico="save"></span><span>Salvar só esta cena<small>arquivo .meikam desta cena</small></span></button>
       <button data-sx="open"><span class="ic" data-ico="open"></span><span>Abrir arquivo de cenas<small>.meikam salvo em outro PC</small></span></button>
      </div></div></div>
    <input type="file" id="mkfile" accept=".meikam,.zip" hidden>
    <div class="scl" id="scl"></div>
    <div class="scact" id="scact"></div>
   </div>
   <div class="tabs2" id="tabs2"><i></i><b data-t="lay" class="on">Camadas</b><b data-t="lib">Biblioteca</b></div>
   <div class="head">
    <div class="lbl">Camadas <span class="n" id="cnt"></span></div>
    <div class="addw"><button class="ib" id="addBtn" title="Adicionar camada"></button>
     <div class="menu" id="menu">
      <button data-add="cam"><span class="ic" data-ico="cam"></span><span>Webcam<small>sua câmera ao vivo</small></span></button>
      <button data-add="file"><span class="ic" data-ico="img"></span><span>Imagem ou vídeo<small>png, jpg, mp4, webm…</small></span></button>
      <button data-add="seq"><span class="ic" data-ico="vid"></span><span>Sequência de susto<small>transição → vídeo, numa tecla</small></span></button>
      <div class="msep"></div>
      <button data-fold="new"><span class="ic" data-ico="folder"></span><span>Nova pasta<small>coloca a camada selecionada nela</small></span></button>
     </div></div>
   </div>
   <div class="list" id="list"></div>
   <div class="libw" id="libw"><div class="lmsg">Carregando biblioteca…</div></div>
   <div class="sfoot"><span>Meikam <b>v1</b> · <a href="#" id="guiaBtn" style="color:var(--a)" title="Abre a lista de teclas de cada coisa, pra deixar aberta em outra tela">Guia de teclas</a></span><span id="kbinfo"></span></div>
  </aside>
 </div></div>

 <div class="pop" id="pop">
  <div class="lbl">Configurações</div>
  <div class="pf" style="margin-top:8px"><label>Webcam</label><div class="r"><select class="sel2" id="cfCam"></select><button class="mini" id="cfFind">Procurar</button></div></div>
  <div class="pf"><div class="r"><button class="mini" id="cfProps" style="flex:1;justify-content:center;height:30px">Abrir ajustes da webcam</button></div>
    <div class="note">Webcam abaixo de 30 fps? Desligue "compensação de pouca luz" e a exposição automática lá.</div></div>
  <div class="pf"><div class="f" style="border:0;min-height:26px"><span>Exposição manual</span><span class="sw" id="cfExpOn"></span></div>
    <div class="f" style="border:0;min-height:26px" id="cfExpRow"><span>Exposição</span><div class="rng"><input type="range" min="-11" max="-2" step="1" id="cfExp"><em id="cfExpV"></em></div></div>
    <div class="note" id="cfCamInfo"></div></div>
  <div class="pf"><label>Webcam real (Modo OmeTV)</label><div class="r"><select class="sel2" id="cfPnp"></select></div></div>
  <div class="pf"><label>Resolução</label><div class="r"><select class="sel2" id="cfRes">
    <option value="1920x1080">1920 × 1080</option><option value="1280x720">1280 × 720</option><option value="960x540">960 × 540</option></select></div></div>
  <div class="pf"><label>Saída (o que o OmeTV recebe)</label><div class="r"><select class="sel2" id="cfOut">
    <option value="ometv">OmeTV · corta o centro, sem tarja preta</option><option value="43">4:3 · corta o centro</option><option value="full">16:9 inteiro (pro OBS)</option></select></div>
    <div class="note">A cena continua igual (16:9). Só as laterais escurecidas na prévia não vão pro OmeTV.</div></div>
  <div class="pf"><label>Câmera amadora</label><div class="r"><select class="sel2" id="cfAm">
    <option value="0">Desligado (imagem limpa)</option><option value="1">Leve</option><option value="2">Médio</option><option value="3">Forte</option><option value="4">Personalizado</option></select></div>
    <div id="cfAmRows"><div class="f" style="border:0;min-height:26px"><span><b>Força</b></span><div class="rng"><input type="range" min="0" max="100" step="1" id="cfAmF"><em></em></div></div>${[['Desfoque','0'],['Granulado','1'],['Cor lavada','2'],['Compressão','3']].map(([n,i])=>`<div class="f" style="border:0;min-height:26px"><span>${n}</span><div class="rng"><input type="range" min="0" max="100" step="1" data-am="${i}"><em></em></div></div>`).join('')}</div>
    <div class="note">Deixa a imagem com cara de webcam comum. Mexer num controle vira "Personalizado". Muda na hora e quase não pesa.</div></div>
  <div class="pf"><label>Som no OmeTV</label>
    <div class="r"><button class="mini" id="auBtn" style="flex:1;justify-content:center;height:30px">Ativar som no OmeTV</button></div>
    <div class="note" id="auSt"></div>
    <div id="auRows" style="display:none"><div class="f" style="border:0;min-height:26px"><span>Volume geral</span><div class="rng"><input type="range" min="0" max="200" step="5" id="auVol"><em></em></div></div>
     <label style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:11px;color:var(--t2)"><input type="checkbox" id="auMon"> Ouvir também nas minhas caixas / fone</label></div>
    <div class="r" id="auHow" style="display:none"><button class="mini" id="auDl" style="flex:1;justify-content:center;height:28px">Baixar o VB-Cable (site oficial)</button></div></div>
  <div class="pf"><label>Quadros por segundo</label><div class="r"><select class="sel2" id="cfFps">
    <option value="30">30 fps</option><option value="60">60 fps (webcam de 60 e PC forte)</option></select></div>
    <div class="note">60 fps fica mais liso, mas pesa o dobro. Se travar, volte pra 30 ou use 1280 × 720.</div></div>
  <div class="pf"><div class="f" style="border:0;min-height:26px"><span>Espelhar webcam</span><span class="sw" id="cfMir"></span></div></div>
  <div class="pf"><div class="note" id="cfNote"></div></div>
  <div class="pf" style="flex-direction:row;justify-content:flex-end"><button class="btn" id="cfSave">Salvar</button></div>
 </div>
 <div class="toasts" id="toasts"></div>
 <div class="drop" id="drop">Solte para adicionar à cena</div>
 <input type="file" id="file" accept="image/*,video/*" multiple hidden>
</div>`;

const I = {
 plus:'<path d="M12 5v14M5 12h14"/>',
 gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
 cam:'<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
 img:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
 vid:'<rect x="2" y="2" width="20" height="20" rx="2.2"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
 eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
 eyeoff:'<path d="M17.9 17.9A10 10 0 0 1 12 20c-7 0-11-8-11-8a18 18 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2M1 1l22 22"/>',
 grip:'<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
 play:'<path d="M6 4l14 8-14 8z"/>',
 trash:'<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>',
 fit:'<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
 deck:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M7 9h2M11 9h2M15 9h2M7 13h2M11 13h2M15 13h2"/>',
 rect:'<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
 ell:'<ellipse cx="12" cy="12" rx="9" ry="7"/>',
 edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 lib:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 caret:'<path d="m9 6 6 6-6 6"/>',
 save:'<path d="M12 3v12m0 0-4-4m4 4 4-4M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"/>',
 open:'<path d="M12 21V9m0 0-4 4m4-4 4 4M5 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2"/>',
 bez:'<path d="M4 18C8 6 16 18 20 6"/><circle cx="4" cy="18" r="1.6"/><circle cx="20" cy="6" r="1.6"/>',
};
const ico=(n,s=16,w=1.7)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sleep=ms=>new Promise(z=>setTimeout(z,ms));

function mount(host, opt) {
 opt = opt || {};
 const BASE = opt.base || 'http://127.0.0.1:8777';
 const R = host.shadowRoot || host.attachShadow({mode:'open'});
 R.innerHTML = '<style>'+CSS+'</style>'+HTML;
 const $=s=>R.querySelector(s), $$=s=>R.querySelectorAll(s);
 $$('[data-ico]').forEach(e=>e.innerHTML=ico(e.dataset.ico,15));
 $('#setBtn').innerHTML=ico('gear',16);$('#addBtn').innerHTML=ico('plus',16,2);$('#scAdd').innerHTML=ico('plus',14,2);
 $$('.empty [data-add=cam]').forEach(b=>b.innerHTML=ico('cam',14)+'Adicionar webcam');
 $$('.empty [data-add=file]').forEach(b=>b.innerHTML=ico('img',14)+'Imagem ou vídeo');
 $('#suDl').href=opt.download||DL_URL;
 if(opt.local){$('#suT').innerHTML='Conectando ao <em>Meikam</em>…';$('#suP').textContent='O programa Meikam precisa estar aberto neste PC. Se você fechou a janela preta, abra o Meikam de novo.';}

 let active=!!opt.standalone, connected=false, firstConn=true;
 let omeWas=false;
 let S={layers:[],W:1280,H:720,live:false};
 let sel=null, openId=null, busyUntil=0, sig='';const msel=new Set();let manchor=null;const colorOpen=new Set();
 let pen=null, drag=null, ldrag=null, f=1, capturing=null;

 const api=async(u,m,b,ms)=>{const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),ms||15000);
   const o={method:m||'GET',signal:ctl.signal};if(b!==undefined){o.headers={'Content-Type':'application/json'};o.body=JSON.stringify(b)}
   try{const r=await fetch(BASE+u,o);try{return await r.json()}catch(e){return {}}}finally{clearTimeout(t)}};
 const byId=id=>S.layers.find(l=>l.id===id);
 const front=()=>[...S.layers].reverse();
 function toast(msg,kind='',ms=3400){const t=document.createElement('div');t.className='toast '+kind;t.innerHTML='<span>'+msg+'</span>';
   $('#toasts').appendChild(t);setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),400)},ms)}

 /* envio imediato, sempre o valor mais novo */
 const pend={},inflight={};
 function push(id,props){pend[id]=Object.assign(pend[id]||{},props);busyUntil=Date.now()+800;if(!inflight[id])send(id)}
 async function send(id){const p=pend[id];if(!p)return;delete pend[id];inflight[id]=true;
   try{await api('/api/layer/'+id,'POST',p)}catch(e){}inflight[id]=false;if(pend[id])send(id)}
 function flush(id){if(!inflight[id])send(id)}
 function setL(id,props){const l=byId(id);if(l)Object.assign(l,props);push(id,props)}

 /* ---------- conexao com o programa ---------- */
 /* sem o programa aberto o painel continua aberto (ultima cena salva + biblioteca);
    o aviso de abrir/baixar so aparece quando a pessoa tenta algo que precisa do programa */
 let wantSetup=false;
 function showView(conn){
   if(conn)wantSetup=false;
   $('#vApp').classList.add('on');$('#vApp').removeAttribute('inert');
   $('#vSetup').classList.toggle('on',!conn&&(wantSetup||!!opt.local));
   R.querySelector('.root').classList.toggle('off',!conn);
   if(!conn)setupMode();
 }
 function openSetup(){wantSetup=true;showView(connected);poll()}
 $('#suX').onclick=()=>{wantSetup=false;showView(connected)};
 const OFF_OK='#tabs2 b,[data-cat],#lpvX,.lgh,.lcats,#libw .lc';
 ['click','pointerdown','dblclick'].forEach(ev=>$('#vApp').addEventListener(ev,e=>{
   if(connected)return;
   const t=e.target;if(ev==='dblclick'&&t.closest('#libw .lc')){e.stopPropagation();e.preventDefault();openSetup();return}
   if(t.closest(OFF_OK)&&!t.closest('[data-add]'))return;
   if(t.closest('#libw')&&!t.closest('[data-add]')&&!t.closest('button'))return;
   e.stopPropagation();e.preventDefault();if(ev==='click'||(ev==='pointerdown'&&t.closest('#stage')))openSetup();
 },true));
 /* ultima cena conhecida (pra mostrar o painel com o programa fechado) */
 let snapT=0,shotT=0;
 function saveSnap(){
   const n=Date.now();
   if(n-snapT>5000){snapT=n;try{LS.set('mk_snap',JSON.stringify({layers:S.layers,scenes:S.scenes,scene:S.scene,W:S.W,H:S.H,version:S.version}))}catch(e){}}
   if(n-shotT>15000&&cv.width){shotT=n;try{const c=document.createElement('canvas');c.width=640;c.height=Math.round(640*cv.height/cv.width);c.getContext('2d').drawImage(cv,0,0,c.width,c.height);LS.set('mk_shot',c.toDataURL('image/jpeg',.72))}catch(e){}}
 }
 function offlineView(){
   if(connected)return;
   let sn=null;try{sn=JSON.parse(LS.get('mk_snap')||'null')}catch(e){}
   if(sn&&!S.layers.length){S=Object.assign({},S,sn,{live:false,warn:''});sig=''}
   try{topbar();renderScenes();renderList(true)}catch(e){}
   layout();
   const u=LS.get('mk_shot');if(u){const im=new Image();im.onload=()=>{if(connected)return;cv.width=im.width;cv.height=im.height;cx.drawImage(im,0,0)};im.src=u}
 }
 /* o site lembra se este PC ja teve o Meikam (e qual versao) */
 const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
 let suMode='';
 function setupMode(){
   if(opt.local)return;
   const v=LS.get('mk_ver'),dl=$('#suDl'),op=$('#suOpen'),m=!v?'new':(verLt(v,LATEST)?'old':'ok');
   if(m===suMode)return;suMode=m;op.style.order=m==='ok'?0:1;dl.style.order=m==='ok'?1:0;
   $('#vSetup').classList.toggle('known',m!=='new');
   if(m==='new'){
     $('#suT').innerHTML='Abra o <em>Meikam</em> neste PC';
     op.style.display='';op.textContent='Já tenho, abrir';op.className='btn ghost';dl.style.display='';dl.textContent='Baixar Meikam para Windows';dl.className='btn';
   }else if(m==='old'){
     $('#suT').innerHTML='Tem <em>Meikam</em> novo';
     $('#suP').innerHTML='O seu Meikam é a versão <b>'+esc(v)+'</b> e já saiu a <b>'+LATEST+'</b>. Baixe a nova, extraia por cima da antiga e abra. Suas cenas continuam salvas.';
     dl.style.display='';dl.textContent='Baixar atualização';dl.className='btn';
     op.style.display='';op.textContent='Abrir o antigo mesmo assim';op.className='btn ghost';
   }else{
     $('#suT').innerHTML='O <em>Meikam</em> está fechado';
     $('#suP').innerHTML='Clique em <b>Abrir Meikam</b>. O navegador vai perguntar se pode abrir o programa: clique em <b>Abrir</b> (marque “sempre permitir” pra não perguntar de novo).';
     op.style.display='';op.textContent='Abrir Meikam';op.className='btn';
     dl.style.display='';dl.textContent='Baixar de novo';dl.className='btn ghost';
   }
 }
 $('#suOpen').addEventListener('click',()=>{
   $('#suSeek').textContent='abrindo o Meikam…';
   let left=false;const bl=()=>{left=true};window.addEventListener('blur',bl,{once:true});
   setTimeout(()=>{window.removeEventListener('blur',bl);
     if(!connected&&!left)toast('O navegador não abriu o Meikam. Se ele não está neste PC (ou mudou de pasta), clique em <b>Baixar</b> e abra o Meikam.exe uma vez: depois o botão funciona.','bad',9000)},2500);
 });
 let polling=false,probing=false;
 async function lna(){
   if(opt.standalone)return 'granted';
   for(const n of ['loopback-network','local-network-access','local-network']){try{return (await navigator.permissions.query({name:n})).state}catch(e){}}
   return 'granted';
 }
 function permBox(st){
   const b=$('#suPerm');$('#suOff').style.display=st==='denied'?'':'none';   // so faz sentido quando o navegador bloqueia o site
   if(st==='prompt'){b.innerHTML='<div class="lbl">Falta uma permissão</div>O navegador está perguntando se este site pode acessar <b>dispositivos da rede local</b> (é o Meikam no seu PC). Clique em <b>Permitir</b> no aviso perto da barra de endereço. Se não aparecer, clique no ícone à esquerda do endereço e libere <b>Rede local</b>.';b.classList.add('on')}
   else if(st==='denied'){b.innerHTML='<div class="lbl">Acesso bloqueado</div>O navegador está bloqueando o site de falar com o Meikam. Clique no ícone à esquerda do endereço (cadeado / ajustes) → <b>Configurações do site</b> → <b>Acesso à rede local</b> (ou <b>Dispositivos da rede local</b>) → <b>Permitir</b>, e recarregue a página. Ou use o <b>painel offline</b>.';b.classList.add('on')}
   else b.classList.remove('on');
 }
 async function poll(){
   if(polling)return;polling=true;
   try{
     let ms=1800;
     if(!connected){
       const st=await lna();permBox(st);
       if(st==='denied'){if(!wantSetup&&!opt.standalone){wantSetup=true}throw 0}
       if(st==='prompt'){wantSetup=true;showView(false);                         // espera a pessoa responder o aviso: sem tempo limite
         if(probing)throw 0;probing=true;$('#suSeek').textContent='aguardando sua permissão…';
         ms=600000;
       }
     }
     let s;try{s=await api('/api/state',null,undefined,ms)}finally{probing=false}
     if(!s||s.engine!=='meikam')throw 0;
     if(!connected){connected=true;if(s.version)LS.set('mk_ver',s.version);suMode='';permBox('granted');showView(true);frameLoop();setTimeout(layout,30);if(firstConn&&!opt.standalone)toast('Meikam conectado','ok');firstConn=false;sig='';scSig='';setTimeout(autoLib,1500)}
     if(Date.now()<busyUntil||drag||ldrag){S.live=s.live;S.warn=s.warn;S.ometv=s.ometv;S.stats=s.stats;S.rec=s.rec;topbar();return}
     const sz=(s.W!==S.W||s.H!==S.H||s.ow!==S.ow),chg=s.scene!==S.scene;S=s;
     if(chg){sel=null;openId=null;sig=''}
     topbar();renderScenes();renderList();if(sz)layout();else drawOv();saveSnap();
   }catch(e){
     if(connected){connected=false;S.live=false;toast('O Meikam foi fechado','bad');topbar()}
     showView(false);
     if(!probing)$('#suSeek').textContent='procurando o Meikam neste PC…';
   }finally{polling=false}
 }
 function signature(){return JSON.stringify(S.layers.map(l=>[l.id,l.name,l.visible,l.trigger,l.hotkey,l.loop,l.fit,l.freeze,l.remove_bg,l.mask.length,(l.mask_keys||[]).length,l.excl,l.folder,l.off,l.then,l.feather,l.mask_inv,l.kind,l.lib,l.mlink,JSON.stringify(l.stops||[]),l.front,l.showcut,S.plate_t,S.test_src,l.ck,l.ckv,(l.ckc||[]).join(),!!(l.bri||l.con!==100||l.sat!==100||l.tmp)]))}

 /* ---------- topo ---------- */
 function topbar(){
   const p=$('#pill'),cf=S.stats&&S.stats.cam;
   if(!connected){p.className='chip warn';p.querySelector('span').textContent='Meikam fechado · clique pra abrir';p.title='';$('#liveBtn').classList.remove('on');$('#stage').classList.remove('live');$('#cnt').textContent=S.layers.length?String(S.layers.length).padStart(2,'0'):'';$('#empty').classList.toggle('on',!S.layers.length);return}
   p.className='chip'+(S.live?((S.warn||(cf&&cf<20))?' warn':' live'):'');
   p.querySelector('span').textContent=S.warn?S.warn:(S.live?('ao vivo'+(cf?' · webcam '+cf+' fps':'')):'desligado');
   p.title=S.live?('Saída: '+(S.vcam||'HD Pro Webcam C920')+' · '+((S.stats&&S.stats.out)||0)+' fps · '+(S.cam_info||'')+(S.stats&&S.stats.seg?' · recorte '+S.stats.seg+' ms'+(S.stats.segm?' ('+S.stats.segm+')':'')+(S.stats.sync?' · sincronizado':''):'')):'';
   const b=$('#liveBtn');if(!b.classList.contains('busy'))b.classList.toggle('on',!!S.live&&!S.test_only);
   $('#stage').classList.toggle('live',!!S.live);
   const o=$('#omeBtn');if(!o.dataset.busy)o.classList.toggle('on',!!S.ometv);
   const rb=$('#recBtn');if(!rb.dataset.busy){const on=S.rec!=null;rb.classList.toggle('on',on);$('#stage').classList.toggle('recording',on);
     rb.querySelector('span').textContent=on?('Parar '+Math.floor(S.rec/60)+':'+String(Math.floor(S.rec%60)).padStart(2,'0')):'Gravar'}
   $('#guide').classList.toggle('on',!!S.ometv);if(S.ometv&&S.ometv_left)$('#omeLeft').textContent=S.ometv_left;
   if(omeWas&&!S.ometv)toast('Webcam de volta, ao vivo. Pode clicar em Iniciar no OmeTV.','ok',4500);omeWas=!!S.ometv;
   $('.sfoot b').textContent='v'+(S.version||'1');
   updBar();
   if(S.version&&!S.upd&&!oldWarned&&verLt(S.version,LATEST)){oldWarned=true;toast('Seu Meikam está desatualizado (v'+esc(S.version)+', a nova é '+LATEST+'): <a href="'+(opt.download||DL_URL)+'" style="color:var(--a)">baixar Meikam</a>, feche o antigo e abra o novo.','bad',14000)}
   $('#kbinfo').innerHTML=S.have_kb&&S.admin?'<b style="color:var(--ok2)">teclas globais</b>':'teclas: só aqui';
   $('#cnt').textContent=S.layers.length?String(S.layers.length).padStart(2,'0'):'';
   $('#empty').classList.toggle('on',!S.layers.length);
 }
 document.addEventListener('click',e=>{const g=(e.composedPath?e.composedPath():[e.target]).find(n=>n&&n.id==='guiaBtn');if(!g)return;e.preventDefault();
   if(!connected){toast('Abra o Meikam primeiro.','bad');return}
   window.open(BASE+'/guia','meikam_guia','width=1000,height=900')});
 $('#liveBtn').onclick=async()=>{
   const b=$('#liveBtn'),on=!S.live||!!S.test_only;   // so testando com video: o botao liga a webcam de verdade
   b.classList.add('busy');b.querySelector('.a1').textContent=on?'Ligando…':'Desligando…';
   let r={};try{r=await api('/api/live','POST',{on},30000)}catch(e){}
   b.classList.remove('busy');b.querySelector('.a1').textContent='Ligar câmera';
   S.live=!!r.live;S.warn=r.warn;topbar();
   if(on&&r.live)toast(r.warn?esc(r.warn):'Câmera ao vivo. No OmeTV ou no OBS escolha <b>HD Pro Webcam C920</b>.',r.warn?'bad':'ok',4500);
 };
 $('#omeBtn').onclick=async()=>{
   const o=$('#omeBtn'),on=!S.ometv;o.dataset.busy=1;o.classList.toggle('on',on);
   let w=null;
   if(on){toast('Desligando sua webcam real e abrindo o OmeTV…');try{w=window.open('about:blank','_blank')}catch(e){}}
   let r={};try{r=await api('/api/ometv','POST',on?{on,auto:20}:{on},40000)}catch(e){}
   delete o.dataset.busy;
   if(!r.ok){try{w&&w.close()}catch(e){}toast(esc(r.msg||'Não deu certo'),'bad',6500);o.classList.toggle('on',!on);return}
   if(on){if(w)try{w.location.href='https://ome.tv/'}catch(e){}else toast('Abra o <b>ome.tv</b> agora (o navegador bloqueou a aba nova).','bad',6000)}
   S.ometv=on;omeWas=on;if(on){S.live=true;S.ometv_left=20}topbar();if(!on)toast('Webcam de volta, ao vivo. Pode clicar em Iniciar no OmeTV.','ok',4500);
 };
 $('#omeDone').onclick=()=>{if(S.ometv)$('#omeBtn').click()};
 $('#recBtn').onclick=async()=>{
   const rb=$('#recBtn'),on=S.rec==null;
   if(on&&!S.live){toast('Ligue a câmera antes de gravar.','bad');return}
   rb.dataset.busy=1;let r={};try{r=await api('/api/rec','POST',{on},20000)}catch(e){}delete rb.dataset.busy;
   if(!r.ok){toast(esc(r.msg||'Não deu certo'),'bad',5000);await poll();return}
   if(on){S.rec=0;topbar();toast('Gravando sua webcam. Clique em <b>Parar</b> quando terminar.');return}
   S.rec=null;sig='';await poll();setTab('lay');select(r.id,true);
   toast('<b>'+esc(r.name)+'</b> virou uma camada (na tecla, sem loop). Posicione, faça a <b>máscara</b> do espelho e ligue <b>Espelhar</b> se for reflexo.','ok',8000);
 };
 $('#omeMore').onclick=()=>{api('/api/ometv','POST',{extend:15});S.ometv_left=(S.ometv_left||0)+15;$('#omeLeft').textContent=S.ometv_left};

 /* atualizacao automatica (Meikam 1.18+): baixa sozinho, aqui so o botao de instalar */
 let updShown='';
 function updBar(){
   const u=S.upd,b=$('#updBar');if(!b)return;
   const st=u&&u.state==='pronto'?'p':u&&u.state==='baixando'?'b':'';
   if(st+((u&&u.v)||'')+(st==='b'?Math.floor((u.pct||0)/10):'')===updShown)return;updShown=st+((u&&u.v)||'')+(st==='b'?Math.floor((u.pct||0)/10):'');
   if(st==='p'){b.innerHTML='<span><b>Meikam '+esc(u.v)+'</b> pronto pra instalar.'+(S.live?' A câmera desliga uns segundos.':'')+'</span><button class="mini dot" id="updGo">Atualizar agora</button>';b.classList.add('on');
     $('#updGo').onclick=async()=>{$('#updGo').textContent='Instalando…';try{await api('/api/update','POST',{})}catch(e){}toast('Atualizando: o Meikam fecha e abre de novo sozinho em alguns segundos.','ok',9000)}}
   else if(st==='b'){b.innerHTML='<span>Baixando o Meikam <b>'+esc(u.v)+'</b>… '+(u.pct||0)+'% <small>(pode continuar usando)</small></span>';b.classList.add('on')}
   else b.classList.remove('on');
 }
 const pendName={};let oldWarned=false;function verLt(a,b){const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)<(y[i]||0)}return false}
 /* ---------- cenas ---------- */
 let scSig='';
 function renderScenes(force){
   if($('#scl .sc[contenteditable=true]'))return;
   (S.scenes||[]).forEach(x=>{const p=pendName[x.id];if(!p)return;if(p.t>Date.now())x.name=p.v;else delete pendName[x.id]});
   const sc=S.scenes||[],cur=sc.find(x=>x.id===S.scene);
   const g=JSON.stringify([sc.map(x=>[x.id,x.name,x.hotkey]),S.scene]);if(!force&&g===scSig)return;
   const first=!scSig;scSig=g;
   $('#scn').textContent=sc.length>1?String(sc.length).padStart(2,'0'):'';
   const box=$('#scl');box.innerHTML='';
   sc.forEach((x,n)=>{const b=document.createElement('button');b.className='sc'+(x.id===S.scene?' on':'')+(first?' in':'');if(first)b.style.animationDelay=(n*40)+'ms';
     b.innerHTML=esc(x.name)+(x.hotkey?'<span class="k">'+esc(keyLabel(x.hotkey))+'</span>':'');b.title='Clique: ativar · duplo clique: renomear';
     b.onclick=()=>{if(b.contentEditable!=='true'&&x.id!==S.scene)goScene(x.id)};
     b.ondblclick=()=>renameScene(b,x);
     box.appendChild(b)});
   const a=$('#scact');
   if(!cur){a.innerHTML='';return}
   a.innerHTML=`<span class="t">${esc(cur.name)}</span><button class="mini ${cur.hotkey?'key':''}" data-s="key">${cur.hotkey?esc(keyLabel(cur.hotkey)):'Tecla'}</button><button class="mini" data-s="deck">${ico('deck',11)}Deck</button><button class="ibs ed" data-s="ren" title="Renomear cena">${ico('edit',13)}</button>${sc.length>1?`<button class="ibs" data-s="del" title="Apagar cena">${ico('trash',13)}</button>`:''}`;
   a.querySelectorAll('[data-s]').forEach(b=>b.onclick=e=>{e.stopPropagation();sceneAct(b.dataset.s,cur,b)});
 }
 async function goScene(id){
   S.scene=id;sel=null;openId=null;renderScenes(true);
   const st=$('#stage');st.animate([{filter:'brightness(.6)'},{filter:'none'}],{duration:380,easing:'ease-out'});
   await api('/api/scene/'+id+'/activate','POST');sig='';await poll();
 }
 function renameScene(b,x){
   b.textContent=x.name;b.contentEditable=true;b.focus();const r=document.createRange();r.selectNodeContents(b);const sl=window.getSelection();sl.removeAllRanges();sl.addRange(r);
   const done=()=>{b.contentEditable=false;b.onblur=null;const v=b.textContent.trim()||x.name;x.name=v;pendName[x.id]={v,t:Date.now()+2500};api('/api/scene/'+x.id,'POST',{name:v});renderScenes(true)};
   b.onkeydown=e=>{e.stopPropagation();if(e.key===' '){e.preventDefault();document.execCommand('insertText',false,' ');return}if(e.key==='Enter'){e.preventDefault();b.blur()}if(e.key==='Escape'){b.textContent=x.name;b.blur()}};
   b.onblur=done;
 }
 async function sceneAct(a,cur,b){
   if(a==='key')captureKey({scene:cur},b);
   else if(a==='ren'){const c=$('#scl .sc.on');if(c)renameScene(c,cur)}
   else if(a==='deck'){const url=BASE+'/go/'+cur.id;try{await navigator.clipboard.writeText(url)}catch(e){}
     toast(`<b>Stream Deck:</b> ação <b>Atalho</b> com a tecla da cena${cur.hotkey?' (<b>'+esc(keyLabel(cur.hotkey))+'</b>)':''}, ou plugin de requisição web com: <span style="color:var(--a)">${url}</span>`,'',8000)}
   else if(a==='del'){await api('/api/scene/'+cur.id+'/delete','POST');sig='';scSig='';await poll();toast('Cena apagada')}
 }
 const scMenu=$('#scMenu');
 $('#scAdd').onclick=e=>{e.stopPropagation();scMenu.classList.toggle('on')};
 $$('[data-sc]').forEach(b=>b.onclick=async e=>{e.stopPropagation();scMenu.classList.remove('on');
   const r=await api('/api/scene/new','POST',{copy:b.dataset.sc==='copy'});sig='';scSig='';await poll();
   toast((b.dataset.sc==='copy'?'Cena duplicada.':'Cena nova criada.')+' Digite o nome e aperte <kbd>Enter</kbd>.','ok');
   const cur=(S.scenes||[]).find(x=>x.id===S.scene),c=$('#scl .sc.on');if(cur&&c){c.scrollIntoView({block:'nearest'});renameScene(c,cur)}});

 $$('[data-sx]').forEach(b=>b.onclick=e=>{e.stopPropagation();scMenu.classList.remove('on');if(b.dataset.sx==='open')$('#mkfile').click();else exportScenes(b.dataset.sx)});
 $('#mkfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)importScenes(f)};
 async function exportScenes(which){
   const cur=(S.scenes||[]).find(x=>x.id===S.scene);
   toast('Preparando o arquivo… (com vídeo pode levar alguns segundos)');
   try{
     const r=await fetch(BASE+'/api/export?scene='+which,{cache:'no-store'});if(!r.ok)throw 0;
     const blob=await r.blob(),a=document.createElement('a');
     const nm=(which==='all'?'Meikam - todas as cenas':'Meikam - '+((cur&&cur.name)||'cena')).replace(/[\\/:*?"<>|]/g,'')+'.meikam';
     a.href=URL.createObjectURL(blob);a.download=nm;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);
     toast('<b>'+esc(nm)+'</b> foi pra pasta <b>Downloads</b>. No outro PC: Cenas → <b>+</b> → <b>Abrir arquivo de cenas</b>.','ok',9000);
   }catch(e){toast('Não consegui salvar as cenas. O Meikam está aberto?','bad')}
 }
 async function importScenes(f){
   if(!/\.(meikam|zip)$/i.test(f.name)){toast('Escolha um arquivo .meikam','bad');return}
   toast('Abrindo '+esc(f.name)+'…');
   const fd=new FormData();fd.append('file',f);let r={};
   try{r=await(await fetch(BASE+'/api/import',{method:'POST',body:fd})).json()}catch(e){toast('Não consegui abrir o arquivo no Meikam','bad');return}
   if(!r.ok){toast(esc(r.msg||'Não consegui abrir o arquivo'),'bad');return}
   sel=null;openId=null;sig='';scSig='';await repoll();
   toast((r.n>1?r.n+' cenas abertas':'Cena aberta')+', com tudo do jeito que foi salvo.','ok',5000);
 }
 /* desfazer / refazer */
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function repoll(){busyUntil=0;for(let i=0;i<60&&polling;i++)await sleep(25);await poll()}
 let undoing=false;
 async function undoRedo(redo){
   if(undoing||drag||pen||ldrag)return;undoing=true;
   try{
     for(let i=0;i<80&&(Object.keys(pend).length||Object.values(inflight).some(Boolean));i++){Object.keys(pend).forEach(flush);await sleep(25)}
     const r=await api('/api/undo','POST',{redo});
     if(!r.ok){toast(redo?'Nada pra refazer':'Nada pra desfazer','',1400);return}
     sig='';await repoll();if(sel&&!byId(sel))sel=null;if(openId&&!byId(openId))openId=null;renderList(true);drawOv();
   }finally{undoing=false}
 }

 /* ---------- lista de camadas ---------- */
 const kindIco={camera:'cam',image:'img',video:'vid'}, kname={camera:'webcam',image:'imagem',video:'vídeo'};
 const keyLabel=k=>k.split('+').map(p=>p.length===1?p.toUpperCase():p.replace(/^f(\d+)$/,'F$1').replace('ctrl','Ctrl').replace('shift','Shift').replace('alt','Alt').replace('space','Espaço').replace(/^num /,'Num ')).join('+');
 function subline(l){
   const a=[];
   a.push(l.front?'<span class="bg">na frente das coisas</span>':l.kind==='camera'?(l.remove_bg?'<span class="bg">sem fundo</span>':'ao vivo'):kname[l.kind]);
   if(l.kind==='video'&&l.loop)a.push('loop');
   if(l.mask.length>1)a.push('máscara');
   if(l.excl)a.push('<span class="gx" title="Grupo de troca: quando esta aparece, as outras do grupo somem">⇄ '+esc(l.excl)+'</span>');
   if(l.trigger==='hotkey')a.push(l.hotkey?'<span class="k">'+esc(keyLabel(l.hotkey))+'</span>':'sem tecla');
   return a.join('<span style="opacity:.4">·</span>');
 }
 /* paradas: tecla -> o video anda ate um momento (camera lenta) e fica parado la */
 const SPS=[0.15,0.25,0.35,0.5,0.75,1,1.5];
 function stopsUI(l){
   const d=Math.max(l.dur||0,0.1),st=l.stops||[];
   let h=`<div class="f" title="Cada tecla leva o vídeo até um momento e ele fica parado lá (velocidade 1x = tempo real, menor = câmera lenta). Ex.: 1 = só o olho, 2 = metade do rosto, 0 = se esconde. Funciona pra frente e pra trás."><span>Paradas</span><div class="r"><button class="mini" data-a="stadd">+ Parada</button>${st.some(x=>x.t<=0.04)?'':'<button class="mini" data-a="sthide">+ Esconder</button>'}</div></div>`;
   st.forEach((x,i)=>{const hide=x.t<=0.04;
     h+=`<div class="stp" data-si="${i}"><button class="mini key" data-sk="${i}" title="Tecla desta parada">${x.k?esc(keyLabel(x.k)):'tecla'}</button>`+
       (hide?`<span class="stl">volta e se esconde</span>`:`<input type="range" min="0" max="${d.toFixed(2)}" step="0.05" value="${x.t}" data-st="${i}" title="Até onde o vídeo vai"><em>${x.t.toFixed(2)}s</em>`)+
       `<select data-ss="${i}" title="Velocidade (menor = mais lento)">${SPS.map(v=>`<option value="${v}" ${Math.abs(v-x.sp)<0.001?'selected':''}>${v}x</option>`).join('')}${SPS.some(v=>Math.abs(v-x.sp)<0.001)?'':`<option value="${x.sp}" selected>${x.sp}x</option>`}</select>`+
       `<button class="ibs" data-sg="${i}" title="Testar">${ico('play',10)}</button><button class="ibs" data-sd="${i}" title="Tirar">✕</button></div>`});
   if(st.length)h+=`<div class="mkh" style="margin:-2px 0 10px">Arraste a barra pra ver o momento. Outra parada: ela vai pra frente ou pra trás devagar. A mesma tecla de novo: o vídeo volta (rewind) e ela some.</div>`;
   return h;
 }
 function bindStops(l,el){
   const save=()=>{setL(l.id,{stops:l.stops});};
   el.querySelectorAll('[data-st]').forEach(r=>{const i=+r.dataset.st;
     r.oninput=()=>{l.stops[i].t=+(+r.value).toFixed(2);r.nextElementSibling.textContent=l.stops[i].t.toFixed(2)+'s';push(l.id,{hold:true,seek:l.stops[i].t})};
     r.onchange=()=>{save();setTimeout(()=>push(l.id,{hold:false}),1200)}});
   el.querySelectorAll('[data-ss]').forEach(c=>c.onchange=()=>{l.stops[+c.dataset.ss].sp=+c.value;save()});
   el.querySelectorAll('[data-sk]').forEach(b=>b.onclick=e=>{e.stopPropagation();captureKey(Object.assign({},l,{stopOf:l,si:+b.dataset.sk,name:l.name+' · parada'}),b)});
   el.querySelectorAll('[data-sg]').forEach(b=>b.onclick=e=>{e.stopPropagation();api('/api/layer/'+l.id+'/stop','POST',{i:+b.dataset.sg})});
   el.querySelectorAll('[data-sd]').forEach(b=>b.onclick=e=>{e.stopPropagation();l.stops.splice(+b.dataset.sd,1);save();sig='';renderList(true)});
 }
 function testRow(){   // video no lugar da webcam, pra testar
   return `<div class="f" title="Toca um vídeo (ex: trecho da live) no lugar da webcam, pra ver como a cena fica. A live usa o vídeo enquanto estiver ligado."><span>Testar com vídeo</span><div class="r">${S.test_src?`<span class="mkh" style="max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(S.test_src)}</span><button class="mini" data-a="testoff">Voltar pra webcam</button>`:`<button class="mini" data-a="teston">Escolher vídeo</button>`}</div></div>`;
 }
 function pickFile(acc){return new Promise(ok=>{const i=document.createElement('input');i.type='file';i.accept=acc;i.onchange=()=>ok(i.files[0]||null);i.click()})}
 function frontInspector(l){
   const t=S.plate_t?new Date(S.plate_t*1000):null,hh=t?String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'):'';
   let h=`<div class="mkh" style="margin:2px 0 10px">Você e o que estiver perto (cadeira) ficam <b>na frente</b>: tudo que passar por você passa por trás. O fundo continua sendo a sala de verdade. Segue sozinha a posição e a cor da webcam.</div>`;
   h+=`<div class="f" title="Foto da sala sem você e sem a cadeira. Tudo que não estiver nela (você, a cadeira onde estiver) fica na frente."><span>Sala vazia</span><div class="r"><button class="mini ${S.plate?'':'dot'}" data-a="plate">${S.plate?'Fotografar de novo':'Fotografar'}</button>${S.plate?`<button class="mini" data-a="plateclr">Apagar</button>`:''}</div></div>`;
   h+=`<div class="f" title="Usa uma foto da sala sem ninguém (ex: tirada antes, ou gerada sem a pessoa)"><span></span><div class="r"><button class="mini" data-a="platelib" title="A foto da sala sem ninguém que está na biblioteca">Usar a sala padrão</button><button class="mini" data-a="plateimg">Usar uma imagem</button></div></div>`;
   h+=`<div class="mkh" style="margin:-4px 0 10px">${S.plate?'Foto de '+hh+'. Se a câmera mudar de lugar ou a luz da sala mudar, fotografe de novo.':'Sem foto: só você fica na frente (a cadeira não). Tire você e a cadeira da frente e clique em Fotografar: são 5 segundos pra sair.'}</div>`;
   if(S.plate)h+=`<div class="f" title="Mais alto: pega objetos mais parecidos com a parede, mas pode pegar sombra e chiado"><span>Sensibilidade</span><div class="rng"><input type="range" min="0" max="100" value="${l.sens??50}" data-k="sens" data-u=""><em>${l.sens??50}</em></div></div>`;
   h+=testRow();
   h+=`<div class="f" title="Pinta de rosa o que está na frente, pra conferir. Aparece na live também: desligue depois."><span>Ver recorte (rosa)</span><span class="sw ${l.showcut?'on':''}" data-k="showcut"></span></div>`;
   h+=`<div class="foot"><span class="grow"></span><button class="ibs" data-a="del" title="Apagar (a webcam volta a ficar só como fundo)">${ico('trash',14)}</button></div>`;
   return h;
 }
 function inspector(l){
   if(l.front)return frontInspector(l);
   let h='';
   h+=`<div class="f"><span>Espelhar (reflexo)</span><span class="sw ${l.flip?'on':''}" data-k="flip"></span></div>`;
   if(l.kind==='video')h+=`<div class="f"><span>Repetir em loop</span><span class="sw ${l.loop?'on':''}" data-k="loop"></span></div>`;
   if(l.kind==='camera')h+=`<div class="f"><span>Tirar meu fundo</span><span class="sw ${l.remove_bg?'on':''}" data-k="remove_bg"></span></div>`;
   if(l.kind==='camera'){const fr=S.layers.find(x=>x.front&&x.follow===l.id);
     h+=testRow();
     h+=`<div class="f" title="As coisas da cena passam por trás de você, e o fundo continua sendo a sala de verdade"><span>Pessoa na frente</span><div class="r">${fr?'<span class="mkh">ligada ✓</span>':`<button class="mini" data-a="front">Ligar</button>`}</div></div>`}
   if(l.kind!=='camera'){
     h+=`<div class="f"><span>Aparecer</span><div class="seg" data-k="trigger"><i></i><b data-v="always" class="${l.trigger==='always'?'on':''}">Sempre</b><b data-v="hotkey" class="${l.trigger==='hotkey'?'on':''}">Na tecla</b></div></div>`;
     if(l.trigger==='hotkey')h+=`<div class="f"><span>Tecla</span><div class="r"><button class="mini key" data-a="key">${l.hotkey?esc(keyLabel(l.hotkey)):'Definir'}</button><button class="mini" data-a="test">${ico('play',10)}Testar</button></div></div>`;
     if(l.kind==='video')h+=stopsUI(l);
   }
   if(l.kind!=='camera'){
     h+=`<div class="f" style="flex-direction:column;align-items:stretch;gap:6px" title="Como a imagem ocupa a tela do OmeTV"><span>Encaixe na tela</span><div class="seg wide" data-k="fit"><i></i>${[['fit','Caber','A imagem inteira, com barras se precisar'],['fill','Preencher','Cobre a tela toda, cortando o que sobrar'],['stretch','Esticar','Cobre a tela toda sem cortar, deformando'],['ext','Completar','Cabe inteira e as bordas são completadas']].map(([v,t,d])=>`<b data-v="${v}" title="${d}" class="${(l.fit||'fit')===v?'on':''}">${t}</b>`).join('')}</div></div>`;
   }
   if(l.kind==='video')h+=`<div class="f" title="Volume do som deste vídeo no OmeTV (precisa ligar o som em Configurações). 100 = como está no arquivo"><span>Volume do som</span><div class="rng"><input type="range" min="0" max="200" step="5" value="${l.vol==null?100:l.vol}" data-k="vol"><em>${l.vol==null?100:l.vol}</em></div></div>`;
   if(l.kind==='video'&&l.trigger==='hotkey'&&!l.loop)h+=`<div class="f" title="Ao apertar a tecla, o vídeo fica parado no primeiro quadro por esse tempo e depois toca"><span>1º quadro parado</span><div class="rng"><input type="range" min="0" max="5" step="0.5" value="${l.freeze||0}" data-k="freeze" data-u="s"><em>${(+(l.freeze||0)).toFixed(1)}s</em></div></div>`;
   if(l.kind==='video'&&!l.loop){const os=S.layers.filter(x=>x.id!==l.id&&x.kind!=='camera');
     h+=`<div class="f" title="Quando este vídeo acabar, a camada escolhida aparece na hora (ex: começa a sorrir → sorriso em loop)"><span>Quando acabar, mostra</span><div class="r"><select class="gxi" data-x="then"><option value="">nada</option>${os.map(x=>`<option value="${x.id}" ${x.id===l.then?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div></div>`}
   const fs=[...new Set(S.layers.map(x=>x.folder).filter(Boolean))];
   h+=`<div class="f" title="Pasta pra organizar a lista. O olho da pasta liga e desliga todas de uma vez."><span>Pasta</span><div class="r"><input class="gxi" data-x="folder" list="fdl" value="${esc(l.folder||'')}" placeholder="nenhuma" maxlength="40"><datalist id="fdl">${fs.map(g=>`<option value="${esc(g)}">`).join('')}</datalist></div></div>`;
   const gs=[...new Set(S.layers.map(x=>x.excl).filter(Boolean))];
   h+=`<div class="f" title="Camadas com o mesmo grupo se trocam: quando uma aparece, as outras do grupo somem sozinhas. Use pra sequências (ex: cachorro sentado → careta → levanta)."><span>Grupo de troca</span><div class="r"><input class="gxi" data-x="excl" list="gxl" value="${esc(l.excl||'')}" placeholder="nenhum" maxlength="30"><datalist id="gxl">${gs.map(g=>`<option value="${esc(g)}">`).join('')}</datalist></div></div>`;
   h+=`<div class="f"><span>Opacidade</span><div class="rng"><input type="range" min="0" max="100" value="${l.op??100}" data-k="op" data-u="%"><em>${l.op??100}%</em></div></div>`;
   h+=`<div class="f" title="Também dá pra girar pela bolinha em cima da caixa na tela. Duplo clique zera."><span>Girar</span><div class="rng"><input type="range" min="-180" max="180" step="1" value="${Math.round(l.rot||0)}" data-k="rot" data-u="°"><em>${Math.round(l.rot||0)}°</em></div></div>`;
   if(l.kind!=='camera'){const hx=c=>c?'#'+[2,1,0].map(i=>c[i].toString(16).padStart(2,'0')).join(''):'#00b140';
     h+=`<div class="f" title="Tira o fundo verde (ou azul) do vídeo/imagem, no estilo do Keylight"><span>Tirar fundo verde</span><span class="sw ${l.ck?'on':''}" data-k="ck"></span></div>`;
     if(l.ck){const ks=(k,lab,mn,mx,tt)=>`<div class="f" title="${tt}"><span>${lab}</span><div class="rng"><input type="range" min="${mn}" max="${mx}" value="${l[k]}" data-k="${k}" data-u=""><em>${l[k]}</em></div></div>`;
       h+=`<div class="f"><span>Cor do fundo</span><div class="r"><i class="cksw" style="background:${hx(l.ckc)}"></i><button class="mini" data-a="ckpick" title="Clique no botão e depois no fundo verde na tela">Conta-gotas</button><button class="mini" data-a="ckauto" title="Pega a cor pelas bordas do vídeo">Auto</button></div></div>`;
       h+=ks('ckb','Limpar fundo',0,100,'Some com o resto de verde e as sombras no fundo')+ks('ckw','Limpar personagem',0,100,'Deixa o personagem sólido, sem partes transparentes')+ks('cks','Tirar verde da borda',0,100,'Tira o contorno esverdeado (cabelo, pelos, pernas)')+ks('ckch','Encolher borda',-10,10,'Positivo encolhe, negativo cresce')+ks('cksf','Suavizar borda',0,10,'Deixa a borda mais macia');
       h+=`<div class="f" title="Mostra o recorte em preto e branco: branco = fica, preto = some. Aparece na live também."><span>Ver recorte</span><span class="sw ${l.ckv?'on':''}" data-k="ckv"></span></div>`}}
   if(l.kind!=='camera'){
     const fs=(k,lab)=>`<div class="f"><span>${lab}</span><div class="rng"><input type="range" min="0" max="5" step="0.1" value="${l[k]||0}" data-k="${k}" data-u="s"><em>${(+(l[k]||0)).toFixed(1)}s</em></div></div>`;
     h+=fs('fin','Fade de entrada')+fs('fout','Fade de saída');
     if(l.trigger==='hotkey')h+=`<div class="f" title="Aparece sozinho (uma vez) esse tanto de minutos depois de ligar o modo OmeTV. Conta desde a 1ª vez que ligou o OmeTV e zera quando fecha o Meikam. 0 = desligado."><span>Sozinho no OmeTV</span><div class="rng"><input type="range" min="0" max="180" step="5" value="${l.ome_min||0}" data-k="ome_min" data-u=" min"><em>${l.ome_min||0} min</em></div></div>`;
     if(l.trigger==='hotkey')h+=`<div class="f" title="Depois de apertar a tecla, espera esse tempo antes de aparecer. Apertar de novo enquanto espera cancela."><span>Atraso da tecla</span><div class="rng"><input type="range" min="0" max="10" step="0.5" value="${l.delay||0}" data-k="delay" data-u="s"><em>${(+(l.delay||0)).toFixed(1)}s</em></div></div>`;
   }
   const hm=l.mask.length>1;
   h+=`<div class="f"><span>Máscara</span><div class="r">
     <button class="tb" data-a="pen" title="Caneta (clique = ponto, arraste = curva)">${ico('bez',15)}</button>
     <button class="tb" data-a="rect" title="Retângulo">${ico('rect',15)}</button>
     <button class="tb" data-a="ell" title="Elipse">${ico('ell',15)}</button>
     ${hm?`<button class="tb del" data-a="unmask" title="Remover máscara">${ico('trash',13)}</button>`:''}</div></div>`;
   const mates=l.mlink?S.layers.filter(x=>x.id!==l.id&&x.mlink===l.mlink):[];
   if(mates.length)h+=`<div class="mkh mln" title="Estes vídeos estão na mesma posição: mexeu na máscara de um, muda em todos">🔗 Mesma máscara em: ${mates.map(x=>esc(x.name.replace(/^[^·]*· /,''))).join(', ')}</div>`;
   if(l.lib)h+=`<div class="f" title="Guarda esta máscara na biblioteca: quem adicionar este vídeo (ou o pack) já recebe ela pronta"><span>Biblioteca</span><div class="r"><button class="mini" data-a="mlib">${ico('save',11)}Salvar máscara na biblioteca</button></div></div>`;
   if(hm){
     h+=`<div class="f"><span>Fade</span><div class="rng"><input type="range" min="0" max="150" value="${l.feather}" data-k="feather" data-u="px"><em>${l.feather}px</em></div></div>`;
     h+=`<div class="f"><span>Inverter</span><span class="sw ${l.mask_inv?'on':''}" data-k="mask_inv"></span></div>`;
     if(l.kind==='video'){const on=hasK(l);
       h+=`<div class="f"><span>Animar máscara</span><span class="sw ${on?'on':''}" data-a="anim" title="A máscara acompanha o vídeo: pause, vá até o momento e arraste os pontos"></span></div>`;
       if(on)h+=`<div class="mka" data-mka><div class="mkr"><button class="tb" data-a="mkplay" title="Tocar / pausar">${ico(l.hold?'play':'pause',12)}</button>
         <div class="mkt"><input type="range" min="0" max="${l.dur||1}" step="0.01" value="${l.pos||0}" data-mk="scrub"><div class="mkk"></div></div><em class="mkl">0.0s</em></div>
         <div class="mkr b"><button class="mini" data-a="mkprev" title="Chave anterior">‹</button><button class="mini" data-a="mkkey">◆ Chave aqui</button><button class="mini" data-a="mknext" title="Próxima chave">›</button><span class="grow"></span><button class="mini" data-a="mkdel">Apagar chave</button></div>
         <div class="mkh">Pause, vá até o momento e arraste os pontos: a chave é criada sozinha. Entre as chaves a máscara anda junto com o vídeo.</div></div>`}
   }
   const cc=l.bri||l.con!==100||l.sat!==100||l.tmp;
   const sl=(k,lab,mn,mx,u)=>`<div class="f"><span>${lab}</span><div class="rng"><input type="range" min="${mn}" max="${mx}" value="${l[k]}" data-k="${k}" data-u="${u}"><em>${l[k]}${u}</em></div></div>`;
   h+=`<div class="f"><span>Cor e luz</span><div class="r"><button class="mini ${cc?'dot':''}" data-a="color">${colorOpen.has(l.id)?'Fechar':'Ajustar'}</button>${cc?`<button class="mini" data-a="creset">Zerar</button>`:''}</div></div>
     <div class="cbox ${colorOpen.has(l.id)?'on':''}"><div>${sl('bri','Brilho',-100,100,'')}${sl('con','Contraste',50,150,'%')}${sl('sat','Saturação',0,200,'%')}${sl('tmp','Temperatura',-100,100,'')}</div></div>`;
   h+=`<div class="foot"><button class="mini" data-a="fit">${ico('fit',11)}Ajustar</button>${l.kind!=='camera'&&l.sw?`<button class="mini" data-a="one" title="Tamanho real do arquivo: qualidade original, pixel por pixel">1:1</button>`:''}${l.kind!=='camera'?`<button class="mini" data-a="deck">${ico('deck',11)}Deck</button>`:''}<span class="grow"></span><button class="ibs" data-a="del" title="Apagar">${ico('trash',14)}</button></div>`;
   return h;
 }
 function renderList(force){
   const s=signature();if(!force&&s===sig)return;
   const first=!sig;sig=s;
   const box=$('#list');box.innerHTML='';let prevF=null;
   front().forEach((l,n)=>{
     const fo=l.folder||'';
     if(fo&&fo!==prevF)box.appendChild(folderHead(fo));
     prevF=fo;
     const el=document.createElement('div');el.className='item'+(first?' in':'')+(l.id===sel?' sel':'')+(msel.has(l.id)?' msel':'')+(l.id===openId?' open':'')+(fo?' inf':'')+(l.off?' lo':'')+(fo&&foldShut.has(fo)?' shut':'');
     if(fo)el.style.setProperty('--fc',fcol(fo));
     if(first){el.style.animationDelay=(n*45)+'ms';el.addEventListener('animationend',()=>el.classList.remove('in'),{once:true})}
     el.dataset.id=l.id;
     const th=l.kind==='camera'?ico('cam',15):`<img src="${BASE}/api/thumb/${l.id}" alt="" onerror="this.style.visibility='hidden'">`;
     const eyeB=l.trigger==='hotkey'
       ?`<button class="eye play" data-a="test" title="Testar">${ico('play',12)}</button>`
       :`<button class="eye ${l.visible?'':'off'}" data-a="vis" title="Mostrar/esconder">${ico(l.visible?'eye':'eyeoff',15)}</button>`;
     el.innerHTML=`<div class="row"><span class="grip">${ico('grip',14)}</span><div class="th">${th}</div>
       <div class="meta"><div class="nm">${esc(l.name)}</div><div class="sub">${subline(l)}</div></div>${eyeB}</div>
       <div class="insp"><div><div class="ii">${inspector(l)}</div></div></div>`;
     const im=el.querySelector('.th img');if(im)im.onerror=()=>{im.parentNode.innerHTML=ico(kindIco[l.kind],15)};
     box.appendChild(el);wireItem(el,l);
   });
   posSeg();
 }
 /* pastas de camadas */
 const FCOL=['#c8ff2e','#4fc3ff','#ff6b9a','#ffb340','#a98bff','#3fe0b5','#ff7a45','#e4e45a'];
 function fcol(n){   // cada pasta uma cor diferente (pela ordem em que aparecem)
   const fs=[];[...S.layers].reverse().forEach(x=>{if(x.folder&&!fs.includes(x.folder))fs.push(x.folder)});
   const i=fs.indexOf(n);if(i>=0)return FCOL[i%FCOL.length];let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))>>>0;return FCOL[h%FCOL.length]}
 let foldShut=new Set();try{foldShut=new Set(JSON.parse(LS.get('mk_shut')||'[]'))}catch(e){}
 function folderHead(fo){
   const ls=S.layers.filter(x=>x.folder===fo),off=ls.length&&ls.every(x=>x.off),shut=foldShut.has(fo);
   const h=document.createElement('div');h.className='fold'+(off?' off':'')+(shut?' shut':'');h.style.setProperty('--fc',fcol(fo));
   h.innerHTML=`<button class="fc" data-f="shut" title="Abrir / fechar">${ico('caret',12,2.4)}</button><span class="fi">${ico('folder',14)}</span><span class="fn" title="Duplo clique: renomear">${esc(fo)}</span><span class="fk">${ls.length}</span>
     <button class="ibs" data-f="ungroup" title="Desfazer pasta (as camadas continuam)">${ico('x',12)}</button><button class="eye ${off?'off':''}" data-f="off" title="Ligar / desligar a pasta inteira">${ico(off?'eyeoff':'eye',15)}</button>`;
   h.querySelector('[data-f=shut]').onclick=e=>{e.stopPropagation();shut?foldShut.delete(fo):foldShut.add(fo);LS.set('mk_shut',JSON.stringify([...foldShut]));sig='';renderList()};
   h.querySelector('[data-f=off]').onclick=e=>{e.stopPropagation();const v=!off;ls.forEach(x=>x.off=v);api('/api/folder','POST',{name:fo,off:v});busyUntil=Date.now()+800;sig='';renderList();drawOv();toast(v?'Pasta <b>'+esc(fo)+'</b> desligada: nada dela aparece, nem pela tecla.':'Pasta <b>'+esc(fo)+'</b> ligada.','',2500)};
   h.querySelector('[data-f=ungroup]').onclick=e=>{e.stopPropagation();ls.forEach(x=>{x.folder='';x.off=false});api('/api/folder','POST',{name:fo,ungroup:true,off:false});busyUntil=Date.now()+800;sig='';renderList()};
   const fn=h.querySelector('.fn');
   fn.ondblclick=()=>{fn.contentEditable=true;fn.focus();const r=document.createRange();r.selectNodeContents(fn);const sl=getSelection();sl.removeAllRanges();sl.addRange(r)};
   fn.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();fn.blur()}if(e.key==='Escape'){fn.textContent=fo;fn.blur()}};
   fn.onblur=()=>{if(fn.contentEditable!=='true')return;fn.contentEditable=false;const v=fn.textContent.trim().slice(0,40);
     if(v&&v!==fo){ls.forEach(x=>x.folder=v);if(foldShut.has(fo)){foldShut.delete(fo);foldShut.add(v)}api('/api/folder','POST',{name:fo,rename:v});busyUntil=Date.now()+800}sig='';renderList()};
   h.onclick=e=>{if(e.target.closest('button')||fn.contentEditable==='true')return;h.querySelector('[data-f=shut]').click()};
   return h;
 }
 $$('[data-fold]').forEach(b=>b.onclick=e=>{e.stopPropagation();menu.classList.remove('on');
   const l=byId(sel);if(!l){toast('Selecione uma camada primeiro: ela entra na pasta nova.','',3500);return}
   const ex=new Set(S.layers.map(x=>x.folder).filter(Boolean));let n=1;while(ex.has('Pasta '+n))n++;
   setL(l.id,{folder:'Pasta '+n});sig='';renderList();
   setTimeout(()=>{const f=[...R.querySelectorAll('.fold .fn')].find(x=>x.textContent==='Pasta '+n);if(f)f.dispatchEvent(new MouseEvent('dblclick'))},60);
   toast('Pasta criada. Digite o nome e aperte <kbd>Enter</kbd>. Pra pôr outras camadas nela, use o campo <b>Pasta</b> de cada camada.','ok',6000)});
 function posSeg(){$$('.seg').forEach(s=>{const on=s.querySelector('b.on'),i=s.querySelector('i');if(on){i.style.left=on.offsetLeft+'px';i.style.width=on.offsetWidth+'px'}})}
 function wireItem(el,l){
   const row=el.querySelector('.row');
   row.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.target.closest('[contenteditable=true]'))return;startListDrag(e,el,l)});
   const nm=el.querySelector('.nm');
   nm.addEventListener('dblclick',()=>{nm.contentEditable=true;nm.focus();const r=document.createRange();r.selectNodeContents(nm);const sl=window.getSelection();sl.removeAllRanges();sl.addRange(r)});
   row.addEventListener('dblclick',e=>{if(e.target.closest('button')||e.target.closest('[contenteditable=true]')||e.target===nm)return;nm.dispatchEvent(new MouseEvent('dblclick'))});
   nm.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();nm.blur()}e.stopPropagation()});
   nm.addEventListener('blur',()=>{if(nm.contentEditable!=='true')return;nm.contentEditable=false;const v=nm.textContent.trim()||l.name;nm.textContent=v;if(v!==l.name){setL(l.id,{name:v});sig=''}});
   const tx=el.querySelector('[data-x=then]');
   if(tx)tx.onchange=()=>{setL(l.id,{then:tx.value});sig='';renderList()};
   const fx=el.querySelector('[data-x=folder]');
   if(fx){const save=()=>{const v=fx.value.trim();if(v===(l.folder||''))return;setL(l.id,{folder:v});setTimeout(()=>{sig='';poll()},250)};
     fx.onchange=save;fx.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')fx.blur()};fx.onblur=save}
   const gx=el.querySelector('[data-x=excl]');
   if(gx){const save=()=>{const v=gx.value.trim().toLowerCase();if(v===(l.excl||''))return;setL(l.id,{excl:v});sig='';renderList()};
     gx.onchange=save;gx.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')gx.blur()};gx.onblur=save}
   el.querySelectorAll('[data-k]').forEach(c=>{
     const k=c.dataset.k;
     if(c.classList.contains('sw'))c.onclick=()=>{const v=!l[k];c.classList.toggle('on',v);setL(l.id,{[k]:v});el.querySelector('.sub').innerHTML=subline(l)};
     else if(c.classList.contains('seg'))c.querySelectorAll('b').forEach(b=>b.onclick=()=>{
       if((l[k]||(k==='fit'?'fit':''))===b.dataset.v)return;
       const pr={[k]:b.dataset.v};if(k==='trigger')pr.visible=b.dataset.v==='always';
       setL(l.id,pr);c.querySelectorAll('b').forEach(x=>x.classList.toggle('on',x===b));posSeg();
       if(k==='trigger')setTimeout(()=>{sig='';renderList()},260);else setTimeout(()=>{sig='';poll()},250)});
     else if(c.type==='range'){const u=c.dataset.u||'';
       c.oninput=()=>{l[k]=+c.value;c.nextElementSibling.textContent=(u==='s'?(+c.value).toFixed(1):c.value)+u;push(l.id,{[k]:+c.value})};
       c.ondblclick=()=>{const d={bri:0,con:100,sat:100,tmp:0,feather:0,fin:0,fout:0,delay:0,ome_min:0,op:100,rot:0,ckb:10,ckw:10,cks:90,ckch:0,cksf:1,freeze:0,vol:100}[k];if(d!==undefined){c.value=d;c.oninput()}}}
   });
   el.querySelectorAll('[data-a]').forEach(b=>b.onclick=e=>{e.stopPropagation();act(b.dataset.a,l,b,el)});
   if(l.kind==='video')bindStops(l,el);
   const sc=el.querySelector('[data-mk=scrub]');
   if(sc){sc.oninput=()=>mkSeek(l,+sc.value);sc.onpointerdown=()=>{scrubbing=true};sc.onpointerup=()=>{scrubbing=false}}
 }
 /* mascara animada */
 let ma=null,scrubbing=false,maBusy=false;
 const hasK=l=>!!(l&&l.kind==='video'&&l.mask_keys&&l.mask_keys.length);
 const curT=l=>(ma&&ma.id===l.id)?ma.pos:(l.pos||0);
 function interp(l,t){
   const ks=l.mask_keys;if(!ks||!ks.length)return l.mask;
   if(t<=ks[0].t)return ks[0].mask;if(t>=ks[ks.length-1].t)return ks[ks.length-1].mask;
   for(let j=0;j<ks.length-1;j++){const a=ks[j],b=ks[j+1];if(t>=a.t&&t<=b.t){
     if(a.mask.length!==b.mask.length||b.t<=a.t)return a.mask;const f=(t-a.t)/(b.t-a.t),L=(u,v)=>[u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f];
     return a.mask.map((x,i)=>({p:L(x.p,b.mask[i].p),i:L(x.i,b.mask[i].i),o:L(x.o,b.mask[i].o)}))}}
   return ks[ks.length-1].mask;
 }
 const dispMask=l=>hasK(l)?interp(l,curT(l)):l.mask;
 function edM(l){
   if(!hasK(l))return l.mask;
   const t=+curT(l).toFixed(3);let k=l.mask_keys.find(k=>Math.abs(k.t-t)<0.021);
   if(!k){k={t,mask:JSON.parse(JSON.stringify(interp(l,t)))};l.mask_keys.push(k);l.mask_keys.sort((a,b)=>a.t-b.t);mkUI(true)}
   if(!(ma&&ma.hold)){if(ma)ma.hold=true;l.hold=true;push(l.id,{hold:true})}   // mexeu na mascara: pausa o video
   return k.mask;
 }
 function pushMask(l){if(hasK(l))push(l.id,{mask_keys:l.mask_keys});else push(l.id,{mask:l.mask})}
 function mkSeek(l,t){t=Math.max(0,Math.min(t,(ma&&ma.dur)||l.dur||t));ma=Object.assign(ma&&ma.id===l.id?ma:{id:l.id,dur:l.dur||0},{pos:t,hold:true});l.hold=true;push(l.id,{seek:t,hold:true});mkUI(true);drawMask()}
 function mkUI(keys){
   const l=byId(openId);const box=l&&R.querySelector(`.item[data-id="${l.id}"] [data-mka]`);if(!box||!hasK(l))return;
   const t=curT(l),d=(ma&&ma.dur)||l.dur||1,sc=box.querySelector('[data-mk=scrub]');
   if(sc&&!scrubbing){sc.max=d;sc.value=t}
   box.querySelector('.mkl').textContent=t.toFixed(1)+'s';
   const pb=box.querySelector('[data-a=mkplay]');if(pb)pb.innerHTML=ico((ma?ma.hold:l.hold)?'play':'pause',12);
   const on=l.mask_keys.some(k=>Math.abs(k.t-t)<0.021);box.querySelector('[data-a=mkkey]').classList.toggle('on',on);
   if(keys)box.querySelector('.mkk').innerHTML=l.mask_keys.map(k=>`<i style="left:${Math.min(100,k.t/d*100)}%"></i>`).join('');
 }
 setInterval(async()=>{
   const l=byId(openId);if(!active||!connected||!hasK(l)||maBusy)return;maBusy=true;
   try{const r=await api('/api/layer/'+l.id+'/pos',null,undefined,2000);
     if(r&&r.dur!==undefined){const ch=!ma||ma.id!==l.id||Math.abs(ma.pos-r.pos)>0.001;
       if(!(ma&&ma.id===l.id&&(scrubbing||Date.now()<busyUntil))){ma={id:l.id,pos:r.pos,dur:r.dur,hold:r.hold};l.pos=r.pos;l.dur=r.dur;l.hold=r.hold}
       mkUI(!ch?false:true);if(ch&&!drag)drawMask()}}catch(e){}finally{maBusy=false}
 },120);
 async function act(a,l,b,el){
   if(a==='vis'){setL(l.id,{visible:!l.visible});sig='';renderList();drawOv()}
   else if(a==='test'){api('/api/layer/'+l.id+'/trigger','POST')}
   else if(a==='del'){
     if(el){el.style.transition='.35s var(--ez)';el.style.opacity=0;el.style.transform='translateX(20px)'}
     await api('/api/layer/'+l.id+'/delete','POST');if(sel===l.id)sel=null;if(openId===l.id)openId=null;
     setTimeout(()=>{S.layers=S.layers.filter(x=>x.id!==l.id);sig='';renderList();drawOv();topbar()},300);
   }
   else if(a==='fit'){setL(l.id,{x:0,y:0,scale:1});drawOv()}
   else if(a==='one'){const s=l.sw/l.w;setL(l.id,{scale:s});drawOv();toast('Tamanho real do arquivo ('+l.sw+'×'+l.sh+'): qualidade original, pixel por pixel.','ok')}
   else if(a==='pen'||a==='rect'||a==='ell'){startPen(l,a)}
   else if(a==='ckpick'){startPick(l)}
   else if(a==='stadd'||a==='sthide'){l.stops=(l.stops||[]).slice();
     l.stops.push(a==='sthide'?{k:'',t:0,sp:1}:{k:'',t:+Math.min(l.dur||0,Math.max(0.5,(l.pos||0))).toFixed(2),sp:1});
     if(l.trigger!=='hotkey')setL(l.id,{trigger:'hotkey',visible:false,loop:false});
     setL(l.id,{stops:l.stops});sig='';renderList(true);toast('Parada criada: defina a tecla e até onde vai.','ok')}
   else if(a==='ckauto'){setL(l.id,{ckc:null,ck:true});setTimeout(()=>{sig='';poll()},400);toast('Cor do fundo pega pelas bordas.','ok')}
   else if(a==='front'){
     let r={};try{r=await api('/api/front','POST',{id:l.id})}catch(e){}
     if(!r.ok){toast('Não deu pra ligar','bad');return}
     sig='';await poll();select(r.id,true);
     toast('<b>Pessoa na frente</b> ligada. Agora fotografe a <b>sala vazia</b> pra cadeira ficar na frente também.','ok',8000)}
   else if(a==='plate'){
     if(!S.live){toast('Ligue a câmera primeiro.','bad');return}
     if(b.classList.contains('busy'))return;b.classList.add('busy');
     for(let n=5;n>0;n--){toast('Saia da frente da câmera e tire a cadeira… <b>'+n+'</b>','',1000);await sleep(1000)}
     let r={};try{r=await api('/api/plate','POST',{})}catch(e){}
     b.classList.remove('busy');
     if(!r.ok){toast(esc(r.msg||'Não deu pra fotografar'),'bad');return}
     sig='';await poll();toast('<b>Sala vazia fotografada.</b> Pode voltar. Ligue "Ver recorte" pra conferir.','ok',7000)}
   else if(a==='teston'){
     const f=await pickFile('video/*');if(!f)return;
     toast('Enviando <b>'+esc(f.name)+'</b>…');const fd=new FormData();fd.append('file',f);
     let r={};try{const q=await fetch(BASE+'/api/testsrc',{method:'POST',body:fd});r=q.status===404?{msg:'Seu Meikam está desatualizado: clique em Atualizar (ou abra de novo) e tente outra vez.'}:await q.json()}catch(e){r={msg:'Não deu pra enviar o vídeo pro Meikam ('+(e&&e.message||e)+')'}}
     if(!r.ok){toast(esc(r.msg||'Não deu pra usar esse vídeo'),'bad',8000);return}
     for(let i=0;i<10&&!(S&&S.live);i++){await sleep(500);await poll()}
     sig='';await poll();layout();frameLoop();toast('<b>Testando com vídeo</b> (a webcam e a câmera virtual ficam desligadas). Pra separar pessoa e cadeira, use a <b>Sala vazia</b>: "Usar a sala padrão" ou "Usar uma imagem".','ok',9000)}
   else if(a==='testoff'){
     const fd=new FormData();try{await fetch(BASE+'/api/testsrc',{method:'POST',body:fd})}catch(e){}
     sig='';await poll();toast('Voltou pra webcam.','ok')}
   else if(a==='platelib'){
     toast('Baixando a sala padrão…');let r={};try{r=await api('/api/plate_url','POST',{url:LIB+'fundos/sala-vazia.jpg'},60000)}catch(e){}
     if(!r.ok){toast(esc(r.msg||'Não deu pra usar a sala padrão'),'bad',5000);return}
     sig='';await poll();toast('<b>Sala vazia</b> = sala padrão. Ligue "Ver recorte" pra conferir.','ok',7000)}
   else if(a==='plateimg'){
     const f=await pickFile('image/*');if(!f)return;const fd=new FormData();fd.append('file',f);
     let r={};try{r=await(await fetch(BASE+'/api/plate_img',{method:'POST',body:fd})).json()}catch(e){}
     if(!r.ok){toast(esc(r.msg||'Não deu pra usar essa imagem'),'bad',5000);return}
     sig='';await poll();toast('<b>Sala vazia</b> trocada pela imagem. Ligue "Ver recorte" pra conferir.','ok',7000)}
   else if(a==='plateclr'){await api('/api/plate','POST',{clear:true});sig='';await poll();toast('Foto da sala apagada: só você fica na frente.')}
   else if(a==='mlib'){
     let r={};try{r=await api('/api/lib_mask','POST',{id:l.id})}catch(e){}
     if(!r.ok){toast(esc(r.msg||'Não deu pra salvar'),'bad',5000);return}
     const n=r.mates||1,what=(l.mask.length>1?'Máscara salva':'Máscara removida')+' na biblioteca'+(n>1?' ('+n+' vídeos ligados)':'');
     toast(r.repo?'<b>'+what+'</b>. Agora é só dar <b>Push</b> no GitHub Desktop que chega pro streamer.':r.msg?'<b>'+what+'</b> '+esc(r.msg):'<b>'+what+'</b> neste PC.','ok',8000)}
   else if(a==='unmask'){setL(l.id,{mask:[],mask_keys:[]});ma=null;sig='';renderList();drawOv()}
   else if(a==='anim'){
     if(hasK(l)){const m=JSON.parse(JSON.stringify(interp(l,curT(l))));setL(l.id,{mask:m,mask_keys:[],hold:false});ma=null;toast('Máscara parada de novo (ficou como estava neste momento).')}
     else{const t=+(l.pos||0).toFixed(3);setL(l.id,{mask_keys:[{t,mask:JSON.parse(JSON.stringify(l.mask))}],hold:true});l.hold=true;ma={id:l.id,pos:t,dur:l.dur||0,hold:true};
       toast('Vídeo pausado. Vá até outro momento e arraste os pontos da máscara: cada mudança vira uma chave.','ok',7000)}
     sig='';renderList();drawOv()}
   else if(a==='mkplay'){const h=!(ma&&ma.hold);if(ma)ma.hold=h;l.hold=h;push(l.id,{hold:h});b.innerHTML=ico(h?'play':'pause',12)}
   else if(a==='mkkey'){edM(l);pushMask(l);mkUI(true);toast('Chave em '+curT(l).toFixed(2)+'s','ok',1500)}
   else if(a==='mkdel'){const t=curT(l),k=(l.mask_keys||[]).find(k=>Math.abs(k.t-t)<0.021);
     if(!k){toast('Não tem chave neste momento. Use ‹ › pra ir até uma.','',3000);return}
     if(l.mask_keys.length<2){act('anim',l,b,el);return}
     l.mask_keys=l.mask_keys.filter(x=>x!==k);push(l.id,{mask_keys:l.mask_keys});mkUI(true);drawOv()}
   else if(a==='mkprev'||a==='mknext'){const t=curT(l),ks=l.mask_keys||[];
     const k=a==='mkprev'?[...ks].reverse().find(k=>k.t<t-0.02):ks.find(k=>k.t>t+0.02);if(!k)return;mkSeek(l,k.t)}
   else if(a==='key'){captureKey(l,b)}
   else if(a==='color'){const on=!colorOpen.has(l.id);on?colorOpen.add(l.id):colorOpen.delete(l.id);el.querySelector('.cbox').classList.toggle('on',on);b.textContent=on?'Fechar':'Ajustar'}
   else if(a==='creset'){setL(l.id,{bri:0,con:100,sat:100,tmp:0});sig='';renderList()}
   else if(a==='deck'){
     const url=BASE+'/go/'+l.id;try{await navigator.clipboard.writeText(url)}catch(e){}
     toast(`<b>Stream Deck:</b> use a ação <b>Atalho</b> com a tecla da camada${l.hotkey?' (<b>'+esc(keyLabel(l.hotkey))+'</b>)':''}. Dica: F13 a F24 não atrapalham nada.<br>Ou um plugin de requisição web com o link copiado: <span style="color:var(--a)">${url}</span>`,'',9000);
   }
 }
 async function delMany(ids,quiet){
   ids=ids.filter(i=>byId(i));if(!ids.length)return;
   ids.forEach(i=>{const el=R.querySelector(`.item[data-id="${i}"]`);if(el&&!el.classList.contains('swipe')){el.style.transition='.35s var(--ez)';el.style.opacity=0;el.style.transform='translateX(20px)'}});
   for(const i of ids)await api('/api/layer/'+i+'/delete','POST');
   if(ids.includes(sel))sel=null;if(ids.includes(openId))openId=null;msel.clear();
   setTimeout(()=>{S.layers=S.layers.filter(x=>!ids.includes(x.id));sig='';renderList();drawOv();topbar()},300);
   toast(ids.length>1?ids.length+' camadas apagadas. <kbd>Ctrl</kbd>+<kbd>Z</kbd> desfaz (uma por vez).':'Camada apagada. <kbd>Ctrl</kbd>+<kbd>Z</kbd> desfaz.','',2500);
 }
 function groupSel(){
   const ids=msel.size?[...msel]:(sel?[sel]:[]);if(!ids.length){toast('Selecione as camadas (Ctrl ou Shift + clique) e aperte Ctrl+G.','',3500);return}
   const ex=new Set(S.layers.map(x=>x.folder).filter(Boolean));let n=1;while(ex.has('Pasta '+n))n++;const name='Pasta '+n;
   ids.forEach(i=>{const l=byId(i);if(l){l.folder=name;setL(i,{folder:name})}});msel.clear();sig='';renderList();
   setTimeout(()=>{const f=[...R.querySelectorAll('.fold .fn')].find(x=>x.textContent===name);if(f)f.dispatchEvent(new MouseEvent('dblclick'))},80);
   toast(ids.length+' camada'+(ids.length>1?'s':'')+' na <b>'+name+'</b>. Digite o nome e aperte <kbd>Enter</kbd>.','ok',4000);
 }
 function select(id,open){
   const was=byId(openId);
   sel=id;if(open!==undefined)openId=open?id:null;
   if(was&&was.id!==openId&&was.hold){was.hold=false;push(was.id,{hold:false});if(ma&&ma.id===was.id)ma=null}
   $$('.item').forEach(it=>{it.classList.toggle('sel',it.dataset.id===sel);it.classList.toggle('msel',msel.has(it.dataset.id));it.classList.toggle('open',it.dataset.id===openId)});
   setTimeout(posSeg,60);drawOv();
 }

 /* arrastar camadas na lista */
 function startListDrag(e,el,l){
   const y0=e.clientY,x0=e.clientX,mod=e.ctrlKey||e.metaKey?'ctrl':e.shiftKey?'shift':'';let moved=false,sw=false;
   const mv=ev=>{const dx=ev.clientX-x0,dy=ev.clientY-y0;
     if(sw){el.style.transform=`translateX(${dx}px)`;el.style.opacity=Math.max(.25,1-Math.abs(dx)/260);el.classList.toggle('kill',Math.abs(dx)>110);return}
     if(!moved&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.5){sw=true;el.classList.add('swipe');return}   // arrastar pro lado = apagar
     if(!moved&&Math.abs(dy)<5)return;if(!moved){moved=true;beginLD(el,l,y0)}moveLD(ev.clientY)};
   const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);
     if(sw){const dx=ev.clientX-x0;if(Math.abs(dx)>110){el.style.transition='.25s';el.style.transform=`translateX(${dx>0?400:-400}px)`;el.style.opacity=0;delMany(msel.has(l.id)&&msel.size>1?[...msel]:[l.id],true)}
       else{el.style.transition='.2s';el.style.transform='';el.style.opacity='';el.classList.remove('kill');setTimeout(()=>{el.classList.remove('swipe');el.style.transition=''},220)}return}
     if(moved){endLD();return}
     if(mod==='ctrl'){if(!msel.size&&sel&&sel!==l.id)msel.add(sel);msel.has(l.id)?msel.delete(l.id):msel.add(l.id);manchor=l.id;select(msel.has(l.id)?l.id:([...msel].pop()||null),false);return}
     if(mod==='shift'){const ord=front().map(x=>x.id),a=ord.indexOf(manchor||sel||l.id),b=ord.indexOf(l.id);
       if(a>=0&&b>=0){msel.clear();ord.slice(Math.min(a,b),Math.max(a,b)+1).forEach(i=>msel.add(i))}select(l.id,false);return}
     msel.clear();manchor=l.id;
     if(sel===l.id&&openId===l.id)select(null,false);else select(l.id,true)};
   addEventListener('pointermove',mv);addEventListener('pointerup',up);
 }
 function beginLD(el,l,y0){
   const list=$('#list');
   if(openId){openId=null;list.classList.add('noanim');$$('.item.open').forEach(i=>i.classList.remove('open'));void list.offsetHeight;list.classList.remove('noanim')}
   const items=[...list.querySelectorAll('.item')];items.forEach(i=>i.classList.remove('in'));
   const idx=items.indexOf(el),slot=items.length>1?items[1].offsetTop-items[0].offsetTop:el.offsetHeight+6;
   ldrag={el,items,idx,slot,y0,to:idx};el.classList.add('lift');list.classList.add('dragging');select(l.id);
 }
 function moveLD(y){
   const d=ldrag,dy=y-d.y0;d.el.style.transform=`translateY(${dy}px) scale(1.02)`;
   const to=Math.max(0,Math.min(d.items.length-1,Math.round(d.idx+dy/d.slot)));d.to=to;
   d.items.forEach((it,i)=>{if(it===d.el)return;let s=0;if(d.idx<to&&i>d.idx&&i<=to)s=-d.slot;if(d.idx>to&&i<d.idx&&i>=to)s=d.slot;it.style.transform=s?`translateY(${s}px)`:''});
 }
 function endLD(){
   const d=ldrag;d.el.style.transform=`translateY(${(d.to-d.idx)*d.slot}px)`;
   setTimeout(()=>{
     const ids=d.items.map(i=>i.dataset.id);const [m]=ids.splice(d.idx,1);ids.splice(d.to,0,m);
     const back=[...ids].reverse();S.layers.sort((a,b)=>back.indexOf(a.id)-back.indexOf(b.id));
     const list=$('#list');list.classList.add('noanim');d.items.forEach(i=>i.style.transform='');d.el.classList.remove('lift');list.classList.remove('dragging');
     sig='';renderList();void list.offsetHeight;list.classList.remove('noanim');ldrag=null;busyUntil=Date.now()+600;
     if(d.to!==d.idx)api('/api/reorder','POST',{ids:back});drawOv();
   },260);
 }

 /* ---------- biblioteca ---------- */
 const LIB=(opt.lib||'https://artmerico.github.io/Meikod/meikam/lib/').replace(/\/?$/,'/');
 const GER_LIB='https://gerador.meikam.workers.dev/lib/';   // biblioteca do site gerador de vídeos (o que os amigos publicam)
 const LIBS=[LIB].concat(GER_LIB.startsWith('https://')?[GER_LIB]:[]);
 const B=it=>(it&&it.base)||LIB;
 let libItems=null,lpvItem=null,libLoading=false,libCat=null,lpvOpt=null;
 $('#list').addEventListener('pointerdown',e=>{if(!e.target.closest('.item')&&sel)select(null,false)});
 $$('#tabs2 b').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
 function setTab(t){
   $$('#tabs2 b').forEach(x=>x.classList.toggle('on',x.dataset.t===t));$('#tabs2').classList.toggle('lib',t==='lib');
   $('.side').classList.toggle('lib',t==='lib');if(t==='lib')loadLib();else closeLpv();
 }
 async function loadLib(force){
   if((libItems&&!force)||libLoading)return;libLoading=true;const w=$('#libw');
   try{const all=await Promise.all(LIBS.map(async(base,i)=>{try{const r=await fetch(base+'biblioteca.json?t='+Date.now(),{cache:'no-store'});const j=await r.json();
       return (j.items||j||[]).filter(x=>x&&(x.file||x.type==='pack')).map(x=>Object.assign(x,{base}))}catch(e){if(i===0)throw e;return []}}));
     libItems=[].concat(...all)}
   catch(e){libLoading=false;w.innerHTML='<div class="lmsg">Não consegui abrir a biblioteca. Confira a internet.<br><button class="mini" id="libRe" style="margin-top:10px">Tentar de novo</button></div>';$('#libRe').onclick=()=>loadLib(true);return}
   libLoading=false;libLink();
   if(!libItems.length){w.innerHTML='<div class="lmsg">A biblioteca ainda está vazia.</div>';return}
   renderLib();
 }
 /* abas (cat) e grupos (group) da biblioteca */
 function renderLib(){
   const w=$('#libw'),vis=libItems.filter(x=>!x.hidden),cats=[...new Set(vis.map(x=>x.cat||'Geral'))];
   if(!cats.includes(libCat))libCat=cats[0];
   let h=cats.length?'<div class="lcats">'+cats.map(c=>`<b data-cat="${esc(c)}" class="${c===libCat?'on':''}">${esc(c)}<span>${vis.filter(x=>(x.cat||'Geral')===c).length}</span></b>`).join('')+'</div>':'';
   const its=libItems.map((x,n)=>({x,n})).filter(o=>!o.x.hidden&&(o.x.cat||'Geral')===libCat),groups=[...new Set(its.map(o=>o.x.group||''))];
   let k=0;
   groups.forEach(g=>{const gi=its.filter(o=>(o.x.group||'')===g);
     h+='<section class="lgs">'+(g?`<div class="lgh"><b>${esc(g)}</b><span>${gi.length} ${gi.length>1?'itens':'item'}</span></div>`:'');
     h+='<div class="lgrid">'+gi.map(({x,n})=>`<div class="lc${x.type==='pack'?' pk':''}" data-n="${n}" style="animation-delay:${(k++)*35}ms"><div class="im" style="background-image:url('${B(x)+esc(x.thumb||x.file)}')"><span class="ty">${x.type==='pack'?'pack · '+(x.layers||[]).length+' camadas':x.type==='video'?((x.props&&x.props.loop)?'loop':'1 vez'):'imagem'}${x.dur?' · '+Math.round(x.dur)+'s':''}</span><button class="ad" data-add title="Adicionar à cena">${ico('plus',13,2.4)}</button></div><div class="nm">${esc(x.name)}</div></div>`).join('')+'</div></section>'});
   w.innerHTML=h;
   w.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{libCat=b.dataset.cat;closeLpv();renderLib()});
   w.querySelectorAll('.lc').forEach(c=>{const it=libItems[+c.dataset.n];
     c.onclick=e=>{if(e.target.closest('[data-add]')){e.stopPropagation();libAdd(it,e.target.closest('[data-add]'));return}openLpv(it)};
     c.ondblclick=e=>{if(e.target.closest('[data-add]'))return;e.stopPropagation();libAdd(it,c.querySelector('[data-add]'))};
     c.title='Clique: ver · Duplo clique: colocar na cena'});
 }
 function openLpv(it){
   lpvItem=it;const m=$('#lpvM'),u=B(it)+(it.file||'');
   if(it.type==='pack'){
     const ls=packLayers(it);
     m.innerHTML='<div class="pkv">'+ls.map(o=>`<div class="pkl"><div class="im" style="background-image:url('${B(o.it)+esc(o.it.thumb||o.it.file)}')"></div><div class="tx"><b>${esc(o.it.name)}</b><small>${o.props.trigger==='always'?'aparece sempre':(o.props.hotkey?'tecla <kbd>'+esc(keyLabel(o.props.hotkey))+'</kbd>':'aparece sozinho')}${o.props.loop?' · loop':''}${o.then?' · quando acaba → '+esc(o.then.name):''}</small></div></div>`).join('')+'</div>';
     $('#lpvT').innerHTML=esc(it.group)+' · '+esc(it.name)+`<small>${esc(it.desc||'')}</small>`;
     $('#lpvA').innerHTML=ico('plus',13,2.4)+'Usar na cena';$('#lpvO').innerHTML='<div class="mkh">Já vem tudo configurado. Dá pra trocar as teclas depois em cada camada.</div>';lpvOpt=null;
     $$('#libw .lc').forEach(c=>c.classList.toggle('on',libItems[+c.dataset.n]===it));$('#lpv').classList.add('on');return}
   m.innerHTML=it.type==='video'?`<video src="${esc(u)}" autoplay muted loop playsinline></video>`:`<img src="${esc(u)}" alt="">`;
   $('#lpvT').innerHTML=(it.group?esc(it.group)+' · ':'')+esc(it.name)+`<small>${it.type==='video'?'vídeo':'imagem'}${it.dur?' · '+it.dur.toFixed(1)+'s':''}${it.w?' · '+it.w+'×'+it.h:''}${it.desc?' · '+esc(it.desc):''}</small>`;
   $('#lpvA').innerHTML=ico('plus',13,2.4)+'Usar na cena';
   const pr=it.props||{};lpvOpt={trigger:pr.trigger||'always',loop:it.type==='video'?!!pr.loop:false,bottom:!!it.bottom};
   const o=$('#lpvO');
   o.innerHTML=`<div class="f"><span>Aparecer</span><div class="seg" data-o="trigger"><i></i><b data-v="always">Sempre</b><b data-v="hotkey">Na tecla</b></div></div>`+
     (it.type==='video'?`<div class="f"><span>Repetir em loop</span><span class="sw" data-o="loop"></span></div>`:'')+
     `<div class="f"><span>Atrás da webcam (fundo)</span><span class="sw" data-o="bottom"></span></div>`+
     (it.group?`<div class="f" title="Quando um aparece, os outros de ${esc(it.group)} somem sozinhos"><span>Troca com ${esc(it.group)}</span><span class="gx">⇄ ${esc(it.group.toLowerCase())}</span></div>`:'');
   const sync=()=>{o.querySelectorAll('[data-o=trigger] b').forEach(b=>b.classList.toggle('on',b.dataset.v===lpvOpt.trigger));
     o.querySelectorAll('.sw[data-o]').forEach(x=>x.classList.toggle('on',!!lpvOpt[x.dataset.o]));setTimeout(posSeg,0)};
   o.querySelectorAll('[data-o=trigger] b').forEach(b=>b.onclick=()=>{lpvOpt.trigger=b.dataset.v;sync()});
   o.querySelectorAll('.sw[data-o]').forEach(x=>x.onclick=()=>{lpvOpt[x.dataset.o]=!lpvOpt[x.dataset.o];sync()});
   sync();
   $$('#libw .lc').forEach(c=>c.classList.toggle('on',libItems[+c.dataset.n]===it));
   $('#lpv').classList.add('on');
 }
 function closeLpv(){if(!lpvItem)return;lpvItem=null;$('#lpv').classList.remove('on');$$('#libw .lc').forEach(c=>c.classList.remove('on'));setTimeout(()=>{if(!lpvItem)$('#lpvM').innerHTML=''},350)}
 $('#lpvX').onclick=closeLpv;
 $('#lpv').addEventListener('pointerdown',e=>{if(e.target.id==='lpv')closeLpv()});
 $('#lpvA').onclick=()=>{if(lpvItem)libAdd(lpvItem,$('#lpvA'))};
 const libById=id=>libItems.find(x=>x.id===id);
 function libLink(){   // liga camadas antigas aos itens da biblioteca (pela mascara ligada)
   const map={};libItems.forEach(x=>{if(x.file)map[(B(x)===LIB?'':'ger_')+x.file.replace(/[^A-Za-z0-9._-]/g,'_')]={lib:x.id,mlink:(x.props&&x.props.mlink)||''}});
   api('/api/lib_link','POST',{map}).then(()=>{sig='';poll()}).catch(()=>{});
 }
 function packLayers(pk){   // [{it,props,then}] de tras pra frente
   return (pk.layers||[]).map(L=>{const it=libById(L.item);if(!it)return null;
     const props=Object.assign({excl:(it.group||'').toLowerCase(),folder:it.group||''},it.props||{},L.props||{});
     return {it,props,then:L.then?libById(L.then):null,thenId:L.then||''}}).filter(Boolean);
 }
 async function libPack(list,btn,label){
   if(btn.classList.contains('busy'))return;btn.classList.add('busy');toast('Baixando <b>'+esc(label)+'</b>…');
   const items=list.map(o=>({ref:o.it.id,url:B(o.it)+o.it.file,name:(o.it.group?o.it.group+' · ':'')+o.it.name,props:o.props,then:o.thenId||''}));
   let r={};try{r=await api('/api/lib_pack','POST',{items},300000)}catch(e){}
   btn.classList.remove('busy');
   if(!r.ok){toast(esc(r.msg||'Não deu pra adicionar'),'bad',5000);return}
   closeLpv();sig='';await poll();setTab('lay');
   const keys=list.filter(o=>o.props.hotkey&&!(r.clash||[]).includes(o.props.hotkey)).map(o=>'<kbd>'+esc(keyLabel(o.props.hotkey))+'</kbd> '+esc(o.it.name)).join(' · ');
   toast('<b>'+esc(label)+'</b> na cena.'+(keys?' '+keys:'')+((r.clash||[]).length?'<br>Tecla já usada, ficou sem: '+r.clash.map(k=>esc(keyLabel(k))).join(', '):''),'ok',8000);
 }
 // itens novos da biblioteca entram sozinhos na cena (escondidos ate apertar a tecla deles).
 // Se a pessoa tirar um da cena, ele nao volta (fica anotado em mk_auto).
 let autoBusy=false;
 async function autoLib(){
   if(autoBusy||!connected)return;autoBusy=true;
   try{
     if(!libItems)await loadLib();
     if(!libItems||!S||!S.layers)return;
     const key='mk_auto_'+(S.scene||'0');let done=[];try{done=JSON.parse(LS.get(key)||'[]')}catch(e){done=[]}
     const have=new Set(S.layers.map(l=>l.lib).filter(Boolean));
     const novos=libItems.filter(it=>B(it)===LIB&&it.file&&it.type!=='pack'&&it.props&&it.props.trigger==='hotkey'&&!have.has(it.id)&&!done.includes(it.id));
     if(!novos.length)return;
     const nomes=[];
     for(const it of novos){
       const props=Object.assign({},it.props);
       if(props.excl===undefined&&it.group)props.excl=it.group.toLowerCase();
       if(props.folder===undefined&&it.group)props.folder=it.group;
       const nm=it.hidden?it.name:(it.group?it.group+' · ':'')+it.name;
       let r={};try{r=await api('/api/lib_add','POST',{url:B(it)+it.file,lib:it.id,name:nm,props,bottom:!!it.bottom},180000)}catch(e){}
       if(r.ok&&it.hidden)done.push(it.id);
       else if(r.ok){done.push(it.id);nomes.push(nm+(props.hotkey?' <kbd>'+esc(keyLabel(props.hotkey))+'</kbd>':''))}
     }
     LS.set(key,JSON.stringify(done));
     if(nomes.length){sig='';await poll();toast('Novos na cena: '+nomes.join(' · '),'ok',8000)}
   }finally{autoBusy=false}
 }
 async function libAdd(it,btn){
   if(it.type==='pack'){libPack(packLayers(it),btn,(it.group?it.group+' · ':'')+it.name);return}
   if(it.then&&libById(it.then)){const nx=libById(it.then),o=(lpvItem===it&&lpvOpt)?lpvOpt:null;
     const p1=Object.assign({excl:(it.group||'').toLowerCase(),folder:it.group||''},it.props||{});if(o){p1.trigger=o.trigger}
     const p2=Object.assign({excl:(nx.group||'').toLowerCase(),folder:nx.group||''},nx.props||{},{trigger:'hotkey'});
     libPack([{it:nx,props:p2},{it,props:p1,thenId:nx.id}],btn,(it.group?it.group+' · ':'')+it.name+' (+ '+nx.name+')');return}
   if(btn.classList.contains('busy'))return;btn.classList.add('busy');
   const big=it.type==='video';if(big)toast('Baixando <b>'+esc(it.name)+'</b>…');
   const opt2=(lpvItem===it&&lpvOpt)?lpvOpt:null,props=Object.assign({},it.props||{});
   if(props.excl===undefined&&it.group)props.excl=it.group.toLowerCase();   // mesma divisao = se trocam
   if(props.folder===undefined&&it.group)props.folder=it.group;                // e ficam na mesma pasta
   if(opt2){props.trigger=opt2.trigger;if(it.type==='video')props.loop=opt2.loop}
   const nm=(it.group?it.group+' · ':'')+it.name;
   let r={};try{r=await api('/api/lib_add','POST',{url:B(it)+it.file,lib:it.id,name:nm,props,bottom:opt2?opt2.bottom:!!it.bottom},180000)}catch(e){}
   btn.classList.remove('busy');
   if(!r.ok){toast(esc(r.msg||'Não deu pra adicionar'),'bad',5000);return}
   closeLpv();sig='';await poll();setTab('lay');select(r.id,true);
   toast('<b>'+esc(nm)+'</b> adicionado à cena'+(props.trigger==='hotkey'?'. Defina a tecla dele na camada.':''),'ok',5000);
 }

 /* ---------- palco ---------- */
 const stage=$('#stage'),ov=$('#ov');
 function layout(){
   const w=$('#wrap');if(!w.clientWidth)return;
   const cw=w.clientWidth-36,ch=w.clientHeight-36,ar=S.W/S.H;let sw=cw,sh=cw/ar;if(sh>ch){sh=ch;sw=ch*ar}
   stage.style.width=sw+'px';stage.style.height=sh+'px';f=sw/S.W;cutUI();drawOv();
 }
 new ResizeObserver(()=>{if(active)layout()}).observe($('#wrap'));
 function rect(l){const bw=l.w*l.scale*f,bh=l.h*l.scale*f,cx=(l.x+.5)*S.W*f,cy=(l.y+.5)*S.H*f;return{x:cx-bw/2,y:cy-bh/2,w:bw,h:bh}}
 function hit(px,py){
   const s=byId(sel);if(s&&inR(s,px,py))return s;
   for(const l of front()){if(!l.visible)continue;if(inR(l,px,py))return l}
   return null;
 }
 let selEl=null,selShown=null;
 function cutUI(){const c=S.ow&&S.ow<S.W?(S.W-S.ow)/2/S.W*100:0;$('#cutL').style.width=$('#cutR').style.width=c+'%';$('#cutL').style.display=$('#cutR').style.display=c?'':'none'}
 function drawOv(){
   const l=byId(sel);
   if(!l||pen){if(selEl){selEl.remove();selEl=null;selShown=null}drawMask();return}
   if(!selEl){selEl=document.createElement('div');selEl.innerHTML='<div class="tag"></div>'+['tl','tr','bl','br'].map(c=>`<div class="h ${c}" data-c="${c}"></div>`).join('')+'<div class="h rt" data-c="rt" title="Girar (Shift: de 15 em 15°)"></div>';ov.insertBefore(selEl,$('#mk'))}
   const r=rect(l);selEl.className='selbox'+(l.visible?'':' hid');
   if(selShown!==l.id){selShown=l.id;selEl.classList.add('pop');setTimeout(()=>selEl&&selEl.classList.remove('pop'),300)}
   Object.assign(selEl.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px',transform:l.rot?`rotate(${l.rot}deg)`:''});
   const tg=selEl.querySelector('.tag');tg.className='tag'+(r.y<30?' below':'');const nat=l.sw&&Math.abs(l.w*l.scale-l.sw)<=1.5;tg.textContent=l.name+' · '+(nat?'1:1 original':Math.round(l.scale*100)+'%')+(l.rot?' · '+Math.round(l.rot)+'°':'');
   drawMask();
 }
 function rotP(l,px,py,dir){const a=(l.rot||0)*Math.PI/180*dir;if(!a)return[px,py];const r=rect(l),cx=r.x+r.w/2,cy=r.y+r.h/2,c=Math.cos(a),s=Math.sin(a),dx=px-cx,dy=py-cy;return[cx+dx*c-dy*s,cy+dx*s+dy*c]}
 const local=(l,px,py)=>{const r=rect(l);[px,py]=rotP(l,px,py,-1);return[(px-r.x)/r.w,(py-r.y)/r.h]};
 const toPx=(l,u,v)=>{const r=rect(l);return rotP(l,r.x+u*r.w,r.y+v*r.h,1)};
 const inR=(l,px,py)=>{const r=rect(l);[px,py]=rotP(l,px,py,-1);return px>=r.x&&px<=r.x+r.w&&py>=r.y&&py<=r.y+r.h};
 const K=0.5523;
 function vpx(l,v,h){const q=h?[v.p[0]+v[h][0],v.p[1]+v[h][1]]:v.p;return toPx(l,q[0],q[1])}
 function pathD(l,vs,closed){
   if(!vs.length)return '';let d='M'+vpx(l,vs[0]).join(' ');const n=closed?vs.length:vs.length-1;
   for(let j=0;j<n;j++){const a=vs[j],b=vs[(j+1)%vs.length];d+=' C'+vpx(l,a,'o').join(' ')+' '+vpx(l,b,'i').join(' ')+' '+vpx(l,b).join(' ')}
   return d+(closed?' Z':'');
 }
 function handlesSvg(l,vs,editable){
   let h='';vs.forEach((v,i)=>{const p=vpx(l,v);['i','o'].forEach(k=>{if(v[k][0]||v[k][1]){const q=vpx(l,v,k);h+=`<line class="hl" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/><circle class="hd" data-i="${i}" data-h="${k}" cx="${q[0]}" cy="${q[1]}" r="3.6"/>`}})});
   vs.forEach((v,i)=>{const p=vpx(l,v);h+=`<rect class="pt ${!editable&&i===0&&vs.length>1?'first':''}" data-i="${i}" x="${p[0]-4.5}" y="${p[1]-4.5}" width="9" height="9"/>`});
   return h;
 }
 function drawMask(){
   const svg=$('#mk');let h='';
   if(pen){
     const l=byId(pen.id);if(!l){svg.innerHTML='';return}
     if(pen.tool==='pen'){const vs=pen.verts;
       if(vs.length)h+=`<path class="draw" d="${pathD(l,vs,false)}"/>`;
       if(vs.length&&pen.cur&&!pen.pull){const a=vs[vs.length-1],p=vpx(l,a,'o'),e=vpx(l,a);h+=`<path class="rub" d="M${e.join(' ')} C${p.join(' ')} ${pen.cur.join(' ')} ${pen.cur.join(' ')}"/>`}
       h+=handlesSvg(l,vs,false);
     }else if(pen.box){const b=pen.box,x=Math.min(b.x0,b.x1),y=Math.min(b.y0,b.y1),w=Math.abs(b.x1-b.x0),hh=Math.abs(b.y1-b.y0);
       h+=pen.tool==='rect'?`<rect class="shape" x="${x}" y="${y}" width="${w}" height="${hh}"/>`:`<ellipse class="shape" cx="${x+w/2}" cy="${y+hh/2}" rx="${w/2}" ry="${hh/2}"/>`}
   }else{const l=byId(sel);if(l&&l.mask.length>1){const M=dispMask(l);h+=`<path class="poly" d="${pathD(l,M,true)}"/>`;if(openId===l.id)h+=handlesSvg(l,M,true)}}
   svg.innerHTML=h;
 }
 const spt=e=>{const r=stage.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 ov.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;const [px,py]=spt(e);
   if(pen){penDown(px,py);ov.setPointerCapture(e.pointerId);return}
   if(picking){const l=byId(picking);endPick();if(l&&inR(l,px,py)){const [u,v]=local(l,px,py);api('/api/layer/'+l.id+'/pick','POST',{u,v}).then(r=>{if(r&&r.ok){l.ck=true;l.ckc=r.c;sig='';renderList(true);toast('Cor do fundo pega.','ok')}})}else toast('Clique em cima da camada.','bad');return}
   const mh=e.target.closest('.hd');if(mh){drag={mode:'hd',l:byId(sel),i:+mh.dataset.i,k:mh.dataset.h};ov.setPointerCapture(e.pointerId);return}
   const mp=e.target.closest('.pt');
   if(mp&&mp.dataset.i!==undefined){const l=byId(sel),i=+mp.dataset.i;if(e.altKey){toggleSmooth(l,i);return}drag={mode:'pt',l,i};ov.setPointerCapture(e.pointerId);return}
   const hd=e.target.closest('.h'),l0=byId(sel);
   if(hd&&l0&&hd.dataset.c==='rt'){const r=rect(l0),cx=r.x+r.w/2,cy=r.y+r.h/2;drag={mode:'rot',l:l0,cx,cy,a0:Math.atan2(py-cy,px-cx),r0:l0.rot||0};ov.setPointerCapture(e.pointerId);return}
   if(hd&&l0&&l0.rot){const r=rect(l0),cx=r.x+r.w/2,cy=r.y+r.h/2;drag={mode:'scale2',l:l0,cx,cy,d0:Math.hypot(px-cx,py-cy)||1,s0:l0.scale};ov.setPointerCapture(e.pointerId);return}
   if(hd&&l0){const r=rect(l0),c=hd.dataset.c,ax=c.includes('l')?r.x+r.w:r.x,ay=c.includes('t')?r.y+r.h:r.y;
     drag={mode:'scale',l:l0,ax,ay,sx:c.includes('l')?-1:1,sy:c.includes('t')?-1:1,ar:r.w/r.h};ov.setPointerCapture(e.pointerId);return}
   const l=hit(px,py);if(!l){select(null,false);return}
   if(l.id!==sel)select(l.id,openId?true:undefined);
   drag={mode:'move',l,px,py,x0:l.x,y0:l.y};ov.setPointerCapture(e.pointerId);
 });
 ov.addEventListener('pointermove',e=>{
   const [px,py]=spt(e);
   if(pen){penMove(px,py,e);return}
   if(!drag){const l=hit(px,py),hv=$('#hov');
     hv.classList.remove('on');
     ov.style.cursor=picking?'crosshair':l?'move':'default';return}
   const l=drag.l;
   if(drag.mode==='move'){let dx=px-drag.px,dy=py-drag.py;
     if(e.shiftKey){if(Math.abs(dx)>=Math.abs(dy))dy=0;else dx=0}   // Shift: anda reto, so na horizontal ou so na vertical
     let x=drag.x0+dx/(S.W*f),y=drag.y0+dy/(S.H*f);
     if(!e.altKey){if(Math.abs(x)<8/(S.W*f))x=0;if(Math.abs(y)<8/(S.H*f))y=0}
     l.x=x;l.y=y;push(l.id,{x,y})}
   else if(drag.mode==='scale'){const w=Math.max(Math.abs(px-drag.ax),Math.abs(py-drag.ay)*drag.ar,12),h=w/drag.ar,cx=drag.ax+drag.sx*w/2,cy=drag.ay+drag.sy*h/2;
     l.scale=w/(l.w*f);l.x=cx/(S.W*f)-.5;l.y=cy/(S.H*f)-.5;push(l.id,{x:l.x,y:l.y,scale:l.scale})}
   else if(drag.mode==='rot'){let a=drag.r0+(Math.atan2(py-drag.cy,px-drag.cx)-drag.a0)*180/Math.PI;a=((a+180)%360+360)%360-180;
     if(e.shiftKey)a=Math.round(a/15)*15;else if(Math.abs(a)<2)a=0;l.rot=+a.toFixed(1);push(l.id,{rot:l.rot});const ri=$(`.item[data-id="${l.id}"] [data-k=rot]`);if(ri){ri.value=l.rot;ri.nextElementSibling.textContent=Math.round(l.rot)+'°'}}
   else if(drag.mode==='scale2'){l.scale=Math.max(.02,drag.s0*Math.hypot(px-drag.cx,py-drag.cy)/drag.d0);push(l.id,{scale:l.scale})}
   else if(drag.mode==='pt'){const [u,v]=local(l,px,py);edM(l)[drag.i].p=[u,v];pushMask(l)}
   else if(drag.mode==='hd'){const vx=edM(l)[drag.i],[u,v]=local(l,px,py),d=[u-vx.p[0],v-vx.p[1]];vx[drag.k]=d;
     if(!e.altKey){const ok=drag.k==='i'?'o':'i',ln=Math.hypot(...vx[ok]),dl=Math.hypot(...d)||1,Lr=ln||dl;vx[ok]=[-d[0]/dl*Lr,-d[1]/dl*Lr]}
     pushMask(l)}
   $('#hov').classList.remove('on');drawOv();
 });
 ov.addEventListener('pointerup',e=>{if(pen){penUp();return}if(drag){flush(drag.l.id);drag=null}});
 ov.addEventListener('pointerleave',()=>$('#hov').classList.remove('on'));

 /* mascara: caneta bezier, retangulo, elipse */
 function hint(h){const e=$('#hint');if(h)e.innerHTML=h;e.classList.toggle('on',!!h)}
 function startPen(l,tool){
   select(l.id,true);pen={id:l.id,tool,verts:[],cur:null,pull:null,box:null};ov.classList.add('pen','t-'+tool);
   hint(tool==='pen'?`<span><b>Caneta</b> clique cria ponto</span><span>arraste = curva</span><span>1º ponto ou <kbd>Enter</kbd> fecha</span><span><kbd>Esc</kbd></span>`
                    :`<span><b>${tool==='rect'?'Retângulo':'Elipse'}</b> clique e arraste</span><span><kbd>Shift</kbd> proporção</span><span><kbd>Esc</kbd></span>`);
   drawOv();
 }
 function penDown(px,py){
   const l=byId(pen.id);if(pen.tool!=='pen'){pen.box={x0:px,y0:py,x1:px,y1:py};return}
   const vs=pen.verts;if(vs.length>1){const f0=vpx(l,vs[0]);if(Math.hypot(px-f0[0],py-f0[1])<10){closePen();return}}
   vs.push({p:local(l,px,py),i:[0,0],o:[0,0]});pen.pull={i:vs.length-1};drawMask();
 }
 function penMove(px,py,e){
   const l=byId(pen.id);pen.cur=[px,py];
   if(pen.tool==='pen'){const vs=pen.verts;let near=false;if(vs.length>1&&!pen.pull){const f0=vpx(l,vs[0]);near=Math.hypot(px-f0[0],py-f0[1])<10}ov.classList.toggle('close',near)}
   if(pen.pull){const v=pen.verts[pen.pull.i],[u,w]=local(l,px,py),d=[u-v.p[0],w-v.p[1]],vp=vpx(l,v);if(Math.hypot(px-vp[0],py-vp[1])>3){v.o=d;v.i=[-d[0],-d[1]]}}
   if(pen.box){let x1=px,y1=py;if(e.shiftKey){const s=Math.max(Math.abs(px-pen.box.x0),Math.abs(py-pen.box.y0));x1=pen.box.x0+Math.sign(px-pen.box.x0||1)*s;y1=pen.box.y0+Math.sign(py-pen.box.y0||1)*s}pen.box.x1=x1;pen.box.y1=y1}
   drawMask();
 }
 function penUp(){
   if(pen.pull){pen.pull=null;drawMask();return}
   if(pen.box){const l=byId(pen.id),b=pen.box;
     if(Math.abs(b.x1-b.x0)<6||Math.abs(b.y1-b.y0)<6){pen.box=null;drawMask();return}
     const [u0,v0]=local(l,Math.min(b.x0,b.x1),Math.min(b.y0,b.y1)),[u1,v1]=local(l,Math.max(b.x0,b.x1),Math.max(b.y0,b.y1));
     if(pen.tool==='rect')pen.verts=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(p=>({p,i:[0,0],o:[0,0]}));
     else{const cx=(u0+u1)/2,cy=(v0+v1)/2,rx=(u1-u0)/2,ry=(v1-v0)/2;
       pen.verts=[{p:[cx,cy-ry],i:[-K*rx,0],o:[K*rx,0]},{p:[cx+rx,cy],i:[0,-K*ry],o:[0,K*ry]},{p:[cx,cy+ry],i:[K*rx,0],o:[-K*rx,0]},{p:[cx-rx,cy],i:[0,K*ry],o:[0,-K*ry]}]}
     closePen();
   }
 }
 function toggleSmooth(l,i){
   const M=edM(l),v=M[i],n=M.length;
   if(v.i[0]||v.i[1]||v.o[0]||v.o[1]){v.i=[0,0];v.o=[0,0]}
   else{const a=M[(i-1+n)%n].p,b=M[(i+1)%n].p,t=[(b[0]-a[0])*.25,(b[1]-a[1])*.25];v.o=t;v.i=[-t[0],-t[1]]}
   pushMask(l);drawOv();
 }
 function closePen(){const id=pen.id,vs=pen.verts;endPen();
   if(vs.length>1){setL(id,{mask:vs,mask_keys:[]});sig='';renderList();drawOv();toast('Máscara aplicada. Arraste pontos e alças · <kbd>Alt</kbd>+clique num ponto vira canto/curva.','ok',5000)}}
 let picking=null;
 function startPick(l){if(pen)endPen();picking=l.id;select(l.id,true);ov.style.cursor='crosshair';hint('<span><b>Conta-gotas</b> clique no fundo verde</span><span><kbd>Esc</kbd></span>')}
 function endPick(){picking=null;ov.style.cursor='default';hint('')}
 function endPen(){pen=null;ov.classList.remove('pen','t-pen','t-rect','t-ell','close');hint('');drawOv()}

 /* ---------- teclas ---------- */
 function keyName(e){
   const k=e.key;let b;
   if(/^F\d{1,2}$/.test(k))b=k.toLowerCase();
   else if(e.code.startsWith('Numpad')&&/\d/.test(e.code))b='num '+e.code.slice(6);
   else if(k===' ')b='space';
   else if(['Control','Shift','Alt','Meta'].includes(k))return null;
   else b=k.toLowerCase();
   const m=[];if(e.ctrlKey)m.push('ctrl');if(e.altKey)m.push('alt');if(e.shiftKey&&b.length>1)m.push('shift');
   return [...m,b].join('+');
 }
 function captureKey(l,btn){capturing={l,btn};btn.classList.add('wait');btn.textContent='Aperte…';
   hint('<span>Aperte a tecla para <b>'+esc(l.scene?l.scene.name:l.name)+'</b></span><span><kbd>Esc</kbd> cancela</span><span><kbd>Backspace</kbd> limpa</span>')}
 addEventListener('keydown',e=>{
   if(!active||!connected)return;
   if(capturing){e.preventDefault();e.stopPropagation();const {l,btn}=capturing;const scn=l.scene;
     if(e.key==='Escape'){capturing=null;hint('');btn.classList.remove('wait');if(scn)renderScenes(true);else if(l.stopOf){sig='';renderList(true)}else btn.textContent=l.hotkey?keyLabel(l.hotkey):'Definir';return}
     const k=e.key==='Backspace'?'':keyName(e);if(k===null)return;
     const me=scn?scn.id:l.id;
     const dup=[...S.layers,...(S.scenes||[])].find(x=>x.id!==me&&x.hotkey===k);if(dup&&k)toast('A tecla '+esc(keyLabel(k))+' já está em "'+esc(dup.name)+'"','bad');
     capturing=null;hint('');
     if(l.stopOf){const L=l.stopOf;L.stops[l.si].k=k;setL(L.id,{stops:L.stops});sig='';renderList(true)}
     else if(scn){scn.hotkey=k;api('/api/scene/'+scn.id,'POST',{hotkey:k});renderScenes(true)}else{setL(l.id,{hotkey:k});sig='';renderList()}
     return}
   const ae=R.activeElement,da=document.activeElement;
   if(ae&&ae.matches&&ae.matches('input,select,[contenteditable=true]'))return;
   if(da&&da!==host&&da.matches&&da.matches('input,textarea,select,[contenteditable=true]'))return;
   if(picking&&e.key==='Escape'){endPick();e.preventDefault();return}
   if(pen){if(e.key==='Escape')endPen();if(e.key==='Enter'&&pen.verts.length>1)closePen();e.preventDefault();e.stopPropagation();return}
   if((e.ctrlKey||e.metaKey)&&!e.altKey&&(e.code==='KeyZ'||e.code==='KeyY')){e.preventDefault();e.stopPropagation();undoRedo(e.code==='KeyY'||e.shiftKey);return}
   const l=byId(sel);
   if(l&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();e.stopPropagation();const st=e.shiftKey?10:1;
     if(e.key==='ArrowLeft')l.x-=st/S.W;if(e.key==='ArrowRight')l.x+=st/S.W;if(e.key==='ArrowUp')l.y-=st/S.H;if(e.key==='ArrowDown')l.y+=st/S.H;
     push(l.id,{x:l.x,y:l.y});drawOv();return}
   if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.code==='KeyG'){e.preventDefault();e.stopPropagation();groupSel();return}
   if(msel.size>1&&e.key==='Delete'){e.preventDefault();delMany([...msel]);return}
   if(l&&e.key==='Delete'){act('del',l,null,R.querySelector(`.item[data-id="${l.id}"]`));return}
   if(e.key==='Escape'&&msel.size){msel.clear();select(sel,false);return}
   if(e.key==='Escape'&&lpvItem){closeLpv();return}
   if(e.key==='Escape'&&sel){select(null,false);return}
   if(S.have_kb)return;   // atalho global ja cuida (evita disparar 2x)
   const k=keyName(e);if(!k)return;
   const sc=(S.scenes||[]).find(x=>x.hotkey&&x.hotkey===k);if(sc){e.preventDefault();if(sc.id!==S.scene)goScene(sc.id);return}
   const t=S.layers.find(x=>x.hotkey&&x.hotkey===k);
   if(t){e.preventDefault();api('/api/layer/'+t.id+'/trigger','POST')}
   S.layers.forEach(x=>(x.stops||[]).forEach((st,i)=>{if(st.k&&st.k===k){e.preventDefault();api('/api/layer/'+x.id+'/stop','POST',{i})}}));
 },true);

 /* ---------- adicionar ---------- */
 const menu=$('#menu');
 $('#addBtn').onclick=e=>{e.stopPropagation();menu.classList.toggle('on')};
 R.addEventListener('click',e=>{if(!e.target.closest('.addw')){menu.classList.remove('on');scMenu.classList.remove('on')}if(!e.target.closest('#pop')&&!e.target.closest('#setBtn'))closePop()});
 /* ---------- sequencia de susto (transicao -> video) ---------- */
 const sq={1:null,2:null},smodOn=()=>$('#smod').classList.contains('on');
 function openSeq(){sq[1]=sq[2]=null;[1,2].forEach(n=>{$('#sqN'+n).textContent='nenhum arquivo'});$('#sqGo').disabled=true;$('#smod').classList.add('on')}
 function closeSeq(){$('#smod').classList.remove('on')}
 [1,2].forEach(n=>{
   $('#sqP'+n).onclick=()=>$('#sqF'+n).click();
   $('#sqF'+n).onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;sq[n]=f;$('#sqN'+n).textContent=f.name;$('#sqGo').disabled=!(sq[1]&&sq[2])};
 });
 $('#smodX').onclick=closeSeq;$('#smod').onclick=e=>{if(e.target.id==='smod')closeSeq()};
 addEventListener('keydown',e=>{if(e.key==='Escape'&&smodOn()){e.preventDefault();e.stopPropagation();closeSeq()}},true);
 async function upOne(f){const fd=new FormData();fd.append('file',f);const r=await(await fetch(BASE+'/api/upload',{method:'POST',body:fd})).json();return r.ids&&r.ids[0]}
 $('#sqGo').onclick=async()=>{
   const go=$('#sqGo');go.disabled=true;go.textContent='Criando…';
   try{
     const a=await upOne(sq[1]),b=await upOne(sq[2]);
     const r=await api('/api/sequence','POST',{a,b});
     if(!r||!r.ok)throw 0;
     closeSeq();sig='';await poll();setTab('lay');select(a,true);renderList(true);
     toast('Sequência criada! Na camada da <b>transição</b>, clique em <b>Definir</b> e aperte a tecla do susto.','ok',8000);
     let tries=0;const ask=async()=>{const l=byId(a),bt=R.querySelector('.item[data-id="'+a+'"] [data-a=key]');
       if(l&&bt){select(a,true);captureKey(l,bt);return}
       if(++tries>12)return;sig='';await poll();renderList(true);setTimeout(ask,200)};ask();
   }catch(e){console.error('[sequencia]',e);toast('Não consegui criar a sequência. Confira se os dois são vídeos.','bad')}
   go.textContent='Criar sequência';go.disabled=!(sq[1]&&sq[2]);
 };
 $$('[data-add]').forEach(b=>b.onclick=async e=>{e.stopPropagation();menu.classList.remove('on');
   if(b.dataset.add==='file'){$('#file').click();return}
   if(b.dataset.add==='seq'){openSeq();return}
   const r=await api('/api/add_camera','POST');await poll();select(r.id,true);toast('Webcam adicionada. Ligue a câmera para ver sua imagem.')});
 $('#file').onchange=e=>{upload([...e.target.files]);e.target.value=''};
 async function upload(files){
   const mk=files.find(x=>/\.meikam$/i.test(x.name));if(mk){importScenes(mk);return}
   files=files.filter(x=>/^(image|video)\//.test(x.type));if(!files.length)return;
   toast('Adicionando '+files.length+(files.length>1?' arquivos…':' arquivo…'));
   const fd=new FormData();files.forEach(x=>fd.append('file',x));
   let r={};try{r=await(await fetch(BASE+'/api/upload',{method:'POST',body:fd})).json()}catch(e){toast('Não consegui enviar o arquivo pro Meikam','bad');return}
   setTimeout(async()=>{await poll();if(r.ids&&r.ids.length)select(r.ids[r.ids.length-1],true)},500);
 }
 let dc=0;const isFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
 addEventListener('dragenter',e=>{if(!active||!connected||!isFiles(e))return;dc++;$('#drop').classList.add('on')});
 addEventListener('dragleave',e=>{if(!active||!connected)return;if(--dc<=0){dc=0;$('#drop').classList.remove('on')}});
 addEventListener('dragover',e=>{if(active&&connected&&isFiles(e))e.preventDefault()});
 addEventListener('drop',e=>{if(!active||!connected||!isFiles(e))return;e.preventDefault();dc=0;$('#drop').classList.remove('on');upload([...e.dataTransfer.files])});

 /* ---------- configuracoes ---------- */
 const pop=$('#pop');let cfMir=false;
 function closePop(){pop.classList.remove('on');$('#setBtn').classList.remove('act')}
 const expLabel=v=>'1/'+Math.round(Math.pow(2,-v))+' s';
 function expUI(){$('#cfExpOn').classList.toggle('on',!!S.exp_manual);$('#cfExpRow').style.opacity=S.exp_manual?1:.35;$('#cfExp').disabled=!S.exp_manual;$('#cfExp').value=S.exp;$('#cfExpV').textContent=expLabel(S.exp)}
 $('#setBtn').onclick=async e=>{
   e.stopPropagation();if(pop.classList.contains('on')){closePop();return}
   pop.classList.add('on');$('#setBtn').classList.add('act');
   const c=$('#cfCam'),nm=S.cam_names||[];c.innerHTML='';const n=nm.length||6;for(let i=0;i<n;i++)c.innerHTML+=`<option value="${i}">${nm[i]?esc(nm[i])+(nm[i]===S.vcam?' (Meikam)':''):'Câmera '+i}</option>`;c.value=S.cam_index;
   $('#cfRes').value=S.W+'x'+S.H;if(!$('#cfRes').value){const o=document.createElement('option');o.value=S.W+'x'+S.H;o.textContent=S.W+' × '+S.H;$('#cfRes').appendChild(o);$('#cfRes').value=o.value}$('#cfOut').value=S.out||'ometv';auRefresh();$('#cfAm').value=String(S.amador||0);amUI();$('#cfFps').value=String(S.fps>=50?60:30);cfMir=!!S.mirror;$('#cfMir').classList.toggle('on',cfMir);expUI();
   $('#cfCamInfo').innerHTML=S.live?('Webcam: <b>'+((S.stats&&S.stats.cam)||0)+' fps</b>'+(S.cam_info?' · '+esc(S.cam_info):'')+(S.stats&&S.stats.seg?' · recorte '+S.stats.seg+' ms'+(S.stats.segm?' ('+S.stats.segm+')':'')+(S.stats.sync?' · sincronizado':''):'')):'Ligue a câmera pra ver os fps da webcam.';
   $('#cfNote').className='note'+(S.admin?' ok':' bad');
   $('#cfNote').innerHTML=S.admin?'Rodando como administrador: Modo OmeTV e teclas em qualquer janela funcionam.':'Sem administrador: feche o Meikam e abra de novo clicando <b>Sim</b> no aviso do Windows.';
   const p=$('#cfPnp');p.innerHTML='<option>carregando…</option>';
   let r={cams:[]};try{r=await api('/api/pnp')}catch(e){}
   p.innerHTML=r.cams.length?'':'<option value="">nenhuma encontrada</option>';
   r.cams.forEach(x=>p.innerHTML+=`<option value="${esc(x.InstanceId)}">${esc(x.FriendlyName)}${x.Status!=='OK'?' (desligada)':''}</option>`);if(r.pnp_id)p.value=r.pnp_id;
 };
 $('#cfExpOn').onclick=()=>{S.exp_manual=!S.exp_manual;expUI();api('/api/settings','POST',{exp_manual:S.exp_manual,exp:S.exp});
   if(S.exp_manual)toast('Exposição manual: a imagem pode escurecer. Compense em <b>Cor e luz</b> na webcam ou com mais luz.')};
 function amUI(){const v=S.am||[0,0,0,0];const f=Math.round(v.reduce((a,b)=>a+b,0)/210*50);$('#cfAmF').value=f;$('#cfAmF').nextElementSibling.textContent=f;$('#cfAmRows').style.display=S.amador?'':'none';R.querySelectorAll('[data-am]').forEach(r=>{r.value=v[+r.dataset.am];r.nextElementSibling.textContent=v[+r.dataset.am]})}
 $('#cfAm').onchange=async e=>{S.amador=+e.target.value;await api('/api/settings','POST',{amador:S.amador});await poll();amUI();toast(S.amador?'Câmera amadora ligada.':'Câmera amadora desligada.','ok')};
 let AU={};
 async function auRefresh(){const r=await api('/api/audio','GET');if(!r||!r.ok)return;AU=r;auUI()}
 function auUI(){const on=AU.on&&AU.running;$('#auBtn').textContent=AU.on?'Desligar som no OmeTV':'Ativar som no OmeTV';$('#auBtn').classList.toggle('on',!!AU.on);
  $('#auRows').style.display=AU.on?'':'none';$('#auVol').value=AU.vol==null?100:AU.vol;$('#auVol').nextElementSibling.textContent=$('#auVol').value;$('#auMon').checked=!!AU.mon;
  $('#auHow').style.display=AU.cable?'none':'';
  $('#auSt').innerHTML=!AU.lib?'Falta a biblioteca de som neste Meikam. Atualize o Meikam.':!AU.cable?'<b>VB-Cable não encontrado.</b> Instale uma vez (botão abaixo), reinicie o Windows se ele pedir e volte aqui.':on?'<b>Som ligado.</b> No OmeTV, escolha <b>CABLE Output</b> como microfone.':AU.on?'Cabo achado ('+esc(AU.cable_name)+'), ligando…':'VB-Cable instalado ('+esc(AU.cable_name)+'). Aperte o botão pra ligar.'}
 $('#auBtn').onclick=async()=>{const r=await api('/api/audio','POST',{on:!AU.on});AU=r;auUI();if(!r.cable&&r.on)toast('Instale o VB-Cable primeiro (botão abaixo). O Meikam liga o som sozinho quando achar o cabo.','',6000)};
 $('#auDl').onclick=()=>{api('/api/audio','POST',{open:true});window.open('https://vb-audio.com/Cable/','_blank','noopener')};
 let auT=0;$('#auVol').oninput=e=>{e.target.nextElementSibling.textContent=e.target.value;clearTimeout(auT);auT=setTimeout(()=>api('/api/audio','POST',{vol:+e.target.value}),80)};
 $('#auMon').onchange=async e=>{AU=await api('/api/audio','POST',{mon:e.target.checked});auUI()};
 setInterval(()=>{if($('#pop').classList.contains('on'))auRefresh()},3000);
 let amT=0;$('#cfAmF').oninput=e=>{const f=+e.target.value,b=[55,50,55,50];e.target.nextElementSibling.textContent=f;
   R.querySelectorAll('[data-am]').forEach(r=>{const i=+r.dataset.am;r.value=Math.min(100,Math.round(b[i]*f/50));r.nextElementSibling.textContent=r.value});
   const v=[...R.querySelectorAll('[data-am]')].map(x=>+x.value);S.am=v;S.amador=4;$('#cfAm').value='4';clearTimeout(amT);amT=setTimeout(()=>api('/api/settings','POST',{am:v}),80)};
 R.querySelectorAll('[data-am]').forEach(r=>r.oninput=()=>{const v=[...R.querySelectorAll('[data-am]')].map(x=>+x.value);r.nextElementSibling.textContent=r.value;S.am=v;S.amador=4;$('#cfAm').value='4';clearTimeout(amT);amT=setTimeout(()=>api('/api/settings','POST',{am:v}),80)});
 let expT=0;$('#cfExp').oninput=e=>{S.exp=+e.target.value;$('#cfExpV').textContent=expLabel(S.exp);clearTimeout(expT);expT=setTimeout(()=>api('/api/settings','POST',{exp_manual:true,exp:S.exp}),80)};
 $('#cfProps').onclick=async()=>{const r=await api('/api/camprops','POST');if(!r.ok)toast(esc(r.msg||''),'bad');else toast('A janela de ajustes da webcam abriu (pode estar atrás do navegador).')};
 $('#cfMir').onclick=()=>{cfMir=!cfMir;$('#cfMir').classList.toggle('on',cfMir)};
 $('#cfFind').onclick=async()=>{
   if(S.live){toast('Desligue a câmera para procurar.','bad');return}
   $('#cfFind').textContent='…';const r=await api('/api/cameras');$('#cfFind').textContent='Procurar';
   if(!r.found||!r.found.length){toast('Nenhuma webcam livre. Feche OBS/Discord e tente de novo.','bad');return}
   const nm=r.names||[],lb=i=>nm[i]?esc(nm[i]):'Câmera '+i;const c=$('#cfCam');c.innerHTML='';r.found.forEach(i=>c.innerHTML+=`<option value="${i}">${lb(i)}</option>`);c.value=r.found.find(i=>nm[i]!==S.vcam)??r.found[0];
   toast('Encontrei: '+r.found.map(lb).join(', '),'ok');
 };
 $('#cfSave').onclick=async()=>{
   const [W,H]=$('#cfRes').value.split('x').map(Number);$('#cfSave').textContent='Salvando…';
   await api('/api/settings','POST',{cam_index:+$('#cfCam').value,W,H,fps:+$('#cfFps').value,out:$('#cfOut').value,mirror:cfMir,pnp_id:$('#cfPnp').value},30000);
   $('#cfSave').textContent='Salvar';closePop();await poll();layout();toast('Configurações salvas','ok');
 };

 /* ---------- previa do OmeTV: a tela do OmeTV com a camera cortada igual ele corta ---------- */
 const OME={x:953,y:0,w:953,h:799,W:1920,H:1080},OMEURL='https://artmerico.github.io/Meikod/meikam/web/ometv/';
 let omeOn=false,omeMir=false;
 function omePreview(){
   if(omeOn)return;omeOn=true;
   const d=document.createElement('div');d.id='omeV';
   d.style.cssText='position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px';
   d.innerHTML=`<div id="omeBox" style="position:relative;width:min(96vw,calc((100vh - 90px)*16/9));aspect-ratio:16/9;background:#111 url('${OMEURL}ometv-tela.jpg') center/100% 100% no-repeat;overflow:hidden;box-shadow:0 20px 60px #000">
     <video src="${OMEURL}ometv-ruido.mp4" autoplay muted loop playsinline style="position:absolute;left:0;top:0;width:${OME.x/OME.W*100}%;height:${(798/OME.H)*100}%;object-fit:fill"></video>
     <canvas id="omeC" width="953" height="799" style="position:absolute;left:${OME.x/OME.W*100}%;top:0;width:${OME.w/OME.W*100}%;height:${OME.h/OME.H*100}%"></canvas></div>
     <div style="display:flex;gap:8px;align-items:center;font:12px var(--mono);color:#aaa;letter-spacing:.08em">
       <span>PRÉVIA DO OMETV · o que fica fora do quadro da direita não aparece pra ninguém</span>
       <button class="tog" id="omeMir">Espelhar</button><button class="tog" id="omeX">Fechar</button></div>`;
   document.body.appendChild(d);
   const c=d.querySelector('#omeC'),g=c.getContext('2d');
   const draw=()=>{if(!omeOn)return;
     if(cv.width){const sw=cv.width,sh=cv.height,s=Math.max(c.width/sw,c.height/sh),w=sw*s,h=sh*s;
       g.save();if(omeMir){g.translate(c.width,0);g.scale(-1,1)}
       g.drawImage(cv,(c.width-w)/2,(c.height-h)/2,w,h);g.restore()}
     else{g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);g.fillStyle='#888';g.font='22px sans-serif';g.fillText('Ligue a câmera do Meikam',300,400)}
     requestAnimationFrame(draw)};
   draw();
   const mb=d.querySelector('#omeMir'),sync=()=>{mb.textContent=omeMir?'Espelhado':'Espelhar';mb.classList.toggle('on',omeMir)};
   mb.onclick=()=>{omeMir=!omeMir;sync()};sync();
   const close=()=>{omeOn=false;d.remove();document.removeEventListener('keydown',esc2)};
   const esc2=e=>{if(e.key==='Escape')close()};
   d.querySelector('#omeX').onclick=close;d.addEventListener('pointerdown',e=>{if(e.target===d)close()});document.addEventListener('keydown',esc2);
 }
 $('#omePrev').onclick=omePreview;

 /* ---------- preview: cada quadro so aparece inteiro ---------- */
 const cv=$('#prev'),cx=cv.getContext('2d');let lastN=-1,looping=false;
 async function frameLoop(){
   if(looping)return;looping=true;
   while(active&&connected){
     try{
       const r=await fetch(BASE+'/api/frame?after='+lastN,{cache:'no-store'});
       if(r.status!==200)continue;
       lastN=+r.headers.get('X-N');
       const bmp=await createImageBitmap(await r.blob());
       if(cv.width!==bmp.width||cv.height!==bmp.height){cv.width=bmp.width;cv.height=bmp.height}
       cx.drawImage(bmp,0,0);bmp.close&&bmp.close();
     }catch(e){await sleep(700)}
   }
   looping=false;
 }

 let timer=null;
 function enter(){active=true;poll();if(!timer)timer=setInterval(()=>{if(active&&!document.hidden)poll()},connected?1200:2500);
   setTimeout(()=>{if(connected){layout();frameLoop()}else offlineView()},60);setTimeout(()=>{if(!connected)offlineView()},2200);setTimeout(()=>{if(!libItems)loadLib()},1500)}
 function leave(){active=false;if(timer){clearInterval(timer);timer=null}closePop();menu.classList.remove('on');if(pen)endPen()}
 showView(false);
 if(active)enter();
 return {enter,leave};
}
window.Meikam = {mount};
})();
