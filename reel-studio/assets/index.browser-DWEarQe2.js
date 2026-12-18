import{S as e,_t as t,a as n,b as r,ht as i,k as a,lt as o,m as s,mt as c,p as l,s as u,t as d,x as f}from"./rolldown-binding.wasi-browser-DYktRrSj.js";var p=`1.5.0`;function ee(e){let t=``;for(;e--;)t+=` `;return t}function m(e){return e.replace(/^\t+/,e=>e.split(`	`).join(`  `))}var te=120,ne=10,h=`...`;function re(e,t,n){let r=e.split(`
`);if(t>r.length)return``;let i=Math.max(m(r[t-1].slice(0,n)).length+ne+3,te),a=Math.max(0,t-3),o=Math.min(t+2,r.length);for(r=r.slice(a,o);!/\S/.test(r[r.length-1]);)r.pop(),--o;let s=String(o).length;return r.map((e,r)=>{let o=a+r+1===t,c=String(r+a+1);for(;c.length<s;)c=` ${c}`;let l=m(e);if(l.length>i&&(l=`${l.slice(0,i-3)}${h}`),o){let t=ee(s+2+m(e.slice(0,n)).length)+`^`;return`${c}: ${l}\n${t}`}return`${c}: ${l}`}).join(`
`)}function ie(e,t){return e.start<=t&&t<e.end}function ae(e,t={}){let{offsetLine:n=0,offsetColumn:r=0}=t,i=0,a=e.split(`
`).map((e,t)=>{let n=i+e.length+1,r={start:i,end:n,line:t};return i=n,r}),o=0;function s(t,i){if(typeof t==`string`&&(t=e.indexOf(t,i??0)),t===-1)return;let s=a[o],c=t>=s.end?1:-1;for(;s;){if(ie(s,t))return{line:n+s.line,column:r+t-s.start,character:t};o+=c,s=a[o]}}return s}function oe(e,t,n){return ae(e,n)(t,n&&n.startIndex)}var se=`INVALID_LOG_POSITION`,ce=`PLUGIN_ERROR`,le=`INPUT_HOOK_IN_OUTPUT_PLUGIN`,g=`CYCLE_LOADING`,ue=`MISSING_CODE_SPLITTING_GROUP_DEBUG_NAME`,de=`MODULE_SIDE_EFFECTS_WRITE_AFTER_BUILD_END`,fe=`PARSE_ERROR`,pe=`NO_FS_IN_BROWSER`,_=`BUILTIN_PLUGIN_VERSION_MISMATCH`,me=`PERSISTENT_CACHE_UNSAVABLE_META`,he=`VALIDATION_ERROR`;function ge(e,t,n){return{code:fe,id:t,message:e,pos:n}}function _e(e){return{code:he,message:e}}function ve(e){return{code:se,message:`Plugin "${e}" tried to add a file position to a log or warning. This is only supported in the "transform" hook at the moment and will be ignored.`}}function ye(e,t){return{code:le,message:`The "${t}" hook used by the output plugin ${e} is a build time hook and will not be run for that plugin. Either this plugin cannot be used as an output plugin, or it should have an option to configure it as an output plugin.`}}function v(e,t){return{code:_,message:`Built-in plugin "${e}" was created by rolldown ${t}, but this build runs on rolldown ${p}. A built-in plugin only works with the rolldown version that created it. Make sure only one version of rolldown is installed.`}}function be(e,t){return{code:g,message:`Found the module "${t}" cycle loading at ${e} plugin, it maybe blocking fetching modules.`}}function xe(e){return{code:ue,message:`\`${e}.name\` is a function. Set \`${e}.debugName\` so the bundler timing report can identify this group.`}}function Se(e){return{code:de,id:e,message:`A write to \`moduleSideEffects\` of "${e}" after the \`buildEnd\` hook was ignored, because tree shaking has already used the value. Rolldown warns only about the first such write in a build.`}}function Ce(e,t,n){return{code:me,plugin:e,hook:t,id:n,message:`The "${t}" hook of the plugin "${e}" returned a \`meta\` value that the persistent cache cannot save. The first module with this problem is "${n}". Rolldown saves no result for such a module, so its hooks run again in every build. The cache saves \`meta\` as JSON. Use only strings, finite numbers, booleans, \`null\`, arrays and plain objects. For example, use an array in place of a \`Set\`.`}}function we(e){return{code:pe,message:`Cannot access the file system (via "${e}") when using the browser build of Rolldown.`}}function y(e,t,{hook:n,id:r}={}){try{let i=e.code;e.pluginCode||i==null||typeof i==`string`&&i.startsWith(`PLUGIN_`)||(e.pluginCode=i),e.code=ce,e.plugin=t,n&&(e.hook=n),r&&(e.id=r)}catch{}finally{return e}}function b(e){throw e instanceof Error||(e=Object.assign(Error(e.message),e),Object.defineProperty(e,"name",{value:`RolldownError`,writable:!0})),e}function Te(e,t,n,r){if(typeof t==`object`){let{line:n,column:i}=t;e.loc={column:i,file:r,line:n}}else{e.pos=t;let i=oe(n,t,{offsetLine:1});if(!i)return;let{line:a,column:o}=i;e.loc={column:o,file:r,line:a}}if(e.frame===void 0){let{line:t,column:r}=e.loc;e.frame=re(n,t,r)}}var Ee=class{name;_options;enforce;constructor(e,t){this.name=e,this._options=t}},De=Symbol.for(`rolldown.BuiltinPlugin`);Object.defineProperty(Ee.prototype,De,{value:p});function Oe(e){return e?.[De]}function ke(e){return Oe(e)===p}function Ae(e){return{__name:e.name,options:e._options}}function je(e,t){let{isOutputOptionsForLegacyChunks:n,...r}=e._options;return{__name:e.name,options:{...r,isLegacy:n?e=>n(t.getOutputOptions(e)):void 0}}}function x(...e){return e[1]}function Me(e){if(e)return Object.entries(e).map(([e,t])=>Array.isArray(t)?t[1]===`*`?{tagNamespace:!0,alias:e,from:t[0]}:{tagNamed:!0,alias:e,from:t[0],imported:t[1]}:{tagNamed:!0,imported:`default`,alias:e,from:t})}function Ne(e){if(e)return Pe(e)?e:[e]}function Pe(e){return Array.isArray(e)}var S=Fe();function Fe(){return{log:e=>console.log(Ie(e,void 0)),success:e=>console.log(`${C(`green`,`✔`,void 0)} ${Ie(e,void 0)}`),warn:e=>console.warn(`\n${C([`bgYellow`,`black`],` WARN `,void 0)} ${Ie(e,void 0)}\n`),error:e=>console.error(`\n${C([`bgRed`,`black`],` ERROR `,void 0)} ${Ie(e,void 0)}\n`)}}function C(e,t,n){return x(e,t,{stream:n})}function Ie(e,t){return(Le(e)?ze(e,t):Re(e)).replace(/`([^`\n]+)`/g,(e,n)=>{let r=C(`cyan`,n,t);return r===n?e:r})}function Le(e){return typeof e?.stack==`string`}function Re(e){return typeof e==`string`?e:String(e)}function ze(e,t){let n=[],r=new Set,i=e;for(;i&&!r.has(i);){r.add(i);let{message:e,cause:a}=i,o=n.length,s=o>0?`${`  `.repeat(o)}[cause]: `:``,c=`  `.repeat(o+1),l=`${s}${Re(e??i)}\n`;for(let e of Be(i))l+=`\n${c}  ${Ve(e.trim(),t)}`;n.push(l),i=a}return n.join(`

