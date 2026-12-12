import Foundation
import AppKit
import CoreGraphics
import ImageIO

// Run in episodes/01. The source plates are untouched; each shot is framed on the video canvas.
struct Cue: Decodable { let frames: Int }
let cwd=URL(fileURLWithPath: FileManager.default.currentDirectoryPath,isDirectory:true)
let cues=try JSONDecoder().decode([Cue].self,from:Data(contentsOf:cwd.appendingPathComponent("edit/timing.json")))
let dest=URL(fileURLWithPath:CommandLine.arguments[1],isDirectory:true)
let review=CommandLine.arguments.contains("--proof")
let W=1080, H=1920
let buf=UnsafeMutableRawPointer.allocate(byteCount:W*H*4,alignment:64)
let space=CGColorSpace(name:CGColorSpace.sRGB)!
let flags=CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.noneSkipFirst.rawValue
let cg=CGContext(data:buf,width:W,height:H,bitsPerComponent:8,bytesPerRow:W*4,space:space,bitmapInfo:flags)!
let ns=NSGraphicsContext(cgContext:cg,flipped:false)
let out=FileHandle.standardOutput
let panels:[CGImage]=(1...3).flatMap { k -> [CGImage] in
    let url=cwd.appendingPathComponent("art/plate\(k).png")
    let src=CGImageSourceCreateWithURL(url as CFURL,nil)!
    let sheet=CGImageSourceCreateImageAtIndex(src,0,[kCGImageSourceShouldCacheImmediately:true] as CFDictionary)!
    return (0..<4).map { cell in
        let w=sheet.width/2, h=sheet.height/2
        return sheet.cropping(to:CGRect(x:(cell%2)*w+5,y:(cell/2)*h+5,width:w-10,height:h-10))!
    }
}
typealias F=CGFloat
func color(_ hex:Int, _ a:F=1) -> NSColor {
    NSColor(srgbRed:F((hex>>16)&255)/255,green:F((hex>>8)&255)/255,blue:F(hex&255)/255,alpha:a)
}
let ink=color(0x192035), white=color(0xfffdf1), yellow=color(0xffda60), tomato=color(0xcb3827), mint=color(0xa4f2dd)
func smooth(_ x:F)->F { let a=max(0,min(1,x));return a*a*(3-2*a) }
func pop(_ t:F)->F { 1-(0.26*exp(-12*max(0,t))*cos(22*max(0,t))) }
func place(_ x:F,_ y:F,_ deg:F=0,_ scale:F=1,_ body:()->Void) {
    cg.saveGState()
    cg.translateBy(x:x,y:1920-y)
    cg.rotate(by:deg*F.pi/180)
    cg.scaleBy(x:scale,y:scale)
    body()
    cg.restoreGState()
}
func paint(_ p:CGPath, _ c:NSColor,_ edge:NSColor=ink,_ sw:F=0) {
    cg.addPath(p);cg.setFillColor(c.cgColor);cg.setStrokeColor(edge.cgColor)
    cg.setLineWidth(sw);cg.drawPath(using:sw>0 ? .fillStroke : .fill)
}
func box(_ w:F,_ h:F,_ r:F)->CGPath {CGPath(roundedRect:CGRect(x:-w/2,y:-h/2,width:w,height:h),cornerWidth:r,cornerHeight:r,transform:nil)}
let family = "AppleSDGothicNeo-Heavy"
func title(_ s:String, _ size:F, _ c:NSColor) -> NSAttributedString {
    let font=NSFont(name:family,size:size) ?? NSFont.systemFont(ofSize:size,weight:.heavy)
    return NSAttributedString(string:s,attributes:[.font:font,.foregroundColor:c,.kern:-size*0.032])
}
func width(_ s:String,_ size:F)->F {title(s,size,ink).size().width}
func letters(_ s:String, _ size:F, _ c:NSColor,_ line:F=0, _ stroke:NSColor=ink,_ maxW:F=880) {
    let a=title(s,size,c),sz=a.size()
    let pin=NSPoint(x:-sz.width/2,y:-sz.height/2-size*0.036)
    cg.saveGState()
    let scale=min(1,maxW/sz.width)
    cg.scaleBy(x:scale,y:scale)
    if line>0 {
        let outline=NSMutableAttributedString(attributedString:a)
        outline.addAttributes([.strokeWidth:line,.strokeColor:stroke],range:NSRange(location:0,length:outline.length))
        outline.draw(at:pin)
    }
    a.draw(at:pin)
    cg.restoreGState()
}
func label(_ s:String,_ x:F,_ y:F,_ size:F,_ c:NSColor,_ angle:F,_ t:F,_ edge:NSColor=ink) {
    place(x,y,angle,pop(t)) { letters(s,size,c,16,edge,895) }
}
func narration(_ a:String,_ b:String,_ y:F,_ t:F,_ highlight:NSColor=yellow,_ size:F=83) {
    place(509,y+12*exp(-17*t),0,pop(t)) {
        place(0,1920+size*0.55) {letters(b,size,highlight,16,ink,874)}
        place(0,1920-size*0.55) {letters(a,size,white,16,ink,874)}
    }
}
func balloon(_ a:String,_ b:String,_ x:F,_ y:F,_ size:F,_ t:F,_ tip:F,_ up:Bool,_ accent:Bool=false) {
    let w=min(875,max(width(a,size),width(b,size))+128),h=size*2.2+91
    let sgn:F=up ? 1 : -1
    let d=sgn*h/2
    place(x,y,up ? -1.5 : 1.5,pop(t)) {
        let q=CGMutablePath()
        q.move(to:CGPoint(x:tip-54,y:d-sgn*7))
        q.addQuadCurve(to:CGPoint(x:tip+25,y:d+sgn*72),control:CGPoint(x:tip-30,y:d+sgn*24))
        q.addLine(to:CGPoint(x:tip+35,y:d-sgn*7))
        let p=box(w,h,min(h/2-1,110))
        cg.saveGState()
        cg.setShadow(offset:CGSize(width:6,height:-12),blur:0,color:ink.withAlphaComponent(0.68).cgColor)
        paint(p,white,ink,9);cg.restoreGState()
        paint(q,white,ink,9)
        cg.fill(CGRect(x:tip-55,y:d-sgn*10-12,width:93,height:24))
        place(0,1920-size*0.545) {letters(a,size,ink,0,ink,w-85)}
        place(0,1920+size*0.545) {letters(b,size,accent ? tomato : ink,0,ink,w-85)}
    }
}
func star(_ x:F,_ y:F,_ r:F,_ t:F,_ phase:F) {
    let s = 0.22+0.84*pow((sin(t*6.2+phase)+1)/2,1.6)
    place(x,y,6*cos(t*4+phase),s) {
        let p=CGMutablePath()
        p.move(to:CGPoint(x:0,y:r))
        for j in 1...4 {
            let a=F(j)*F.pi/2
            p.addQuadCurve(to:CGPoint(x:r*sin(a)*0.76,y:r*cos(a)),control:CGPoint(x:0,y:0))
        }
        p.closeSubpath()
        paint(p,yellow,white,7)
    }
}
func burst(_ x:F,_ y:F,_ r:F,_ t:F) {
    for j in 0..<15 {
        let a=F(j)*2*F.pi/15
        let length=r*(0.88+0.12*sin(11*t+F(j)))
        place(x,y,360*F(j)/15) {
            let p=CGMutablePath()
            p.move(to:CGPoint(x:-6,y:length))
            p.addLine(to:CGPoint(x:6,y:length))
            p.addLine(to:CGPoint(x:0,y:length+64+20*sin(a*3)))
            p.closeSubpath();paint(p,yellow,ink,3)
        }
    }
}
func speed(_ t:F) {
    for i in 0..<16 {
        let f=F(i)
        let z=(t*1750+f*327).truncatingRemainder(dividingBy:1620)
        let y=F(155)+f*106
        let x=1250-z
        if x>40 && x<990 && y>544 && y<1320 {continue}
        place(x,y,-1) {
            let path=CGMutablePath()
            path.move(to:CGPoint(x:0,y:0))
            path.addLine(to:CGPoint(x:200+sin(f)*64,y:4))
            path.addLine(to:CGPoint(x:188+sin(f)*64,y:-5))
            paint(path,white.withAlphaComponent(0.88))
        }
    }
}
func timeCard(_ text:String,_ x:F,_ y:F,_ t:F,_ bad:Bool) {
    place(x,y,bad ? -5 : 4,pop(t)) {
        let w=width(text,69)+90
        paint(box(w,108,30),bad ? tomato : yellow,ink,7)
        letters(text,69,bad ? white : ink)
    }
}
func show(_ id:Int,_ frame:Int,_ length:Int){
    let t=F(frame)/30
    let f=F(frame)/F(length-1)
    let k=smooth(f)
    var zoom:F=1
    var anchor:F=0.5
    var lift:F=0.5
    var shakeX:F=0, shakeY:F=0
    switch id {
    case 0:zoom=1+0.033*k;anchor=0.32+0.18*k
    case 1:zoom=1.01+0.095*k;anchor=0.60;lift=0.38
    case 2:zoom=1.09-0.089*k;anchor=0.345
    case 3:zoom=1;anchor=0.70-0.14*k
    case 4:zoom=1.045+0.033*k;lift=0.27;anchor=0.48-0.38*k
    case 5:
        zoom=1.065+0.086*exp(-t*9)
        shakeX=11*sin(47*t)+7*cos(26*t)
        shakeY=14*sin(31*t)
    case 6:zoom=1.01+0.18*smooth(t*7);lift=0.435
    case 7:zoom=1.03+0.045*k;anchor=0.18+0.64*k;shakeY=10*cos(33*t)
    case 8:zoom=1.014+0.02*k;anchor=0.18+0.25*k
    case 9:zoom=1.087-0.082*k;lift=0.37
    case 10:zoom=1.12-0.12*k;anchor=0.14+0.60*k;lift=0.40
    default:
        zoom=1.065+0.11*exp(-10*t)+0.04*smooth(6*(t-1.4))
        shakeX=(15+6*cos(8*t))*cos(42*t)
        shakeY=20*sin(31*t)
    }
    let art=panels[id]
    let h=1920*zoom,w=h*F(art.width)/F(art.height)
    let left=(1080-w)*anchor+shakeX,base=(1920-h)*(1-lift)+shakeY
    cg.draw(art,in:CGRect(x:left,y:base,width:w,height:h))
    switch id {
    case 0:
        balloon("우린 가정어린이집","보내려고.",485,393,78,t,-192,false)
        if t>0.20 {
            label("국공립 부심",513,1438,127,yellow,3,t-0.2)
            place(526,1298,3,pop(t-0.2)) {paint(box(408,73,13),ink);letters("제비네 육아툰  01",47,white)}
        }
    case 1:
        balloon("아니, 가정어린이집은","좀 그렇지 않니?",518,1350,76,t,50,true)
    case 2:
        balloon("기다려서","국공립어린이집 가~",512,1344,77,t,-115,true,true)
        star(773,800,76,t,1.25);star(159,294,61,t,3.55)
        if t>1.77 {label("호록",153,950,70,white,11,t-1.77)}
    case 3:
        narration("정작 난 쌍둥이라","대기 걱정도 없었어.",388,t)
    case 4:
        narration("건물도 크고,","7시까지 맡길 수 있댔거든.",632,t)
        if t>0.84 {timeCard("저녁 7시",735,372,t-0.84,false)}
        star(674,942,56,t,2);star(818,753,48,t,0)
    case 5:
        timeCard("오후 4시",281,277,t,true)
        narration("근데 4시만 넘어도","둘 다 발길질에 난리.",506,t,yellow,79)
        if t>0.47 {label("으앙!",816,789,100,white,-10,t-0.47,tomato)}
        if t>1.42 {label("으아앙!",284,1454,105,white,8,t-1.42,tomato)}
    case 6:
        label("7시는 무슨.",498,1377,120,white,-3,t)
    case 7:
        speed(t)
        narration("매일 일찍","데리러 뛰어갔지.",358,t,yellow,84)
        if t>0.22 {label("다다다",251,1413,78,white,7,t-0.22)}
    case 8:
        narration("그러다 선생님이","바뀌었는데…",417,t,mint)
        star(389,741,39,t,0);star(608,632,45,t,1)
    case 9:
        narration("애들이 어린이집을","너무 좋아하는 거야.",1400,t,yellow,82)
        star(408,439,63,t,1.3);star(645,516,69,t,2.65)
    case 10:
        label("다시 고르면?",489,350,95,white,0,t)
        if t>0.62 {
            narration("원장님이 아이들을","얼마나 챙기는지부터 볼 거야.",1377,t-0.62,mint,77)
        }
    default:
        if t>0.16 {label("파닥",208,567,75,white,12,t-0.16,tomato)}
        if t>0.45 {label("파닥",825,502,75,white,-11,t-0.45,tomato)}
        label("아, 내가 뭔데",510,1304,96,white,3,t)
        if t>0.64 {label("기다리래!!",512,1451,134,yellow,3,t-0.64)}
    }
}
func export(_ url:URL) {
    let dst=CGImageDestinationCreateWithURL(url as CFURL,"public.jpeg" as CFString,1,nil)!
    CGImageDestinationAddImage(dst,cg.makeImage()!,[kCGImageDestinationLossyCompressionQuality:0.93] as CFDictionary)
    precondition(CGImageDestinationFinalize(dst))
}
cg.interpolationQuality = .high
cg.setLineJoin(.round)
cg.setLineCap(.round)
for (i,cue) in cues.enumerated() {
    let still=Int(F(cue.frames)*0.81)
    let frames=review ? [still] : Array(0..<cue.frames)
    for f in frames {
        autoreleasepool {
            NSGraphicsContext.current=ns
            cg.saveGState()
            show(i,f,cue.frames)
            cg.restoreGState()
            cg.flush()
            if f==still {export(dest.appendingPathComponent(String(format:"cut%02d.jpg",i+1)))}
            if !review {out.write(Data(bytesNoCopy:buf,count:W*H*4,deallocator:.none))}
        }
    }
}
