/* Offline regression tests. Optional arguments: the fresh published editor-shape documents for both approved projects. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {prepare}=require('./prepare-editorial-migration.cjs');
const model=require('../src/slices/ProjectSlice/model.json'),mocks=require('../src/slices/ProjectSlice/mocks.json');
const compile=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,file);
require.extensions['.ts']=compile;require.extensions['.tsx']=compile;
require.extensions['.scss']=(mod)=>{mod.exports=new Proxy({},{get:(_,key)=>key==='__esModule'?false:String(key)});};
const originalResolve=Module._resolveFilename;
Module._resolveFilename=function(request,...args){return originalResolve.call(this,request.startsWith('@/')?path.join(__dirname,'../src',request.slice(2)):request,...args)};
const {compose,parseDeck,isNative,url}=require('../src/modules/WorkDetail/EditorialStory/model.ts');
const Editorial=require('../src/modules/WorkDetail/EditorialStory/index.tsx').default;
const Gallery=require('../src/modules/WorkDetail/EditorialStory/Gallery.tsx').default;
const Clip=require('../src/modules/WorkDetail/VituralightStory/Clip.tsx').default;
const {assetRatio,galleryRatio,naturalPairColumns}=require('../src/modules/WorkDetail/EditorialStory/mediaLayout.ts');
const ratioSet=[1783/258,1913/671,2001/355,1586/608];
assert.equal(galleryRatio('Original',null,ratioSet),String(Math.min(...ratioSet)));
assert.equal(galleryRatio('Original',null,[undefined,ratioSet[0]]),'16 / 9');
assert.equal(galleryRatio('16:9',null,ratioSet),'16 / 9');
assert.equal(galleryRatio('Custom',2.5,ratioSet),'2.5');
assert.equal(assetRatio({width:'2559',height:'851'}),2559/851);
assert.equal(naturalPairColumns([2559/851,2559/1052]),'minmax(0,'+(2559/851)+'fr) minmax(0,'+(2559/1052)+'fr)');
const g=(media,extra={})=>renderToStaticMarkup(React.createElement(Gallery,{p:{media,aspect_ratio:'Original',...extra}}));
const imageRows=ratioSet.map((r,i)=>({media:{url:'https://example.com/image-'+i+'.webp',width:r,height:1},title:i===1?'Some copy':null}));
const galleryHTML=g(imageRows,{text_position:'Right'});
assert(galleryHTML.includes('aspect-ratio:'+Math.min(...ratioSet)));
assert(galleryHTML.includes('Previous media')&&galleryHTML.includes('Next media'));
assert(galleryHTML.includes('gallerySplit')&&galleryHTML.includes('galleryCopyInactive'));
assert(!galleryHTML.includes('fullscreen')&&!galleryHTML.includes('<dialog')&&!galleryHTML.includes('Zoom +'));
const single=g(imageRows.slice(0,1));
assert(!single.includes('galleryToolbar')&&!single.includes('galleryNav'));
const clip=renderToStaticMarkup(React.createElement(Clip,{src:'https://example.com/clip.mp4',label:'Test clip'}));
assert(clip.includes('<video')&&!clip.includes('<button')&&!clip.includes('controls'));
console.log('PASS: fixed gallery ratio, paired natural sizing, inline navigation, optional copy and button-free muted video.');
const regular={id:'existing',slice_type:'project_slice',variation:'default',primary:{}};
const chapter=(id,heading,layout='Sidebar')=>({id,slice_type:'project_slice',variation:'editorialChapter',primary:{heading,layout,anchor:'origin',nav_label:heading}});
const media={id:'media',slice_type:'project_slice',variation:'editorialMedia',primary:{layout:'Full width',media:[{media:{url:'https://example.com/original.webp'}}]}};
const deck={id:'deck',slice_type:'project_slice',variation:'slidePresentation',primary:{presentation_key:'test',slides:[{key:'a',title:'First',image:{url:'https://example.com/a.webp'},selected:true},{key:'b',title:'Second',image:{url:'https://example.com/b.webp'},selected:false},{key:'a',title:'Third',image:{url:'https://example.com/c.webp'}},{key:'empty'}]}};
assert.equal(isNative(regular),false);
const sequence=[regular,chapter('one','Development','Stacked'),media,chapter('two','Outcome'),deck];
const units=compose(sequence);
assert.equal(units.length,4);assert.equal(units[1].blocks[0],media);assert.equal(units[1].id,'origin');assert.equal(units[2].id,'origin-2');
assert.deepEqual(parseDeck(deck,0).slides.map(x=>x.id),['a','b','a-2']);assert.deepEqual(parseDeck(deck,0).selected,['a','a-2']);
assert.equal(url('javascript:alert(1)'),'');
const render=(slices)=>renderToStaticMarkup(React.createElement(Editorial,{slices,regular:Object.fromEntries(slices.filter(s=>!isNative(s)).map(s=>[s.id,React.createElement('span',{'data-legacy':s.id},'Legacy component')]))}));
const generated=render(sequence);
for(const token of ['Development','Outcome','original.webp','origin-2','Legacy component','View original case study'])assert(generated.includes(token),token);
assert(generated.indexOf('Legacy component')<generated.indexOf('Development'));
function value(w){
 if(!w)return undefined;
 switch(w.__TYPE__){
  case 'StructuredTextContent':return w.value.map(x=>({type:x.type,text:x.content.text,spans:x.content.spans||[]}));
  case 'FieldContent':return w.type==='Number'?Number(w.value):w.value;
  case 'BooleanContent':return w.value;
  case 'ImageContent':return {url:w.url,dimensions:{width:w.width,height:w.height},alt:w.alt};
  case 'LinkContent':return {url:w.value.url||({aODjrRIAACAAuMBZ:'/work/vay-da-du-xin-chua',aN5gVhIAACIAtJlC:'/vituralight'}[w.value.id]),link_type:w.value.kind==='document'?'Document':'Media',width:w.value.width,height:w.value.height};
  case 'GroupContentType':return w.value.map(row=>Object.fromEntries(row.value.map(([k,v])=>[k,value(v)])));
  default:return w.value;
 }
}
const asSlice=s=>({id:s.key,slice_type:s.name,variation:s.widget.variation,primary:Object.fromEntries(Object.entries(s.widget.primary).map(([k,v])=>[k,value(v)]))});
for(const name of ['editorialOverview','editorialChapter','editorialMedia','mediaGallery','editorialInsight','editorialCta','slidePresentation']){
 assert(model.variations.some(x=>x.id===name));
 const mock=mocks.find(x=>x.variation===name);assert(mock,'Missing mock for '+name);
 assert(render([asSlice({key:'mock',name:'project_slice',widget:mock})]).length>100);
}
console.log('PASS: seven standalone previews, mixed chapter styles, ordinary slices, unique anchors, and slide selection.');
for(const filename of process.argv.slice(2)){
 const doc=JSON.parse(fs.readFileSync(filename,'utf8')),snapshot=structuredClone(doc);
 const plan=prepare(doc);assert.deepEqual(doc,snapshot,'Planner must not mutate source');
 const old={...doc.content};delete old.slices;const next={...plan.content};delete next.slices;assert.deepEqual(next,old,'Non-slice document fields changed');
 const slices=plan.content.slices.value.map(asSlice);
 const html=render(slices);
 const source=doc.content.slices.value.map(asSlice);
 if(plan.uid==='vituralight'){
  assert.equal(plan.targetCount,10);
  for(const s of source.filter(s=>s.variation==='editorialText')){assert(html.includes(s.primary.heading.replaceAll('&','&amp;')),s.primary.heading);for(const line of s.primary.body)assert(html.includes(line.text.replaceAll('&','&amp;').replaceAll("'",'&#x27;')),line.text);}
  for(const name of ['MVPCase_3.mp4','circuit1.webp','ending.mp4','Arcan_Vsoul_1.mp4','Arcan.mp4','/work/vay-da-du-xin-chua','/vituralight'])assert(html.includes(name),name);
  assert.equal(compose(slices).filter(u=>u.slice.variation==='editorialChapter').length,3);
 }else{
  assert.equal(plan.targetCount,21);
  const d=parseDeck(slices.find(s=>s.variation==='slidePresentation'),0);
  assert.equal(d.slides.length,37);assert.equal(d.selected.length,16);
  const originals=source.filter(s=>s.variation==='listImage').flatMap(s=>s.primary.list_images.map(r=>r.image.url));
  assert.deepEqual(d.slides.map(s=>s.url),originals);
  for(const token of ['Project Overview.','Why it','Audience','Watch the project','View original case study','2K+','Ý tưởng lúc nào cũng có'])assert(html.includes(token),token);
  const credits=source.find(s=>s.variation==='detail'&&s.primary.big_title==='Credits');
  assert.deepEqual(slices.find(s=>s.id===credits.id),credits);
  const video=source.find(s=>s.variation==='fullProjectVideo');
  assert.deepEqual(slices.find(s=>s.id===video.id),video);
 }
 console.log('PASS:',plan.uid,plan.sourceCount+' → '+plan.targetCount,'slices; source unchanged; original visible content and media checked.');
}
