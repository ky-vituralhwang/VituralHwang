// Run with node scripts/test-media-rsc.cjs. Real Next.js HTTP integration
// test, not merely renderToStaticMarkup: catches server/client boundaries.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),net=require("node:net");
const {spawn,spawnSync}=require("node:child_process"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"portfolio-media-rsc-"));
const mkdir=p=>fs.mkdirSync(path.join(dir,p),{recursive:true});
const write=(p,s)=>fs.writeFileSync(path.join(dir,p),s);
const copy=p=>fs.cpSync(path.join(root,p),path.join(dir,p),{recursive:true});
async function port(){const srv=net.createServer();return new Promise((resolve,reject)=>{srv.once("error",reject);srv.listen(0,"127.0.0.1",()=>{const n=srv.address().port;srv.close(()=>resolve(n));});});}
async function run(){
  mkdir("app");mkdir("src/base");mkdir("src/modules");
  for(const p of ["src/base/MediaImage","src/modules/WorkDetail","src/modules/PortfolioGrid","src/styles","package.json","tsconfig.json","prismicio-types.d.ts"])copy(p);
  fs.symlinkSync(path.join(root,"node_modules"),path.join(dir,"node_modules"),"junction");
  write("next.config.js",'module.exports={images:{qualities:[75,90],remotePatterns:[{protocol:"https",hostname:"images.prismic.io"}]},experimental:{cpus:2}}');
  write("app/layout.tsx",'export default function Layout({children}:{children:React.ReactNode}){return <html><body>{children}</body></html>}');
  write("app/page.tsx",`
import {MediaGrid} from "../src/modules/PortfolioGrid";
import WorkImage from "../src/modules/WorkDetail/WorkImage";
import Breakdown from "../src/modules/WorkDetail/Breakdown";
import Gallery from "../src/modules/WorkDetail/EditorialStory/Gallery";
import References from "../src/modules/WorkDetail/VisualReferences";
import NextProject from "../src/modules/WorkDetail/NextProject";
const url="https://images.prismic.io/vituralhwang/fixture.jpg?auto=format,compress";
const steps=[0,1].map(i=>({title:"Slide "+i,image:{url:url+"&i="+i,dimensions:{width:2560,height:1061}}}));
const projects=["previous","current","next"].map(uid=>({project:{link_type:"Document",id:uid,type:"project",uid,url:"/work/"+uid,data:{title:uid,work_detail_image:{url:url+"&neighbor="+uid,dimensions:{width:2560,height:1061}}}}}));
export default function Page(){return <><WorkImage cover src={url} alt="Hero" width={2560} height={1061} sizes="90vw"/><MediaGrid data={{media_1:{link_type:"Media",kind:"image",url} as any}}/><Breakdown data={{steps}}/><Gallery p={{media:steps.map(s=>({media:s.image})),aspect_ratio:"16:9"}}/><References data={{references:steps,columns:"2"} as any}/><div style={{height:"1800px"}}/><NextProject projects={projects as any} current="current"/></>}
`);
  const p=await port();let logs="";
  const server=spawn(process.execPath,[require.resolve("next/dist/bin/next"),"dev","--hostname","127.0.0.1","--port",String(p)],{cwd:dir,env:{...process.env,NEXT_TELEMETRY_DISABLED:"1"},stdio:["ignore","pipe","pipe"],detached:process.platform!=="win32"});
  const finished=new Promise(resolve=>server.once("exit",resolve));
  server.stdout.on("data",d=>{logs+=d});server.stderr.on("data",d=>{logs+=d});
  try{
    const deadline=Date.now()+40000;
    while(!logs.includes("Ready in")&&Date.now()<deadline&&server.exitCode===null)await new Promise(r=>setTimeout(r,250));
    assert(logs.includes("Ready in"),"Next.js test server did not start");
    const response=await fetch("http://127.0.0.1:"+p+"/",{signal:AbortSignal.timeout(60000)});
    const html=await response.text();
    assert.equal(response.status,200,"Server-component rendering failed");
    assert(html.includes("q=94")&&html.includes("q=90")&&html.includes("imageSrcSet"));
    assert(!html.includes("Attempted to call assetDimensions"));
    assert((html.match(/<img /g)||[]).length>=11);
    assert(html.includes("neighbor=previous")&&html.includes("neighbor=next"));
    console.log("PASS: Next.js HTTP 200 with server MediaGrid plus cover, Breakdown, Gallery, Visual References, NextProject");
    if(process.env.MEDIA_BROWSER_TEST==="1"){
      const browser=spawn("python",[path.join(root,"scripts/test-media-browser.py"),"http://127.0.0.1:"+p+"/"],{stdio:"inherit"});
      const result=await new Promise((resolve,reject)=>{browser.once("error",reject);browser.once("exit",resolve);});
      assert.equal(result,0,"Browser regression failed");
    }
  }catch(e){console.error(logs);throw e}
  finally{
    if(process.platform==="win32")spawnSync("taskkill",["/pid",String(server.pid),"/T","/F"],{stdio:"ignore"});
    else try{process.kill(-server.pid,"SIGTERM")}catch{}
    await Promise.race([finished,new Promise(r=>setTimeout(r,2000))]);
  }
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}));