`)}function Be(e){let{stack:t}=e;if(typeof t!=`string`)return[];let n=Error.prototype.toString.call(e);return t===n?[]:(t.startsWith(`${n}\n`)?t.slice(n.length+1):t).split(`
`)}function Ve(e,t){return e.replace(/^at +/,e=>C(`gray`,e,t)).replace(/\((.+)\)/,(e,n)=>`(${C(`cyan`,n,t)})`)}var He=()=>{var e=(()=>{var e=Object.defineProperty,t=Object.getOwnPropertyDescriptor,n=Object.getOwnPropertyNames,r=Object.prototype.hasOwnProperty,i=(t,n)=>{for(var r in n)e(t,r,{get:n[r],enumerable:!0})},a=(i,a,o,s)=>{if(a&&typeof a==`object`||typeof a==`function`)for(let c of n(a))!r.call(i,c)&&c!==o&&e(i,c,{get:()=>a[c],enumerable:!(s=t(a,c))||s.enumerable});return i},o=t=>a(e({},`__esModule`,{value:!0}),t),s={};i(s,{default:()=>Ke});var c=e=>Array.isArray(e),l=e=>typeof e==`function`,u=e=>e.length===0,d=e=>typeof e==`number`,f=e=>typeof e==`object`&&!!e,p=e=>e instanceof RegExp,ee=e=>typeof e==`string`,m=e=>e===void 0,te=e=>{let t=new Map;return n=>{let r=t.get(n);if(r)return r;let i=e(n);return t.set(n,i),i}},ne=(e,t,n={})=>{let r={cache:{},input:e,index:0,indexMax:0,options:n,output:[]};if(_(t)(r)&&r.index===e.length)return r.output;throw Error(`Failed to parse at index ${r.indexMax}`)},h=(e,t)=>c(e)?re(e,t):ee(e)?ae(e,t):ie(e,t),re=(e,t)=>{let n={};for(let t of e){if(t.length!==1)throw Error(`Invalid character: "${t}"`);let e=t.charCodeAt(0);n[e]=!0}return e=>{let r=e.index,i=e.input;for(;e.index<i.length&&i.charCodeAt(e.index)in n;)e.index+=1;let a=e.index;if(a>r){if(!m(t)&&!e.options.silent){let n=e.input.slice(r,a),o=l(t)?t(n,i,String(r)):t;m(o)||e.output.push(o)}e.indexMax=Math.max(e.indexMax,e.index)}return!0}},ie=(e,t)=>{let n=e.source,r=e.flags.replace(/y|$/,`y`),i=new RegExp(n,r);return fe(e=>{i.lastIndex=e.index;let n=i.exec(e.input);if(n){if(!m(t)&&!e.options.silent){let r=l(t)?t(...n,e.input,String(e.index)):t;m(r)||e.output.push(r)}return e.index+=n[0].length,e.indexMax=Math.max(e.indexMax,e.index),!0}return!1})},ae=(e,t)=>n=>{if(n.input.startsWith(e,n.index)){if(!m(t)&&!n.options.silent){let r=l(t)?t(e,n.input,String(n.index)):t;m(r)||n.output.push(r)}return n.index+=e.length,n.indexMax=Math.max(n.indexMax,n.index),!0}return!1},oe=(e,t,n,r)=>{let i=_(e);return fe(de(ue(e=>{let r=0;for(;r<n;){let t=e.index;if(!i(e)||(r+=1,e.index===t))break}return r>=t})))},se=(e,t)=>oe(e,0,1),ce=(e,t)=>oe(e,0,1/0),le=(e,t)=>{let n=e.map(_);return fe(de(ue(e=>{for(let t=0,r=n.length;t<r;t++)if(!n[t](e))return!1;return!0})))},g=(e,t)=>{let n=e.map(_);return fe(de(e=>{for(let t=0,r=n.length;t<r;t++)if(n[t](e))return!0;return!1}))},ue=(e,t=!1)=>{let n=_(e);return e=>{let r=e.index,i=e.output.length,a=n(e);return(!a||t)&&(e.index=r,e.output.length!==i&&(e.output.length=i)),a}},de=(e,t)=>_(e),fe=(()=>{let e=0;return t=>{let n=_(t),r=e+=1;return e=>{var t;if(e.options.memoization===!1)return n(e);let i=e.index,a=(t=e.cache)[r]||(t[r]=new Map),o=a.get(i);if(o===!1)return!1;if(d(o))return e.index=o,!0;if(o)return e.index=o.index,o.output?.length&&e.output.push(...o.output),!0;{let t=e.output.length;if(n(e)){let n=e.index,r=e.output.length;if(r>t){let o=e.output.slice(t,r);a.set(i,{index:n,output:o})}else a.set(i,n);return!0}return a.set(i,!1),!1}}}})(),pe=e=>{let t;return n=>(t||=_(e()),t(n))},_=te(e=>{if(l(e))return u(e)?pe(e):e;if(ee(e)||p(e))return h(e);if(c(e))return le(e);if(f(e))return g(Object.values(e));throw Error(`Invalid rule`)}),me=`abcdefghijklmnopqrstuvwxyz`,he=e=>{let t=``;for(;e>0;)t=me[(e-1)%26]+t,e=Math.floor((e-1)/26);return t},ge=e=>{let t=0;for(let n=0,r=e.length;n<r;n++)t=t*26+me.indexOf(e[n])+1;return t},_e=(e,t)=>{if(t<e)return _e(t,e);let n=[];for(;e<=t;)n.push(e++);return n},ve=(e,t,n)=>_e(e,t).map(e=>String(e).padStart(n,`0`)),ye=(e,t)=>_e(ge(e),ge(t)).map(he),v=e=>e,be=e=>xe(t=>ne(t,e,{memoization:!1}).join(``)),xe=e=>{let t={};return n=>t[n]??(t[n]=e(n))},Se=h(/^\*\*\/\*$/,`.*`),Ce=h(/^\*\*\/(\*)?([ a-zA-Z0-9._-]+)$/,(e,t,n)=>`.*${t?``:`(?:^|/)`}${n.replaceAll(`.`,`\\.`)}`),we=h(/^\*\*\/(\*)?([ a-zA-Z0-9._-]*)\{([ a-zA-Z0-9._-]+(?:,[ a-zA-Z0-9._-]+)*)\}$/,(e,t,n,r)=>`.*${t?``:`(?:^|/)`}${n.replaceAll(`.`,`\\.`)}(?:${r.replaceAll(`,`,`|`).replaceAll(`.`,`\\.`)})`),y=h(/\\./,v),b=h(/[$.*+?^(){}[\]\|]/,e=>`\\${e}`),Te=h(/./,v),Ee=g([h(/^(?:!!)*!(.*)$/,(e,t)=>`(?!^${He(t)}$).*?`),h(/^(!!)+/,``)]),De=g([h(/\/(\*\*\/)+/,`(?:/.+/|/)`),h(/^(\*\*\/)+/,`(?:^|.*/)`),h(/\/(\*\*)$/,`(?:/.*|$)`),h(/\*\*/,`.*`)]),Oe=g([h(/\*\/(?!\*\*\/)/,`[^/]*/`),h(/\*/,`[^/]*`)]),ke=h(`?`,`[^/]`),Ae=h(`[`,v),je=h(`]`,v),x=h(/[!^]/,`^/`),Me=h(/[a-z]-[a-z]|[0-9]-[0-9]/i,v),Ne=g([y,h(/[$.*+?^(){}[\|]/,e=>`\\${e}`),Me,h(/[^\]]/,v)]),Pe=le([Ae,se(x),ce(Ne),je]),S=h(`{`,`(?:`),Fe=h(`}`,`)`),C=le([S,g([h(/(\d+)\.\.(\d+)/,(e,t,n)=>ve(+t,+n,Math.min(t.length,n.length)).join(`|`)),h(/([a-z]+)\.\.([a-z]+)/,(e,t,n)=>ye(t,n).join(`|`)),h(/([A-Z]+)\.\.([A-Z]+)/,(e,t,n)=>ye(t.toLowerCase(),n.toLowerCase()).join(`|`).toUpperCase())]),Fe]),Ie=h(`{`,`(?:`),Le=h(`}`,`)`),Re=h(`,`,`|`),ze=h(/[$.*+?^(){[\]\|]/,e=>`\\${e}`),Be=h(/[^}]/,v),Ve=le([Ie,ce(g([De,Oe,ke,Pe,C,pe(()=>Ve),y,ze,Re,Be])),Le]),He=be(ce(g([Se,Ce,we,Ee,De,Oe,ke,Pe,C,Ve,y,b,Te]))),Ue=h(/\\./,v),We=h(/./,v),Ge=be(ce(g([Ue,h(/\*\*\*+/,`*`),h(/([^/{[(!])\*\*/,(e,t)=>`${t}*`),h(/(^|.)\*\*(?=[^*/)\]}])/,(e,t)=>`${t}*`),We]))),w=(e,t)=>{let n=Array.isArray(e)?e:[e];if(!n.length)return!1;let r=n.map(w.compile),i=n.every(e=>/(\/(?:\*\*)?|\[\/\])$/.test(e)),a=t.replace(/[\\\/]+/g,`/`).replace(/\/$/,i?`/`:``);return r.some(e=>e.test(a))};w.compile=e=>RegExp(`^${He(Ge(e))}$`,`s`);var Ke=w;return o(s)})();return e.default||e},Ue,We=(e,t)=>(Ue||(Ue=He(),He=null),Ue(e,t)),Ge=/^[A-Za-z]:\//;function w(e=``){return e&&e.replace(/\\/g,`/`).replace(Ge,e=>e.toUpperCase())}var Ke=/^[/\\]{2}/,qe=/^[/\\](?![/\\])|^[/\\]{2}(?!\.)|^[A-Za-z]:[/\\]/,Je=/^[A-Za-z]:$/,Ye=/^\/([A-Za-z]:)?$/,Xe=/.(\.[^./]+|\.)$/,Ze=/^[/\\]|^[a-zA-Z]:[/\\]/,Qe=function(e){if(e.length===0)return`.`;e=w(e);let t=e.match(Ke),n=rt(e),r=e[e.length-1]===`/`;return e=nt(e,!n),e.length===0?n?`/`:r?`./`:`.`:(r&&(e+=`/`),Je.test(e)&&(e+=`/`),t?n?`//${e}`:`//./${e}`:n&&!rt(e)?`/${e}`:e)},$e=function(...e){let t=``;for(let n of e)if(n){if(t.length>0){let e=t[t.length-1]===`/`,r=n[0]===`/`;t+=e&&r?n.slice(1):e||r?n:`/${n}`}else t+=n}return Qe(t)};function et(){return typeof process<`u`&&typeof process.cwd==`function`?process.cwd().replace(/\\/g,`/`):`/`}var tt=function(...e){e=e.map(e=>w(e));let t=``,n=!1;for(let r=e.length-1;r>=-1&&!n;r--){let i=r>=0?e[r]:et();i&&i.length!==0&&(t=`${i}/${t}`,n=rt(i))}return t=nt(t,!n),n&&!rt(t)?`/${t}`:t.length>0?t:`.`};function nt(e,t){let n=``,r=0,i=-1,a=0,o=null;for(let s=0;s<=e.length;++s){if(s<e.length)o=e[s];else if(o===`/`)break;else o=`/`;if(o===`/`){if(i!==s-1&&a!==1){if(a===2){if(n.length<2||r!==2||n[n.length-1]!==`.`||n[n.length-2]!==`.`){if(n.length>2){let e=n.lastIndexOf(`/`);e===-1?(n=``,r=0):(n=n.slice(0,e),r=n.length-1-n.lastIndexOf(`/`)),i=s,a=0;continue}if(n.length>0){n=``,r=0,i=s,a=0;continue}}t&&(n+=n.length>0?`/..`:`..`,r=2)}else n.length>0?n+=`/${e.slice(i+1,s)}`:n=e.slice(i+1,s),r=s-i-1}i=s,a=0}else o===`.`&&a!==-1?++a:a=-1}return n}var rt=function(e){return qe.test(e)},it=function(e){return w(e)},at=function(e){if(e===`..`)return``;let t=Xe.exec(w(e));return t&&t[1]||``},ot=function(e,t){let n=tt(e).replace(Ye,`$1`).split(`/`),r=tt(t).replace(Ye,`$1`).split(`/`);if(r[0][1]===`:`&&n[0][1]===`:`&&n[0]!==r[0])return r.join(`/`);let i=[...n];for(let e of i){if(r[0]!==e)break;n.shift(),r.shift()}return[...n.map(()=>`..`),...r].join(`/`)},st=function(e){let t=w(e).replace(/\/$/,``).split(`/`).slice(0,-1);return t.length===1&&Je.test(t[0])&&(t[0]+=`/`),t.join(`/`)||(rt(e)?`/`:`.`)},ct=function(e){let t=e.ext?e.ext.startsWith(`.`)?e.ext:`.${e.ext}`:``,n=[e.root,e.dir,e.base??(e.name??``)+t].filter(Boolean);return w(e.root?tt(...n):n.join(`/`))},lt=function(e,t){let n=w(e).split(`/`),r=``;for(let e=n.length-1;e>=0;e--){let t=n[e];if(t){r=t;break}}return t&&r.endsWith(t)?r.slice(0,-t.length):r},ut={__proto__:null,basename:lt,dirname:st,extname:at,format:ct,isAbsolute:rt,join:$e,matchesGlob:(e,t)=>We(t,Qe(e)),normalize:Qe,normalizeString:nt,parse:function(e){let t=Ze.exec(e)?.[0]?.replace(/\\/g,`/`)||``,n=lt(e),r=at(n);return{root:t,dir:st(e),base:n,ext:r,name:n.slice(0,n.length-r.length)}},relative:ot,resolve:tt,sep:`/`,toNamespacedPath:it},dt=globalThis.process?.platform===`win32`?`;`:`:`,ft={posix:void 0,win32:void 0},pt=(e=dt)=>new Proxy(ut,{get(t,n){return n===`delimiter`?e:n===`posix`?mt:n===`win32`?ht:ft[n]||ut[n]}}),mt=pt(`:`),ht=pt(`;`);function gt(e){if(e!=null)return typeof e==`string`?e:{file:e.file??void 0,mappings:e.mappings,sourceRoot:`sourceRoot`in e?e.sourceRoot??void 0:void 0,sources:e.sources?.map(e=>e??void 0),sourcesContent:e.sourcesContent?.map(e=>e??void 0),names:e.names,ignoreList:e.ignoreList,x_google_ignoreList:`x_google_ignoreList`in e?e.x_google_ignoreList:void 0,debugId:`debugId`in e?e.debugId:void 0}}var _t=12,vt=`phase=source`;function yt(e){return e.includes(`?`)?`&`:`?`}function bt(e,t,n){let r=n===`source`?`${e}${yt(e)}${vt}`:e;if(!t)return r;let i=Object.entries(t).filter(([e])=>e!==`__proto__`);if(i.length===0)return r;let a=Object.fromEntries(i.sort(([e],[t])=>e<t?-1:+(e>t)));return`${r}${yt(r)}attributes=${encodeURIComponent(JSON.stringify(a))}`}function xt(e){if(!e.endsWith(vt))return;let t=e.slice(0,-12),n=t.slice(0,-1);return t.length>0&&t[t.length-1]===yt(n)?n:void 0}function St(e){let{withoutAttributes:t,attributes:n}=Ct(e),r=xt(t);return r===void 0?{rawId:t,attributes:n,phase:`evaluation`}:{rawId:r,attributes:n,phase:`source`}}function Ct(e){let t=Math.max(e.lastIndexOf(`?attributes=`),e.lastIndexOf(`&attributes=`));if(t!==-1)try{let n=e.slice(0,t),r=JSON.parse(decodeURIComponent(e.slice(t+_t)));if(typeof r==`object`&&r&&Object.values(r).every(e=>typeof e==`string`)&&bt(n,r)===e)return{withoutAttributes:n,attributes:r}}catch{}return{withoutAttributes:e,attributes:{}}}function wt(e){return typeof e==`object`?{rawId:e.rawId,attributes:e.attributes??{},phase:e.phase??`evaluation`}:St(e)}function Tt(e){let{module:t,comments:n,errors:r}=e,i=e.program,a;return{get program(){return a||(a=Et(i),i=null),a},module:t,comments:n,errors:r}}function Et(e){let{node:t,fixes:n}=JSON.parse(e);for(let e of n)Dt(t,e);return t}function Dt(e,t){let n=e;for(let e of t)n=n[e];if(n.bigint)n.value=BigInt(n.bigint);else try{n.value=RegExp(n.regex.pattern,n.regex.flags)}catch{}}function Ot(e,t,n){return Tt(o(e,t,n))}function kt(e){if(typeof e==`object`&&e&&`isBindingErrors`in e&&e.isBindingErrors)throw jt(e.errors);return e}function At(e){return e.type===`JsError`?e.field0:Object.assign(Error(),{code:e.field0.kind,kind:e.field0.kind,message:e.field0.message,id:e.field0.id,plugin:e.field0.plugin,frame:e.field0.frame,exporter:e.field0.exporter,loc:e.field0.loc,pos:e.field0.pos,stack:void 0})}function jt(e){let t=e.map(At),n=`Build failed with ${t.length} error${t.length<2?``:`s`}:\n`;for(let e=0;e<t.length;e++){if(n+=`
`,e>=5){n+=`...`;break}n+=Mt(t[e])}let r=Error(n);return Object.defineProperty(r,"errors",{configurable:!0,enumerable:!0,get:()=>t,set:e=>{Object.defineProperty(r,"errors",{configurable:!0,enumerable:!0,value:e})}}),r}function Mt(e){if(e==null)return`Error: ${String(e)}`;if(Object.hasOwn(e,`kind`))return e.message;let t=``;e.plugin&&(t+=`[plugin ${e.plugin}]`);let n=e.id??e.loc?.file;n&&(t+=` `+n,e.loc&&(t+=`:${e.loc.line}:${e.loc.column}`)),t&&(t+=`
`);let r=`${e.name??`Error`}: ${e.message}`;return t+=r,e.url&&(t=Nt(t,e.url)),e.frame&&(t=Nt(t,e.frame)),e.stack&&(t=Nt(t,e.stack.replace(r,``))),e.cause&&(t=Nt(t,`Caused by:`),t=Nt(t,Mt(e.cause).split(`
`).map(e=>`  `+e).join(`
`))),t}function Nt(e,t){return e.replace(/\n+$/,``)+`
`+t.replace(/^\n+/,``)}function Pt(e){return Array.isArray(e)?e:[e]}function T(e){return e&&(typeof e==`object`||typeof e==`function`)&&typeof e.then==`function`}function Ft(e){if(T(e))return Promise.resolve(e).then(zt)}function It(e){throw Error(e?`unimplemented: ${e}`:`unimplemented`)}function Lt(e){throw Error(e?`unreachable: ${e}`:`unreachable`)}function Rt(e){throw Error(`UNSUPPORTED: ${e}`)}function zt(...e){}var Bt=/^(?:\/|(?:[A-Za-z]:)?[/\\|])/;function Vt(e){return e[0]===`/`||e[0]===`.`&&(e[1]===`/`||e[1]===`.`)||Bt.test(e)}var Ht=`silent`,Ut=`warn`,Wt=`info`,Gt=`debug`,Kt={[Gt]:0,[Wt]:1,[Ut]:2,[Ht]:3},qt=e=>typeof e==`string`?{message:e}:typeof e==`function`?qt(e()):e;function Jt(e,t,n,r,i){return Kt[e]<Kt[i]?zt:(i,a)=>{a!=null&&n(Ut,ve(r)),i=qt(i),i.code&&!i.pluginCode&&(i.pluginCode=i.code),i.code=t,i.plugin=r,n(e,i)}}function Yt(e,t,n,r){let i=Kt[n],a=(n,o,s=new Set)=>{if(!(Kt[n]<i)){for(let t of _n(`onLog`,e)){if(s.has(t))continue;let{onLog:e}=t;if(e){let c=e=>Kt[e]<i?()=>{}:n=>a(e,qt(n),new Set(s).add(t));if((`handler`in e?e.handler:e).call({debug:c(`debug`),error:e=>b(qt(e)),info:c(`info`),meta:{rollupVersion:`4.23.0`,rolldownVersion:`1.5.0`,watchMode:r},warn:c(`warn`),pluginName:t.name||`unknown`},n,o)===!1)return}}t(n,o)}};return a}var Xt=(e,t,n=$t)=>{let{onwarn:r,onLog:i}=e,a=Zt(n,r);if(i){let e=Kt[t];return(t,n)=>i(t,Qt(n),(t,n)=>{if(t===`error`)return b(qt(n));Kt[t]>=e&&a(t,qt(n))})}return a},Zt=(e,t)=>t?(n,r)=>{n===`warn`?t(Qt(r),t=>e(Ut,qt(t))):e(n,r)}:e,Qt=e=>(Object.defineProperty(e,"toString",{value:()=>en(e),writable:!0}),e),$t=(e,t)=>{let n=en(t);switch(t.url&&(n+=`\n${t.url}`),e){case Ut:return console.warn(n);case Gt:return console.debug(n);default:return console.info(n)}},en=e=>{let t=``;return e.plugin&&(t+=`(${e.plugin} plugin) `),e.loc&&(t+=`${tn(e.loc.file)} (${e.loc.line}:${e.loc.column}) `),t+e.message};function tn(e){return mt.isAbsolute(e)?mt.relative(mt.resolve(),e):e}function nn(e){if(typeof e==`function`||typeof e==`string`)return{handler:e,options:{},meta:{}};if(typeof e==`object`&&e){let{handler:t,order:n,...r}=e,{cache:i,...a}=r;return{handler:t,options:a,meta:{order:n,cache:i}}}Lt(`Invalid hook type`)}var rn=[`options`,`buildStart`,`resolveId`,`load`,`transform`,`moduleParsed`,`buildEnd`,`onLog`,`resolveDynamicImport`,`closeBundle`,`closeWatcher`,`watchChange`],an=[`augmentChunkHash`,`outputOptions`,`renderChunk`,`renderStart`,`renderError`,`writeBundle`,`generateBundle`,`resolveFileUrl`],E=[...rn,...an,`footer`,`banner`,`intro`,`outro`];E[0],E[0],E[1],E[1],E[2],E[2],E[3],E[3],E[4],E[4],E[5],E[5],E[6],E[6],E[7],E[7],E[8],E[8],E[9],E[9],E[10],E[10],E[11],E[11],E[12],E[12],E[13],E[13],E[14],E[14],E[15],E[15],E[16],E[16],E[17],E[17],E[18],E[18],E[19],E[19],E[20],E[20],E[21],E[21],E[22],E[22],E[23],E[23];var on=[`hotUpdate`];async function sn(e){do e=(await Promise.all(e)).flat(1/0);while(e.some(e=>e?.then));return e}var cn=async e=>(await sn([e])).filter(Boolean);function ln(e,t){for(let n of e)for(let e of[...rn,...on])e in n&&(delete n[e],t(Ut,ye(n.name,e)));return e}function un(e,t){for(let[n,r]of e.entries()){if(ke(r))continue;let e=r,i=Oe(r);i!==void 0&&b(v(e.name,i)),e.name||=`${t}${n+1}`}return e}var dn=`at position `,fn=`at output position `;function pn(e,t,n,r){return{debug:Jt(Gt,`PLUGIN_LOG`,e,n,t),info:Jt(Wt,`PLUGIN_LOG`,e,n,t),warn:Jt(Ut,`PLUGIN_WARNING`,e,n,t),meta:{rollupVersion:`4.23.0`,rolldownVersion:p,watchMode:r}}}var mn=class{pluginName;hookName;info;warn;debug;meta;constructor(e,t,n){this.pluginName=e,this.hookName=n,this.debug=t.debug,this.info=t.info,this.warn=t.warn,this.meta=t.meta}error(e){return b(y(qt(e),this.pluginName,{hook:this.hookName}))}},hn=class{static async callOptionsHook(e,t=!1){let n=e.logLevel||`info`,r=_n(`options`,gn(await cn(e.plugins))),i=Yt(r,Xt(e,n),n,t);for(let a of r){let r=a.name||`unknown`,o=a.options;if(o){let{handler:a}=nn(o),s=await a.call(new mn(r,pn(i,n,r,t),`onLog`),e);s&&(e=s)}}return e}static callOutputOptionsHook(e,t,n,r,i){let a=_n(`outputOptions`,gn(e));for(let e of a){let a=e.name||`unknown`,o=e.outputOptions;if(o){let{handler:e}=nn(o),s=e.call(new mn(a,pn(n,r,a,i)),t);s&&(t=s)}}return t}};function gn(e){return e.filter(e=>{if(e&&!ke(e))return e})}function _n(e,t){let n=[],r=[],i=[];for(let a of t){let t=a[e];if(t){if(typeof t==`object`){if(t.order===`pre`){n.push(a);continue}if(t.order===`post`){i.push(a);continue}}r.push(a)}}return[...n,...r,...i]}var vn={lang:void 0,message:void 0,abortEarly:void 0,abortPipeEarly:void 0};function yn(e){return e?{lang:e?.lang??void 0,message:e?.message,abortEarly:e?.abortEarly??void 0,abortPipeEarly:e?.abortPipeEarly??void 0}:vn}function bn(e){let t=typeof e;return t===`string`?`"${e}"`:t===`number`||t===`bigint`||t===`boolean`?`${e}`:t===`object`||t===`function`?(e&&Object.getPrototypeOf(e)?.constructor?.name)??`null`:t}function D(e,t,n,r,i){let a=i&&`input`in i?i.input:n.value,o=i?.expected??e.expects??null,s=i?.received??bn(a),c={kind:e.kind,type:e.type,input:a,expected:o,received:s,message:`Invalid ${t}: ${o?`Expected ${o} but r`:`R`}eceived ${s}`,requirement:e.requirement,path:i?.path,issues:i?.issues,lang:r.lang,abortEarly:r.abortEarly,abortPipeEarly:r.abortPipeEarly},l=e.kind===`schema`,u=i?.message??e.message??(e.reference,c.lang,void 0)??(l?(c.lang,void 0):null)??r.message??(c.lang,void 0);u!==void 0&&(c.message=typeof u==`function`?u(c):u),l&&(n.typed=!1),n.issues?n.issues.push(c):n.issues=[c]}function xn(e,t){return e===t||Number.isNaN(e)&&Number.isNaN(t)}function Sn(e,t){return Object.prototype.hasOwnProperty.call(e,t)&&t!==`__proto__`&&t!==`prototype`&&t!==`constructor`}function Cn(e,t){let n=[...new Set(e)];return n.length>1?`(${n.join(` ${t} `)})`:n[0]??`never`}function O(e){return e[`~standard`]={version:1,vendor:`valibot`,validate:t=>e[`~run`]({value:t},yn())},e}var wn=class extends Error{constructor(e){super(e[0].message),this.name=`ValiError`,this.issues=e}};function k(e){return{kind:`transformation`,type:`args`,reference:k,async:!1,schema:e,"~run"(e,t){let n=e.value;return e.value=(...e)=>{let r=this.schema[`~run`]({value:e},t);if(r.issues)throw new wn(r.issues);return n(...r.value)},e}}}function Tn(){return{kind:`transformation`,type:`await`,reference:Tn,async:!0,async"~run"(e){return e.value=await e.value,e}}}function En(e,t){return{kind:`validation`,type:`check`,reference:En,async:!1,expects:null,requirement:e,message:t,"~run"(e,t){return e.typed&&!this.requirement(e.value)&&D(this,`input`,e,t),e}}}function A(e){return{kind:`metadata`,type:`description`,reference:A,description:e}}function j(e){return{kind:`transformation`,type:`returns`,reference:j,async:!1,schema:e,"~run"(e,t){let n=e.value;return e.value=(...e)=>{let r=this.schema[`~run`]({value:n(...e)},t);if(r.issues)throw new wn(r.issues);return r.value},e}}}function Dn(e){return{kind:`transformation`,type:`returns`,reference:Dn,async:!1,schema:e,"~run"(e,t){let n=e.value;return e.value=async(...e)=>{let r=await this.schema[`~run`]({value:await n(...e)},t);if(r.issues)throw new wn(r.issues);return r.value},e}}}var On={abortEarly:!0};function kn(e,t,n){return typeof e.fallback==`function`?e.fallback(t,n):e.fallback}function An(e,t,n){return typeof e.default==`function`?e.default(t,n):e.default}function jn(e,t){return!e[`~run`]({value:t},On).issues}function Mn(){return O({kind:`schema`,type:`any`,reference:Mn,expects:`any`,async:!1,"~run"(e){return e.typed=!0,e}})}function M(e,t){return O({kind:`schema`,type:`array`,reference:M,expects:`Array`,async:!1,item:e,message:t,"~run"(e,t){let n=e.value;if(Array.isArray(n)){e.typed=!0,e.value=[];for(let r=0;r<n.length;r++){let i=n[r],a=this.item[`~run`]({value:i},t);if(a.issues){let o={type:`array`,origin:`value`,input:n,key:r,value:i};for(let t of a.issues)t.path?t.path.unshift(o):t.path=[o],e.issues?.push(t);if(e.issues||=a.issues,t.abortEarly){e.typed=!1;break}}a.typed||(e.typed=!1),e.value.push(a.value)}}else D(this,`type`,e,t);return e}})}function N(e){return O({kind:`schema`,type:`boolean`,reference:N,expects:`boolean`,async:!1,message:e,"~run"(e,t){return typeof e.value==`boolean`?e.typed=!0:D(this,`type`,e,t),e}})}function Nn(e,t){return O({kind:`schema`,type:`custom`,reference:Nn,expects:`unknown`,async:!1,check:e,message:t,"~run"(e,t){return this.check(e.value)?e.typed=!0:D(this,`type`,e,t),e}})}function Pn(e){return O({kind:`schema`,type:`function`,reference:Pn,expects:`Function`,async:!1,message:e,"~run"(e,t){return typeof e.value==`function`?e.typed=!0:D(this,`type`,e,t),e}})}function Fn(e,t){return O({kind:`schema`,type:`instance`,reference:Fn,expects:e.name,async:!1,class:e,message:t,"~run"(e,t){return e.value instanceof this.class?e.typed=!0:D(this,`type`,e,t),e}})}function P(e,t){return O({kind:`schema`,type:`literal`,reference:P,expects:bn(e),async:!1,literal:e,message:t,"~run"(e,t){return xn(e.value,this.literal)?e.typed=!0:D(this,`type`,e,t),e}})}function In(e){return O({kind:`schema`,type:`never`,reference:In,expects:`never`,async:!1,message:e,"~run"(e,t){return D(this,`type`,e,t),e}})}function Ln(e,t){return O({kind:`schema`,type:`nullish`,reference:Ln,expects:`(${e.expects} | null | undefined)`,async:!1,wrapped:e,default:t,"~run"(e,t){return(e.value===null||e.value===void 0)&&(this.default!==void 0&&(e.value=An(this,e,t)),e.value===null||e.value===void 0)?(e.typed=!0,e):this.wrapped[`~run`](e,t)}})}function F(e){return O({kind:`schema`,type:`number`,reference:F,expects:`number`,async:!1,message:e,"~run"(e,t){return typeof e.value==`number`&&!isNaN(e.value)?e.typed=!0:D(this,`type`,e,t),e}})}function I(e,t){return O({kind:`schema`,type:`object`,reference:I,expects:`Object`,async:!1,entries:e,message:t,"~run"(e,t){let n=e.value;if(n&&typeof n==`object`){e.typed=!0,e.value={};for(let r in this.entries){let i=this.entries[r];if(r in n||(i.type===`exact_optional`||i.type===`optional`||i.type===`nullish`)&&i.default!==void 0){let a=r in n?n[r]:An(i),o=i[`~run`]({value:a},t);if(o.issues){let i={type:`object`,origin:`value`,input:n,key:r,value:a};for(let t of o.issues)t.path?t.path.unshift(i):t.path=[i],e.issues?.push(t);if(e.issues||=o.issues,t.abortEarly){e.typed=!1;break}}o.typed||(e.typed=!1),e.value[r]=o.value}else if(i.fallback!==void 0)e.value[r]=kn(i);else if(i.type!==`exact_optional`&&i.type!==`optional`&&i.type!==`nullish`&&(D(this,`key`,e,t,{input:void 0,expected:`"${r}"`,path:[{type:`object`,origin:`key`,input:n,key:r,value:n[r]}]}),t.abortEarly))break}}else D(this,`type`,e,t);return e}})}function L(e,t){return O({kind:`schema`,type:`optional`,reference:L,expects:`(${e.expects} | undefined)`,async:!1,wrapped:e,default:t,"~run"(e,t){return e.value===void 0&&(this.default!==void 0&&(e.value=An(this,e,t)),e.value===void 0)?(e.typed=!0,e):this.wrapped[`~run`](e,t)}})}function Rn(e){return O({kind:`schema`,type:`promise`,reference:Rn,expects:`Promise`,async:!1,message:e,"~run"(e,t){return e.value instanceof Promise?e.typed=!0:D(this,`type`,e,t),e}})}function R(e,t,n){return O({kind:`schema`,type:`record`,reference:R,expects:`Object`,async:!1,key:e,value:t,message:n,"~run"(e,t){let n=e.value;if(n&&typeof n==`object`){e.typed=!0,e.value={};for(let r in n)if(Sn(n,r)){let i=n[r],a=this.key[`~run`]({value:r},t);if(a.issues){let o={type:`object`,origin:`key`,input:n,key:r,value:i};for(let t of a.issues)t.path=[o],e.issues?.push(t);if(e.issues||=a.issues,t.abortEarly){e.typed=!1;break}}let o=this.value[`~run`]({value:i},t);if(o.issues){let a={type:`object`,origin:`value`,input:n,key:r,value:i};for(let t of o.issues)t.path?t.path.unshift(a):t.path=[a],e.issues?.push(t);if(e.issues||=o.issues,t.abortEarly){e.typed=!1;break}}a.typed&&o.typed||(e.typed=!1),a.typed&&(e.value[a.value]=o.value)}}else D(this,`type`,e,t);return e}})}function z(e,t){return O({kind:`schema`,type:`strict_object`,reference:z,expects:`Object`,async:!1,entries:e,message:t,"~run"(e,t){let n=e.value;if(n&&typeof n==`object`){e.typed=!0,e.value={};for(let r in this.entries){let i=this.entries[r];if(r in n||(i.type===`exact_optional`||i.type===`optional`||i.type===`nullish`)&&i.default!==void 0){let a=r in n?n[r]:An(i),o=i[`~run`]({value:a},t);if(o.issues){let i={type:`object`,origin:`value`,input:n,key:r,value:a};for(let t of o.issues)t.path?t.path.unshift(i):t.path=[i],e.issues?.push(t);if(e.issues||=o.issues,t.abortEarly){e.typed=!1;break}}o.typed||(e.typed=!1),e.value[r]=o.value}else if(i.fallback!==void 0)e.value[r]=kn(i);else if(i.type!==`exact_optional`&&i.type!==`optional`&&i.type!==`nullish`&&(D(this,`key`,e,t,{input:void 0,expected:`"${r}"`,path:[{type:`object`,origin:`key`,input:n,key:r,value:n[r]}]}),t.abortEarly))break}if(!e.issues||!t.abortEarly){for(let r in n)if(!Object.prototype.hasOwnProperty.call(this.entries,r)){D(this,`key`,e,t,{input:r,expected:`never`,path:[{type:`object`,origin:`key`,input:n,key:r,value:n[r]}]});break}}}else D(this,`type`,e,t);return e}})}function B(e){return O({kind:`schema`,type:`string`,reference:B,expects:`string`,async:!1,message:e,"~run"(e,t){return typeof e.value==`string`?e.typed=!0:D(this,`type`,e,t),e}})}function V(e,t){return O({kind:`schema`,type:`tuple`,reference:V,expects:`Array`,async:!1,items:e,message:t,"~run"(e,t){let n=e.value;if(Array.isArray(n)){e.typed=!0,e.value=[];for(let r=0;r<this.items.length;r++){let i=n[r],a=this.items[r][`~run`]({value:i},t);if(a.issues){let o={type:`array`,origin:`value`,input:n,key:r,value:i};for(let t of a.issues)t.path?t.path.unshift(o):t.path=[o],e.issues?.push(t);if(e.issues||=a.issues,t.abortEarly){e.typed=!1;break}}a.typed||(e.typed=!1),e.value.push(a.value)}}else D(this,`type`,e,t);return e}})}function zn(e){return O({kind:`schema`,type:`undefined`,reference:zn,expects:`undefined`,async:!1,message:e,"~run"(e,t){return e.value===void 0?e.typed=!0:D(this,`type`,e,t),e}})}function Bn(e){let t;if(e)for(let n of e)if(t)for(let e of n.issues)t.push(e);else t=n.issues;return t}function H(e,t){return O({kind:`schema`,type:`union`,reference:H,expects:Cn(e.map(e=>e.expects),`|`),async:!1,options:e,message:t,"~run"(e,t){let n,r,i;for(let a of this.options){let o=a[`~run`]({value:e.value},t);if(o.typed){if(o.issues)r?r.push(o):r=[o];else{n=o;break}}else i?i.push(o):i=[o]}if(n)return n;if(r){if(r.length===1)return r[0];D(this,`type`,e,t,{issues:Bn(r)}),e.typed=!0}else if(i?.length===1)return i[0];else D(this,`type`,e,t,{issues:Bn(i)});return e}})}function Vn(e,t){return O({kind:`schema`,type:`union`,reference:Vn,expects:Cn(e.map(e=>e.expects),`|`),async:!0,options:e,message:t,async"~run"(e,t){let n,r,i;for(let a of this.options){let o=await a[`~run`]({value:e.value},t);if(o.typed){if(o.issues)r?r.push(o):r=[o];else{n=o;break}}else i?i.push(o):i=[o]}if(n)return n;if(r){if(r.length===1)return r[0];D(this,`type`,e,t,{issues:Bn(r)}),e.typed=!0}else if(i?.length===1)return i[0];else D(this,`type`,e,t,{issues:Bn(i)});return e}})}function Hn(e){return O({kind:`schema`,type:`void`,reference:Hn,expects:`void`,async:!1,message:e,"~run"(e,t){return e.value===void 0?e.typed=!0:D(this,`type`,e,t),e}})}function Un(e,t){let n={...e.entries};for(let e of t)delete n[e];return O({...e,entries:n})}function Wn(e,t){let n={};for(let r in e.entries)n[r]=!t||t.includes(r)?L(e.entries[r]):e.entries[r];return O({...e,entries:n})}function U(...e){return O({...e[0],pipe:e,"~run"(t,n){for(let r of e)if(r.kind!==`metadata`){if(t.issues&&(r.kind===`schema`||r.kind===`transformation`)){t.typed=!1;break}t.issues&&(n.abortEarly||n.abortPipeEarly)||(t=r[`~run`](t,n))}return t}})}function Gn(...e){return O({...e[0],pipe:e,async:!0,async"~run"(t,n){for(let r of e)if(r.kind!==`metadata`){if(t.issues&&(r.kind===`schema`||r.kind===`transformation`)){t.typed=!1;break}t.issues&&(n.abortEarly||n.abortPipeEarly)||(t=await r[`~run`](t,n))}return t}})}function Kn(e,t,n){let r=e[`~run`]({value:t},yn(n));return{typed:r.typed,success:!r.issues,output:r.value,issues:r.issues}}function W(){return Pn()}var qn=()=>z({circularDependency:U(L(N()),A(`Whether to emit warnings when detecting circular dependency`)),eval:U(L(N()),A("Whether to emit warnings when detecting uses of direct `eval`s")),missingGlobalName:U(L(N()),A("Whether to emit warnings when the `output.globals` option is missing when needed")),missingNameOptionForIifeExport:U(L(N()),A("Whether to emit warnings when the `output.name` option is missing when needed")),invalidAnnotation:U(L(N()),A("Whether to emit warnings when a `#__PURE__` / `@__PURE__` annotation has no effect due to its position")),mixedExports:U(L(N()),A(`Whether to emit warnings when the way to export values is ambiguous`)),unresolvedEntry:U(L(N()),A(`Whether to emit warnings when an entrypoint cannot be resolved`)),unresolvedImport:U(L(N()),A(`Whether to emit warnings when an import cannot be resolved`)),filenameConflict:U(L(N()),A(`Whether to emit warnings when files generated have the same name with different contents`)),moduleLevelDirective:U(L(N()),A("Whether to emit warnings for module-level directives other than `use strict`")),commonJsVariableInEsm:U(L(N()),A(`Whether to emit warnings when a CommonJS variable is used in an ES module`)),importIsUndefined:U(L(N()),A(`Whether to emit warnings when an imported variable is not exported`)),emptyImportMeta:U(L(N()),A("Whether to emit warnings when `import.meta` is not supported with the output format and is replaced with an empty object (`{}`)")),toleratedTransform:U(L(N()),A(`Whether to emit warnings when detecting tolerated transform`)),cannotCallNamespace:U(L(N()),A(`Whether to emit warnings when a namespace is called as a function`)),configurationFieldConflict:U(L(N()),A(`Whether to emit warnings when a config value is overridden by another config value with a higher priority`)),preferBuiltinFeature:U(L(N()),A(`Whether to emit warnings when a plugin that is covered by a built-in feature is used`)),couldNotCleanDirectory:U(L(N()),A(`Whether to emit warnings when Rolldown could not clean the output directory`)),bundlerTimings:U(L(N()),A(`Whether to emit warnings when plugins and option callbacks take significant time during the build process`)),pluginTimings:U(L(N()),A(`Deprecated alias for bundlerTimings. Rolldown uses bundlerTimings if both options have values.`)),duplicateShebang:U(L(N()),A(`Whether to emit warnings when both the code and postBanner contain shebang`)),unsupportedTsconfigOption:U(L(N()),A(`Whether to emit warnings when a tsconfig option or combination of options is not supported`)),ineffectiveDynamicImport:U(L(N()),A(`Whether to emit warnings when a module is dynamically imported but also statically imported, making the dynamic import ineffective for code splitting`)),largeBarrelModules:U(L(N()),A(`Whether to emit info logs when a barrel module has a very large number of re-exports (more than 5000)`)),sourcemapBroken:U(L(N()),A(`Whether to emit warnings when a plugin transforms code without generating a sourcemap`)),namespaceConflict:U(L(N()),A(`Whether to emit warnings when multiple star re-exports provide the same name from different modules`)),shimmedExport:U(L(N()),A(`Whether to emit warnings when a missing export is replaced with an undefined binding`)),deprecatedImportAssertion:U(L(N()),A("Whether to emit warnings when an import uses the legacy `assert` keyword instead of `with`")),invalidImportAttribute:U(L(N()),A("Whether to emit warnings when the options of a dynamic import are not statically analyzable while `experimental.importAttributes` is on")),droppedImportAttribute:U(L(N()),A(`Whether to emit warnings when the import attributes of an external module are dropped because the output format is not ESM`)),ineffectiveChunkOptimization:U(L(N()),A("Whether to emit warnings when `experimental.chunkOptimization.avoidRedundantChunkLoads` cannot fold modules into the chunks that already load them, because the chunk graph it plans on has an import cycle before any fold"))});function Jn(){let e=H([B(),Fn(RegExp)]),t=H([P(`debug`),P(`info`),P(`warn`)]),n=H([t,P(`silent`)]),r=H([t,P(`error`)]),i=Mn(),a=H([i,B()]),o=H([B(),M(B()),R(B(),B())]),s=U(W(),k(V([B(),L(B()),N()])),j(Ln(N()))),c=H([e,M(e),s]),l=R(B(),H([P(`asset`),P(`base64`),P(`binary`),P(`copy`),P(`css`),P(`dataurl`),P(`empty`),P(`js`),P(`json`),P(`jsx`),P(`text`),P(`ts`),P(`tsx`)])),u=I({assumptions:L(I({ignoreFunctionLength:L(N()),noDocumentAll:L(N()),objectRestNoSymbols:L(N()),pureGetters:L(N()),setPublicClassFields:L(N())})),typescript:L(I({jsxPragma:L(B()),jsxPragmaFrag:L(B()),onlyRemoveTypeImports:L(N()),allowNamespaces:L(N()),allowDeclareFields:L(N()),removeClassFieldsWithoutInitializer:L(N()),declaration:L(I({stripInternal:L(N()),sourcemap:L(N())})),rewriteImportExtensions:L(H([P(`rewrite`),P(`remove`),N()]))})),helpers:L(I({mode:L(H([P(`Runtime`),P(`External`)]))})),decorator:L(I({legacy:L(N()),emitDecoratorMetadata:L(N()),strictNullChecks:L(N())})),jsx:L(H([P(!1),P(`preserve`),P(`react`),P(`react-jsx`),z({runtime:U(L(H([P(`classic`),P(`automatic`)])),A(`Which runtime to use`)),development:U(L(N()),A(`Development specific information`)),throwIfNamespace:U(L(N()),A(`Toggles whether to throw an error when a tag name uses an XML namespace`)),pure:U(L(N()),A(`Mark JSX elements and top-level React method calls as pure for tree shaking.`)),importSource:U(L(B()),A(`Import the factory of element and fragment if mode is classic`)),pragma:U(L(B()),A(`Jsx element transformation`)),pragmaFrag:U(L(B()),A(`Jsx fragment transformation`)),refresh:U(L(H([N(),Mn()])),A(`Enable react fast refresh`))})])),target:U(L(H([B(),M(B())])),A(`The JavaScript target environment`)),define:U(L(R(B(),B())),A(`Define global variables (syntax: key:value,key2:value2)`)),inject:U(L(R(B(),H([B(),V([B(),B()])]))),A(`Inject import statements on demand`)),dropLabels:U(L(M(B())),A(`Remove labeled statements with these label names`)),plugins:U(L(I({styledComponents:L(Mn())})),A(`Third-party plugins to use`))}),d=z({chokidar:L(In(`The "watch.chokidar" option is deprecated, please use "watch.watcher" instead of it`)),exclude:L(H([e,M(e)])),include:L(H([e,M(e)])),watcher:L(z({usePolling:U(L(N()),A(`Use polling-based file watching instead of native OS events`)),pollInterval:U(L(F()),A(`Poll interval in milliseconds (only used when usePolling is true)`)),compareContentsForPolling:U(L(N()),A(`Compare file contents for poll-based watchers (only used when usePolling is true)`)),useDebounce:U(L(N()),A(`Use debounced event delivery at the filesystem level`)),debounceDelay:U(L(F()),A(`Debounce delay in milliseconds (only used when useDebounce is true)`)),debounceTickRate:U(L(F()),A(`Tick rate in milliseconds for debouncer (only used when useDebounce is true)`))})),skipWrite:U(L(N()),A(`Skip the bundle.write() step`)),buildDelay:U(L(F()),A(`Throttle watch rebuilds`)),clearScreen:U(L(N()),A(`Whether to clear the screen when a rebuild is triggered`)),onInvalidate:U(L(W()),A(`An optional function that will be called immediately every time a module changes that is part of the build.`))}),f=qn(),p=z({compress:L(H([N(),z({target:L(H([B(),M(B())])),dropConsole:L(N()),dropDebugger:L(N()),keepNames:L(z({function:N(),class:N()})),unused:L(H([N(),P(`keep_assign`)])),joinVars:L(N()),sequences:L(N()),dropLabels:L(M(B())),maxIterations:L(F()),treeshake:L(z({annotations:L(N()),manualPureFunctions:L(M(B())),propertyReadSideEffects:L(H([N(),P(`always`)])),propertyWriteSideEffects:L(N()),unknownGlobalSideEffects:L(N()),invalidImportSideEffects:L(N())}))})])),mangle:L(H([N(),z({toplevel:L(N()),keepNames:L(H([N(),z({function:N(),class:N()})])),reserved:L(M(B())),debug:L(N())})])),mangleProps:L(z({include:Fn(RegExp),exclude:L(Fn(RegExp)),reserved:L(M(B())),quoted:L(N()),debug:L(N()),cache:L(R(B(),H([B(),P(!1)])))})),codegen:L(H([N(),z({removeWhitespace:L(N()),asciiOnly:L(N()),legalComments:L(H([P(`none`),P(`inline`),P(`eof`),P(`external`),z({linked:B()})]))})]))}),ee=z({alias:L(R(B(),H([P(!1),B(),M(B())]))),aliasFields:L(M(M(B()))),conditionNames:L(M(B())),extensionAlias:L(R(B(),M(B()))),exportsFields:L(M(M(B()))),extensions:L(M(B())),mainFields:L(M(B())),mainFiles:L(M(B())),modules:L(M(B())),symlinks:L(N()),tsconfigFilename:L(B())}),m=z({moduleSideEffects:L(Mn()),annotations:L(N()),manualPureFunctions:L(Nn(e=>jn(M(B()),e),`string array`)),unknownGlobalSideEffects:L(N()),invalidImportSideEffects:L(N()),commonjs:L(N()),propertyReadSideEffects:L(H([P(!1),P(`always`)])),propertyWriteSideEffects:L(H([P(!1),P(`always`)]))}),te=z({inlineConst:U(L(H([N(),z({mode:L(H([P(`all`),P(`smart`)])),pass:L(F())})])),A(`Enable crossmodule constant inlining`)),pifeForModuleWrappers:U(L(N()),A(`Use PIFE pattern for module wrappers`))}),ne=U(W(),k(V([r,a]))),h=U(W(),k(V([t,i,ne]))),re=U(W(),k(V([i,U(W(),k(V([H([a,U(W(),j(a))])])))]))),ie=H([N(),z({port:L(F()),host:L(B()),implement:L(B()),skipCommonRuntimeInjection:L(N()),lazy:L(N()),hotUpdate:L(N())})]),ae=H([P(!1),z({dir:B(),maxAge:L(F()),cacheKey:L(B()),buildDependencies:L(M(B())),assumeUnchanged:L(M(e)),assumeCacheableHooks:L(z({resolveId:L(N()),load:L(N()),transform:L(N())}))})]),oe=z({input:L(o),plugins:L(Nn(()=>!0)),external:L(c),makeAbsoluteExternalsRelative:L(H([N(),P(`ifRelativeSource`)])),resolve:L(ee),cwd:U(L(B()),A(`Current working directory`)),platform:U(L(H([P(`browser`),P(`neutral`),P(`node`)])),A(`Platform for which the code should be generated (node, ${x(`underline`,`browser`)}, neutral)`)),shimMissingExports:U(L(N()),A(`Create shim variables for missing exports`)),treeshake:L(H([N(),m])),optimization:L(te),logLevel:U(L(n),A(`Log level (${x(`dim`,`silent`)}, ${x([`underline`,`gray`],`info`)}, debug, ${x(`yellow`,`warn`)})`)),onLog:L(h),onwarn:L(re),moduleTypes:U(L(l),A(`Module types for customized extensions`)),experimental:L(z({viteMode:L(N()),resolveNewUrlToAsset:L(N()),devMode:L(ie),chunkModulesOrder:L(H([P(`module-id`),P(`exec-order`)])),attachDebugInfo:L(H([P(`none`),P(`simple`),P(`full`)])),chunkImportMap:L(H([N(),I({baseUrl:L(B()),fileName:L(B()),include:L(H([e,M(e)]))})])),onDemandWrapping:L(N()),incrementalBuild:L(N()),chunkOptimization:L(H([N(),z({mergeCommonChunks:L(N()),avoidRedundantChunkLoads:L(N())})])),lazyBarrel:L(N()),importAttributes:L(N()),importDefer:L(N()),cache:L(ae),wasmSourcePhase:L(H([P(`preserve`),P(`default-import`),P(`fetch`),P(`fs`)]))})),transform:L(u),watch:L(H([d,P(!1)])),checks:L(f),devtools:U(L(I({sessionId:U(L(U(B(),En(e=>e!==``&&e!==`.`&&e!==`..`&&!/[/\\\0]/.test(e),`Expected one path segment: not empty, not "." or "..", and without "/", "\\" or NUL`),En(e=>e.toLowerCase().toUpperCase()!==`UNKNOWN-SESSION`,`"unknown-session" is reserved for devtools events without a session context`))),A(`Name of the 'full' mode log folder, node_modules/.rolldown/<sessionId>/.`)),mode:U(L(H([P(`full`),P(`report`)])),A(`'full' (default): write JSON-lines devtools logs. 'report': write a small build report to node_modules/.rolldown/report/ instead.`))})),A(`Enable debug mode. Emit debug information to disk. This might slow down the build process significantly.`)),preserveEntrySignatures:U(L(H([P(`strict`),P(`allow-extension`),P(`exports-only`),P(!1)]))),context:U(L(B()),A("The value of `this` at the top level of each module.")),tsconfig:U(L(H([N(),B()])),A(`Path to the tsconfig.json file.`))}),se=z({input:U(L(M(B())),A(`Entry file`)),external:U(L(M(B())),A("Comma-separated list of module ids to exclude from the bundle `<module-id>,...`")),treeshake:U(L(N()),A(`enable treeshaking`)),makeAbsoluteExternalsRelative:U(L(N()),A(`normalization of external imports`)),preserveEntrySignatures:U(L(P(!1)),A(`Avoid facade chunks for entry points`)),context:U(L(B()),A("The entity top-level `this` represents."))}),ce=Un(z({...oe.entries,...se.entries}),[`plugins`,`onwarn`,`onLog`,`resolve`,`experimental`,`watch`]),le=H([P(`es`),P(`cjs`),P(`esm`),P(`module`),P(`commonjs`),P(`iife`),P(`umd`)]),g=U(W(),k(V([Nn(()=>!0)])),Dn(Vn([B(),Gn(Rn(),Tn(),B())]))),ue=U(W(),k(V([Nn(()=>!0)])),j(B())),de=H([B(),ue]),fe=U(W(),k(V([Nn(()=>!0)])),j(B())),pe=H([B(),fe]),_=U(W(),k(V([B()])),j(B())),me=H([N(),_]),he=U(W(),k(V([B()])),j(B())),ge=U(W(),k(V([B()])),j(B())),_e=U(W(),k(V([B(),I({})])),j(Ln(B()))),ve=U(W(),k(V([B(),I({})])),j(Ln(B()))),ye=U(W(),k(V([B()])),j(H([N(),Hn(),zn()]))),v=H([e,ye]),be=z({maxSize:L(F()),maxDuplicatedSize:L(F()),exclude:L(H([v,M(v)]))}),xe={includeDependenciesRecursively:L(N()),minSize:L(F()),maxSize:L(F()),minModuleSize:L(F()),maxModuleSize:L(F()),minShareCount:L(F()),groups:L(M(z({debugName:L(B()),name:H([B(),ve]),test:L(H([e,ye])),priority:L(F()),minSize:L(F()),minShareCount:L(F()),maxSize:L(F()),minModuleSize:L(F()),maxModuleSize:L(F()),entriesAware:L(N()),entriesAwareMergeThreshold:L(F()),includeDependenciesRecursively:L(N()),tags:L(M(B()))})))},Se=z({...xe,inlineChunks:L(be),experimentalInlineCommonChunks:L(be)}),Ce=z({...xe,experimentalInlineCommonChunks:L(be)}),we=z({symbols:U(L(N()),A(`Whether to use Symbol.toStringTag for namespace objects`)),preset:L(H([P(`es5`),P(`es2015`)])),profilerNames:U(L(N()),A(`Whether to add readable names to internal variables for profiling purposes`))}),y=z({dir:U(L(B()),A("Output directory, defaults to `dist` if `file` is not set")),file:U(L(B()),A(`Single output file`)),charset:U(L(H([P(`ascii`),P(`utf8`)])),A(`Character set to use in generated JavaScript`)),exports:U(L(H([P(`auto`),P(`named`),P(`default`),P(`none`)])),A(`Specify a export mode (${x(`underline`,`auto`)}, named, default, none)`)),hashCharacters:U(L(H([P(`base64`),P(`base36`),P(`hex`)])),A(`Use the specified character set for file hashes`)),format:U(L(le),A(`Output format of the generated bundle (supports ${x(`underline`,`esm`)}, cjs, iife, and umd)`)),sourcemap:U(L(H([N(),P(`inline`),P(`hidden`)])),A("Generate sourcemap (`-s inline` for inline, or `-s` for `.map` file)")),sourcemapBaseUrl:U(L(B()),A(`Base URL used to prefix sourcemap paths`)),sourcemapFileNames:U(L(de),A(`Name pattern for emitted sourcemaps`)),sourcemapDebugIds:U(L(N()),A(`Inject sourcemap debug IDs`)),sourcemapExcludeSources:U(L(N()),A(`Exclude source content from sourcemaps`)),sourcemapIgnoreList:L(H([N(),Nn(()=>!0),e])),sourcemapPathTransform:L(Nn(()=>!0)),banner:L(H([B(),g])),footer:L(H([B(),g])),postBanner:L(H([B(),g])),postFooter:L(H([B(),g])),intro:L(H([B(),g])),outro:L(H([B(),g])),extend:U(L(N()),A(`Extend global variable defined by name in IIFE / UMD formats`)),esModule:L(H([N(),P(`if-default-prop`)])),assetFileNames:L(pe),entryFileNames:L(de),chunkFileNames:L(de),sanitizeFileName:L(me),minify:U(L(H([N(),P(`dce-only`),p])),A(`Minify the bundled file`)),name:U(L(B()),A(`Name for UMD / IIFE format outputs`)),globals:U(L(H([R(B(),B()),he])),A("Global variable of UMD / IIFE dependencies (syntax: `key:value`)")),paths:U(L(H([R(B(),B()),ge])),A(`Maps external module IDs to paths`)),generatedCode:U(L(Wn(we)),A(`Generated code options`)),externalLiveBindings:U(L(N()),A(`external live bindings`)),inlineDynamicImports:U(L(N()),A(`Inline dynamic imports`)),dynamicImportInCjs:U(L(N()),A(`Dynamic import in CJS output`)),manualChunks:L(_e),codeSplitting:L(H([N(),Se])),advancedChunks:L(Ce),legalComments:U(L(H([P(`none`),P(`inline`)])),A(`Control legal comments in the output`)),comments:U(L(H([N(),z({legal:L(N()),annotation:L(N()),jsdoc:L(N())})])),A(`Control comments in the output`)),plugins:L(Nn(()=>!0)),polyfillRequire:U(L(N()),A(`require polyfill injection`)),hoistTransitiveImports:L(P(!1)),preserveModules:U(L(N()),A(`Preserve module structure`)),preserveModulesRoot:U(L(B()),A(`Put preserved modules under this path at root level`)),virtualDirname:L(B()),minifyInternalExports:U(L(N()),A(`Minify internal exports`)),topLevelVar:U(L(N()),A("Rewrite top-level declarations to use `var`.")),cleanDir:U(L(N()),A(`Clean output directory before emitting output`)),keepNames:U(L(N()),A(`Keep function and class names after bundling`)),strictExecutionOrder:U(L(N()),A(`Preserve source module execution order across generated chunks.`)),strict:U(L(H([N(),P(`auto`)])),A('Whether to always output `"use strict"` directive in non-ES module outputs.'))}),b=(e,t)=>`Code to insert the ${x(`bold`,e)} of the bundled file (${x(`bold`,t)} the wrapper function)`,Te=z({assetFileNames:U(L(B()),A(`Name pattern for asset files`)),entryFileNames:U(L(B()),A(`Name pattern for emitted entry chunks`)),chunkFileNames:U(L(B()),A(`Name pattern for emitted secondary chunks`)),sanitizeFileName:U(L(N()),A(`Sanitize file name`)),banner:U(L(B()),A(b(`top`,`outside`))),footer:U(L(B()),A(b(`bottom`,`outside`))),postBanner:U(L(B()),A("A string to prepend to the top of each chunk. Applied after the `renderChunk` hook and minification")),postFooter:U(L(B()),A("A string to append to the bottom of each chunk. Applied after the `renderChunk` hook and minification")),intro:U(L(B()),A(b(`top`,`inside`))),outro:U(L(B()),A(b(`bottom`,`inside`))),esModule:U(L(N()),A("Always generate `__esModule` marks in non-ESM formats, defaults to `if-default-prop` (use `--no-esModule` to always disable)")),globals:U(L(R(B(),B())),A("Global variable of UMD / IIFE dependencies (syntax: `key:value`)")),codeSplitting:U(L(H([N(),z({minSize:U(L(F()),A(`Minimum size of the chunk`)),minShareCount:U(L(F()),A(`Minimum share count of the chunk`))})])),A("Code splitting options. Enabled by default; use `--no-codeSplitting` to disable, or `--codeSplitting.minSize` / `--codeSplitting.minShareCount` to configure")),advancedChunks:U(L(z({minSize:U(L(F()),A(`Minimum size of the chunk`)),minShareCount:U(L(F()),A(`Minimum share count of the chunk`))})),A(`Deprecated: use codeSplitting instead`)),minify:U(L(N()),A(`Minify the bundled file`))}),Ee=Un(z({...y.entries,...Te.entries}),[`sourcemapIgnoreList`,`sourcemapPathTransform`,`plugins`,`hoistTransitiveImports`]);return{InputOptionsSchema:oe,OutputOptionsSchema:y,InputCliOptionsSchema:ce,OutputCliOptionsSchema:Ee,CliOptionsSchema:z({config:U(L(H([B(),N()])),A("Path to the config file (default: `rolldown.config.js`)")),help:U(L(N()),A(`Show help`)),environment:U(L(H([B(),M(B())])),A(`Pass additional settings to the config file via process.ENV.`)),version:U(L(N()),A(`Show version number`)),watch:U(L(N()),A(`Watch files in bundle and rebuild on changes`)),configLoader:U(L(H([P(`bundle`),P(`native`)])),A(`How to load the config file (bundle, native)`)),...ce.entries,...Ee.entries})}}var Yn;function Xn(){return Yn??=Jn()}var Zn={output:{ignored:!0},"resolve.tsconfigFilename":{issueMsg:"It is deprecated. Please use the top-level `tsconfig` option instead."},"experimental.cache":{issueMsg:"Expected `false` or an object with a `dir` property.",help:"Rolldown has no default cache directory, so `true` is not supported."}},Qn={manualChunks:{ignored:!0}};function $n(e,t){if(typeof t!=`object`)throw Error(`Invalid ${e} options. Expected an Object but received ${JSON.stringify(t)}.`);if({}.ROLLUP_TEST)return;let n=Xn(),r=Kn(e===`input`?n.InputOptionsSchema:n.OutputOptionsSchema,t);if(!r.success){let t=r.issues.map(t=>{let n=t.message,r=t.path.map(e=>e.key);if(t.type===`union`){let e=t.issues?.find(e=>e.type===t.received||e.input!==t.input);e&&(e.path&&r.push(...e.path.map(e=>e.key)),n=e.message)}let i=r.join(`.`),a=e===`input`?Zn[i]:Qn[i];return a&&a.ignored?``:`- For the "${i}". ${a?.issueMsg||n+`.`} ${a?.help?`\n  Help: ${a.help}`:``}`}).filter(Boolean);t.length&&console.warn(`\x1b[33mWarning: Invalid ${e} options (${t.length} issue${t.length===1?``:`s`} found)\n${t.join(`
`)}\x1b[0m`)}}var er=Symbol(`__lazy_fields__`),tr=class{constructor(){nr(this)}};function nr(e){let t=e.constructor[er];if(t)for(let[n,r]of t.entries()){let t,i=!1;Object.defineProperty(e,n,{get(){return i||=(t=r.call(this),!0),t},enumerable:!0,configurable:!0})}}function rr(e){let t=e.constructor[er];return t?new Set(t.keys()):new Set}function G(e,t,n){e.constructor[er]||(e.constructor[er]=new Map);let r=n.get;return e.constructor[er].set(t,r),{enumerable:!1,configurable:!0}}function ir(e){return e.inner}function ar(e){return{inner:e}}function K(e,t,n,r){var i=arguments.length,a=i<3?t:r===null?r=Object.getOwnPropertyDescriptor(t,n):r,o;if(typeof Reflect==`object`&&typeof Reflect.decorate==`function`)a=Reflect.decorate(e,t,n,r);else for(var s=e.length-1;s>=0;s--)(o=e[s])&&(a=(i<3?o(a):i>3?o(t,n,a):o(t,n))||a);return i>3&&a&&Object.defineProperty(t,n,a),a}var or=class extends tr{bindingAsset;type=`asset`;constructor(e){super(),this.bindingAsset=e}get fileName(){return this.bindingAsset.getFileName()}get immutable(){return this.bindingAsset.getImmutable()}get originalFileName(){return this.bindingAsset.getOriginalFileName()||null}get originalFileNames(){return this.bindingAsset.getOriginalFileNames()}get name(){return this.bindingAsset.getName()??void 0}get names(){return this.bindingAsset.getNames()}get source(){return ir(this.bindingAsset.getSource())}getContentByteLength(){return this.bindingAsset.getContentByteLength()}};K([G],or.prototype,`fileName`,null),K([G],or.prototype,`immutable`,null),K([G],or.prototype,`originalFileName`,null),K([G],or.prototype,`originalFileNames`,null),K([G],or.prototype,`name`,null),K([G],or.prototype,`names`,null),K([G],or.prototype,`source`,null);function sr(e){return{get code(){return e.code},get renderedLength(){return e.renderedLength},get renderedExports(){return e.renderedExports}}}var q=class extends tr{type=`chunk`;#e;constructor(e){super(),this.#e=e}get name(){return this.#e.name}get isEntry(){return this.#e.isEntry}get isDynamicEntry(){return this.#e.isDynamicEntry}get facadeModuleId(){return this.#e.facadeModuleId}get moduleIds(){return this.#e.moduleIds}get exports(){return this.#e.exports}get fileName(){return this.#e.fileName}get imports(){return this.#e.imports}get dynamicImports(){return this.#e.dynamicImports}get modules(){return lr(this.#e.modules)}};K([G],q.prototype,`name`,null),K([G],q.prototype,`isEntry`,null),K([G],q.prototype,`isDynamicEntry`,null),K([G],q.prototype,`facadeModuleId`,null),K([G],q.prototype,`moduleIds`,null),K([G],q.prototype,`exports`,null),K([G],q.prototype,`fileName`,null),K([G],q.prototype,`imports`,null),K([G],q.prototype,`dynamicImports`,null),K([G],q.prototype,`modules`,null);function cr(e){return new q(e)}function lr(e){let t={};for(let n=0;n<e.values.length;n++){let r=e.keys[n];t[r]=sr(e.values[n])}return t}var J=class extends tr{bindingChunk;type=`chunk`;constructor(e){super(),this.bindingChunk=e}get fileName(){return this.bindingChunk.getFileName()}get immutable(){return this.bindingChunk.getImmutable()}get name(){return this.bindingChunk.getName()}get exports(){return this.bindingChunk.getExports()}get isEntry(){return this.bindingChunk.getIsEntry()}get facadeModuleId(){return this.bindingChunk.getFacadeModuleId()||null}get isDynamicEntry(){return this.bindingChunk.getIsDynamicEntry()}get sourcemapFileName(){return this.bindingChunk.getSourcemapFileName()||null}get preliminaryFileName(){return this.bindingChunk.getPreliminaryFileName()}get code(){return this.bindingChunk.getCode()}getContentByteLength(){return this.bindingChunk.getContentByteLength()}get modules(){return lr(this.bindingChunk.getModules())}get imports(){return this.bindingChunk.getImports()}get dynamicImports(){return this.bindingChunk.getDynamicImports()}get moduleIds(){return this.bindingChunk.getModuleIds()}get map(){let e=this.bindingChunk.getMap();return e?ur(e):null}};K([G],J.prototype,`fileName`,null),K([G],J.prototype,`immutable`,null),K([G],J.prototype,`name`,null),K([G],J.prototype,`exports`,null),K([G],J.prototype,`isEntry`,null),K([G],J.prototype,`facadeModuleId`,null),K([G],J.prototype,`isDynamicEntry`,null),K([G],J.prototype,`sourcemapFileName`,null),K([G],J.prototype,`preliminaryFileName`,null),K([G],J.prototype,`code`,null),K([G],J.prototype,`modules`,null),K([G],J.prototype,`imports`,null),K([G],J.prototype,`dynamicImports`,null),K([G],J.prototype,`moduleIds`,null),K([G],J.prototype,`map`,null);function ur(e){let t={...JSON.parse(e),toString(){return JSON.stringify(t)},toUrl(){let e=t.toString(),n;if(typeof Buffer==`function`)n=Buffer.from(e,`utf-8`).toString(`base64`);else{let t=new TextEncoder().encode(e);n=``;for(let e=0;e<t.length;e+=32766)n+=btoa(String.fromCharCode(...t.subarray(e,e+32766)))}return`data:application/json;charset=utf-8;base64,${n}`}};return Object.defineProperty(t,"x_google_ignoreList",{get:()=>t.ignoreList,set:e=>{t.ignoreList=e}}),t}function dr(e){return new J(e)}function fr(e,t,n){let r=e.getFileName(),i={type:`chunk`,get code(){if(!n)return e.getCode();let t=e.getCodeIdentity(),i=n.get(r);if(i&&i.identity===t)return i.code;let a=e.getCode();return n.set(r,{identity:t,holder:e,code:a}),a},get immutable(){return e.getImmutable()},fileName:r,get name(){return e.getName()},get modules(){return lr(e.getModules())},get imports(){return e.getImports()},get dynamicImports(){return e.getDynamicImports()},get exports(){return e.getExports()},get isEntry(){return e.getIsEntry()},get facadeModuleId(){return e.getFacadeModuleId()||null},get isDynamicEntry(){return e.getIsDynamicEntry()},get moduleIds(){return e.getModuleIds()},get map(){let t=e.getMap();return t?ur(t):null},get sourcemapFileName(){return e.getSourcemapFileName()||null},get preliminaryFileName(){return e.getPreliminaryFileName()}},a={},o;return new Proxy(i,{get(e,t){if(t in a)return a[t];let n=e[t];return a[t]=n,n},set(n,s,c){if(s===`fileName`&&c!==(a.fileName??r)&&(c===r&&!o?.has(`immutable`)?delete a.immutable:a.immutable=!1),a[s]=c,!o){let n=new Set;o=n,t.updated.set(r,()=>pr(e,i,a,n))}return o.add(s),!0},has(e,t){return t in a||t in e}})}function pr(e,t,n,r){let i={filename:`fileName`in n?n.fileName:t.fileName,isEntry:`isEntry`in n?n.isEntry:t.isEntry},a=i.filename!==t.fileName||i.isEntry!==t.isEntry;if(r.has(`immutable`)&&n.immutable!==(i.filename===t.fileName&&t.immutable)&&(i.immutable=n.immutable,a=!0),r.has(`code`)){if(typeof n.code!=`string`)throw mr(t.fileName,`code`,`a string`,n.code);i.code=n.code,a=!0}if(`map`in n&&(i.map=n.map==null?null:gt(n.map),a=!0),`imports`in n&&!hr(n.imports,e.getImports())){if(!Array.isArray(n.imports))throw mr(t.fileName,`imports`,`an array`,n.imports);i.imports=n.imports,a=!0}if(`dynamicImports`in n&&!hr(n.dynamicImports,e.getDynamicImports())){if(!Array.isArray(n.dynamicImports))throw mr(t.fileName,`dynamicImports`,`an array`,n.dynamicImports);i.dynamicImports=n.dynamicImports,a=!0}return a?i:void 0}function mr(e,t,n,r){return TypeError(`The \`${t}\` property of chunk "${e}" must be ${n}. Received ${r===null?`null`:typeof r}.`)}function hr(e,t){if(!Array.isArray(e)||e.length!==t.length)return!1;for(let n=0;n<t.length;n++)if(e[n]!==t[n])return!1;return!0}function gr(e){return new or(e)}function _r(e,t){let n=e.getFileName(),r={type:`asset`,get immutable(){return e.getImmutable()},fileName:n,get originalFileName(){return e.getOriginalFileName()||null},get originalFileNames(){return e.getOriginalFileNames()},get source(){return ir(e.getSource())},get name(){return e.getName()??void 0},get names(){return e.getNames()}},i={},a=!1;return new Proxy(r,{get(e,t){if(t in i)return i[t];let n=e[t];return i[t]=n,n},set(e,o,s){return o===`immutable`&&(a=!0),o===`fileName`&&s!==(i.fileName??n)&&(s===n&&!a?delete i.immutable:i.immutable=!1),i[o]=s,(o!==`immutable`||t.updated.has(n)||s!==r.immutable)&&t.updated.set(n,a),!0}})}function vr(e){let{chunks:t,assets:n}=e,r={output:[...t.map(e=>dr(e)),...n.map(e=>gr(e))]};return e.mangleCache!==void 0&&(r.mangleCache=e.mangleCache),r}function yr(e,t,n){let{chunks:r,assets:i}=e;return{output:[...r.map(e=>fr(e,t,n)),...i.map(e=>_r(e,t))]}}function br(e,t,n,r){let i=Object.fromEntries(yr(t,n,r).output.map(e=>[e.fileName,e]));return new Proxy(i,{set(t,n,r,i){let a=Error.stackTraceLimit;Error.stackTraceLimit=2;let o=`This plugin assigns to bundle variable. This is discouraged by Rollup and is not supported by Rolldown. This will be ignored. https://rollupjs.org/plugin-development/#generatebundle:~:text=DANGER,this.emitFile.`,s=Error(o).stack??o;return Error.stackTraceLimit=a,e.warn({message:s,code:`UNSUPPORTED_BUNDLE_ASSIGNMENT`}),!0},deleteProperty(e,t){return typeof t==`string`&&n.deleted.add(t),delete e[t],!0}})}function xr(e,t){let n={};for(let r in t){let i=e.updated.get(r);if(e.deleted.has(r)||i===void 0)continue;let a=t[r];if(a.type===`asset`)n[r]={filename:a.fileName,immutable:i===!0?a.immutable:void 0,originalFileNames:a.originalFileNames,source:ar(a.source),names:a.names};else if(typeof i==`function`){let e=i();e&&(n[r]=e)}}return{changes:n,deleted:e.deleted}}var Sr=class extends tr{onLog;inputPlugins;inner;constructor(e,t,n){super(),this.onLog=t,this.inputPlugins=n,this.inner=e;for(let e of rr(this))Reflect.get(this,e);this.inner=null}get shimMissingExports(){return this.inner.shimMissingExports}get input(){return this.inner.input}get cwd(){return this.inner.cwd}get platform(){return this.inner.platform}get context(){return this.inner.context}get plugins(){return this.inputPlugins}};K([G],Sr.prototype,`shimMissingExports`,null),K([G],Sr.prototype,`input`,null),K([G],Sr.prototype,`cwd`,null),K([G],Sr.prototype,`platform`,null),K([G],Sr.prototype,`context`,null);var Y=class extends tr{inner;outputOptions;normalizedOutputPlugins;constructor(e,t,n){super(),this.inner=e,this.outputOptions=t,this.normalizedOutputPlugins=n;for(let e of rr(this))Reflect.get(this,e);this.inner=null}get dir(){return this.inner.dir??void 0}get charset(){return this.inner.charset}get entryFileNames(){return this.inner.entryFilenames||this.outputOptions.entryFileNames}get chunkFileNames(){return this.inner.chunkFilenames||this.outputOptions.chunkFileNames}get assetFileNames(){return this.inner.assetFilenames||this.outputOptions.assetFileNames}get format(){return this.inner.format}get exports(){return this.inner.exports}get sourcemap(){return this.inner.sourcemap}get sourcemapFileNames(){return this.inner.sourcemapFilenames||this.outputOptions.sourcemapFileNames}get sourcemapBaseUrl(){return this.inner.sourcemapBaseUrl??void 0}get shimMissingExports(){return this.inner.shimMissingExports}get name(){return this.inner.name??void 0}get file(){return this.inner.file??void 0}get codeSplitting(){return this.inner.codeSplitting}get inlineDynamicImports(){return!this.inner.codeSplitting}get dynamicImportInCjs(){return this.inner.dynamicImportInCjs}get externalLiveBindings(){return this.inner.externalLiveBindings}get banner(){return Cr(this.outputOptions.banner)}get footer(){return Cr(this.outputOptions.footer)}get postBanner(){return Cr(this.outputOptions.postBanner)}get postFooter(){return Cr(this.outputOptions.postFooter)}get intro(){return Cr(this.outputOptions.intro)}get outro(){return Cr(this.outputOptions.outro)}get esModule(){return this.inner.esModule}get extend(){return this.inner.extend}get globals(){return this.inner.globals||this.outputOptions.globals}get paths(){return this.outputOptions.paths}get hashCharacters(){return this.inner.hashCharacters}get sourcemapDebugIds(){return this.inner.sourcemapDebugIds}get sourcemapExcludeSources(){return this.inner.sourcemapExcludeSources}get sourcemapIgnoreList(){return this.outputOptions.sourcemapIgnoreList}get sourcemapPathTransform(){return this.outputOptions.sourcemapPathTransform}get minify(){let e=this.inner.minify;return typeof e==`object`&&e&&(delete e.codegen,delete e.module,delete e.sourcemap),e}get legalComments(){return this.inner.legalComments}get comments(){let e=this.inner.comments;return{legal:e.legal??!0,annotation:e.annotation??!0,jsdoc:e.jsdoc??!0}}get polyfillRequire(){return this.inner.polyfillRequire}get plugins(){return this.normalizedOutputPlugins}get preserveModules(){return this.inner.preserveModules}get preserveModulesRoot(){return this.inner.preserveModulesRoot}get virtualDirname(){return this.inner.virtualDirname}get topLevelVar(){return this.inner.topLevelVar??!1}get minifyInternalExports(){return this.inner.minifyInternalExports??!1}};K([G],Y.prototype,`dir`,null),K([G],Y.prototype,`charset`,null),K([G],Y.prototype,`entryFileNames`,null),K([G],Y.prototype,`chunkFileNames`,null),K([G],Y.prototype,`assetFileNames`,null),K([G],Y.prototype,`format`,null),K([G],Y.prototype,`exports`,null),K([G],Y.prototype,`sourcemap`,null),K([G],Y.prototype,`sourcemapFileNames`,null),K([G],Y.prototype,`sourcemapBaseUrl`,null),K([G],Y.prototype,`shimMissingExports`,null),K([G],Y.prototype,`name`,null),K([G],Y.prototype,`file`,null),K([G],Y.prototype,`codeSplitting`,null),K([G],Y.prototype,`inlineDynamicImports`,null),K([G],Y.prototype,`dynamicImportInCjs`,null),K([G],Y.prototype,`externalLiveBindings`,null),K([G],Y.prototype,`banner`,null),K([G],Y.prototype,`footer`,null),K([G],Y.prototype,`postBanner`,null),K([G],Y.prototype,`postFooter`,null),K([G],Y.prototype,`intro`,null),K([G],Y.prototype,`outro`,null),K([G],Y.prototype,`esModule`,null),K([G],Y.prototype,`extend`,null),K([G],Y.prototype,`globals`,null),K([G],Y.prototype,`paths`,null),K([G],Y.prototype,`hashCharacters`,null),K([G],Y.prototype,`sourcemapDebugIds`,null),K([G],Y.prototype,`sourcemapExcludeSources`,null),K([G],Y.prototype,`sourcemapIgnoreList`,null),K([G],Y.prototype,`sourcemapPathTransform`,null),K([G],Y.prototype,`minify`,null),K([G],Y.prototype,`legalComments`,null),K([G],Y.prototype,`comments`,null),K([G],Y.prototype,`polyfillRequire`,null),K([G],Y.prototype,`plugins`,null),K([G],Y.prototype,`preserveModules`,null),K([G],Y.prototype,`preserveModulesRoot`,null),K([G],Y.prototype,`virtualDirname`,null),K([G],Y.prototype,`topLevelVar`,null),K([G],Y.prototype,`minifyInternalExports`,null);function Cr(e){return typeof e==`function`?e:()=>e||``}function wr(e,t,n,r,i){let a=e.id;return{get ast(){return Rt(`ModuleInfo#ast`)},get code(){return e.code},id:a,importers:e.importers,dynamicImporters:e.dynamicImporters,importedIds:e.importedIds,dynamicallyImportedIds:e.dynamicallyImportedIds,exports:e.exports,isEntry:e.isEntry,inputFormat:e.inputFormat,meta:t.meta,get moduleSideEffects(){return n.getModuleSideEffects(a,r)},set moduleSideEffects(e){n.setModuleSideEffects(a,e,r)&&i(a)}}}function Tr(e){try{let t=Array.isArray(e)?void 0:Or(e,!0);if(t===void 0)return;let n=new Set([e]),r=[];for(let i of t){if(!i.isWellFormed())return;let t=e[i];if(t===void 0)r.push({key:i});else if(kr(t,n))r.push({key:i,json:JSON.stringify(t)});else return}return r}catch{return}}function Er(e){return Object.fromEntries(JSON.parse(e).map(e=>[e[0],e[1]]))}function Dr(e){try{return kr(e,new Set)}catch{return!1}}function Or(e,t=!1){let n=Array.isArray(e),r=Object.getPrototypeOf(e);if(r!==(n?Array.prototype:Object.prototype)&&(!t||n||r!==null)||!Object.isExtensible(e))return;let i=Object.keys(e);if(Reflect.ownKeys(e).length===i.length+ +!!n){for(let t of i)if(!(`value`in Object.getOwnPropertyDescriptor(e,t)))return;return i}}function kr(e,t){switch(typeof e){case`string`:case`boolean`:return!0;case`number`:return Number.isFinite(e)&&!Object.is(e,-0);case`object`:break;default:return!1}if(e===null)return!0;if(t.has(e))return!1;t.add(e);let n=Or(e);if(n===void 0)return!1;if(Array.isArray(e)){if(n.length!==e.length)return!1;for(let n=0;n<e.length;n++)if(!kr(e[n],t))return!1;return!0}for(let r of n)if(!kr(e[r],t))return!1;return!0}function Ar(e,...t){let n=e;for(;t.some(e=>e.has(n));)n=n+1>>>0;return n}var jr=class{onLog;outputOptions;normalizedInputPlugins;normalizedOutputPlugins;moduleOptionMap=new Map;resolvedModuleOptionMap=new Map;resolutionOptionsMap=new Map;olderResolutionOptionsMap=new Map;nextResolutionOptionsReceipt=0;outputCodeCache=new Map;resolveOptionsMap=new Map;nextResolveOptionsReceipt=0;loadModulePromiseMap=new Map;loadModuleWithDependenciesPromiseMap=new Map;renderedChunkMeta=null;normalizedInputOptions=null;normalizedOutputOptions=null;importAttributes=!1;moduleSideEffectsOption=void 0;persistentCache=!1;warnedCacheLogs=new Set;constructor(e,t,n,r){this.onLog=e,this.outputOptions=t,this.normalizedInputPlugins=n,this.normalizedOutputPlugins=r}toModuleId(e,t,n=`evaluation`){return bt(e,this.importAttributes?t:void 0,n)}moduleOptionKey(e){if(this.importAttributes)return e;let{rawId:t,phase:n}=St(e);return bt(t,void 0,n)}updateModuleMeta(e,t){let n=this.moduleOptionKey(e),r=this.moduleOptionMap.get(n);r?Object.assign(r.meta,t):this.moduleOptionMap.set(n,{meta:{...t}})}saveResolutionOptions(e){let t=Ar(this.nextResolutionOptionsReceipt,this.resolutionOptionsMap,this.olderResolutionOptionsMap);return this.nextResolutionOptionsReceipt=t+1>>>0,this.resolutionOptionsMap.set(t,e),t}takeResolutionOptions(e){if(e!=null)for(let t of[this.resolutionOptionsMap,this.olderResolutionOptionsMap]){let n=t.get(e);if(n)return t.delete(e),n}}createModuleOptions(e,t,n,r){let i=this.moduleOptionKey(e),a=n==null?this.takeResolutionOptions(t)?.meta:Er(n),o={...a};this.resolvedModuleOptionMap.set(i,{meta:{...a}}),r!=null&&Object.assign(o,Er(r)),this.moduleOptionMap.set(i,{meta:o})}metaToSave(e,t,n,r){if(!this.persistentCache||r==null||typeof r==`object`&&Reflect.ownKeys(r).length===0||!e.isCacheRecording())return;let i=typeof r==`object`?Tr(r):void 0;if(i===void 0){e.markNotCacheable(`hook \`${n}\` of plugin \`${t}\` returned \`meta\` that cannot be saved`);let r=`${t}\0${n}`;this.warnedCacheLogs.has(r)||(this.warnedCacheLogs.add(r),this.onLog(Ut,Ce(t,n,e.cacheModuleId()??``)))}else return i.length>0?i:void 0}getModuleOption(e){e=this.moduleOptionKey(e);let t=this.moduleOptionMap.get(e);if(!t){let t={meta:{}};return this.moduleOptionMap.set(e,t),t}return t}warnWriteAfterBuildEnd(e,t){let n=Se(e);this.onLog(Ut,t===void 0?n:{...n,plugin:t})}markNotCacheable(e,t){this.persistentCache&&e.markNotCacheable(t())}getModuleInfo(e,t,n){let r=t.getModuleInfo(e);if(!r)return null;let i=this.getModuleOption(e),a=wr(r,i,t,this.moduleSideEffectsOption,n);if(this.persistentCache&&t.isCacheRecording()){let n=i.meta;Object.defineProperty(a,"meta",{enumerable:!0,get(){return t.markNotCacheable(`\`meta\` of \`${e}\` was used through \`this.getModuleInfo\``),n},set(e){n=e}})}return a}getModuleIds(e){return e.getModuleIds().values()}saveResolveOptions(e){let t=Ar(this.nextResolveOptionsReceipt,this.resolveOptionsMap);return this.nextResolveOptionsReceipt=t+1>>>0,this.resolveOptionsMap.set(t,e),t}getSavedResolveOptions(e){return this.resolveOptionsMap.get(e)}removeSavedResolveOptions(e){this.resolveOptionsMap.delete(e)}setRenderChunkMeta(e){this.renderedChunkMeta=e}getRenderChunkMeta(){return this.renderedChunkMeta}getInputOptions(e){return this.normalizedInputOptions??=new Sr(e,this.onLog,this.normalizedInputPlugins),this.normalizedInputOptions}getOutputOptions(e){return this.normalizedOutputOptions??=new Y(e,this.outputOptions,this.normalizedOutputPlugins),this.normalizedOutputOptions}resetModuleOptions(e){if(this.loadModulePromiseMap.clear(),this.loadModuleWithDependenciesPromiseMap.clear(),!e)this.moduleOptionMap.clear(),this.resolvedModuleOptionMap.clear(),this.resolutionOptionsMap.clear(),this.olderResolutionOptionsMap.clear();else{this.olderResolutionOptionsMap=this.resolutionOptionsMap,this.resolutionOptionsMap=new Map;for(let t of e){let e=this.moduleOptionKey(t),n=this.resolvedModuleOptionMap.get(e);n?this.moduleOptionMap.set(e,{meta:{...n.meta}}):this.moduleOptionMap.delete(e)}}}clear(){this.renderedChunkMeta=null,this.loadModulePromiseMap.clear(),this.loadModuleWithDependenciesPromiseMap.clear(),this.outputCodeCache.clear(),this.resolutionOptionsMap.clear(),this.olderResolutionOptionsMap.clear()}};Object.defineProperty(s.prototype,"isRolldownMagicString",{value:!0,writable:!1,configurable:!1});function Mr(e,t){if(typeof e!=`string`)throw TypeError(t)}var Nr=s.prototype.append,Pr=s.prototype.prepend,Fr=s.prototype.appendLeft,Ir=s.prototype.appendRight,Lr=s.prototype.prependLeft,Rr=s.prototype.prependRight,zr=s.prototype.overwrite,Br=s.prototype.update;s.prototype.append=function(e){return Mr(e,`outro content must be a string`),Nr.call(this,e)},s.prototype.prepend=function(e){return Mr(e,`outro content must be a string`),Pr.call(this,e)},s.prototype.appendLeft=function(e,t){return Mr(t,`inserted content must be a string`),Fr.call(this,e,t)},s.prototype.appendRight=function(e,t){return Mr(t,`inserted content must be a string`),Ir.call(this,e,t)},s.prototype.prependLeft=function(e,t){return Mr(t,`inserted content must be a string`),Lr.call(this,e,t)},s.prototype.prependRight=function(e,t){return Mr(t,`inserted content must be a string`),Rr.call(this,e,t)},s.prototype.overwrite=function(e,t,n,r){return Mr(n,`replacement content must be a string`),zr.call(this,e,t,n,r)},s.prototype.update=function(e,t,n,r){return Mr(n,`replacement content must be a string`),Br.call(this,e,t,n,r)};var Vr=s.prototype.replace,Hr=s.prototype.replaceAll;function Ur(e,t){let n=e.offset;e.offset=0;try{t()}finally{e.offset=n}}function Wr(e,t,n){return e.groups===void 0?n(e[0],...e.slice(1),e.index??0,t):n(e[0],...e.slice(1),e.index??0,t,e.groups)}function Gr(e,t,n){let r=e.original,i=t=>{let i=t.index;if(i===void 0)return;let a=Wr(t,r,n);a!==t[0]&&(t[0].length===0?Ur(e,()=>Ir.call(e,i,a)):Ur(e,()=>zr.call(e,i,i+t[0].length,a)))};if(t.global){t.lastIndex=0;for(let e of r.matchAll(t))i(e)}else{let e=r.match(t);e&&i(e)}}function Kr(e,t,n,r){let i=e.original;if(t===``){let t=r?i.length:0;for(let r=0;r<=t;r++){let t=n(``,r,i);t!==``&&Ur(e,()=>Ir.call(e,r,t))}}else for(let a=i.indexOf(t);a!==-1;a=i.indexOf(t,a+t.length)){let o=n(t,a,i);if(o!==t&&Ur(e,()=>zr.call(e,a,a+t.length,o)),!r)return}}s.prototype.replace=function(e,t){if(typeof t==`function`)return typeof e==`string`?Kr(this,e,t,!1):Gr(this,e,t),this;if(typeof e==`string`)return Vr.call(this,e,t);e.global&&(e.lastIndex=0);let n=this.replaceRegex(e,t);return e.global?e.lastIndex=0:e.sticky&&(e.lastIndex=n===-1?0:n),this},s.prototype.replaceAll=function(e,t){if(typeof t==`function`){if(typeof e==`string`)return Kr(this,e,t,!0),this;if(!e.global)throw TypeError(`MagicString.prototype.replaceAll called with a non-global RegExp argument`);return Gr(this,e,t),this}if(typeof e==`string`)return Hr.call(this,e,t);if(!e.global)throw TypeError(`MagicString.prototype.replaceAll called with a non-global RegExp argument`);return e.lastIndex=0,this.replaceRegex(e,t),e.lastIndex=0,this};var qr=s;function Jr(e,t,n){return e.errors.length>0?Yr(t,n,e.errors):e.program}function Yr(e,t,n){let r=`Parse failed with ${n.length} error${n.length<2?``:`s`}:\n`,i=n[0]?.labels?.[0]?.start;for(let e=0;e<n.length;e++){if(e>=5){r+=`
...`;break}let i=n[e];r+=i.message+`
`+i.labels.map(e=>{let n=oe(t,e.start,{offsetLine:1});if(n)return re(t,n.line,n.column)}).filter(Boolean).join(`
`)}let a=ge(r,e,i);return i!==void 0&&e&&Te(a,i,t,e),b(a)}var Xr={lang:`js`,preserveParens:!1};function Zr(e,t,n){return Jr(Ot(n??`file.js`,e,{...Xr,...t}),n,e)}function Qr(e){return{file:e.file,mappings:e.mappings,names:e.names,sources:e.sources,sourcesContent:e.sourcesContent,sourceRoot:e.sourceRoot,version:e.version,ignoreList:e.ignoreList,x_google_ignoreList:e.x_google_ignoreList,debugId:e.debugId}}function $r(e){if(!e)return;let t=typeof e==`object`?e:JSON.parse(e);return t.sources?.length?t:{...Qr(t),sources:[null]}}var ei=class{kind;args;constructor(...e){if(e.length===0)throw Error("`And` expects at least one operand");this.args=e,this.kind=`and`}},ti=class{kind;args;constructor(...e){if(e.length===0)throw Error("`Or` expects at least one operand");this.args=e,this.kind=`or`}},ni=class{kind;pattern;params;constructor(e,t){this.pattern=e,this.kind=`id`,this.params=t??{cleanUrl:!1}}},ri=class{kind;pattern;constructor(e){this.pattern=e,this.kind=`moduleType`}},ii=class{kind;pattern;constructor(e){this.pattern=e,this.kind=`code`}},ai=class{kind;expr;constructor(e){this.expr=e,this.kind=`include`}},oi=class{kind;expr;constructor(e){this.expr=e,this.kind=`exclude`}};function si(...e){return new ei(...e)}function ci(...e){return new ti(...e)}function li(e,t){return new ni(e,t)}function ui(e){return new ri(e)}function di(e){return new ii(e)}function fi(e){return new ai(e)}function pi(e){return new oi(e)}function mi(e,t){return typeof e==`function`?hi(e):gi(e,t)}var hi=e=>t=>gi(t,e),gi=(e,t)=>{let n=[[],[]];return e.forEach((r,i)=>{t(r,i,e)?n[0].push(r):n[1].push(r)}),n};function _i(e,t){if(typeof e==`string`||e instanceof RegExp)return[fi(vi(t,e))];if(Array.isArray(e))return e.map(e=>fi(vi(t,e)));let n=[];return e.exclude&&n.push(...Pt(e.exclude).map(e=>pi(vi(t,e)))),e.include&&n.push(...Pt(e.include).map(e=>fi(vi(t,e)))),n}function vi(e,t){return e===`code`?di(t):li(t)}function yi(e){if(!e)return;if(Array.isArray(e))return e;let{id:t,code:n,moduleType:r}=e,i=[],a=[],o=[],s=[],c=[];t&&([a,o]=mi(_i(t,`id`)??[],e=>e.kind===`include`)),n&&([s,c]=mi(_i(n,`code`)??[],e=>e.kind===`include`)),i.push(...o),i.push(...c);let l=[];if(r){let e=Array.isArray(r)?r:r.include??[];l.push(ci(...e.map(e=>ui(e))))}return a.length&&l.push(ci(...a.map(e=>e.expr))),s.length&&l.push(ci(...s.map(e=>e.expr))),l.length&&i.push(fi(si(...l))),i}function bi(e,t){let n=_i(t,e),r=[];return n&&(r=n.map(xi)),r.length>0?{value:r}:void 0}function xi(e){let t=[];return Ei(e,t),t}function Si(e){switch(e.kind){case`and`:case`or`:return e.args.some(Si);case`not`:case`include`:case`exclude`:return Si(e.expr);case`importerId`:return!0;default:return!1}}function Ci(e,t){if(e?.some(Si))throw Error(`The \`importerId\` filter can only be used with the \`resolveId\` hook, but it was used with the \`${t}\` hook.`)}function wi(e){switch(e.kind){case`and`:case`or`:return e.args.some(wi);case`not`:case`include`:case`exclude`:return wi(e.expr);case`id`:return typeof e.pattern==`string`;default:return!1}}function Ti(e,t){if(e?.some(wi))throw Error(`A string \`id\` filter is not supported for the \`${t}\` hook, because its \`id\` is the import specifier rather than a resolved path. Use a RegExp instead.`)}function Ei(e,t){switch(e.kind){case`and`:{let n=e.args;for(let e=n.length-1;e>=0;e--)Ei(n[e],t);t.push({kind:`And`,payload:n.length});break}case`or`:{let n=e.args;for(let e=n.length-1;e>=0;e--)Ei(n[e],t);t.push({kind:`Or`,payload:n.length});break}case`not`:Ei(e.expr,t),t.push({kind:`Not`});break;case`id`:t.push({kind:`Id`,payload:e.pattern}),e.params.cleanUrl&&t.push({kind:`CleanUrl`});break;case`importerId`:t.push({kind:`ImporterId`,payload:e.pattern}),e.params.cleanUrl&&t.push({kind:`CleanUrl`});break;case`moduleType`:t.push({kind:`ModuleType`,payload:e.pattern});break;case`code`:t.push({kind:`Code`,payload:e.pattern});break;case`include`:Ei(e.expr,t),t.push({kind:`Include`});break;case`exclude`:Ei(e.expr,t),t.push({kind:`Exclude`});break;case`query`:t.push({kind:`QueryKey`,payload:e.key}),t.push({kind:`QueryValue`,payload:e.pattern});break;default:throw Error(`Unknown filter expression: ${e}`)}}function Di(e){if(!e)return;let t=Array.isArray(e)?e:e.id?_i(e.id,`id`):void 0;if(Ti(t,`resolveId`),!t)return;let n=t.map(xi);return n.length>0?{value:n}:void 0}function Oi(e){if(e)return Array.isArray(e)?(Ci(e,`load`),{value:e.map(xi)}):e.id?bi(`id`,e.id):void 0}function ki(e){if(!e)return;let t=yi(e);Ci(t,`transform`);let n=[];return t&&(n=t.map(xi)),{value:n.length>0?n:void 0}}function Ai(e){if(e)return Array.isArray(e)?(Ci(e,`renderChunk`),{value:e.map(xi)}):e.code?bi(`code`,e.code):void 0}function ji(e){return{order:Mi(e.order),cache:e.cache}}function Mi(e){switch(e){case`post`:return r.Post;case`pre`:return r.Pre;case null:case void 0:return;default:throw Error(`Unknown plugin order: ${e}`)}}function X(e,t){if(!e)return{};let n=nn(e);return{...t(n),meta:ji(n.meta)}}var Ni={appendFile:Z(`fs.appendFile`),copyFile:Z(`fs.copyFile`),mkdir:Z(`fs.mkdir`),mkdtemp:Z(`fs.mkdtemp`),readdir:Z(`fs.readdir`),readFile:Z(`fs.readFile`),realpath:Z(`fs.realpath`),rename:Z(`fs.rename`),rmdir:Z(`fs.rmdir`),stat:Z(`fs.stat`),lstat:Z(`fs.lstat`),unlink:Z(`fs.unlink`),writeFile:Z(`fs.writeFile`)};function Z(e){return()=>{b(we(e))}}var Pi=class extends mn{context;currentLoadingModule;fs=Ni;getModuleInfo;onLog;outputOptions;data;constructor(e,t,n){let r=e.onLog,i=e.contextSharedParts;e.pluginContextData.persistentCache&&(r=Fi(r,t),i=pn(r,e.logLevel,e.plugin.name,e.watchMode)),super(e.plugin.name,i),this.context=t,this.currentLoadingModule=n,this.outputOptions=e.outputOptions,this.data=e.pluginContextData,this.onLog=r,this.getModuleInfo=e=>this.data.getModuleInfo(e,this.nativeContext,e=>this.data.warnWriteAfterBuildEnd(e,this.pluginName))}get nativeContext(){return this.context}async load(e){this.data.markNotCacheable(this.nativeContext,()=>`plugin \`${this.pluginName}\` called \`this.load\``);let{rawId:t,attributes:n,phase:r}=wt(e.id),i=this.data.toModuleId(t,n,r);i===this.currentLoadingModule&&this.onLog(Ut,be(this.pluginName,this.currentLoadingModule));let a=e.resolveDependencies===!0,o=this.data.getModuleInfo(i,this.nativeContext,e=>this.data.warnWriteAfterBuildEnd(e,this.pluginName));if(o!==null&&o.code!==null&&!a)return o;let s=a?this.data.loadModuleWithDependenciesPromiseMap:this.data.loadModulePromiseMap,c=s.get(i);if(!c){let o=this.data.saveResolutionOptions({meta:e.meta||{}});c=this.nativeContext.load(t,n,e.moduleSideEffects??void 0,a,{packageJsonPath:e.packageJsonPath??void 0,moduleOptionsReceipt:o,sourcePhase:r===`source`}).catch(()=>{s.delete(i)}),s.set(i,c)}return await c,this.data.getModuleInfo(i,this.nativeContext,e=>this.data.warnWriteAfterBuildEnd(e,this.pluginName))}async resolve(e,t,n){typeof t==`object`&&t&&(t=bt(t.rawId,t.attributes,t.phase));let r;n!=null&&(r=this.data.saveResolveOptions(n));let i=Object.entries(n?.custom??{}).reduce((e,[t,n])=>(t.startsWith(`vite:`)&&((e??={})[t]=n),e),void 0),a;try{a=await this.nativeContext.resolve(e,t,{importKind:n?.kind,custom:r,isEntry:n?.isEntry,skipSelf:n?.skipSelf,vitePluginCustom:i,attributes:n?.attributes})}finally{r!=null&&this.data.removeSavedResolveOptions(r)}if(a==null)return null;let{moduleOptionsReceipt:o,...s}=a,c=this.data.takeResolutionOptions(o);return{...s,external:a.external===`relative`?Lt(`The PluginContext resolve result external couldn't be 'relative'`):a.external,meta:c?.meta??{},moduleSideEffects:a.moduleSideEffects??null,packageJsonPath:a.packageJsonPath}}emitFile=e=>{if(e.type===`prebuilt-chunk`)return typeof e.code==`string`?typeof e.fileName!=`string`||Vt(e.fileName)?b(_e(`The "fileName" property of emitted prebuilt chunks must be strings that are neither absolute nor relative paths, received "${e.fileName}".`)):this.nativeContext.emitPrebuiltChunk({fileName:e.fileName,immutable:e.immutable,name:e.name,code:e.code,exports:e.exports,map:gt(e.map),sourcemapFileName:e.sourcemapFileName,facadeModuleId:e.facadeModuleId,isEntry:e.isEntry,isDynamicEntry:e.isDynamicEntry}):b(_e(`Emitted prebuilt chunks need to have a valid string code, received "${e.code}".`));let t=e.fileName||e.name;if(typeof t==`string`&&Vt(t))return b(_e(`The "fileName" or "name" properties of emitted chunks and assets must be strings that are neither absolute nor relative paths, received "${t}".`));if(e.type===`chunk`)return this.nativeContext.emitChunk({preserveEntrySignatures:Wa(e.preserveSignature),...e});let n=e.fileName||typeof this.outputOptions.sanitizeFileName!=`function`?void 0:this.outputOptions.sanitizeFileName(e.name||`asset`),r=e.fileName?void 0:this.getAssetFileNames(e);return this.nativeContext.emitFile({...e,originalFileName:e.originalFileName||void 0,source:ar(e.source)},r,n)};getAssetFileNames(e){if(typeof this.outputOptions.assetFileNames==`function`)return this.outputOptions.assetFileNames({type:`asset`,name:e.name,names:e.name?[e.name]:[],originalFileName:e.originalFileName,originalFileNames:e.originalFileName?[e.originalFileName]:[],source:e.source})}getFileName(e){return this.nativeContext.getFileName(e)}getModuleIds(){return this.data.getModuleIds(this.nativeContext)}addWatchFile(e){this.nativeContext.addWatchFile(e)}markNotCacheable(e){this.data.markNotCacheable(this.nativeContext,()=>typeof e==`string`?e:`plugin \`${this.pluginName}\` called \`this.markNotCacheable\``)}parse(e,t){return Zr(e,t)}};function Fi(e,t){return(n,r)=>{Dr(r)?t.recordLog(za(n),JSON.stringify(r)):t.markNotCacheable(`a log of a plugin changes when it is saved as JSON`),e(n,r)}}function Q(e,t){return new Pi(e,t)}var Ii=class extends Pi{inner;constructor(e,t,n){super(e,e.pluginContextData.persistentCache?t.inner():void 0,n),this.inner=t}get nativeContext(){return this.context??=this.inner.inner()}addWatchFile(e){this.inner.addWatchFile(e)}},Li=class extends Pi{inner;moduleId;moduleSource;constructor(e,t,n,r){super(e,e.pluginContextData.persistentCache?t.inner():void 0,n),this.inner=t,this.moduleId=n,this.moduleSource=r,this.debug=Ri(this.debug,r,n),this.warn=Ri(this.warn,r,n),this.info=Ri(this.info,r,n)}get nativeContext(){return this.context??=this.inner.inner()}error(e,t){return typeof e==`string`&&(e={message:e}),t!=null&&Te(e,t,this.moduleSource,this.moduleId),e.id=this.moduleId,e.hook=`transform`,b(y(qt(e),this.pluginName))}getCombinedSourcemap(){return JSON.parse(this.inner.getCombinedSourcemap())}addWatchFile(e){this.inner.addWatchFile(e)}sendMagicString(e){return this.inner.sendMagicString(e)}};function Ri(e,t,n){return(r,i)=>{r=qt(r),i!=null&&Te(r,i,t,n),r.id=n,r.hook=`transform`,e(r)}}function zi(e){return X(e.plugin.buildStart,({handler:t})=>({plugin:(n,r)=>{let i=Q(e,n),a=i.load.bind(i),o=!0;i.load=e=>o?Promise.reject(Error("`this.load` is not supported in the `buildStart` hook.")):a(e);try{let n=Ft(t.call(i,e.pluginContextData.getInputOptions(r)));if(T(n))return Promise.resolve(n).finally(()=>{o=!1});o=!1}catch(e){throw o=!1,e}}}))}function Bi(e){return X(e.plugin.buildEnd,({handler:t})=>({plugin:(n,r)=>Ft(t.call(Q(e,n),r?jt(r):void 0))}))}function Vi(e){return X(e.plugin.resolveId,({handler:t,options:n})=>({plugin:(n,r,i,a)=>{let o=a.custom==null?void 0:e.pluginContextData.getSavedResolveOptions(a.custom),s=a;s.custom=o?.custom,s.attributes??={},s.importerRawId??=i??void 0,s.importerAttributes??={},a.importerSourcePhase?(delete a.importerSourcePhase,s.importerPhase=`source`):s.importerPhase=`evaluation`;let c=t.call(Q(e,n),r,i??void 0,s);return T(c)?Promise.resolve(c).then(t=>Hi(e,t,n,r)):Hi(e,c,n,r)},filter:Di(n.filter)}))}function Hi(e,t,n,r){if(t!=null)return t===!1?{id:r,external:!0,normalizeExternalId:!0}:typeof t==`string`?{id:t,normalizeExternalId:!1}:{id:t.id,external:t.external,normalizeExternalId:!1,moduleSideEffects:t.moduleSideEffects??void 0,packageJsonPath:t.packageJsonPath,attributes:t.attributes,moduleOptionsReceipt:e.pluginContextData.saveResolutionOptions({meta:t.meta||{}}),metaEntries:e.pluginContextData.metaToSave(n,e.plugin.name,`resolveId`,t.meta)}}function Ui(e){return X(e.plugin.resolveDynamicImport,({handler:t})=>({plugin:(n,r,i,a)=>{let o=a.attributes??{},s=t.call(Q(e,n),r,i??void 0,{attributes:o,importerRawId:a.importerRawId??i??void 0,importerAttributes:a.importerAttributes??{},importerPhase:a.importerSourcePhase?`source`:`evaluation`});return T(s)?Promise.resolve(s).then(t=>Wi(e,t,n,r)):Wi(e,s,n,r)}}))}function Wi(e,t,n,r){if(t==null)return;if(t===!1)return{id:r,external:!0};if(typeof t==`string`)return{id:t};let i={id:t.id,external:t.external,packageJsonPath:t.packageJsonPath,attributes:t.attributes,moduleOptionsReceipt:e.pluginContextData.saveResolutionOptions({meta:t.meta||{}}),metaEntries:e.pluginContextData.metaToSave(n,e.plugin.name,`resolveDynamicImport`,t.meta)};return t.moduleSideEffects!==null&&(i.moduleSideEffects=t.moduleSideEffects),i}function Gi(e,t,n){let r={moduleType:e.moduleType,rawId:e.rawId??t,attributes:e.attributes??{},phase:e.sourcePhase?`source`:`evaluation`},i,a;return Object.defineProperty(r,"magicString",{get:()=>i??=new qr(n)}),Object.defineProperty(r,"ast",{get:()=>a??=Ki(n,r.moduleType)}),r}function Ki(e,t){let n=`js`;switch(t){case`js`:case`jsx`:case`ts`:case`tsx`:n=t}return Zr(e,{astType:t.includes(`ts`)?`ts`:`js`,lang:n})}function qi(e){return X(e.plugin.transform,({handler:t,options:n})=>({plugin:(n,r,i,a)=>{let o=Gi(a,i,r),s=new Li(e,n,i,r),c=t.call(s,r,i,o);return T(c)?Promise.resolve(c).then(t=>Ji(e,t,n,s,i)):Ji(e,c,n,s,i)},filter:ki(n.filter)}))}function Ji(e,t,n,r,i){if(t==null)return;if(typeof t==`string`)return{code:t};Zi(e,r,`transform`,t.meta),e.pluginContextData.updateModuleMeta(i,t.meta??{});let a,o=t.map;if(typeof t.code==`string`)a=t.code;else if(t.code instanceof qr){let e=t.code;a=e.toString(),t.map===void 0&&(o=n.sendMagicString(e)??void 0)}return{code:a,map:gt($r(o))??(t.map===null?null:void 0),moduleSideEffects:t.moduleSideEffects??void 0,declaredModuleSize:t.declaredModuleSize,moduleType:t.moduleType}}function Yi(e){return X(e.plugin.load,({handler:t,options:n})=>({plugin:(n,r,i)=>{let a=i?{rawId:i.rawId,attributes:i.attributes,phase:i.sourcePhase?`source`:`evaluation`}:{rawId:r,attributes:{},phase:`evaluation`},o=new Ii(e,n,r),s=t.call(o,r,a);return T(s)?Promise.resolve(s).then(t=>Xi(e,t,o,r,a.rawId)):Xi(e,s,o,r,a.rawId)},filter:Oi(n.filter)}))}function Xi(e,t,n,r,i){if(t==null)return;if(typeof t==`string`)return{code:t};Zi(e,n,`load`,t.meta),e.pluginContextData.updateModuleMeta(r,t.meta||{});let a=Qi(t,i);return{code:t.code,map:gt(a),moduleType:t.moduleType,moduleSideEffects:t.moduleSideEffects??void 0,declaredModuleSize:t.declaredModuleSize}}function Zi(e,t,n,r){if(!e.pluginContextData.persistentCache||r==null)return;let i=t.nativeContext,a=e.pluginContextData.metaToSave(i,e.plugin.name,n,r);a&&i.recordModuleMeta(a)}function Qi(e,t){if(!e.map)return;let n=typeof e.map==`object`?Qr(e.map):JSON.parse(e.map);if(n.sources?.length&&n.sources[0]!==``){let e=mt.dirname(t)||`.`,r=n.sourceRoot||`.`;n.sources=n.sources.map(t=>t==null?null:mt.resolve(e,r,t))}return n}function $i(e){return X(e.plugin.moduleParsed,({handler:t})=>({plugin:(n,r)=>{let i=Q(e,n);return Ft(t.call(i,wr(r,e.pluginContextData.getModuleOption(r.id),n,e.pluginContextData.moduleSideEffectsOption,t=>e.pluginContextData.warnWriteAfterBuildEnd(t,i.pluginName))))}}))}function ea(e){return X(e.plugin.renderStart,({handler:t})=>({plugin:(n,r)=>Ft(t.call(Q(e,n),e.pluginContextData.getOutputOptions(r),e.pluginContextData.getInputOptions(r)))}))}function ta(e,t){if(!t.sourcemap)return;let n=e.generateMap({hires:e.hires??`boundary`});return gt({file:n.file,mappings:n.mappings,names:n.names,sources:n.sources,sourcesContent:n.sourcesContent.map(e=>e??null)})}function na(e){return X(e.plugin.renderChunk,({handler:t,options:n})=>({plugin:(n,r,i,a,o)=>{e.pluginContextData.getRenderChunkMeta()??e.pluginContextData.setRenderChunkMeta({chunks:Object.fromEntries(Object.entries(o.chunks).map(([e,t])=>[e,cr(t)]))});let s={chunks:e.pluginContextData.getRenderChunkMeta().chunks},c;Object.defineProperty(s,"magicString",{get(){return c||=new qr(r)},configurable:!0});let l=e.pluginContextData.getOutputOptions(a),u=t.call(Q(e,n),r,cr(i),l,s);return T(u)?Promise.resolve(u).then(e=>ra(e,l)):ra(u,l)},filter:Ai(n.filter)}))}function ra(e,t){if(e!=null){if(e instanceof qr)return{code:e.toString(),map:ta(e,t)};if(typeof e==`string`)return{code:e};if(e.code instanceof qr){let n=e.code,r=n.toString();return e.map===null?{code:r,map:null}:e.map===void 0?{code:r,map:ta(n,t)}:{code:r,map:gt(e.map)}}return e.map===null?{code:e.code,map:null}:{code:e.code,map:gt(e.map)}}}function ia(e){return X(e.plugin.augmentChunkHash,({handler:t})=>({plugin:(n,r)=>t.call(Q(e,n),cr(r))}))}function aa(e){return X(e.plugin.resolveFileUrl,({handler:t})=>({plugin:(n,r)=>t.call(Q(e,n),r)}))}function oa(e){return X(e.plugin.renderError,({handler:t})=>({plugin:(n,r)=>Ft(t.call(Q(e,n),jt(r)))}))}function sa(e,t,n){let r={updated:new Map,deleted:new Set},i=Q(e,t);return{changed:r,context:i,output:br(i,kt(n),r,e.pluginContextData.outputCodeCache)}}function ca(e){return X(e.plugin.generateBundle,({handler:t})=>({plugin:(n,r,i,a)=>{let{changed:o,context:s,output:c}=sa(e,n,r),l=t.call(s,e.pluginContextData.getOutputOptions(a),c,i);return T(l)?Promise.resolve(l).then(()=>xr(o,c)):xr(o,c)}}))}function la(e){return X(e.plugin.writeBundle,({handler:t})=>({plugin:(n,r,i)=>{let{changed:a,context:o,output:s}=sa(e,n,r),c=t.call(o,e.pluginContextData.getOutputOptions(i),s);return T(c)?Promise.resolve(c).then(()=>xr(a,s)):xr(a,s)}}))}function ua(e){return X(e.plugin.closeBundle,({handler:t})=>({plugin:(n,r)=>Ft(t.call(Q(e,n),r?jt(r):void 0))}))}function da(e,t){return X(e.plugin[t],({handler:t})=>({plugin:(n,r)=>typeof t==`string`?t:t.call(Q(e,n),cr(r))}))}function fa(e){return X(e.plugin.hotUpdate,({handler:t})=>({plugin:(n,r)=>{let i=t.call(Q(e,n),{type:r.kind,file:r.file,modules:r.modules});return T(i)?Promise.resolve(i).then(e=>e??void 0):i??void 0}}))}function pa(e){return X(e.plugin.watchChange,({handler:t})=>({plugin:(n,r,i)=>Ft(t.call(Q(e,n),r,{event:i}))}))}function ma(e){return X(e.plugin.closeWatcher,({handler:t})=>({plugin:n=>Ft(t.call(Q(e,n)))}))}var ha=class{bitflag=BigInt(0);constructor(){}union(e){this.bitflag|=BigInt(e)}inner(){return Number(this.bitflag)}};function ga(e){let t=new ha;return e.buildStart&&t.union(1),e.resolveId&&t.union(2),e.resolveDynamicImport&&t.union(4),e.load&&t.union(8),e.transform&&t.union(16),e.moduleParsed&&t.union(32),e.buildEnd&&t.union(64),e.renderStart&&t.union(128),e.renderError&&t.union(256),e.renderChunk&&t.union(512),e.augmentChunkHash&&t.union(1024),e.generateBundle&&t.union(2048),e.writeBundle&&t.union(4096),e.closeBundle&&t.union(8192),e.watchChange&&t.union(16384),e.closeWatcher&&t.union(32768),e.banner&&t.union(65536),e.footer&&t.union(131072),e.intro&&t.union(262144),e.outro&&t.union(524288),e.resolveFileUrl&&t.union(1048576),e.hotUpdate&&t.union(2097152),t}var _a=.01,va=new WeakMap;function ya(e){let t=va.get(e);return t===void 0&&(t={costs:new Map,warnedMissingGroupLabels:new Set,busyMs:0,inFlight:0,busyStart:0},va.set(e,t)),t}function ba(e,t,n){let r=e.costs.get(t.key);r===void 0&&(r=new Map,e.costs.set(t.key,r));let i=r.get(n);return i===void 0&&(i={owner:t.name,kind:t.kind,hookName:n,calls:0,ms:0,maxMs:0,inFlight:0,maxInFlight:0,overlapMs:0,lastChange:0},r.set(n,i)),i}function xa(e,t){e.inFlight>1&&(e.overlapMs+=(e.inFlight-1)*(t-e.lastChange)),e.lastChange=t}function Sa(e,t,n){let r=performance.now();xa(t,r),--t.inFlight;let i=r-n;t.ms+=i,i>t.maxMs&&(t.maxMs=i),--e.inFlight,e.inFlight===0&&(e.busyMs+=r-e.busyStart)}function Ca(e,t,n,r,i=wa){if(e===void 0)return i===wa?r:function(...e){try{let t=r.apply(this,e);return T(t)?Promise.resolve(t).catch(t=>i(t,e)):t}catch(t){return i(t,e)}};let a=ba(e,t,n);return function(...t){let n=performance.now();xa(a,n),a.calls+=1,a.inFlight+=1,a.inFlight>a.maxInFlight&&(a.maxInFlight=a.inFlight),e.inFlight===0&&(e.busyStart=n),e.inFlight+=1;let o;try{if(o=r.apply(this,t),typeof o?.then==`function`)return Promise.resolve(o).then(t=>(Sa(e,a,n),t),r=>(Sa(e,a,n),i(r,t)))}catch(r){return Sa(e,a,n),i(r,t)}return Sa(e,a,n),o}}function wa(e){throw e}var $={key:Symbol(`output options`),name:`output options`,kind:`outputOption`},Ta={key:Symbol(`input options`),name:`input options`,kind:`inputOption`};function Ea(e,t,n,r){return typeof r==`function`?Ca(e,t,n,r):r}function Da(e){let t=va.get(e);if(t===void 0)return{busyMs:0,rows:[]};let n=[];for(let e of t.costs.values())for(let t of e.values())t.calls!==0&&n.push({owner:t.owner,kind:t.kind,hook:t.hookName,calls:t.calls,ms:t.ms,maxMs:t.maxMs,maxInFlight:t.maxInFlight,overlapMs:t.overlapMs,rankable:t.overlapMs<=t.ms*_a});return{busyMs:t.busyMs,rows:n}}function Oa(e,t,n,r,i,a,o,s,c){let l={plugin:e,options:t,outputOptions:n,pluginContextData:r,onLog:a,logLevel:o,watchMode:s,normalizedOutputPlugins:i,contextSharedParts:pn(a,o,e.name,s)},{plugin:u,meta:d}=zi(l),{plugin:f,meta:p,filter:ee}=Vi(l),{plugin:m,meta:te}=Ui(l),{plugin:ne,meta:h}=Bi(l),{plugin:re,meta:ie,filter:ae}=qi(l),{plugin:oe,meta:se}=$i(l),{plugin:ce,meta:le,filter:g}=Yi(l),{plugin:ue,meta:de,filter:fe}=na(l),{plugin:pe,meta:_}=ia(l),{plugin:me,meta:he}=aa(l),{plugin:ge,meta:_e}=ea(l),{plugin:ve,meta:ye}=oa(l),{plugin:v,meta:be}=ca(l),{plugin:xe,meta:Se}=la(l),{plugin:Ce,meta:we}=ua(l),{plugin:y,meta:b}=da(l,`banner`),{plugin:Te,meta:Ee}=da(l,`footer`),{plugin:De,meta:Oe}=da(l,`intro`),{plugin:ke,meta:Ae}=da(l,`outro`),{plugin:je,meta:x}=pa(l),{plugin:Me,meta:Ne}=fa(l),{plugin:Pe,meta:S}=ma(l),Fe=ga(e).inner(),C={name:e.name,buildStart:u,buildStartMeta:d,resolveId:f,resolveIdMeta:p,resolveIdFilter:ee,resolveDynamicImport:m,resolveDynamicImportMeta:te,buildEnd:ne,buildEndMeta:h,transform:re,transformMeta:ie,transformFilter:ae,moduleParsed:oe,moduleParsedMeta:se,load:ce,loadMeta:le,loadFilter:g,renderChunk:ue,renderChunkMeta:de,renderChunkFilter:fe,augmentChunkHash:pe,augmentChunkHashMeta:_,resolveFileUrl:me,resolveFileUrlMeta:he,renderStart:ge,renderStartMeta:_e,renderError:ve,renderErrorMeta:ye,generateBundle:v,generateBundleMeta:be,writeBundle:xe,writeBundleMeta:Se,closeBundle:Ce,closeBundleMeta:we,banner:y,bannerMeta:b,footer:Te,footerMeta:Ee,intro:De,introMeta:Oe,outro:ke,outroMeta:Ae,watchChange:je,watchChangeMeta:x,hotUpdate:Me,hotUpdateMeta:Ne,closeWatcher:Pe,closeWatcherMeta:S,hookUsage:Fe};return ka(C,{key:e,name:C.name,kind:`plugin`},c)}function ka(e,t,n){for(let r of[`buildStart`,`resolveId`,`resolveDynamicImport`,`buildEnd`,`transform`,`moduleParsed`,`load`,`renderChunk`,`augmentChunkHash`,`resolveFileUrl`,`renderStart`,`renderError`,`generateBundle`,`writeBundle`,`closeBundle`,`banner`,`footer`,`intro`,`outro`,`watchChange`,`hotUpdate`,`closeWatcher`]){let i=e[r];i&&(e[r]=Ca(n,t,r,i,(t,n)=>b(y(t,e.name,{hook:r,id:r===`transform`?n[2]:void 0}))))}return e}function Aa(e){let t=e.transform,n=t?.define?Object.entries(t.define):void 0,r=t?.inject,i=t?.dropLabels,a;if(t){let{define:e,inject:n,dropLabels:r,...i}=t;Object.keys(i).length>0&&(i.jsx===!1&&(i.jsx=`disable`),a=i)}return{define:n,inject:r,dropLabels:i,oxcTransformOptions:a}}function ja(e=`localhost`,t=3e3){return`// @ts-check

class Module {
  /**
   * @type {{ exports: any }}
   */
  exportsHolder = { exports: null };
  /**
   * @type {string}
   */
  id;
  /**
   * A CommonJS module registers its raw \`module.exports\`; \`requestLazy\` builds the \`__toESM\`
   * view on top. ESM registers its namespace, used as is.
   * @type {boolean}
   */
  isCommonJs = false;
  /**
   * The session number, when the module had one as it registered. A number never changes.
   * @type {number | undefined}
   */
  num = undefined;

  /**
   * @param {string} id
   */
  constructor(id) {
    this.id = id;
  }

  get exports() {
    return this.exportsHolder.exports;
  }
}

/**
 * Compiler-emitted module-graph delta — topology (static + dynamic edges).
 * \`ids[0, localCount)\` are the modules this payload carries; \`ids[localCount, …)\` are foreign edge targets.
 * \`edges[i]\` / \`dynamicEdges[i]\` are the static / dynamic-\`import()\` out-edges of \`ids[i]\`.
 * \`bindings[i][j]\` are the export names \`ids[i]\` imports through \`edges[i][j]\`. \`bindings\` holds
 * only some rows; a missing row, or a missing or \`null\` entry, means the whole namespace.
 * \`dynamicEdges\` also holds only some rows; a missing row means no dynamic edges.
 * \`nums[i]\` is the session number of \`ids[i]\`, foreign edge targets included. Requests name
 * modules by these numbers.
 * \`epoch\` tells dev engines apart. Only full-build rows carry it. A payload's rows get the
 * payload's generation from \`beginPayload\`. The generation of a full-build output comes from
 * \`setOutputGeneration\`.
 * \`entries\` lists the rows whose module is an entry.
 * @typedef {{ ids: string[], localCount: number, edges: number[][], bindings?: Record<number, (string[] | null)[]>, dynamicEdges?: Record<number, number[]>, nums?: number[], epoch?: number, entries?: number[] }} ModuleGraphDelta
 */

/**
 * @typedef {Object} DevRuntimeHooks
 * @property {(moduleId: string) => any} createModuleHotContext
 * @property {(moduleId: string) => void} onModuleCacheRemoval
 * @property {(moduleId: string) => void} [onMissingFactory]
 * @property {(reason: string) => void} [onReloadNeeded]
 * @property {() => void} [onCaughtUp]
 * @property {(url: string) => void} [onPayloadReleased] Called at most once for each URL that
 * \`pullPatch\` imported. A host that keeps something per payload, such as its sourcemap, can drop
 * it then. It is called when the payload ran with this request's nonce, its import settled, and
 * nothing from it is left: no factory it installed is installed (a newer factory replaced it, or
 * \`markStale\` dropped it), and no module that one of its factories ran is in the module cache. A
 * closure that outlives its module, such as an event handler, is not tracked. A failed import is
 * released when it settles. An import that ran no payload for this nonce (a reload body, or a
 * server that did not get \`n\`) is never released, because the runtime cannot know what it
 * installed. An error the hook throws is logged, so it cannot stop the payload or the update that
 * released it.
 */

/**
 * One update a client missed, sent at the start of a payload when the server is at a newer
 * generation than the request's \`g\`. It acts like the push the client did not get. A missing
 * \`changedIds\` is empty.
 * @typedef {{ gen: number, changedIds?: string[], staleIds: string[] }} HmrMissedUpdate
 */

/**
 * The object \`beginPayload\` returns. A payload calls these instead of the runtime's own methods,
 * so its rows, factories and catch-up all carry the payload's generation.
 * @typedef {{ catchUp(missed: HmrMissedUpdate[]): void, registerGraph(delta: ModuleGraphDelta): void, registerFactory(id: string, fn: (id: string) => void): void }} PayloadScope
 */

/**
 * A payload that \`pullPatch\` imports. \`uses\` counts its installed factories and the modules in the
 * module cache that its factories ran. \`loading\` is true until its import settled, and \`ran\` is
 * true once a payload called \`beginPayload\` with its nonce.
 * @typedef {{ url: string, uses: number, loading: boolean, ran: boolean }} PulledPayload
 */

/**
 * What \`ensureRunnable\` found. \`caught-up\`: a payload brought news of updates the client
 * missed, so the caller walks again with \`changedIds\` added to its changed modules.
 * @typedef {{ type: 'ready' } | { type: 'caught-up', changedIds: string[] } | { type: 'reload', reason: string }} EnsureRunnableResult
 */

/**
 * @param {Uint8Array} bytes
 * @param {number} length
 * @returns {string}
 */
function toBase64Url(bytes, length) {
  let binary = '';
  for (let i = 0; i < length; i += 0x2000) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, Math.min(i + 0x2000, length))));
  }
  return btoa(binary).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
}

/** The number of set bits of each byte value. */
const BIT_COUNTS = Uint8Array.from({ length: 256 }, (_, byte) => {
  let count = 0;
  for (let rest = byte; rest; rest >>= 1) count += rest & 1;
  return count;
});

/**
 * @param {number} gap
 */
function varintLength(gap) {
  return gap < 0x80 ? 1 : gap < 0x4000 ? 2 : gap < 0x200000 ? 3 : gap < 0x10000000 ? 4 : 5;
}

/**
 * A set of module numbers in the request format: the shorter of two forms, each base64url
 * without padding after a one-character prefix (equal length picks \`b\`). \`b\` is a bitset: bit
 * \`n\` is set for number \`n\`, bytes in little-endian bit order. \`d\` is the sorted numbers as
 * LEB128 varints of their gaps: the first number, then each number minus the one before it. An
 * empty set is \`''\`. See internal-docs/hmr/design.md.
 *
 * Both forms come from the bitset, so the numbers need no sort.
 */
class NumSet {
  /**
   * @param {number} maxNum the highest number that can be added
   */
  constructor(maxNum) {
    this.bits = new Uint8Array((maxNum >> 3) + 1);
    /** The bytes up to the last nonzero one. */
    this.length = 0;
  }

  /**
   * @param {number | undefined} num
   */
  add(num) {
    // The server treats a module with no number as not executed and not held, which can only
    // add modules to the payload.
    if (num === undefined) return;
    const byte = num >> 3;
    this.bits[byte] |= 1 << (num & 7);
    if (byte >= this.length) this.length = byte + 1;
  }

  /** @returns {string} */
  encode() {
    const { bits, length } = this;
    if (length === 0) return '';
    let members = 0;
    for (let byte = 0; byte < length; byte++) members += BIT_COUNTS[bits[byte]];
    // Each gap takes at least one byte, and base64 grows with the byte count.
    if (members >= length) return \`b\${toBase64Url(bits, length)}\`;
    let gapsLength = 0;
    let previous = 0;
    for (let byte = 0; byte < length; byte++) {
      for (let value = bits[byte], bit = 0; value; value >>= 1, bit++) {
        if (value & 1) {
          const num = byte * 8 + bit;
          gapsLength += varintLength(num - previous);
          previous = num;
        }
      }
    }
    if (gapsLength >= length) return \`b\${toBase64Url(bits, length)}\`;
    const gaps = new Uint8Array(gapsLength);
    let at = 0;
    previous = 0;
    for (let byte = 0; byte < length; byte++) {
      for (let value = bits[byte], bit = 0; value; value >>= 1, bit++) {
        if (value & 1) {
          const num = byte * 8 + bit;
          let gap = num - previous;
          previous = num;
          while (gap >= 0x80) {
            gaps[at++] = (gap & 0x7f) | 0x80;
            gap >>>= 7;
          }
          gaps[at++] = gap;
        }
      }
    }
    return \`d\${toBase64Url(gaps, gapsLength)}\`;
  }
}

/**
 * The last nonce \`n\` of a pull request. It makes each request URL unique: the browser keeps one
 * module record per URL, and a host keys what it keeps per payload by the URL. It is shared by
 * every runtime in the realm, not kept per runtime: Vite's module runner makes a new runtime on a
 * full reload, while code from before the reload can still pull through the old one.
 */
let lastRequestNonce = 0;

export class MissingFactoryError extends Error {
  /**
   * @param {string} id
   */
  constructor(id) {
    super(\`No factory registered for module \${id}\`);
    this.id = id;
  }
}

export class DevRuntime {
  /**
   * An id the dev client may use in its own messages. The runtime does not use it.
   * @type {string}
   */
  clientId;

  /**
   * @param {string} [clientId]
   */
  constructor(clientId = '') {
    this.clientId = clientId;
  }

  /**
   * Static import edges from \`registerGraph\` — entries persist across \`removeModuleCache\`
   * and change only by replacement from a newer payload (last write wins).
   * \`bindings\` is the payload row as sent; \`getImportedBindings\` resolves a missing entry.
   * @type {Map<string, { edges: string[], bindings: (string[] | null)[] | undefined }>}
   */
  staticImports = new Map();
  /**
   * Reverse index over the static imports.
   * @type {Map<string, Set<string>>}
   */
  importers = new Map();
  /**
   * Dynamic \`import()\` edges from \`registerGraph\`, keyed by importer — mirror of
   * \`staticImports\` for the dynamic reverse index.
   * @type {Map<string, { edges: string[] }>}
   */
  dynamicImports = new Map();
  /**
   * Reverse index over the dynamic imports.
   * @type {Map<string, Set<string>>}
   */
  dynamicImporters = new Map();
  /** @type {Set<string>} */
  entries = new Set();
  /**
   * The module cache. Membership means "this module's side effects ran in this tab" —
   * registration is emitted ahead of every module body, and nothing un-registers on
   * unwind, so a factory that throws mid-body stays registered. A \`Map\` rather than a
   * plain object: HMR eviction deletes entries, and a \`delete\` on an object drops V8
   * into dictionary mode, taxing every later lookup on the hottest read path.
   * @type {Map<string, Module>}
   */
  moduleCache = new Map();
  /**
   * Re-runnable factories from pulled payloads. The initial bundle stays
   * scope-hoisted and contributes none.
   * @type {Map<string, (id: string) => void>}
   */
  factories = new Map();
  /**
   * The ids of \`factories\` whose module is not in the module cache. A request names only these
   * factories and those of the update, and there are few of them.
   * @type {Set<string>}
   */
  factoriesNotRun = new Set();
  /**
   * The generation of the payload whose row each id has. A late payload (a slow lazy load after
   * an HMR patch) must not replace a row from a newer one. Full-build rows have no entry.
   * @type {Map<string, number>}
   */
  rowGens = new Map();
  /**
   * For each id, the larger of the generation of the installed factory and the floor that
   * \`markStale\` set, so a payload rendered before an update cannot install an old factory. It is
   * kept apart from \`rowGens\`: a full-build row must not lower this floor.
   * @type {Map<string, number>}
   */
  factoryGens = new Map();
  /**
   * The payloads that \`pullPatch\` is importing, by the nonce of their request. A payload passes
   * its nonce to \`beginPayload\`. Two imports can overlap, so "the payload that started last" is not
   * enough to tell them apart.
   * @type {Map<number, PulledPayload>}
   */
  pulledPayloads = new Map();
  /**
   * The payload that registered each installed factory, for factories from \`pullPatch\` imports.
   * @type {Map<string, PulledPayload>}
   */
  factoryPayloads = new Map();
  /**
   * The payload whose factory ran each module in the module cache, for factories from \`pullPatch\`
   * imports. A module keeps running that code after its factory is replaced or dropped.
   * @type {Map<string, PulledPayload>}
   */
  modulePayloads = new Map();
  /** The generation of the newest payload that ran. */
  lastPayloadGen = -1;
  /**
   * Session numbers of the modules, from \`registerGraph\`. A request names modules by them.
   * @type {Map<string, number>}
   */
  nums = new Map();
  /** The highest number in \`nums\`. */
  maxNum = -1;
  /**
   * The epoch of the dev engine whose output this page runs. Set by the first full-build rows.
   * @type {number | undefined}
   */
  epoch = undefined;
  /**
   * The newest generation up to which this client heard of every update. Every factory it holds
   * is fresh as of this generation. It starts at the generation of the output the page loaded
   * (\`setOutputGeneration\`). A push raises it only to the next generation, and a catch-up to the
   * server's generation. -1 means the client does not know the generation of its output: then a
   * request leaves out \`g\`, and the dev engine uses the generation of its last output.
   */
  knownGen = 0;
  /**
   * The newest generation a push announced. When it is above \`knownGen\`, the client missed an
   * update, and \`ensureRunnable\` asks the server for the catch-up.
   */
  pushedGen = 0;
  /**
   * The newest generation whose changes the client walked and applied. A push at or below it
   * only marks modules stale.
   */
  appliedGen = 0;
  /**
   * Changed ids from catch-ups that no walk handled yet, each with the generation of the update
   * that changed it. \`ensureRunnable\` hands them to its caller.
   * @type {Map<string, number>}
   */
  caughtUpChangedIds = new Map();
  /**
   * Modules whose factory \`markStale\` dropped and that did not run, while a module that ran
   * reaches them through static imports (\`isDroppedDep\`). A \`require()\` inside a function runs
   * such a module later, and it cannot wait for a request. So the next pull asks for them again
   * (\`refetchDropped\` when no update pulls).
   * @type {Set<string>}
   */
  droppedDeps = new Set();
  /** @type {Promise<void> | undefined} */
  refetching = undefined;
  /**
   * A query longer than this is sent first in a POST body to \`haveUrl()\`, and the request URL
   * carries only the token that the server answers. Node's default header limit (16 KiB for the
   * request line and all headers) answers a longer request with 431, and the other headers need
   * room too. A client with no such limit sets \`Infinity\`.
   * @type {number}
   */
  maxQueryLength = 6000;
  /**
   * Counts \`registerModule\` calls. A module that ran while the HMR client waited may import a
   * module of the update, so the client walks again when the count changed.
   */
  registerCount = 0;
  /**
   * Set when the server answered a request with a reload. The server cannot serve this client
   * any more, so nothing requests again.
   * @type {string | undefined}
   */
  reloadReason = undefined;
  /**
   * Installed by the dev client at boot. The runtime is a store + executor and makes
   * no HMR decisions; accepting, disposing, and reloading live behind these hooks.
   * @type {DevRuntimeHooks | null}
   */
  hooks = null;

  /**
   * The first statement of every payload: \`const __rolldown_payload__ =
   * __rolldown_runtime__.beginPayload(gen, nonce)\`. \`gen\` is the server's generation when it
   * rendered the payload, and every row, factory and catch-up of the payload is as of \`gen\`.
   * \`nonce\` is the \`n\` of the request, so the runtime knows which of its pulls the payload
   * answers. The server leaves it out when the request has no \`n\`.
   * @param {number} gen
   * @param {number} [nonce]
   * @returns {PayloadScope}
   */
  beginPayload(gen, nonce) {
    // A client with no known generation asked without \`g\`; this payload answers as of \`gen\`.
    if (this.knownGen < 0) this.knownGen = gen;
    if (gen > this.lastPayloadGen) this.lastPayloadGen = gen;
    const payload = nonce === undefined ? undefined : this.pulledPayloads.get(nonce);
    if (payload) payload.ran = true;
    return {
      catchUp: (missed) => this.catchUp(gen, missed),
      registerGraph: (delta) => this.registerGraph(delta, gen),
      registerFactory: (id, fn) => {
        this.registerFactory(id, fn, gen, payload);
      },
    };
  }

  /**
   * Full-build chunks call this with no \`gen\`. Their code runs right away, so their rows always
   * replace the old ones. A payload's rows (through \`beginPayload\`) replace only rows of an
   * older or the same generation.
   * @param {ModuleGraphDelta} delta
   * @param {number} [gen]
   */
  registerGraph(delta, gen) {
    // Gen 0 is a real payload generation, so test for \`undefined\`, not for a falsy value.
    const isBuildRows = gen === undefined;
    if (isBuildRows && this.epoch === undefined && delta.epoch !== undefined) {
      // The first full-build rows describe the output this page loaded.
      this.epoch = delta.epoch;
    }
    // A number never changes for an id, so a row dropped below as older still gives its number.
    delta.nums?.forEach((num, i) => {
      this.nums.set(delta.ids[i], num);
      if (num > this.maxNum) this.maxNum = num;
    });
    for (let i = 0; i < delta.localCount; i++) {
      const id = delta.ids[i];
      if (isBuildRows) {
        this.rowGens.delete(id);
      } else {
        if (gen < (this.rowGens.get(id) ?? 0)) continue;
        this.rowGens.set(id, gen);
      }
      const edges = delta.edges[i].map((j) => delta.ids[j]);
      for (const target of this.staticImports.get(id)?.edges ?? []) {
        this.importers.get(target)?.delete(id);
      }
      for (const target of edges) {
        let importerSet = this.importers.get(target);
        if (!importerSet) {
          importerSet = new Set();
          this.importers.set(target, importerSet);
        }
        importerSet.add(id);
      }
      this.staticImports.set(id, { edges, bindings: delta.bindings?.[i] });

      // Dynamic \`import()\` edges are maintained in a parallel reverse index with the same
      // last-write-wins bookkeeping; \`getImporters\` unions the two.
      const dynamicEdges = (delta.dynamicEdges?.[i] ?? []).map((j) => delta.ids[j]);
      for (const target of this.dynamicImports.get(id)?.edges ?? []) {
        this.dynamicImporters.get(target)?.delete(id);
      }
      for (const target of dynamicEdges) {
        let importerSet = this.dynamicImporters.get(target);
        if (!importerSet) {
          importerSet = new Set();
          this.dynamicImporters.set(target, importerSet);
        }
        importerSet.add(id);
      }
      this.dynamicImports.set(id, { edges: dynamicEdges });

      if (delta.entries?.includes(i)) {
        this.entries.add(id);
      } else {
        this.entries.delete(id);
      }
    }
  }

  /**
   * Payloads call this through \`beginPayload\`, which passes the payload's generation and, for a
   * payload that \`pullPatch\` imports, the payload.
   * @param {string} id
   * @param {(id: string) => void} fn
   * @param {number} [gen]
   * @param {PulledPayload} [payload]
   * @returns {boolean} whether the factory was installed
   */
  registerFactory(id, fn, gen = 0, payload = undefined) {
    if (gen < (this.factoryGens.get(id) ?? 0)) return false;
    this.factoryGens.set(id, gen);
    this.factories.set(id, fn);
    if (!this.moduleCache.has(id)) this.factoriesNotRun.add(id);
    this.setPayloadOf(this.factoryPayloads, id, payload);
    return true;
  }

  /**
   * Records \`payload\` for \`id\` in \`payloads\` (\`factoryPayloads\` or \`modulePayloads\`), or no
   * payload. The payload recorded before is released when that was its last use.
   * @internal
   * @param {Map<string, PulledPayload>} payloads
   * @param {string} id
   * @param {PulledPayload | undefined} payload
   */
  setPayloadOf(payloads, id, payload) {
    const previous = payloads.get(id);
    if (payload) {
      payload.uses++;
      payloads.set(id, payload);
    } else {
      payloads.delete(id);
    }
    if (previous) {
      previous.uses--;
      this.releaseIfUnused(previous);
    }
  }

  /**
   * @internal
   * @param {PulledPayload} payload
   */
  releaseIfUnused(payload) {
    if (!payload.loading && payload.ran && payload.uses === 0) this.releasePayload(payload.url);
  }

  /**
   * The release runs inside a payload, a push or an update, so an error from the host's hook is
   * logged instead of stopping them.
   * @internal
   * @param {string} url
   */
  releasePayload(url) {
    try {
      this.hooks?.onPayloadReleased?.(url);
    } catch (error) {
      console.error(error);
    }
  }

  /**
   * @param {string} id
   * @param {{ exports: any }} [exportsHolder]
   * @param {boolean | 0 | 1} [isCommonJs]
   */
  registerModule(id, exportsHolder = { exports: {} }, isCommonJs = false) {
    const previous = this.moduleCache.get(id);
    // A factory runs only for a module that is not in the cache, so a full-build chunk runs
    // this module again. See internal-docs/hmr/design.md (plain \`import()\`). Vite's module
    // runner can register an external again with the same exports, which is harmless.
    if (previous && previous.exports !== exportsHolder.exports) {
      console.warn(
        \`[rolldown] Module \${id} ran a second time. Modules that imported it before keep the first instance.\`,
      );
    }
    const module = new Module(id);
    module.num = this.nums.get(id);
    module.exportsHolder = exportsHolder;
    module.isCommonJs = !!isCommonJs;
    this.moduleCache.set(id, module);
    this.factoriesNotRun.delete(id);
    this.registerCount++;
  }

  /**
   * @param {string} id
   * @returns {string[]}
   */
  getImporters(id) {
    // Static ∪ dynamic importers — the boundary walk treats both kinds the same (parity
    // with Vite \`node.importers\` / webpack \`module.parents\`). Deduped so a module that
    // imports \`id\` both statically and via \`import()\` appears once.
    const dynamic = this.dynamicImporters.get(id);
    if (!dynamic || dynamic.size === 0) {
      return [...(this.importers.get(id) ?? [])];
    }
    return [...new Set([...(this.importers.get(id) ?? []), ...dynamic])];
  }

  /**
   * \`"*"\` means the whole namespace, an empty list a side-effect-only import, \`undefined\` no edge.
   * @param {string} importer
   * @param {string} id
   * @returns {string[] | undefined}
   */
  getImportedBindings(importer, id) {
    const record = this.staticImports.get(importer);
    const j = record ? record.edges.indexOf(id) : -1;
    const names = j === -1 ? undefined : (record?.bindings?.[j] ?? ['*']);
    if (!this.dynamicImports.get(importer)?.edges.includes(id)) {
      return names;
    }
    if (!names) return ['*'];
    return names.includes('*') ? names : [...names, '*'];
  }

  /**
   * @param {string} id
   */
  isEntry(id) {
    return this.entries.has(id);
  }

  /**
   * @param {string} id
   */
  isExecuted(id) {
    return this.moduleCache.has(id);
  }

  /**
   * @param {string} id
   */
  hasFactory(id) {
    return this.factories.has(id);
  }

  /**
   * Module-cache delete only — static imports and factories persist. Removal is what
   * re-arms a cache-gated factory for \`initModule\`.
   * @param {string} id
   */
  removeModuleCache(id) {
    this.moduleCache.delete(id);
    this.setPayloadOf(this.modulePayloads, id, undefined);
    if (this.factories.has(id)) this.factoriesNotRun.add(id);
    // \`registerModule\` installs a fresh namespace on every run, so a kept memo would hand a
    // later \`import()\` the pre-edit exports forever.
    this.lazyRequests.delete(id);
    this.hooks?.onModuleCacheRemoval(id);
  }

  /**
   * The one re-execution gate: registered → return the live exports; otherwise run the
   * mapped factory (which registers itself first, then runs the body).
   * @param {string} id
   */
  initModule(id) {
    if (this.moduleCache.has(id)) {
      return this.loadExports(id);
    }
    const factory = this.factories.get(id);
    if (!factory) {
      this.hooks?.onMissingFactory?.(id);
      throw new MissingFactoryError(id);
    }
    // Recorded before the run: the factory registers the module first, and a body that throws
    // leaves it registered.
    this.setPayloadOf(this.modulePayloads, id, this.factoryPayloads.get(id));
    factory(id);
    return this.loadExports(id);
  }

  /**
   * @param {string} id
   */
  loadExports(id) {
    const module = this.moduleCache.get(id);
    if (module) {
      return module.exportsHolder.exports;
    } else {
      console.warn(\`Module \${id} not found\`);
      return {};
    }
  }

  /** @type {Map<string, Promise<any>>} */
  lazyRequests = new Map();

  /**
   * The entry point for a lazy \`import()\`. \`id\` is the module the boundary stands for. When the
   * client cannot run it yet, it pulls with \`id\` as a lazy root (\`l\`): the server compiles the
   * route on its first visit, then answers like any pull.
   *
   * Nothing is registered under the boundary id, deliberately. A cache entry with no factory
   * behind it reads as "executed" to the HMR boundary walk, and \`applyUpdate\` turns an
   * updated-but-factory-less module into a full page reload.
   *
   * A failed load (a failed request, or a factory still missing after two requests) is not
   * memoized, so the next \`import()\` asks again, for example after the user fixed the file. An
   * error thrown by the module's body is memoized, matching \`import()\` of a module that threw:
   * a factory registers its module before running its body, so running \`initModule\` again would
   * return half-initialized exports as success.
   *
   * A client that missed an update requests first, so it does not run a factory it holds before
   * the catch-up.
   *
   * A CommonJS module resolves to its \`__toESM\` view, as in a production build. The runtime
   * decides from the registration: the importer is compiled before the importee is in the
   * graph. \`isNodeMode\` is the importer's choice, so the view is built per call, not memoized.
   *
   * @param {string} id
   * @param {boolean | 0 | 1} [isNodeMode]
   * @returns {Promise<any>}
   */
  requestLazy(id, isNodeMode) {
    let pending = this.lazyRequests.get(id);
    if (!pending) {
      // Factories outlive \`removeModuleCache\`, so an evicted module can be re-run without the
      // server — and must be, since the memo went with the cache entry. \`Promise.resolve\` keeps
      // a synchronous \`initModule\` throw from escaping the call site.
      const loaded = Promise.resolve().then(async () => {
        // A payload can arrive without a module the client dropped while it was on the way.
        // The second request describes the client as it is now.
        for (let loads = 0; loads < 2 && this.needsRequest(id); loads++) {
          this.throwIfReloadNeeded();
          // Every row set gives a number to the targets of its dynamic edges, so a module that
          // ran an \`import()\` of \`id\` got the number of \`id\`.
          if (!this.nums.has(id)) break;
          await this.pullPatch(new Set(), new Set([id]));
        }
        this.throwIfMissing([id]);
      });
      const started = loaded.then(() => {
        try {
          return this.initModule(id);
        } finally {
          this.notifyCaughtUp();
        }
      });
      pending = started;
      loaded.catch(() => {
        if (this.lazyRequests.get(id) === started) this.lazyRequests.delete(id);
        this.notifyCaughtUp();
      });
      this.lazyRequests.set(id, pending);
    }

    return pending.then((exports) =>
      this.moduleCache.get(id)?.isCommonJs ? this.__toESM(exports, isNodeMode) : exports,
    );
  }

  /**
   * The entry point for a plain (not lazy) \`import()\` in a factory. Its target is not a static
   * dep, so the payload that carried the importer did not carry it: the client may have never
   * run it nor received its factory. Then the client pulls it, with the target as the update
   * root, and runs it. Like \`requestLazy\`, it gives up after two pulls and requests a reload, and
   * a failed pull rejects.
   * @param {string} id
   * @returns {Promise<any>}
   */
  loadDynamic(id) {
    if (!this.needsRequest(id)) {
      try {
        return Promise.resolve(this.initModule(id));
      } catch (error) {
        return Promise.reject(error);
      }
    }
    return this.pullAndInit(id);
  }

  /**
   * @internal
   * @param {string} id
   */
  async pullAndInit(id) {
    const roots = new Set([id]);
    try {
      for (let pulls = 0; pulls < 2 && this.needsRequest(id); pulls++) {
        this.throwIfReloadNeeded();
        await this.pullPatch(roots);
      }
      this.throwIfMissing(roots);
      return this.initModule(id);
    } finally {
      this.notifyCaughtUp();
    }
  }

  /**
   * Whether \`id\` needs a request before it runs outside an update: something its run reaches is
   * missing, or the client missed an update, so a factory it holds may be old.
   * @internal
   * @param {string} id
   */
  needsRequest(id) {
    return !this.isRunnableHere(id) || this.missedUpdate();
  }

  /**
   * @internal
   * @param {Iterable<string>} roots
   */
  throwIfMissing(roots) {
    const missing = this.findMissing(roots, new Set(), false);
    if (missing !== undefined) {
      this.throwIfReloadNeeded();
      this.hooks?.onMissingFactory?.(missing);
      throw new MissingFactoryError(missing);
    }
  }

  /**
   * A request outside an update (a lazy load, a dynamic import, a refetch) can bring a
   * catch-up. Its changes would wait for the next push, and the page would run their old code
   * until then. So the client is told, and it runs them as an update. Called once the request
   * settled: after the module ran, or after the request failed, so the update does not race with
   * the module.
   * @internal
   */
  notifyCaughtUp() {
    if (this.hasCaughtUpChanges()) this.hooks?.onCaughtUp?.();
  }

  /**
   * Whether a catch-up brought changes that no walk handled yet. A catch-up can land after an
   * update of the same generation became ready but before it applied. That update runs those
   * changes, so ids at or below \`appliedGen\` are dropped here.
   */
  hasCaughtUpChanges() {
    for (const [id, gen] of this.caughtUpChangedIds) {
      if (gen <= this.appliedGen) this.caughtUpChangedIds.delete(id);
    }
    return this.caughtUpChangedIds.size > 0;
  }

  /**
   * Whether \`id\` can run without the server: every module its run reaches through static
   * imports already ran or has a factory. A factory alone is not enough, because a patch
   * can ship a module without the static imports it never needed (#11028).
   * @internal
   * @param {string} id
   */
  isRunnableHere(id) {
    return this.findMissing([id], new Set(), false) === undefined;
  }

  /**
   * Whether the update \`updateIds\` can run: its modules are removed from the module cache and
   * run again, so they count as not executed.
   * @param {Set<string>} updateIds
   */
  canRun(updateIds) {
    return this.findMissing(updateIds, updateIds, true) === undefined;
  }

  /**
   * The first module that a run of \`roots\` reaches through static imports and that has no
   * factory. Modules in \`updateIds\` count as not executed. With \`needsRow\`, a module with no
   * row also counts as missing: its static imports are unknown.
   * @internal
   * @param {Iterable<string>} roots
   * @param {Set<string>} updateIds
   * @param {boolean} needsRow
   * @returns {string | undefined}
   */
  findMissing(roots, updateIds, needsRow) {
    const seen = new Set(roots);
    for (const current of seen) {
      if (this.moduleCache.has(current) && !updateIds.has(current)) continue;
      const row = this.staticImports.get(current);
      if (!this.factories.has(current) || (needsRow && !row)) return current;
      for (const dep of row?.edges ?? []) seen.add(dep);
    }
    return undefined;
  }

  /**
   * Sets the generation of the full-build output this page loaded. The output code does not
   * carry it, so that an edit and its undo give the same bytes, and the server that served the
   * page tells it (\`hmrGeneration\` of the dev engine's output). Call it before the first push
   * arrives.
   * @param {number} gen
   */
  setOutputGeneration(gen) {
    if (gen > this.knownGen) this.knownGen = gen;
    if (gen > this.appliedGen) this.appliedGen = gen;
  }

  /**
   * Drops the factories of \`ids\` that are older than the update at \`gen\`. \`gen\` becomes a floor,
   * so a payload rendered before that update cannot install an old copy later. Runs on every
   * push, also when the update needs nothing here.
   *
   * Generations are consecutive: each update and each engine full reload adds 1. So a push that
   * skips a generation means the client missed an update, for example one pushed before it
   * connected. Only the server knows what that update changed. So \`knownGen\` stays, and
   * \`ensureRunnable\` requests the catch-up.
   *
   * A push that comes before the page ran its output (no full-build rows yet) does not raise
   * \`knownGen\` either. The output then runs the code from before the push, so the push counts as
   * missed, and the caller pulls the catch-up after the output ran (\`missedUpdate\`).
   * @param {string[]} ids
   * @param {number} gen
   */
  markStale(ids, gen) {
    for (const id of ids) {
      this.markStaleAt(id, gen);
    }
    if (gen > this.pushedGen) this.pushedGen = gen;
    if (this.epoch !== undefined && this.knownGen >= 0 && gen === this.knownGen + 1) {
      this.knownGen = gen;
    }
  }

  /**
   * Whether a push announced a generation that the client does not know all updates up to. A
   * client that ran nothing yet has nothing to catch up: a module runner gets pushes before it
   * loads its entry, and the entry then gives the generation.
   */
  missedUpdate() {
    return this.pushedGen > this.knownGen && this.pushedGen > 0 && this.moduleCache.size > 0;
  }

  /**
   * @internal
   * @param {string} id
   * @param {number} gen
   */
  markStaleAt(id, gen) {
    if ((this.factoryGens.get(id) ?? 0) < gen) {
      this.factories.delete(id);
      this.factoriesNotRun.delete(id);
      this.factoryGens.set(id, gen);
      if (this.isDroppedDep(id)) this.droppedDeps.add(id);
      this.setPayloadOf(this.factoryPayloads, id, undefined);
    }
  }

  /**
   * A module with no factory that did not run, while a module that ran reaches it through static
   * imports (\`hasExecutedAncestor\`). A \`require()\` inside a function can run it later, and it
   * cannot wait for a request.
   * @internal
   * @param {string} id
   */
  isDroppedDep(id) {
    return !this.factories.has(id) && !this.moduleCache.has(id) && this.hasExecutedAncestor(id);
  }

  /**
   * Whether a module that ran reaches \`id\` through static imports, passing only modules that did
   * not run and hold a factory. Only a factory calls \`initModule\` on its deps, so a module that
   * did not run and holds no factory ends the path.
   * @internal
   * @param {string} id
   */
  hasExecutedAncestor(id) {
    const seen = new Set([id]);
    for (const current of seen) {
      for (const importer of this.importers.get(current) ?? []) {
        if (this.moduleCache.has(importer)) return true;
        if (this.factoriesNotRun.has(importer)) seen.add(importer);
      }
    }
    return false;
  }

  /**
   * Pulls the dropped factories that no update pull carried (\`droppedDeps\`). At most one such
   * pull runs at a time. A failed pull is ignored: the module then reloads the page when it runs,
   * as before.
   * @returns {Promise<void>}
   */
  refetchDropped() {
    if (this.refetching || this.droppedDeps.size === 0 || this.reloadReason !== undefined) {
      return this.refetching ?? Promise.resolve();
    }
    const refetching = (async () => {
      // A second run when the pull settled and modules were added while it ran: a push dropped
      // them, or they are deps of a module that the pull brought. The modules the pull put back
      // get a second run only when its payload was newer: a newer push dropped them again while
      // the payload was on the way.
      for (let runs = 0; runs < 2; runs++) {
        const genBefore = this.lastPayloadGen;
        let failed = false;
        const putBack = await this.pullPatch(new Set()).then(
          (putBack) => {
            this.notifyCaughtUp();
            return putBack;
          },
          () => {
            failed = true;
            return 0;
          },
        );
        if (failed || this.droppedDeps.size === 0 || this.reloadReason !== undefined) break;
        if (this.droppedDeps.size === putBack && this.lastPayloadGen <= genBefore) break;
      }
    })().finally(() => {
      this.refetching = undefined;
    });
    this.refetching = refetching;
    return refetching;
  }

  /**
   * Called by a payload rendered at generation \`gen\`, newer than the request's \`g\`, through
   * \`beginPayload\`. It runs before the payload's rows and factories. Each entry acts like the
   * push the client missed.
   * @param {number} gen
   * @param {HmrMissedUpdate[]} missed
   */
  catchUp(gen, missed) {
    // Compared with \`appliedGen\`, not \`knownGen\`: a push may have raised \`knownGen\` before its
    // walk ran, and the walk must still see these changes.
    if (gen <= this.appliedGen) return;
    for (const entry of missed) {
      for (const id of entry.staleIds) this.markStaleAt(id, entry.gen);
      if (entry.gen > this.appliedGen) {
        for (const id of entry.changedIds ?? []) {
          // A module that did not run yet runs the code of this payload or newer, so it needs no
          // walk.
          if (!this.moduleCache.has(id)) continue;
          if (entry.gen > (this.caughtUpChangedIds.get(id) ?? 0)) {
            this.caughtUpChangedIds.set(id, entry.gen);
          }
        }
      }
    }
    if (gen > this.knownGen) this.knownGen = gen;
  }

  /**
   * Makes sure the update \`updateIds\` can run, pulling the missing factories from the server
   * if needed. Call it before anything is removed from the module cache.
   * @param {Set<string>} updateIds
   * @returns {Promise<EnsureRunnableResult>}
   */
  async ensureRunnable(updateIds) {
    for (let pulls = 0; ; pulls++) {
      if (this.reloadReason !== undefined) return { type: 'reload', reason: this.reloadReason };
      // A catch-up can also come with a lazy load. Its changes join the next update, so the
      // client can set \`appliedGen\` to \`knownGen\` after it applies.
      if (this.hasCaughtUpChanges()) {
        const changedIds = [...this.caughtUpChangedIds.keys()];
        this.caughtUpChangedIds.clear();
        return { type: 'caught-up', changedIds };
      }
      const missing = this.findMissing(updateIds, updateIds, true);
      // A missed update can change modules that this update runs or that stay, so the client
      // asks for the catch-up even when it can run the update.
      const missedUpdate = this.missedUpdate();
      if (missing === undefined && !missedUpdate) return { type: 'ready' };
      if (pulls === 2) {
        const reason =
          missing === undefined
            ? \`no catch-up for generation \${this.pushedGen} after \${pulls} requests\`
            : \`no factory for \${missing} after \${pulls} requests\`;
        return { type: 'reload', reason };
      }
      await this.pullPatch(updateIds);
    }
  }

  /**
   * Run by the body that the server sends instead of a payload when it cannot serve this client:
   * the client runs the output of another dev engine, its generation is too old to catch up, or
   * the request is bad. Only a reload fixes that. A failed request would only reject the
   * \`import()\` that made it.
   * @param {string} reason
   */
  reloadNeeded(reason) {
    if (this.reloadReason !== undefined) return;
    this.reloadReason = reason;
    this.hooks?.onReloadNeeded?.(reason);
  }

  /** @internal */
  throwIfReloadNeeded() {
    if (this.reloadReason !== undefined) {
      throw new Error(\`The page needs a full reload: \${this.reloadReason}\`);
    }
  }

  /**
   * What the client holds, as the query of a pull: \`s\` epoch, \`g\` known generation, \`u\` the
   * update, \`l\` lazy \`import()\` targets, \`e\` executed modules minus the update, \`f\` held
   * factories of modules that are not in \`e\`, \`n\` a nonce. The server never reads a factory of
   * a module in \`e\`: such a module keeps its exports. An empty set is left out, and so is \`g\`
   * while the client does not know it.
   * @param {Set<string>} updateIds
   * @param {Set<string>} [lazyIds]
   * @param {number} [nonce]
   */
  encodeHave(updateIds, lazyIds = new Set(), nonce = ++lastRequestNonce) {
    let query = \`s=\${this.epoch ?? 0}\`;
    if (this.knownGen >= 0) query += \`&g=\${this.knownGen}\`;
    const update = new NumSet(this.maxNum);
    for (const id of updateIds) update.add(this.nums.get(id));
    const lazy = new NumSet(this.maxNum);
    for (const id of lazyIds) lazy.add(this.nums.get(id));
    const executed = new NumSet(this.maxNum);
    for (const module of this.moduleCache.values()) {
      if (!updateIds.has(module.id)) executed.add(module.num ?? this.nums.get(module.id));
    }
    const factories = new NumSet(this.maxNum);
    for (const id of this.factoriesNotRun) factories.add(this.nums.get(id));
    for (const id of updateIds) {
      if (this.factories.has(id)) factories.add(this.nums.get(id));
    }
    const sets = [
      ['u', update.encode()],
      ['l', lazy.encode()],
      ['e', executed.encode()],
      ['f', factories.encode()],
    ];
    for (const [key, value] of sets) {
      if (value) query += \`&\${key}=\${value}\`;
    }
    return \`\${query}&n=\${nonce}\`;
  }

  /**
   * The query of the next pull: \`encodeHave(updateIds, lazyIds)\`, or \`t=<token>&n=<nonce>\` when
   * that is longer than \`maxQueryLength\`. A failed POST rejects, like a failed request.
   * @param {Set<string>} updateIds
   * @param {Set<string>} [lazyIds]
   * @param {number} [nonce]
   * @returns {Promise<string>}
   */
  async requestQuery(updateIds, lazyIds, nonce = ++lastRequestNonce) {
    const query = this.encodeHave(updateIds, lazyIds, nonce);
    if (query.length <= this.maxQueryLength) return query;
    const response = await fetch(this.haveUrl(), {
      method: 'POST',
      // Not a CORS-safelisted type, so a page on another origin can only post after a preflight.
      headers: { 'content-type': 'application/x-rolldown-hmr-have' },
      body: query,
    });
    if (!response.ok) {
      throw new Error(\`The have-set request failed with status \${response.status}\`);
    }
    const token = await response.text();
    return \`t=\${encodeURIComponent(token)}&n=\${nonce}\`;
  }

  /**
   * The URL that stores a long query and answers a token for it. A server with another output
   * base overrides this method, like \`patchUrl\`.
   *
   * The two do not resolve against the same base. \`fetch\` resolves a path-absolute URL against
   * the page: the document base URL, which \`<base href>\` can change. The URLs that go to
   * \`import()\` resolve against the URL of the runtime's own script. So when the page and the
   * scripts come from different origins, the default POST goes to the page's server. A server
   * for such pages overrides this method to return an absolute URL on the dev server, for example
   * \`new URL(path, import.meta.url).href\` from an ES module, as Vite does.
   * @returns {string}
   */
  haveUrl() {
    return '/__rolldown_hmr_have';
  }

  /**
   * The URL of a patch, for a query from \`requestQuery\`. The patch is served next to the output
   * files, so a server with another output base overrides this method.
   * @param {string} query
   * @returns {string}
   */
  patchUrl(query) {
    return \`/__rolldown_hmr_patch.js?\${query}\`;
  }

  /**
   * Pulls the patch that the update \`updateIds\` needs. \`loadDynamic\` passes its target here: a
   * root the client never ran is carried with its static deps the same way. \`requestLazy\`
   * passes its target as a lazy root (\`lazyIds\`). The dropped factories of \`droppedDeps\` are
   * roots too. When the pull settles, with a payload, a reload body or a failure, each dropped
   * module that still has no factory goes back to \`droppedDeps\`, and so does each dropped dep
   * below the dropped modules it brought (\`recordDroppedDepsBelow\`). See \`onPayloadReleased\` in
   * \`DevRuntimeHooks\` for when the payload is released.
   * @internal
   * @param {Set<string>} updateIds
   * @param {Set<string>} [lazyIds]
   * @returns {Promise<number>} how many dropped modules went back
   */
  async pullPatch(updateIds, lazyIds) {
    const taken = [...this.droppedDeps];
    this.droppedDeps.clear();
    const roots = taken.length > 0 ? new Set([...updateIds, ...taken]) : updateIds;
    let putBack = 0;
    /** @type {PulledPayload | undefined} */
    let payload;
    let failed = true;
    const nonce = ++lastRequestNonce;
    try {
      const url = this.patchUrl(await this.requestQuery(roots, lazyIds, nonce));
      payload = { url, uses: 0, loading: true, ran: false };
      this.pulledPayloads.set(nonce, payload);
      await this.importPatch(url);
      failed = false;
    } finally {
      for (const id of taken) {
        if (this.isDroppedDep(id)) {
          this.droppedDeps.add(id);
          putBack++;
        }
      }
      this.recordDroppedDepsBelow(taken);
      if (payload) {
        this.pulledPayloads.delete(nonce);
        payload.loading = false;
        if (payload.ran) this.releaseIfUnused(payload);
        else if (failed) this.releasePayload(payload.url);
      }
    }
    return putBack;
  }

  /**
   * Adds to \`droppedDeps\` each static dep of \`ids\` that has no factory and did not run, walking
   * through deps that did not run and hold a factory. A dep can lose its factory while the pull
   * that brings its importer is on the way. The request said that the client held the dep, so
   * the server did not carry it.
   * @internal
   * @param {Iterable<string>} ids
   */
  recordDroppedDepsBelow(ids) {
    const walk = new Set([...ids].filter((id) => this.factoriesNotRun.has(id)));
    for (const id of walk) {
      for (const dep of this.staticImports.get(id)?.edges ?? []) {
        if (this.factoriesNotRun.has(dep)) walk.add(dep);
        else if (this.isDroppedDep(dep)) this.droppedDeps.add(dep);
      }
    }
  }

  /**
   * @param {string} url
   * @returns {Promise<unknown>}
   */
  importPatch(url) {
    return import(/* @vite-ignore */ url);
  }

  /**
   * @param {string} moduleId
   */
  createModuleHotContext(moduleId) {
    if (this.hooks) {
      return this.hooks.createModuleHotContext(moduleId);
    }
    throw new Error('createModuleHotContext requires installed hooks or an override');
  }

  /** @internal */
  // @ts-expect-error The variable will be injected at build time.
  __toESM = __toESM;
  /** @internal */
  // @ts-expect-error The variable will be injected at build time.
  __toCommonJS = __toCommonJS;
  /** @internal */
  // @ts-expect-error The variable will be injected at build time.
  __exportAll = __exportAll;
  /** @internal */
  // @ts-expect-error The variable will be injected at build time.
  __reExport = __reExport;
}

// @ts-check

/** @import { DevRuntime } from './runtime-extra-dev-common.js' */

/** @type {typeof DevRuntime} */
// @ts-expect-error -- there's no way to declare a variable by JSDoc
var BaseDevRuntime = DevRuntime;

class ModuleHotContext {
  /**
   * @type {{ deps: [string], fn: (moduleExports: Record<string, any>[]) => void }[]}
   */
  acceptCallbacks = [];
  /**
   * @param {string} moduleId
   * @param {InstanceType<BaseDevRuntime>} devRuntime
   */
  constructor(moduleId, devRuntime) {
    this.moduleId = moduleId;
    this.devRuntime = devRuntime;
  }

  /**
   * @overload
   * @param {(mod: Record<string, any>) => void} cb
   * @returns {void}
   */
  /**
   * @param {...any} args
   * @returns {void}
   */
  accept(...args) {
    if (args.length === 1) {
      const [cb] = /** @type {[(mod: Record<string, any>) => void]} */ (args);
      const acceptingPath = this.moduleId;
      this.acceptCallbacks.push({
        deps: [acceptingPath],
        fn: cb,
      });
    } else if (args.length === 0) {}
    else {
      throw new Error('Invalid arguments for \`import.meta.hot.accept\`');
    }
  }

  invalidate() {
    socket.send(JSON.stringify({
      type: 'hmr:invalidate',
      moduleId: this.moduleId,
    }));
  }
}

/** @param {string} reason */
function reload(reason) {
  console.log(\`[hmr]: Full reload required (\${reason}), reloading page\`);
  if (typeof location !== 'undefined') {
    location.reload();
  } else {
    console.log('[hmr]: location is undefined, cannot reload page');
  }
}

const RELOAD_GUARD_KEY = '__rolldown_hmr_reload__';
const RELOAD_GUARD_MS = 5000;

/**
 * Reloads, unless the page already reloaded for the same reason in the last few seconds. Such a
 * page would only get the same answer again, for example while the full build after an engine
 * full reload keeps failing, and it would reload forever.
 * @param {string} reason
 */
function reloadUnlessRepeated(reason) {
  const now = Date.now();
  /** @type {{ reason: string, time: number } | null} */
  let last = null;
  try {
    last = JSON.parse(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? 'null');
  } catch {}
  if (last?.reason === reason && now - last.time < RELOAD_GUARD_MS) {
    console.warn(
      \`[hmr]: Full reload required (\${reason}), but the page just reloaded for it. Waiting for the next update.\`,
    );
    return;
  }
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, JSON.stringify({ reason, time: now }));
  } catch {}
  reload(reason);
}

// The client that \`dev()\` uses when no \`implement\` is given. It has no boundary walk, so every
// push reloads the page. It cannot learn the generation of the output it loaded, so its requests
// leave out \`g\`, and the engine fills in the generation of its last output.
// Limits:
// - It does not handle a closed socket, a reconnect, or a page restored from the back/forward
//   cache, and it ignores the changes a catch-up brings (\`notifyCaughtUp\` does nothing here). So
//   a page that missed pushes while the same engine kept updating can run old code without a
//   reload. A page of a restarted engine still reloads: its epoch does not match.
// - A reload gets new code only when the server rebuilds a stale output before it serves the
//   page (\`ensureLatestBuildOutput\`).
// - After it skips a repeated reload, the page waits for the next push. A page whose socket is
//   closed then keeps its old code until the user reloads it.
// Hosts that need more use their own client, as Vite does.
class DefaultDevRuntime extends BaseDevRuntime {
  knownGen = -1;
  /**
   * @type {Map<string, ModuleHotContext>}
   */
  moduleHotContexts = new Map();
  /**
   * @override
   * @param {string} moduleId
   */
  createModuleHotContext(moduleId) {
    const hotContext = new ModuleHotContext(moduleId, this);
    this.moduleHotContexts.set(moduleId, hotContext);
    return hotContext;
  }

  /**
   * @override
   * @param {string} reason
   */
  reloadNeeded(reason) {
    const first = this.reloadReason === undefined;
    super.reloadNeeded(reason);
    if (first) reloadUnlessRepeated(reason);
  }
}

console.debug('HMR runtime loaded', '$ADDR');
// The dev server tells connections apart by this id.
const clientId = crypto.randomUUID();
const addr = new URL('ws://$ADDR');
addr.searchParams.set('clientId', clientId);

const socket = new WebSocket(addr);

/** @type {InstanceType<BaseDevRuntime>} */
const runtime = (/** @type {any} */ (globalThis)).__rolldown_runtime__ ??=
  new DefaultDevRuntime(clientId);

/** @param {MessageEvent} event */
socket.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.debug('Received message:', data);
  if (data.type === 'connected') {
    // Server acknowledged the connection
    console.debug('[hmr]: Connection established with server');
  } else if (data.type === 'hmr:update') {
    // This runtime has no boundary walk, so it cannot apply an update. It marks the modules
    // stale, so a lazy payload that arrives late cannot install old factories, and then reloads.
    // A node process cannot reload: its dev server restarts it.
    runtime.markStale(data.staleIds, data.gen);
    if (typeof location !== 'undefined') {
      location.reload();
    } else {
      console.debug('[hmr]: Update received, waiting for a restart');
    }
  } else if (data.type === 'hmr:reload') {
    reload('the server sent a reload');
  }
};
`.replaceAll(`$ADDR`,`${e}:${t}`)}function Ma(e,t,n,r,i,a,o,s,c){let l=e.map(e=>ke(e)?e.name===`builtin:vite-manifest`?je(e,r):Ae(e):Oa(e,t,n,r,i,a,o,s,c)),u=Aa(t),d=Ha(t.treeshake,c);return r.moduleSideEffectsOption=typeof d?.moduleSideEffects==`function`?d.moduleSideEffects:void 0,{input:Ba(t.input),plugins:l,cwd:t.cwd??`/`,external:Fa(t.external,c),resolve:Ra(t.resolve),platform:t.platform,shimMissingExports:t.shimMissingExports,logLevel:za(o),onLog:(e,t)=>{t.jsLogJson==null?a(e,t):a(e,JSON.parse(t.jsLogJson))},treeshake:d,moduleTypes:t.moduleTypes,define:u.define,inject:Me(u.inject),experimental:Ia(t.experimental,s),profilerNames:n.generatedCode?.profilerNames,transform:u.oxcTransformOptions,watch:Va(t.watch),dropLabels:u.dropLabels,keepNames:n.keepNames,checks:t.checks,pluginTimings:c?()=>Da(t):void 0,makeAbsoluteExternalsRelative:Ua(t.makeAbsoluteExternalsRelative),devtools:t.devtools,invalidateJsSideCache:r.clear.bind(r),resetJsModuleOptions:r.resetModuleOptions.bind(r),createJsModuleOptions:r.createModuleOptions.bind(r),preserveEntrySignatures:Wa(t.preserveEntrySignatures),optimization:t.optimization,context:t.context,tsconfig:t.resolve?.tsconfigFilename??t.tsconfig}}function Na(e){if(e){if(typeof e==`boolean`)return e?{implement:ja()}:void 0;let{host:t,port:n,...r}=e;return{...r,implement:r.implement??ja(t,n)}}}function Pa(e){switch(e){case void 0:return;case`full`:return d.Full;case`simple`:return d.Simple;case`none`:return d.None}}function Fa(e,t){if(e){if(typeof e==`function`){let n=Ca(t,Ta,`external`,e);return(e,t,r)=>e.startsWith(`\0`)?!1:n(e,t,r)??!1}return Pt(e)}}function Ia(e,t){let n=u.ExecOrder;if(e?.chunkModulesOrder)switch(e.chunkModulesOrder){case`exec-order`:n=u.ExecOrder;break;case`module-id`:n=u.ModuleId;break;default:throw Error(`Unexpected chunkModulesOrder: ${e.chunkModulesOrder}`)}let r=e?.chunkImportMap;return{viteMode:e?.viteMode,resolveNewUrlToAsset:e?.resolveNewUrlToAsset,devMode:Na(e?.devMode),attachDebugInfo:Pa(e?.attachDebugInfo),chunkModulesOrder:n,chunkImportMap:typeof r==`object`?{...r,include:Ne(r.include)}:r,onDemandWrapping:e?.onDemandWrapping,incrementalBuild:e?.incrementalBuild,chunkOptimization:e?.chunkOptimization,lazyBarrel:e?.lazyBarrel,importAttributes:e?.importAttributes,importDefer:e?.importDefer,cache:La(e?.cache,t),wasmSourcePhase:e?.wasmSourcePhase}}function La(e,t){if(e!==void 0&&e!==!1){if(typeof e!=`object`||!e)throw Error(`Invalid \`experimental.cache\` option: expected \`false\` or an object with a \`dir\` property, but received ${JSON.stringify(e)}. Rolldown has no default cache directory.`);return{dir:e.dir,maxAge:e.maxAge,cacheKey:e.cacheKey,buildDependencies:e.buildDependencies,assumeUnchanged:Ne(e.assumeUnchanged),assumeCacheableHooks:e.assumeCacheableHooks,watchMode:t,packageVersion:p}}}function Ra(e){let t=typeof process==`object`&&!!process.versions?.pnp;if(e){let{alias:n,extensionAlias:r,...i}=e;return{alias:n?Object.entries(n).map(([e,t])=>({find:e,replacements:t===!1?[void 0]:Pt(t)})):void 0,extensionAlias:r?Object.entries(r).map(([e,t])=>({target:e,replacements:t})):void 0,yarnPnp:t,...i}}return{yarnPnp:t}}function za(e){switch(e){case`silent`:return l.Silent;case`debug`:return l.Debug;case`warn`:return l.Warn;case`info`:return l.Info;default:throw Error(`Unexpected log level: ${e}`)}}function Ba(e){return e===void 0?[]:typeof e==`string`?[{import:e}]:Array.isArray(e)?e.map(e=>({import:e})):Object.entries(e).map(([e,t])=>({name:e,import:t}))}function Va(e){if(e)return{buildDelay:e.buildDelay,skipWrite:e.skipWrite,watcher:e.watcher,include:Ne(e.include),exclude:Ne(e.exclude),onInvalidate:(...t)=>e.onInvalidate?.(...t)}}function Ha(t,n){if(t===!1)return;if(t===!0||t===void 0)return{moduleSideEffects:!0};let r={moduleSideEffects:!0,annotations:t.annotations,manualPureFunctions:t.manualPureFunctions,unknownGlobalSideEffects:t.unknownGlobalSideEffects,invalidImportSideEffects:t.invalidImportSideEffects,commonjs:t.commonjs};switch(t.propertyReadSideEffects){case`always`:r.propertyReadSideEffects=f.Always;break;case!1:r.propertyReadSideEffects=f.False}switch(t.propertyWriteSideEffects){case`always`:r.propertyWriteSideEffects=e.Always;break;case!1:r.propertyWriteSideEffects=e.False}return r.moduleSideEffects=t.moduleSideEffects===void 0?!0:t.moduleSideEffects===`no-external`?[{external:!0,sideEffects:!1},{external:!1,sideEffects:!0}]:Ea(n,Ta,`treeshake.moduleSideEffects`,t.moduleSideEffects),r}function Ua(e){if(e===`ifRelativeSource`)return{type:`IfRelativeSource`};if(typeof e==`boolean`)return{type:`Bool`,field0:e}}function Wa(e){if(e!=null)return typeof e==`string`?{type:`String`,field0:e}:{type:`Bool`,field0:e}}var Ga=class{context;pluginContextData;moduleInfoCache=new Map;constructor(e,t){this.context=e,this.pluginContextData=t}clearModuleInfoCache(){this.moduleInfoCache=void 0}getModuleInfo(e){let t=this.moduleInfoCache?.get(e);if(t)return t;let n=this.context.getModuleInfo(e);if(n){let t=wr(n,this.pluginContextData.getModuleOption(e),this.context,this.pluginContextData.moduleSideEffectsOption,e=>this.pluginContextData.warnWriteAfterBuildEnd(e));return this.moduleInfoCache?.set(e,t),t}return null}};function Ka(e,t,n,r){let{dir:i,charset:a,format:o,exports:s,hashCharacters:c,sourcemap:l,sourcemapBaseUrl:u,sourcemapDebugIds:d,sourcemapFileNames:f,sourcemapExcludeSources:p,sourcemapIgnoreList:ee,sourcemapPathTransform:m,name:te,assetFileNames:ne,entryFileNames:h,chunkFileNames:re,banner:ie,footer:ae,postBanner:oe,postFooter:se,intro:ce,outro:le,esModule:g,globals:ue,paths:de,generatedCode:fe,file:pe,sanitizeFileName:_,preserveModules:me,virtualDirname:he,legalComments:ge,comments:_e,preserveModulesRoot:ve,manualChunks:ye,topLevelVar:v,cleanDir:be,strictExecutionOrder:xe}=e,Se=e.codeSplitting,Ce=typeof Se==`object`&&!!Se&&`experimentalInlineCommonChunks`in Se;ge!=null&&S.warn("`legalComments` option is deprecated, please use `comments.legal` instead.");let{inlineDynamicImports:we,advancedChunks:y}=$a(Se,e.inlineDynamicImports,e.advancedChunks,ye,t,n,r,Ce);return{dir:i,charset:a,file:pe??void 0,format:Ja(o),exports:s,hashCharacters:c,sourcemap:Ya(l),sourcemapBaseUrl:u,sourcemapDebugIds:d,sourcemapFileNames:Ea(r,$,`sourcemapFileNames`,f),sourcemapExcludeSources:p,sourcemapIgnoreList:no(Ea(r,$,`sourcemapIgnoreList`,ee??/node_modules/)),sourcemapPathTransform:ro(Ea(r,$,`sourcemapPathTransform`,m)),banner:qa(ie,`banner`,r),footer:qa(ae,`footer`,r),postBanner:qa(oe,`postBanner`,r),postFooter:qa(se,`postFooter`,r),intro:qa(ce,`intro`,r),outro:qa(le,`outro`,r),extend:e.extend,globals:Ea(r,$,`globals`,ue),paths:Ea(r,$,`paths`,de),generatedCode:fe,esModule:g,name:te,assetFileNames:Xa(ne),entryFileNames:Ea(r,$,`entryFileNames`,h),chunkFileNames:Ea(r,$,`chunkFileNames`,re),plugins:[],minify:e.minify,externalLiveBindings:e.externalLiveBindings,inlineDynamicImports:we,dynamicImportInCjs:e.dynamicImportInCjs,manualCodeSplitting:y,polyfillRequire:e.polyfillRequire,sanitizeFileName:_,preserveModules:me,virtualDirname:he,legalComments:ge,comments:Za(_e),preserveModulesRoot:ve,topLevelVar:v,minifyInternalExports:e.minifyInternalExports,cleanDir:be,strictExecutionOrder:xe,strict:e.strict}}function qa(e,t,n){if(e!=null&&e!==``){if(typeof e==`function`){let r=Ca(n,$,t,e);return async e=>r(cr(e))}return e}}function Ja(e){switch(e){case void 0:case`es`:case`esm`:case`module`:return`es`;case`cjs`:case`commonjs`:return`cjs`;case`iife`:return`iife`;case`umd`:return`umd`;default:It(`output.format: ${e}`)}}function Ya(e){switch(e){case!0:return`file`;case`inline`:return`inline`;case!1:case void 0:return;case`hidden`:return`hidden`;default:throw Error(`unknown sourcemap: ${e}`)}}function Xa(e){return typeof e==`function`?t=>e({name:t.name,names:t.names,originalFileName:t.originalFileName,originalFileNames:t.originalFileNames,source:ir(t.source),type:`asset`}):e}function Za(e){if(e!=null)return e}function Qa(e){if(typeof e!=`function`)throw Object.prototype.toString.call(e)===`[object Object]`?Error(`Invalid value for "output.manualChunks": the object form is not supported. Use "output.codeSplitting.groups" instead. See https://rolldown.rs/in-depth/manual-code-splitting`):Error(`Invalid value for "output.manualChunks": expected a function, received ${Array.isArray(e)?`array`:typeof e}.`)}function $a(e,t,n,r,i,a,o,s){let c,l,u,d=`codeSplitting`;if(e===!1){if(t!=null&&S.warn("`inlineDynamicImports` option is ignored because `codeSplitting: false` is set."),r!=null)throw Error(`Invalid configuration: "output.manualChunks" cannot be used when "output.codeSplitting" is set to false.`);return n!=null&&S.warn("`advancedChunks` option is ignored because `codeSplitting` is set to `false`."),{inlineDynamicImports:!0,advancedChunks:void 0}}if(e===!0?t!=null&&S.warn("`inlineDynamicImports` option is ignored because `codeSplitting: true` is set."):e==null?t!=null&&(S.warn("`inlineDynamicImports` option is deprecated, please use `codeSplitting: false` instead."),c=t):(l=e,d=`codeSplitting`,t!=null&&S.warn("`inlineDynamicImports` option is ignored because the `codeSplitting` option is specified.")),c===!0&&r!=null)throw Error(`Invalid value "true" for option "output.inlineDynamicImports" - this option is not supported for "output.manualChunks".`);l==null?n!=null&&(S.warn("`advancedChunks` option is deprecated, please use `codeSplitting` instead."),l=n,d=`advancedChunks`):n!=null&&S.warn("`advancedChunks` option is ignored because the `codeSplitting` option is specified."),r!=null&&l!=null?S.warn("`manualChunks` option is ignored because the `codeSplitting` option is specified."):r!=null&&(Qa(r),d=`manualChunks`,u={name(e,t){return r(e,{getModuleInfo:e=>t.getModuleInfo(e)})}},l={groups:[u]}),c===!0&&l!=null&&(S.warn("`advancedChunks` option is ignored because `inlineDynamicImports: true` disables code splitting."),l=void 0);let f;if(l!=null){let e=l,{groups:t}=e,n=d===`advancedChunks`?e.experimentalInlineCommonChunks:e.inlineChunks;s&&(n===void 0?(S.warn("`output.codeSplitting.experimentalInlineCommonChunks` is deprecated. Use `output.codeSplitting.inlineChunks`."),n=e.experimentalInlineCommonChunks):S.warn("`output.codeSplitting.experimentalInlineCommonChunks` is ignored because `output.codeSplitting.inlineChunks` is set."));let c=Object.fromEntries(Object.keys(e).filter(e=>e!==`groups`&&e!==`inlineChunks`&&e!==`experimentalInlineCommonChunks`).map(t=>[t,e[t]])),p,ee=e=>p??=new Ga(e,i);f={...c,experimentalInlineCommonChunks:n==null?void 0:{maxSize:n.maxSize,maxDuplicatedSize:n.maxDuplicatedSize,exclude:n.exclude==null?void 0:Pt(n.exclude).map(e=>typeof e==`function`?eo(Ca(o,$,`codeSplitting.inlineChunks.exclude`,e),`output.codeSplitting.inlineChunks.exclude`):e)},internalInvalidateModuleInfoCache:()=>{p?.clearModuleInfoCache(),p=void 0},groups:t?.map((e,t)=>{let{debugName:n,name:i,test:s,...c}=e,l=e===u?r??e:e,f=o===void 0?$:{...$,key:l},p=`${d} groups[${t}]`,m=`${p}.test`,te=`${p}.name`;if(o!==void 0){if(d===`manualChunks`)te=`manualChunks`;else{let e=n??(typeof i==`string`?i:void 0);if(e===void 0)typeof i==`function`&&!o.warnedMissingGroupLabels.has(l)&&(o.warnedMissingGroupLabels.add(l),a(Ut,xe(`output.${d}.groups[${t}]`)));else{let t=` ${JSON.stringify(e)}`;m=`${p}.test${t}`,te=`${p}.name${t}`}}}return{...c,test:typeof s==`function`?eo(Ca(o,f,m,s)):s,name:typeof i==`function`?to(Ca(o,f,te,i),ee):i}})}}return{inlineDynamicImports:c,advancedChunks:f}}function eo(e,t=`output.codeSplitting.groups[].test`){return n=>{let r=new Uint8Array(n.length);for(let i=0;i<n.length;i++){let a=e(n[i]);if(a!=null&&typeof a!=`boolean`)throw TypeError(`\`${t}\` returned ${typeof a} for module "${n[i]}", but expected a boolean, null or undefined.`);r[i]=+(a===!0)}return r}}function to(e,t){return(n,r)=>{let i=t(r),a=[];for(let t=0;t<n.length;t++){let r=e(n[t],i);if(r!=null&&typeof r!=`string`)throw TypeError(`\`output.codeSplitting.groups[].name\` returned ${typeof r} for module "${n[t]}", but expected a string, null or undefined.`);a.push(r)}return a}}function no(e){return typeof e==`function`?(t,n)=>{let r=new Uint8Array(t.length);for(let i=0;i<t.length;i++){let a=e(t[i],n);if(typeof a!=`boolean`)throw TypeError(`\`output.sourcemapIgnoreList\` returned ${typeof a} for source "${t[i]}", but expected a boolean.`);r[i]=+!!a}return r}:e}function ro(e){return typeof e==`function`?(t,n)=>{let r=[];for(let i=0;i<t.length;i++){let a=e(t[i],n);if(typeof a!=`string`)throw TypeError(`\`output.sourcemapPathTransform\` returned ${typeof a} for source "${t[i]}", but expected a string.`);r.push(a)}return r}:e}async function io(e,t,n,r=!1){let i=await cn(e.plugins),a=await cn(t.plugins),o=e.logLevel||`info`,s=Yt(gn(i),Xt(e,o),o,n);t=hn.callOutputOptionsHook([...i,...a],t,s,o,n);let c=await cn(t.plugins),l=un(i,dn),u=un(c,fn),d=[...l,...ln(u,s)],f=r&&(e.checks?.bundlerTimings??e.checks?.pluginTimings??!0)?ya(e):void 0;f&&(t={...t,assetFileNames:Ea(f,$,`assetFileNames`,t.assetFileNames),sanitizeFileName:Ea(f,$,`sanitizeFileName`,t.sanitizeFileName)}),e.experimental?.strictExecutionOrder!==void 0&&console.warn("`experimental.strictExecutionOrder` has been stabilized and moved to `output.strictExecutionOrder`. Please update your configuration.");let p=new jr(s,t,l,u);return p.importAttributes=e.experimental?.importAttributes??!1,p.persistentCache=!!e.experimental?.cache,{inputOptions:Ma(d,e,t,p,u,s,o,n,f),outputOptions:Ka(t,p,s,f)}}var ao=`\0rolldown/runtime.js`,oo=class extends tr{bindingOutputs;constructor(e){super(),this.bindingOutputs=e,e.mangleCache!==void 0&&(this.mangleCache=e.mangleCache)}get output(){return vr(this.bindingOutputs).output}};K([G],oo.prototype,`output`,null),Symbol.asyncDispose??=Symbol(`Symbol.asyncDispose`);var so=class{#e;#t;#n;constructor(e){this.#e=e,this.#t=new n,i()}get closed(){return this.#t.closed}async generate(e={}){return this.#i(!1,e)}async write(e={}){return this.#i(!0,e)}async close(){this.#n?await this.#n.catch(zt):(this.#n=this.#r(),await this.#n)}async#r(){try{await this.#t.close()}finally{c()}}async[Symbol.asyncDispose](){await this.close()}get watchFiles(){return Promise.resolve(this.#t.getWatchFiles())}async#i(e,n){$n(`output`,n);let r=await io(this.#e,n,!1,!0),i=kt(e?await this.#t.write(r):await this.#t.generate(r));return t(i.chunks,i.assets),new oo(i)}},co=async e=>($n(`input`,e),new so(await hn.callOptionsHook(e)));async function lo(e){if(Array.isArray(e))return Promise.all(e.map(e=>lo(e)));{let{output:t,write:n=!0,...r}=e;r.watch&&console.warn("`watch` option is ignored because `build()` does not support watch mode. Please use the `watch()` API instead.");let i=await co(r);try{return n?await i.write(t):await i.generate(t)}finally{await i.close()}}}var uo=class{listeners=new Map;on(e,t){let n=this.listeners.get(e);return n?n.push(t):this.listeners.set(e,[t]),this}off(e,t){let n=this.listeners.get(e);if(n){let e=n.indexOf(t);e!==-1&&n.splice(e,1)}return this}clear(e){this.listeners.delete(e)}async emit(e,...t){let n=this.listeners.get(e);if(n?.length)for(let e of n)await e(...t)}async close(){}};function fo(e){try{return e instanceof Error?e:Error(String(e))}catch{try{return Error(Object.prototype.toString.call(e))}catch{return Error(`[unprintable ${typeof e}]`)}}}async function po(e,t){try{await e.emit(`event`,t)}catch(e){console.error(`watcher on_event listener error:`,e)}}async function mo(e,t,n){for(let r of t){if(n())return;await po(e,{code:`ERROR`,error:r,result:{close:async()=>{}}})}}async function ho(e,t,n){n()||(await po(e,{code:`START`}),await mo(e,t,n),n()||await po(e,{code:`END`}))}function go(e,t,n=()=>!1){let r=t?0:-1,i=async r=>{!t||r<0||r>=t.length||await mo(e,t[r],n)};return async a=>{switch(a.eventKind()){case`event`:{let o=a.bundleEventKind();if(o===`BUNDLE_END`){let{duration:t,output:n,result:o}=a.bundleEndData(),s={code:`BUNDLE_END`,duration:t,output:[n],result:o};r>=0?(await po(e,s),await i(r++)):await e.emit(`event`,s)}else if(o===`ERROR`){let t=a.bundleErrorData(),n={code:`ERROR`,error:jt(t.error),result:t.result};r>=0?(await po(e,n),await i(r++)):await e.emit(`event`,n)}else if(o===`START`)r===0?(await po(e,{code:`START`}),await i(r++)):await e.emit(`event`,{code:`START`});else if(o===`END`){if(t&&r>=0){for(;r<t.length;)await i(r++);if(r=-1,n())return}await e.emit(`event`,{code:`END`})}else await e.emit(`event`,{code:o});break}case`change`:{let{path:t,kind:n}=a.watchChangeData();await e.emit(`change`,t,{event:n});break}case`restart`:await e.emit(`restart`);break;case`close`:await e.emit(`close`)}}}var _o=class{closed;inner;emitter;constructor(e,t){this.closed=!1,this.inner=t,this.emitter=e,i(),e.close=()=>this.close(),process.nextTick(()=>this.run())}async close(){if(!this.closed){this.closed=!0;try{await this.inner.close()}finally{c()}}}async run(){await this.inner.run(),this.inner.waitForClose()}};async function vo(e,t){let n=!1;e.close=async()=>{n||(n=!0,await e.emit(`close`))};let r=[[]];try{let i=Pt(t),o=await Promise.allSettled(i.map(e=>Pt(e.output||{}).map(async t=>io(await hn.callOptionsHook(e,!0),t,!0))).flat());if(n)return;let s=[],c=!1;for(let e of o)e.status===`fulfilled`?(s.push(e.value),r.push([])):(c=!0,r[r.length-1].push(fo(e.reason)));if(s.length===0&&c){let t=r[0];process.nextTick(()=>{ho(e,t,()=>n)});return}let l,u=go(e,c?r:void 0,()=>l?.closed??n);l=new _o(e,new a(s,u))}catch(t){if(n)return;let i=[...r.flat(),fo(t)];process.nextTick(()=>{ho(e,i,()=>n)})}}function yo(e){let t=new uo;return vo(t,e),t}function bo(e){return e}export{ao as RUNTIME_MODULE_ID,qr as RolldownMagicString,p as VERSION,lo as build,bo as defineConfig,co as rolldown,yo as watch};