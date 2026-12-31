// Run: node scripts/test-media-policy.cjs
process.env.NODE_ENV="production";
const assert=require('node:assert/strict'), fs=require('node:fs'), ts=require('typescript');
const React=require('react'),{renderToStaticMarkup:ssr}=require('react-dom/server');
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,f);
require.extensions['.scss']=m=>m.exports=new Proxy({},{get:(_,k)=>k==='__esModule'?false:k});
const {primarySource,displaySizes,assetDimensions}=require('../src/base/MediaImage/policy');
const Media=require('../src/base/MediaImage'), Image=Media.default;
const Breakdown=require('../src/modules/WorkDetail/Breakdown').default;
const Gallery=require('../src/modules/WorkDetail/EditorialStory/Gallery').default;
const References=require('../src/modules/WorkDetail/VisualReferences').default;
const {MediaGrid}=require('../src/modules/PortfolioGrid');
const src='https://images.prismic.io/vituralhwang/source.jpg?auto=format,compress';
const sizes='(max-width: 960px) 91vw, (min-width: 1864px) 1052px, 57vw';
const image={src,sizes,width:2560,height:1061};
const candidates=source=>source.srcSet.split(', ').map(s=>{const [url,width]=s.split(' ');return [new URL(url),Number(width.slice(0,-1))]});
const pick=(source,px,dpr)=>{const all=candidates(source);return all.find(x=>x[1]>=px*dpr)||all.at(-1)};
const main=primarySource(image);
assert.equal(main.sizes,'(max-width: 960px) 137vw, (min-width: 1864px) 1578px, 86vw');
assert.equal(pick(main,1578,1)[1],1600);
assert.equal(pick(main,1578,2)[1],2560);
assert.equal(pick(main,535,2)[1],1280);
for(const [url,w] of candidates(main)){assert.equal(Number(url.searchParams.get('w')),w);assert.equal(url.searchParams.get('q'),'94');assert.equal(url.searchParams.get('auto'),'format');assert(w<=2560);}
const thumb=primarySource({...image,thumbnail:true,sizes:'250px',coverRatio:1.5});
assert.match(thumb.sizes,/^463px$/);
assert.equal(pick(thumb,463,1)[1],480);
assert.equal(pick(thumb,463,2)[1],960);
assert.equal(candidates(thumb).at(-1)[1],1280);
assert.equal(new URL(thumb.src).searchParams.get('q'),'90');
assert.equal(displaySizes({src,sizes:'1000px',width:1000,height:2000,containRatio:1.5}),'500px');
assert.equal(primarySource({src,sizes}).srcSet,undefined);
assert.equal(new URL(primarySource({src,sizes}).src).searchParams.has('w'),false);
assert.deepEqual(primarySource({...image,original:true}),{src});
assert.deepEqual(assetDimensions({dimensions:{width:'2560',height:1061}}),{width:2560,height:1061});
const crop=primarySource({...image,src:src+'&rect=10,20,1080,540&w=1080&h=540'});
for(const [url,w] of candidates(crop)){assert.equal(url.searchParams.get('rect'),'10,20,1080,540');assert.equal(Number(url.searchParams.get('h')),Math.round(w/2));assert(w<=1080);}
for(const raw of ['/art.webp','https://another.example/a.jpg','https://images.prismic.io/test/a.gif','https://images.prismic.io/test/a.svg',src+'&s=signed',src+'&h=200',src+'&dpr=2'])assert.deepEqual(primarySource({...image,src:raw}),{src:raw});
const fallback=Media.imageSources(image);
assert.equal(fallback.length,3);assert.deepEqual(fallback[1],{src});assert.match(fallback[2].src,/_next\/image/);assert.match(fallback[2].src,/q=90/);
assert.deepEqual(Media.imageSources({...image,original:true}),[{src}]);
console.log('PASS: size/DPR, crop-aware thumbnails, source cap, high quality, original, URL preservation, retry order');

