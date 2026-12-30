/*
 * Offline migration planner. No network, no writes to Prismic.
 * Usage: node scripts/prepare-editorial-migration.cjs <fresh editor-shape get_document JSON> <plan.json>
 * The operator must review the plan, push the shared slice model first, and stage only after phase 2 approval.
 */
const fs=require('node:fs');
const {randomUUID}=require('node:crypto');
const assert=require('node:assert/strict');
const model=require('../src/slices/ProjectSlice/model.json');
const variants=new Map(model.variations.map(v=>[v.id,v]));
const clone=x=>structuredClone(x);
const field=(v,type="Text")=>({__TYPE__:"FieldContent",type,value:String(v)});
const rich=v=>v?.__TYPE__==="StructuredTextContent"?clone(v):({__TYPE__:"StructuredTextContent",value:(Array.isArray(v)?v:[v]).filter(x=>typeof x==='string'&&x.length).map(text=>({type:"paragraph",content:{text,spans:[]},direction:"ltr"}))});
const plain=v=>v?.value?.map?.(x=>x.content?.text||"").join("\n")||"";
const external=url=>({__TYPE__:"LinkContent",key:randomUUID(),value:{__TYPE__:"ExternalLink",kind:"web",url}});
const documentLink=id=>({__TYPE__:"LinkContent",key:randomUUID(),value:{__TYPE__:"DocumentLink",kind:"document",id}});
function widget(f,v){
 if(v==null)return undefined;
 const c=f.config;
 switch(f.type){
  case "Text": return field(v);
  case "Select":assert(c.options.includes(v),"Invalid select "+v);return field(v,"Select");
  case "Number":assert(Number.isFinite(v));return field(v,"Number");
  case "Boolean":return {__TYPE__:"BooleanContent",value:!!v};
  case "StructuredText":return rich(v);
  case "Link":assert.equal(v.__TYPE__,"LinkContent");return {...clone(v),key:randomUUID()};
  case "Image":assert.equal(v.__TYPE__,"ImageContent");return clone(v);
  case "Group":return {__TYPE__:"GroupContentType",value:v.map(row=>({__TYPE__:"GroupItemContent",key:randomUUID(),value:Object.entries(row).flatMap(([k,x])=>{assert(c.fields[k],"Unknown group field "+k);const w=widget(c.fields[k],x);return w?[[k,w]]:[]})}))};
  default:throw Error("Unsupported widget "+f.type);
 }
}
function slice(variation,values){
 const primary={};const v=variants.get(variation);
 assert(v,"Unknown variation "+variation);
 Object.entries(values).forEach(([k,x])=>{assert(v.primary[k],"Unknown field "+k+" in "+variation);const w=widget(v.primary[k],x);if(w)primary[k]=w});
 return {key:"project_slice$"+randomUUID(),name:"project_slice",widget:{__TYPE__:"SharedSliceContent",variation,primary,items:[]}};
}
const media=(layout,media,other={})=>slice("editorialMedia",{layout,media,...other});
const insight=(layout,other)=>slice("editorialInsight",{layout,...other});
const chapter=(layout,heading,other)=>slice("editorialChapter",{layout,heading,divider:true,...other});
const row=(title,description,label)=>({title,description,label});
const ref=(slide_key,caption,other={})=>({slide_key,caption,...other});
const crop=(id,ratio,width,x,y,caption)=>ref(id,caption,{crop_aspect:ratio,crop_width:width,crop_x:x,crop_y:y});
const keep=s=>clone(s);
const getTitle=s=>s.widget.primary.big_title?.value;
const getGroup=g=>g?.value?.map(x=>Object.fromEntries(x.value))||[];
function vituralight(doc){
 const all=doc.content.slices.value;
 const hero=all.filter(s=>s.name==="project_slice"&&s.widget.variation==="default");
 const texts=all.filter(s=>s.widget.variation==="editorialText").map(s=>s.widget.primary);
 const grids=all.filter(s=>["mediaGridFull","mediaGridDouble"].includes(s.widget.variation)).map(s=>s.widget.primary);
 assert.equal(hero.length,1);assert.equal(texts.length,6);assert.equal(grids.length,4);
 assert.equal(all.length,13,"Source slices changed; review before migrating");
 assert(texts.every(x=>x.heading?.value&&x.body?.value?.length));
 const h=i=>texts[i].heading.value,b=i=>texts[i].body;
 const image=(g,n,caption,poster)=>{const m=grids[g]["media_"+n];assert(m?.value?.id,"Missing source media");return {media:m,caption,alt:caption,poster:poster?external("https://www.vituralhwang.com/vituralight/"+poster):undefined}};
 const intro=b(0);const lead={...intro,value:intro.value.slice(0,1)},body={...intro,value:intro.value.slice(1)};
 return [
  keep(hero[0]),
  slice("editorialOverview",{layout:"Full width",eyebrow:"Project Overview",heading:h(0),anchor:"vituralight-overview",lead,body}),
  chapter("Media right",h(1),{eyebrow:"01 / The production need",body:b(1),anchor:"vituralight-need"}),
  media("Full width",[image(0,1,"Lighting test on a green screen","MVPCase_3.mp4.webp")]),
  chapter("Split heading",h(2),{eyebrow:"02 / Building a solution",body:b(2),anchor:"vituralight-build"}),
  media("Wide left",[image(1,1,"Hardware development"),image(1,2,"Prototype assembly")]),
  media("Media left",[image(2,1,"Behind the scenes — Vậy Đã Đủ Xịn Chưa?")],{eyebrow:"First production",heading:h(3),body:b(3),link_label:"View music video project ↗",destination:documentLink("aODjrRIAACAAuMBZ")}),
  chapter("Stacked",h(4),{eyebrow:"03 / Beyond the first shoot",body:b(4),anchor:"vituralight-more"}),
  media("Equal pair",[image(3,1,"Arcan / Vsoul","Arcan_Vsoul_1.mp4.webp"),image(3,2,"Arcan","Arcan.mp4.webp")]),
  slice("editorialCta",{eyebrow:"04 / A commercial product",heading:h(5),anchor:"vituralight-product",body:b(5),link_label:"Explore VituraLight ↗",destination:documentLink("aN5gVhIAACIAtJlC"),contrast:true})
 ];
}
const titles=[
 ["Concept & Objectives",["How I Came Up With This Project","Overview — Cover","Overview — Strategic Insight","Overview — Purpose","Table of Contents — Cover","Table of Contents","WHY, WHAT, HOW Framework","The WHY — Cover","My WHY","Our WHY","The WHAT — Cover","Audience Target Objective","Case Study Objectives"],2],
 ["Creative Execution",["Challenges — Cover","Challenges","The HOW — Cover","How the Product Was Made","Crafting the Must-Have Objective","CG Creation","CG Realism","Invisible Visual Effect","Cultural References — Interior & Props","Cultural References — Streetscape","Cultural References — Architecture","Crafting the Must-to-Have Objective"],15],
 ["Audience & Distribution",["Strategic Factors — Cover","Audience Decision Systems","Three Core Sections","Script Structure & Debunk Mechanics","Audience Response","Sound Design & Psychological Cues","Audience Delivery Strategies","Audience Attention Strategy","Title Evolution","Sequential Hook Narrative","Packaging Creation"],27],
 ["Credits",["Project & Showcase Credits"],39]
];
const catalog=new Map();titles.forEach(([chapter,titles,start])=>titles.forEach((title,i)=>catalog.set(String(start+i).padStart(2,"0"),{title,chapter})));
const selected=new Set(["02","13","16","19","21","23","24","25","28","30","31","32","33","35","37","39"]);
function traiDep(doc){
 const all=doc.content.slices.value;
 const content=Object.fromEntries(all.filter(s=>getTitle(s)?.startsWith("Case Study —")).flatMap(s=>getGroup(s.widget.primary.list_content).map(r=>[r.title?.value,r.description])));
 const c=k=>{assert(content[k]&&plain(content[k]),"Missing editorial text "+k);return content[k]},t=k=>plain(c(k));
 const sourceSlides=all.filter(s=>s.widget.variation==="listImage").flatMap(s=>getGroup(s.widget.primary.list_images));
 const slides=sourceSlides.map(r=>{const key=r.number?.value||r.image?.url?.match(/-(\d\d)\.(?:jpg|jpeg|png|webp)/i)?.[1];assert(key&&catalog.has(key),"Unknown slide; inspect source manually");const info=catalog.get(key);return {image:r.image,key,title:r.title?.value||info.title,chapter:info.chapter,selected:selected.has(key)}});
 assert.equal(new Set(slides.map(s=>s.key)).size,slides.length);assert.equal(slides.length,37,"Slide inventory changed");
 const full=all.filter(s=>s.widget.variation==="fullProjectVideo"),credits=all.filter(s=>getTitle(s)==="Credits");
 assert.equal(full.length,1);assert.equal(credits.length,1);assert(doc.content.feature_media?.value?.id);assert(doc.content.thumbnail?.url);
 const section=(heading,nav_label,anchor,lead,body)=>chapter("Sidebar",heading,{nav_label,anchor,lead,body});
 const metric=t("Repost metric"),metric_label=t("Repost metric label");
 return [
  media("Hero",[{media:doc.content.feature_media,poster:external(doc.content.thumbnail.url),alt:"Project preview"}]),
  slice("editorialOverview",{layout:"Sidebar",heading:"Project Overview.",lead:c("Overview headline"),body:rich([t("Overview paragraph 1"),t("Overview paragraph 2")]),metric,metric_label,metric_anchor:"case-response"}),
  keep(full[0]),
  section(["Concept &","Objectives."],"Concept & Objectives","case-concept",c("Concept headline")),
  media("Media left",[crop("02",1026/892,187.135,-78.46,-10.54)],{heading:t("Origin heading"),body:c("Origin intro"),rows_style:"Quotes",rows:[
   {label:"Inspiration",title:t("Original sign"),quote:t("Original slogan"),description:c("Original sign translation"),translation:t("Original slogan translation")},
   {label:"Adaptation",title:t("Adapted sign"),quote:t("Adapted slogan"),description:c("Adapted sign translation"),translation:t("Adapted slogan translation")}
  ]}),
  insight("Cards",{heading:t("Objective heading"),spacing:"Subsection",rows:[row("Entertainment Value",c("Entertainment Value"),"Must-have"),row("Creative Conversion",c("Creative Conversion"),"Need-to-have"),row("Potential Recognition",c("Potential Recognition"),"Nice-to-have")]}),
  section(["Creative","Execution."],"Creative Execution","case-execution",c("Execution headline")),
  insight("Cards",{rows:[row("No Physical Location",c("No Physical Location")),row("Visual Realism",c("Visual Realism"))]}),
  media("Evidence",[ref("21")],{heading:t("CG evidence heading"),body:c("CG evidence caption")}),
  media("Expandable gallery",["23","24","25"].map(id=>ref(id,catalog.get(id).title)),{heading:t("Reference heading"),body:c("Reference intro")}),
  section(["Why it","worked."],"Why it worked","case-mechanics",c("Mechanics headline"),c("Mechanics intro")),
  insight("Cards",{heading:t("Audience insight heading"),spacing:"Subsection",intro:c("Audience insight intro"),rows:[row(t("Social context heading"),c("Social context")),row(t("Cultural behavior heading"),c("Cultural behavior"))],after_heading:t("Creative response heading"),after:c("Creative response")}),
  media("Expandable gallery",[ref("28")],{heading:"See the original audience insight"}),
  media("Media left",[crop("37",666/454,288.288,-12.91,-73.35,"The original post · Threads")],{heading:t("Packaging heading"),body:c("Packaging intro"),spacing:"Subsection",rows_style:"Hooks",rows:["Hook","Natural follow-up","Clear CTA"].map(k=>row(k,c(k))),after:c("Distribution")}),
  insight("Sequence",{heading:t("Script heading"),intro:c("Script intro"),spacing:"Subsection",rows:Array.from({length:5},(_,i)=>row(t("Beat "+(i+1)+" title"),c("Beat "+(i+1))))}),
  media("Expandable gallery",[ref("30")],{heading:"See the original script breakdown"}),
  section(["Audience","Response."],"Audience Response","case-response"),
  insight("Metric",{metric,metric_label,intro:c("Audience response")}),
  media("Evidence",[ref("31")],{heading:"How people responded",body:c("Audience evidence caption")}),
  keep(credits[0]),
  slice("slidePresentation",{heading:"View original case study",title:"Trai Đẹp Làm Đồ Họa",presentation_key:"original",slides})
 ];
}
function prepare(doc){
 assert(doc.meta?.id&&doc.version?.id&&doc.content?.slices?.value,"Expected full editor-shape get_document");
 assert.equal(doc.version.status,"published","Use the current published version");
 const uid=doc.meta.uid;
 const next=uid==="vituralight"?vituralight(doc):uid==="trai-dep-lam-do-hoa"?traiDep(doc):(()=>{throw Error("No approved migration for "+uid)})();
 const content=clone(doc.content);content.slices.value=next;
 const preserved=new Set(next.map(s=>s.key));
 const old=doc.content.slices.value;
 // This is a review artifact, not a publish command. Old slice values are retained
 // in the source snapshot and Prismic version history, including hidden legacy blocks.
 return {documentId:doc.meta.id,uid,baseVersionId:doc.version.id,sourceCount:old.length,targetCount:next.length,
  retained:old.filter(s=>preserved.has(s.key)).map(s=>({key:s.key,variation:s.widget.variation})),
  replaced:old.filter(s=>!preserved.has(s.key)).map(s=>({key:s.key,variation:s.widget.variation,title:getTitle(s)||s.widget.primary.heading?.value||""})),
  content};
}
module.exports={prepare,slice};
if(require.main===module){
 const [source,target]=process.argv.slice(2);if(!source||!target)throw Error("Provide source and output paths");
 const doc=JSON.parse(fs.readFileSync(source,"utf8"));const plan=prepare(doc);
 fs.writeFileSync(target,JSON.stringify(plan,null,2));
 console.log(JSON.stringify({uid:plan.uid,baseVersionId:plan.baseVersionId,sourceCount:plan.sourceCount,targetCount:plan.targetCount,retained:plan.retained.length,replaced:plan.replaced.length}));
}
