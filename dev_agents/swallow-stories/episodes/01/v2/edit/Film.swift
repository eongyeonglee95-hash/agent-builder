import Foundation
import AppKit
import CoreGraphics
import ImageIO

// Run in episodes/01/v2. The source plates are untouched; each shot is framed on the video canvas.
struct Cue: Decodable { let frames: Int; let art: Int }
let style=CommandLine.arguments[2]
let soft=style=="pastel"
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
    let url=cwd.appendingPathComponent("\(style)/art/plate\(k).png")
    let src=CGImageSourceCreateWithURL(url as CFURL,nil)!
    let sheet=CGImageSourceCreateImageAtIndex(src,0,[kCGImageSourceShouldCacheImmediately:true] as CFDictionary)!
    return (0..<6).map { cell in
        let w=sheet.width/2, h=sheet.height/3
        return sheet.cropping(to:CGRect(x:(cell%2)*w+5,y:(cell/2)*h+5,width:w-10,height:h-10))!
    }
}
typealias F=CGFloat
func color(_ hex:Int, _ a:F=1) -> NSColor {
    NSColor(srgbRed:F((hex>>16)&255)/255,green:F((hex>>8)&255)/255,blue:F(hex&255)/255,alpha:a)
}
let ink=color(soft ? 0x573f3a : 0x172b38), red=color(soft ? 0xa64956 : 0xb3274a), blue=color(soft ? 0x515783 : 0x005f72), cream=color(soft ? 0xfcf8f7 : 0xfff6df), white=color(0xfffefa)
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
let family = soft ? "AppleSDGothicNeo-Bold" : "AppleSDGothicNeo-Heavy"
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

