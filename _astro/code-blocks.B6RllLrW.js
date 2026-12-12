import{a as e,c as t,f as n,h as r,p as i,s as a,x as o,y as s}from"./web.ZLG4Ibi1.js";import{a as c,i as l,n as u,o as d,r as f,s as p,t as m}from"./icon.DuOiJOnA.js";import{T as h,p as g,s as _}from"./solid.BoXjhXGv.js";import{a as v,s as y}from"./i18n.BLWc_TH7.js";import{t as b}from"./site.QLoWZ_Vv.js";var x=`
<svg
  class="lucide lucide-copy"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
</svg>
`,S={frame:{kVAEAm:`x1n2onr6`,$$css:!0},copy:{kVAEAm:`x10l6tqk`,k87sOh:`x1nh8u4m`,kCIrl2:`x1d83s0a`,kzqmXN:`xh29eag`,kZKoxP:`xb8l8e1`,kVAM5u:`x1g1w19x`,kWkggS:`x15h53cm`,kSiTet:`xg01cxk x5b7970 x25t5g8`,kmkexE:`x12xwlg2`,$$css:!0},copied:{kSiTet:`x1hc1fzr`,$$css:!0}},C={frame:{k1xSpc:`x1lliihq`,kzqmXN:`xh8yej3`,kOBAk4:`x186iv6y`,kMzoRj:`xc342km`,kWkggS:`x2kq1z0`,$$css:!0},bar:{k1xSpc:`x78zum5`,kGNEyG:`x6s0dn4`,kjj79g:`x1qughib`,kwnvtZ:`x1a02dak`,kOIVth:`x8233eu`,kmVPX3:`xqq9zaq`,kEafiO:`x178xt8z`,kPef9Z:`x13fuv20`,kLZC3w:`x95ur3m`,$$css:!0},hint:{k1xSpc:`x3nfvp2`,kGNEyG:`x6s0dn4`,kOIVth:`x13z6uf9`,kMwMTN:`xmxyzzm`,kGuDYH:`x4z9k3i`,kLWn49:`x37zpob`,$$css:!0},item:{kZKoxP:`xam5rvr`,kMv6JI:`x1b7d7g`,kGuDYH:`xfifm61`,k63SB2:`xo1l8bm`,kLWn49:`xggjnk3`,$$css:!0}},w=o(`<span aria-hidden=true>`);function T(r){let o=y(v()),[C,T]=g(!1);return _(l,{closeOnPress:!1,onOpenChangeComplete:e=>!e&&T(!1),get children(){return[_(d,{render:n=>_(p,h(n,{get class(){return b(u.icon,S.copy,C()&&S.copied)},onClick:async()=>{await navigator.clipboard?.writeText(r.code()).catch(()=>{}),T(!0)},get children(){var n=t(w);return a(()=>({e:i(b(u.glyph)),t:m(C()?f:x)}),({e:t,t:r},i)=>{e(n,t,i?.e),r!==i?.t&&s(n,`innerHTML`,r)}),n}}))}),_(c,{get class(){return b(u.tooltip)},side:`left`,sideOffset:6,get children(){return n(()=>!!C())()?o(`code.copied`):o(`code.copy`)}})]}})}var E=b({"x-default-marker":`x-default-marker`,$$css:!0},S.frame);function D(e=document){for(let t of e.querySelectorAll(`pre.astro-code`)){if(t.parentElement?.dataset.codeBlock!==void 0)continue;let e=document.createElement(`div`);e.className=E,e.dataset.codeBlock=``,t.replaceWith(e),e.append(t),r(()=>_(T,{code:()=>t.textContent??``}),e)}}export{C as n,D as t};