const hero=ssr(React.createElement(Image,{...image,alt:'Hero',cover:true}));
assert.match(hero,/rel="preload" as="image"/);assert.match(hero,/imageSrcSet=/i);assert.match(hero,/loading="eager"/);assert.match(hero,/fetchPriority="high"/i);
const steps=[0,1,2].map(i=>({title:'Step '+i,chapter:'Chapter',image:{url:src+'&test='+i,dimensions:{width:2560,height:1061}}}));
const breakdown=ssr(React.createElement(Breakdown,{data:{steps}}));
assert.equal((breakdown.match(/<img /g)||[]).length,4);
assert.equal((breakdown.match(/<img [^>]*srcSet=/gi)||[]).length,4);
assert.equal((breakdown.match(/fetchPriority="low"/gi)||[]).length,3);
assert.match(breakdown,/loading="eager"/);
const gallery=ssr(React.createElement(Gallery,{p:{media:steps.map(s=>({media:s.image})),aspect_ratio:'16:9',fit:'Contain'}}));
assert.equal((gallery.match(/<img /g)||[]).length,4);assert.equal((gallery.match(/<img [^>]*srcSet=/gi)||[]).length,4);
assert.match(gallery,/aspect-ratio:16 \/ 9/);
const references=ssr(React.createElement(References,{data:{references:steps,columns:'3'}}));
assert.equal((references.match(/srcSet=/gi)||[]).length,3);
const grid=ssr(React.createElement(MediaGrid,{data:{media_1:{link_type:'Media',url:src,kind:'image'},media_2:{link_type:'Media',url:'https://example.org/file.mp4',kind:'file'}}}));
assert.match(grid,/<video/);assert.match(grid,/autoPlay/i);
console.log('PASS: SSR preload, Breakdown, Gallery, Visual References, mixed image/video grid');

const previousState=React.useState, previousCallback=React.useCallback, previousRef=React.useRef, previousEffect=React.useEffect;
const element=Image({...image,alt:'Slide',preview:src+'&w=240'});
let attempt=0,loaded=false,near=false;
function render(){let i=0;React.useState=()=>{const n=i++;return n===0?[attempt,fn=>attempt=fn(attempt)]:n===1?[loaded,fn=>loaded=fn]:[near,fn=>near=fn(near)]};React.useCallback=fn=>fn;React.useRef=()=>({current:null});React.useEffect=()=>{};try{return element.type(element.props)}finally{React.useState=previousState;React.useCallback=previousCallback;React.useRef=previousRef;React.useEffect=previousEffect;}}
const first=render();
assert.match(first.props.style.backgroundImage,/w=240/);
first.props.ref({complete:true,currentSrc:first.props.src,naturalWidth:0});first.props.onError();
assert.equal(attempt,1,'duplicate errors on the same request cannot skip a source');
assert.equal(render().props.src,src);
render().props.onError();assert.match(render().props.src,/_next\/image/);
render().props.onError();assert.equal(render().type,'span');
assert.equal(render().props.children,'Image unavailable');
assert(!render().props.style.backgroundImage);
attempt=0;loaded=false;render().props.onLoad({currentTarget:{naturalWidth:2560,currentSrc:main.src}});
assert.equal(render().props.style.backgroundImage,undefined);
console.log('PASS: recovery, duplicate errors, no permanently enlarged thumbnail, preview clears after load');

