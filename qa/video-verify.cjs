const assert=require('node:assert/strict')
const fs=require('fs')
const ts=require('typescript')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,filename)
require.extensions['.scss']=(module)=>{module.exports=new Proxy({},{get:(_,s)=>s==='__esModule'?false:s})}
const {videoSources,resolveRatio,videoConfig}=require('../src/modules/WorkDetail/FullProjectVideo/sources.ts')
const Player=require('../src/modules/WorkDetail/FullProjectVideo/index.tsx').default
const {extractCaseStudy}=require('../src/modules/WorkDetail/CaseStudy/index.tsx')
const yt='https://www.youtube.com/shorts/CHsvPhdq6eY', normal='https://youtu.be/CHsvPhdq6eY', thread='https://www.threads.com/@vituralhwang/post/DExMEMjyRI9/media'
assert.equal(resolveRatio('Auto',videoSources(yt)[0]),'9:16')
assert.equal(resolveRatio('Auto',videoSources(normal)[0]),'16:9')
assert.equal(videoSources(yt,thread).length,2)
assert.equal(videoSources(thread,thread).length,1)
assert.equal(videoSources('https://youtube.com.evil.example/shorts/CHsvPhdq6eY').length,0)
assert.equal(videoSources('javascript:alert(1)').length,0)
assert.equal(videoSources('https://vimeo.com/123456789/abcd1234')[0].embed,'https://player.vimeo.com/video/123456789?h=abcd1234&autoplay=1')
assert.equal(videoSources('https://example.com/video.mp4?v=1')[0].kind,'direct')
assert.equal(videoSources('')[0],undefined)
for(const ratio of ['16:9','9:16','4:5','1:1','2.39:1']){
 const markup=renderToStaticMarkup(React.createElement(Player,{videoUrl:normal,threadsUrl:thread,ratio}))
 assert.match(markup,new RegExp('data-ratio="'+ratio.replace('.','\\.')+'"'))
 assert(!markup.includes('<iframe'))
 assert(!markup.includes('<script'))
 assert(markup.includes('Open on YouTube'))
}
const only=renderToStaticMarkup(React.createElement(Player,{videoUrl:normal}))
assert(!only.includes('aria-label="Video source"'))
assert.equal(renderToStaticMarkup(React.createElement(Player,{})),'')
const row=(title,text)=>({title,description:[{type:'paragraph',text,spans:[]}]})
const old={slice_type:'project_slice',variation:'detail',primary:{big_title:'Case Study — Overview',list_content:[row('Full video YouTube',yt),row('Full video Threads',thread)]}}
assert.equal(extractCaseStudy([old]).media.videoUrl,yt)
assert.equal(extractCaseStudy([]).media.videoUrl,undefined)
const native={slice_type:'project_slice',variation:'fullProjectVideo',primary:{video_url:{url:normal},aspect_ratio:'4:5'}}
assert.equal(extractCaseStudy([old,native]).media.ratio,'4:5')
assert.equal(extractCaseStudy([old,{...native,primary:{}}]).media.videoUrl,undefined)
assert.equal(videoConfig(native.primary).videoUrl,normal)
console.log('PASS: six ratio settings, source validation, Vimeo hash, direct video, single/two provider controls, no initial third-party iframe, empty CMS, native slice precedence.')