func note(_ s:String,_ y:F,_ size:F,_ tone:NSColor,_ t:F,_ slant:F=0,_ x:F=518,_ w:F=874) {
    guard t>=0 else { return }
    let scale=soft ? 1-0.03*exp(-13*t) : 1-0.095*exp(-11*t)*cos(23*t)
    place(x,y+13*exp(-15*t),slant,scale) { letters(s,size,tone,0,ink,w) }
}
func mark(_ s:String,_ y:F,_ size:F,_ tone:NSColor,_ t:F) {
    guard t>=0 else {return}
    let w=min(width(s,size),854)+18
    let a=smooth(t*6+0.12)
    place(515,y,soft ? 0.5:1) {
        let c=soft ? color(0xf8d9d5) : color(0xffda7e)
        cg.setStrokeColor(c.cgColor)
        cg.setLineWidth(size*(soft ? 0.30 : 0.39))
        cg.setLineCap(soft ? .round : .square)
        cg.move(to:CGPoint(x:-w/2,y:-size*0.30))
        cg.addQuadCurve(to:CGPoint(x:-w/2+a*w,y:-size*0.31),control:CGPoint(x:-w/2+a*w/2,y:-size*0.26))
        cg.strokePath()
        letters(s,size,tone,0,ink,854)
    }
}
func balloon(_ a:String,_ b:String,_ t:F,_ tail:F,_ emph:Bool) {
    let size:F=soft ? 78:83
    let w=min(899,max(width(a,size),width(b,size))+110)
    let h:F=246
    place(516,395,soft ? 0 : 1.5,1-0.047*exp(-19*t)) {
        let line:F=soft ? 4.8:7.4
        let r:F=soft ? 94:42
        let p=CGMutablePath()
        p.move(to:CGPoint(x:tail-56,y:-h/2))
        p.addLine(to:CGPoint(x:tail+30,y:-h/2-57))
        p.addLine(to:CGPoint(x:tail+21,y:-h/2))
        p.addArc(tangent1End:CGPoint(x:w/2,y:-h/2),tangent2End:CGPoint(x:w/2,y:h/2),radius:r)
        p.addArc(tangent1End:CGPoint(x:w/2,y:h/2),tangent2End:CGPoint(x:-w/2,y:h/2),radius:r)
        p.addArc(tangent1End:CGPoint(x:-w/2,y:h/2),tangent2End:CGPoint(x:-w/2,y:-h/2),radius:r)
        p.addArc(tangent1End:CGPoint(x:-w/2,y:-h/2),tangent2End:CGPoint(x:tail-56,y:-h/2),radius:r)
        p.closeSubpath()
        paint(p,white,ink,line)
        place(0,1874) {letters(a,size,ink,0,ink,w-78)}
        place(0,1966) {letters(b,size,emph ? red:ink,0,ink,w-78)}
    }
}
func two(_ a:String,_ b:String,_ t:F,_ tone:NSColor=ink) {
    note(a,1398,73,ink,t)
    note(b,1493,81,tone,t-0.065)
}
func clockLine(_ t:F) {
    let q=smooth(t/1.47)
    let start:F=260,end:F=776
    place(0,451) {
        cg.setLineWidth(6);cg.setStrokeColor(ink.withAlphaComponent(.init(0.18)).cgColor)
        cg.move(to:CGPoint(x:start,y:0));cg.addLine(to:CGPoint(x:end,y:0));cg.strokePath()
        cg.setStrokeColor(red.cgColor);cg.move(to:CGPoint(x:start,y:0));cg.addLine(to:CGPoint(x:start+q*(end-start),y:0));cg.strokePath()
        for x in [start,end] {paint(CGPath(ellipseIn:CGRect(x:x-10,y:-10,width:20,height:20),transform:nil),red)}
        paint(CGPath(ellipseIn:CGRect(x:start+q*(end-start)-16,y:-16,width:32,height:32),transform:nil),red)
    }
    note("오후 4시",362,62,ink,t,0,start)
    note("6시",362,62,ink,t,0,end)
}
func view(_ i:Int,_ t:F,_ f:F) {
    let art=panels[cues[i].art-1]
    let k=smooth(f)
    let mid:F=934
    let h:F=716
    let rect=CGRect(x:0,y:1920-mid-h/2,width:1080,height:h)
    var zoom:F=1.015+0.045*k,px:F=0.50,py:F=0.5
    switch i {
    case 0: zoom=1.025+0.09*k; px=0.68
    case 1: zoom=1.09-0.07*k
    case 2: zoom=1.055;px=0.83-k*0.63
    case 3: zoom=1.005+0.021*k
    case 4: zoom=1.02+0.12*k;py=0.93
    case 5: zoom=1.14-0.125*k
    case 6: zoom=1.01+0.29*k;py=0.68
    case 7: zoom=1.05+0.18*exp(-7*t)+0.105*exp(-8*abs(t-0.42))
    case 8: zoom=1.025+0.105*smooth(t/0.24)+0.055*k;py=0.65
    case 9: zoom=1.04+0.045*k;px=0.8
    case 10: zoom=1.52+0.16*k;px=0.025;py=0.975
    case 11: zoom=1.04+0.061*k
    default: zoom=1.095-0.077*k;px=0.31
    }
    let ph=max(1080*F(art.height)/F(art.width),h)*zoom
    let pw=ph*F(art.width)/F(art.height)
    cg.saveGState()
    cg.clip(to:rect)
    let pos=CGRect(x:-(pw-1080)*px,y:rect.minY-(ph-h)*(1-py),width:pw,height:ph)
    cg.draw(art,in:pos)
    cg.restoreGState()
    if !soft {
        cg.setStrokeColor(ink.cgColor)
        cg.setLineWidth(7)
        for y in [rect.minY,rect.maxY] {
            cg.move(to:CGPoint(x:0,y:y));cg.addLine(to:CGPoint(x:1080,y:y));cg.strokePath()
        }
    }
}
func show(_ i:Int,_ frame:Int,_ length:Int){
    let t=F(frame)/30, f=F(frame)/F(length-1)
    cg.setFillColor(cream.cgColor)
    cg.fill(CGRect(x:0,y:0,width:1080,height:1920))
    view(i,t,f)
    switch i {
    case 0:
        balloon("아니, 가정어린이집은","좀 그렇지 않니?",t,207,false)
        note("제비네 육아툰  01",1388,46,blue,t)
        mark("국공립 부심",1495,104,ink,t-0.05)
    case 1:
        balloon("기다려서","국공립어린이집 가~",t,-40,true)
        note("호록…",1415,70,blue,t-0.62,5)
    case 2:
        note("그 말을 한 나는…",417,77,ink,t)
        two("쌍둥이라 대기 걱정도","없었으면서.",t,red)
    case 3:
        note("국공립이든 가정이든",338,73,ink,t)
        mark("최소 면적은 같더라?",449,82,ink,t)
        note("보육실은 아이 한 명당",1398,64,ink,t)
        note("2.64㎡ 이상  (약 0.8평)",1493,78,blue,t)
    case 4:
        note("애들 많은 서울 우리 동넨",410,72,ink,t)
        mark("둘 다 좁았어.",1435,88,ink,t)
    case 5:
        note("저녁 7시까지 된다길래…",405,70,ink,t)
        two("우리 원은 오후 4시부터","통합반으로 이동.",t,blue)
    case 6:
        note("담임 대신 다른 선생님이 오고",407,69,ink,t)
        two("아가들은 언니 오빠들","틈에 치이고.",t,blue)
    case 7:
        note("딩",416,140,red,t-0.02,6,412)
        note("동",412,140,red,t-0.41,-5,623)
    case 8:
        note("선생님 말씀이",347,64,blue,t)
        note("벨만 울리면 다들 초집중.",451,74,ink,t)
        if t>1.45 {mark("‘우리 엄만가?’",1435,82,ink,t-1.45)}
    case 9:
        note("먼저 가는 친구가",417,78,ink,t)
        note("얼마나 부러울까.",1432,83,ink,t-0.11)
    case 10:
        clockLine(t)
        two("6시까지 기다린다면","두 시간 내내 마음 졸일까?",t,blue)
    case 11:
        note("기다리는 건",411,85,ink,t)
        mark("우리 애들이었네.",1435,87,ink,t)
    default:
        note("다시 고른다면",337,65,blue,t)
        mark("원장님께 이걸 물어볼래.",447,77,ink,t)
        two("“4시부턴 어느 선생님이","몇 살 아이들을 같이 보세요?”",t,ink)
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