// Exercise the prefetch scheduling contract without live bandwidth or timers.
{
  const original={useState:React.useState,useEffect:React.useEffect,useCallback:React.useCallback,setTimeout:global.setTimeout,clearTimeout:global.clearTimeout};
  const globals=['window','document','navigator','innerWidth','devicePixelRatio'];
  const descriptors=Object.fromEntries(globals.map(k=>[k,Object.getOwnPropertyDescriptor(global,k)]));
  const requests=[],scheduled=[];
  class MockImage {set src(v){this.requested=v;requests.push(this)}}
  function put(k,v){Object.defineProperty(global,k,{value:v,configurable:true,writable:true})}
  put('window',{Image:MockImage});put('document',{visibilityState:'visible'});
  put('navigator',{connection:{saveData:false,effectiveType:'4g'}});
  put('innerWidth',1363);put('devicePixelRatio',1);
  global.setTimeout=(fn,ms)=>{if(ms===180)scheduled.push(fn);return 1};
  global.clearTimeout=()=>{};
  const next={...image,src:src+'&step=next'};
  function schedule(ready,near,nextRequest=next){
    let i=0;const effects=[];
    React.useState=()=>[i++===0?ready:near,()=>{}];
    React.useEffect=fn=>effects.push(fn);
    React.useCallback=fn=>fn;
    Media.useSlidePrefetch({current:null},src,nextRequest);
    effects[1]();
    while(scheduled.length)scheduled.shift()();
  }
  try {
    schedule('',true);schedule(src,false);assert.equal(requests.length,0);
    navigator.connection.saveData=true;schedule(src,true);assert.equal(requests.length,0);
    navigator.connection.saveData=false;navigator.connection.effectiveType='slow-2g';schedule(src,true);assert.equal(requests.length,0);
    navigator.connection.effectiveType='4g';document.visibilityState='hidden';schedule(src,true);assert.equal(requests.length,0);
    document.visibilityState='visible';schedule(src,true);
    assert.equal(requests.length,1);assert.equal(requests[0].fetchPriority,'low');
    assert.equal(requests[0].requested,primarySource(next).src);assert.equal(requests[0].srcset,primarySource(next).srcSet);assert.equal(requests[0].sizes,primarySource(next).sizes);
    const other={...image,src:src+'&step=other'};
    schedule(src,true,other);assert.equal(requests.length,1,'limit speculation to one inflight request');
    requests[0].onload();schedule(src,true);assert.equal(requests.length,1,'deduplicate previously warmed candidates');
    schedule(src,true,other);assert.equal(requests.length,2);requests[1].onerror();
  } finally {
    React.useState=original.useState;React.useEffect=original.useEffect;React.useCallback=original.useCallback;global.setTimeout=original.setTimeout;global.clearTimeout=original.clearTimeout;
    for(const k of globals)descriptors[k]?Object.defineProperty(global,k,descriptors[k]):delete global[k];
  }
  console.log('PASS: prefetch readiness, visibility, data saver, low priority, exact candidate, bounded concurrency');
}

// Simulate a lazy image reaching the viewport, a request that never fires
// load/error, a cached image completing at the deadline, and exhaustion.
{
  const original={useState:React.useState,useEffect:React.useEffect,useCallback:React.useCallback,useRef:React.useRef,setTimeout:global.setTimeout,clearTimeout:global.clearTimeout,observer:global.IntersectionObserver};
  const element=Image({...image,alt:"Intermittent",thumbnail:true});
  const state=[0,false,false],ref={current:null},timers=[];
  let intersection,disconnects=0;
  global.IntersectionObserver=class{constructor(cb,options){intersection=cb;assert.equal(options.rootMargin,"480px")} observe(node){assert.equal(node,ref.current)} disconnect(){disconnects++}};
  global.setTimeout=(fn,ms)=>{assert.equal(ms,10000);timers.push(fn);return timers.length};
  global.clearTimeout=()=>{};
  function render(){
    let i=0;const effects=[];
    React.useState=()=>{const n=i++;return [state[n],v=>state[n]=typeof v==="function"?v(state[n]):v]};
    React.useCallback=fn=>fn;React.useRef=()=>ref;React.useEffect=fn=>effects.push(fn);
    const result=element.type(element.props);
    if(result.type==="img")result.props.ref({complete:false,naturalWidth:0,currentSrc:result.props.src});
    effects.forEach(fn=>fn());
    return result;
  }
  try{
    assert.equal(render().props.loading,"lazy");assert.equal(timers.length,0);
    intersection([{isIntersecting:false}]);assert.equal(state[2],false);
    intersection([{isIntersecting:true}]);assert.equal(state[2],true);assert.equal(disconnects,1);
    assert.equal(render().props.loading,"eager");assert.equal(timers.length,1);
    timers.shift()();assert.equal(state[0],1);
    const retry=render();assert.equal(retry.props.src,src);
    retry.props.ref({complete:true,naturalWidth:2560,currentSrc:src});
    timers.shift()();assert.equal(state[0],1);assert.equal(state[1],true);
    render();assert.equal(timers.length,0);
    state[0]=2;state[1]=false;render();assert.equal(timers.length,0,"leave final source alive");
    console.log("PASS: viewport promotion, hung request deadline, cached success at deadline, final source not abandoned");
  }finally{
    const {observer,setTimeout,clearTimeout,...hooks}=original;Object.assign(React,hooks);global.setTimeout=setTimeout;global.clearTimeout=clearTimeout;
    if(observer)global.IntersectionObserver=observer;else delete global.IntersectionObserver;
  }
}
