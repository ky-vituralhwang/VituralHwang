// Synthetic component preview cards for the Slice Machine picker.
// No project content or media is used. These are illustrations, not browser QA captures.
const sharp=require('sharp');
const path=require('node:path');
const out=path.resolve(__dirname,'../src/slices/ProjectSlice');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const txt=(x,y,t,size=14,color='#e8e8e8',more='')=>`<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${size}" fill="${color}" ${more}>${esc(t)}</text>`;
const rect=(x,y,w,h,fill='#222',stroke='none',r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" rx="${r}"/>`;
const line=(x,y,x2,y2,c='#444')=>`<path d="M${x} ${y}H${x2}" stroke="${c}"/>`;
const lines=(x,y,ss,size=14,gap=21,col='#bdbdbd')=>ss.map((s,i)=>txt(x,y+i*gap,s,size,col)).join('');
const box=(x,y,w,h)=>rect(x,y,w,h,'#242424','#444')+`<path d="M${x+12} ${y+h-12}L${x+w*.30} ${y+h*.42}L${x+w*.52} ${y+h*.65}L${x+w*.76} ${y+h*.22}L${x+w-12} ${y+h-12}Z" fill="#444"/><circle cx="${x+w*.23}" cy="${y+h*.27}" r="${Math.min(w,h)*.065}" fill="#858585"/>`;
const cards={
mediaGallery:txt(30,48,"Visual exploration",26)+box(30,70,660,228)+[0,1,2,3].map((i)=>box(30+i*88,316,80,45)).join("")+rect(29,315,82,47,"none","#eee")+`<circle cx="572" cy="338" r="15" fill="none" stroke="#777"/><path d="M575 332l-6 6 6 6" fill="none" stroke="#eee" stroke-width="1.5"/><circle cx="675" cy="338" r="15" fill="none" stroke="#777"/><path d="M672 332l6 6-6 6" fill="none" stroke="#eee" stroke-width="1.5"/>`+txt(596,342,"01 / 04",12),
editorialOverview:txt(30,70,'PROJECT OVERVIEW',12,'#9e9e9e','letter-spacing="1"')+lines(30,132,['From an idea','to a solution.'],42,47,'#eee')+lines(30,249,['Introduce the project and its purpose.'],20,27,'#eee')+lines(30,306,['Give the reader the context they need','before the details.'],16,23)+line(30,365,690,365),
editorialChapter:line(30,51,690,51,'#666')+txt(30,94,'01 / DEVELOPMENT',12,'#aaa','letter-spacing="1"')+lines(30,148,['A practical','creative decision.'],32,37,'#eee')+lines(385,148,['Explain the challenge and','how you addressed it.'],16,24)+box(30,231,400,125)+box(440,231,250,125)+txt(30,380,'Development',12,'#aaa')+txt(440,380,'Result',12,'#aaa'),
editorialMedia:txt(30,64,'Development and result',27)+box(30,91,325,222)+box(365,91,325,222)+txt(30,338,'Development',14,'#aaa')+txt(365,338,'Result',14,'#aaa'),
editorialInsight:txt(30,81,'The decisions behind the work',29)+txt(30,110,'Distill the important insights into a readable structure.',15,'#aaa')+[['Context','What shaped','the decision.'],['Approach','How the team','responded.'],['Outcome','What changed','as a result.']].map((c,i)=>{const x=30+i*222;return line(x,166,x+200,166,'#666')+txt(x,203,c[0],18)+lines(x,235,c.slice(1),15,22)}).join(''),
editorialCta:rect(0,79,720,244,'#191919')+txt(30,119,'EXPLORE FURTHER',12,'#aaa','letter-spacing="1"')+lines(30,166,['See the','next step.'],39,43,'#eee')+lines(385,157,['Link to a related project','or product.'],16,24)+rect(385,215,211,44,'#191919','#949494',22)+txt(407,243,'Explore the project ↗',15),
slidePresentation:txt(14,20,'ORIGINAL CASE STUDY',10,'#aaa')+txt(14,44,'Example case study',17)+rect(540,16,112,27,'#202020','#555',2)+txt(551,34,'Full deck · 2',11)+rect(658,16,48,27,'#eee','#aaa',2)+txt(666,34,'Close ×',10,'#151515')+line(0,56,720,56)+txt(14,78,'CONTENTS',10,'#aaa')+txt(14,104,'Development',13)+rect(8,117,121,27,'#333')+txt(15,135,'01   Concept',11)+`<path d="M140 56V405" stroke="#444"/>`+txt(154,80,'DEVELOPMENT',10,'#aaa')+txt(154,98,'Concept',14)+rect(154,108,552,245,'#090909')+rect(234,123,392,215,'#f0f0f0')+txt(250,150,'Concept',24,'#252525')+rect(251,166,144,130,'#a0a0a0')+lines(415,189,['Development','and result.'],16,24,'#333')+rect(415,232,148,7,'#929292')+rect(415,247,120,7,'#aaa')+rect(415,262,137,7,'#aaa')+rect(154,364,70,25,'#181818','#555',2)+txt(162,381,'‹ Previous',10)+txt(354,382,'01 / 01',12)+rect(417,364,80,25,'#111','#555',2)+txt(423,382,'−   Fit   +',12)+rect(643,364,63,25,'#181818','#555',2)+txt(655,381,'Next ›',10)
};
(async()=>{
for(const [variation,body] of Object.entries(cards)){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="405" viewBox="0 0 720 405">${rect(0,0,720,405,'#111')}${body}</svg>`;
 await sharp(Buffer.from(svg)).png({compressionLevel:9}).toFile(path.join(out,`screenshot-${variation}.png`));
}
console.log('Synthetic Slice Machine thumbnails generated.');
})().catch(e=>{console.error(e);process.exitCode=1;});
