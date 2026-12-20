// Render the app's own brand-mark, without using a different illustration for installation.
// Run from cooking. Optional directory argument lets a release worktree use the same generator.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../../retire-together/web/node_modules/@playwright/test');
const mobile=path.resolve(process.argv[2]||'mobile');
const write=(file,data)=>fs.writeFileSync(path.join(mobile,file),data);
const devices=[[320,568,2],[375,667,2],[414,736,3],[375,812,3],[414,896,2],[414,896,3],
  [390,844,3],[393,852,3],[428,926,3],[430,932,3],[402,874,3],[440,956,3],[420,912,3]];
async function render(){
  const html=fs.readFileSync(path.join(mobile,'index.html'),'utf8');
  const mark=html.match(/<template id="brand-mark">\s*<svg[^>]*viewBox="154 181 400 448"[^>]*><path d="([^"]+)"/)?.[1];
  assert(mark,'Check the brand-mark bounds before generating icons');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="34 85 640 640">
  <rect x="34" y="85" width="640" height="640" fill="#000"/>
  <path fill="#fff" d="${mark}"/>
</svg>\n`;
  write('assets/icon.svg',svg);
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    const png=async(width,height,side)=>{
      const data=await page.evaluate(async({width,height,side,svg})=>{
        const canvas=document.createElement('canvas');
        canvas.width=width;canvas.height=height;
        const ctx=canvas.getContext('2d',{alpha:false});
        const image=new Image();
        image.src='data:image/svg+xml;base64,'+btoa(svg);
        await image.decode();
        ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);
        ctx.drawImage(image,Math.round((width-side)/2),Math.round((height-side)/2),side,side);
        return canvas.toDataURL('image/png').split(',')[1];
      },{width,height,side,svg});
      return Buffer.from(data,'base64');
    };
    for(const size of [180,192,512]){
      write(size===180?'assets/icon-black-180.png':'assets/icon-'+size+'.png',await png(size,size,size));
    }
    fs.mkdirSync(path.join(mobile,'assets/launch'),{recursive:true});
    const links=[];
    for(const [w,h,dpr] of devices){
      const file='assets/launch/jar-'+w*dpr+'x'+h*dpr+'.png';
      write(file,await png(w*dpr,h*dpr,116*dpr));
      const media=`(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)`;
      links.push(`  <link rel="apple-touch-startup-image" href="${file}" media="${media}">`);
    }
    assert(html.includes('<!-- iPhone launch -->'));
    write('index.html',html.replace(/<!-- iPhone launch -->[\s\S]*?<!-- end launch -->/,
      '<!-- iPhone launch -->\n'+links.join('\n')+'\n  <!-- end launch -->'));
  }finally{await browser.close();}
}
render().catch(error=>{console.error(error);process.exitCode=1});
