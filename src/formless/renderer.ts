import fragment from './glass.frag?raw';
import fluidFragment from './fluid.frag?raw';
import type {LiquidState,FlowImpulse} from './fingertips';
type Target={texture:WebGLTexture;framebuffer:WebGLFramebuffer};
type Pair={read:Target;write:Target};
type Program={handle:WebGLProgram;uniforms:Map<string,WebGLUniformLocation|null>};
const vertex='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}';
const copyFragment='#version 300 es\nprecision highp float;uniform sampler2D uSource;uniform vec2 uGrid;out vec4 fragColor;void main(){fragColor=texture(uSource,gl_FragCoord.xy/uGrid);}';
export class GlassRenderer{
 readonly canvas:HTMLCanvasElement;
 private gl:WebGL2RenderingContext;private visual:Program;private solver:Program;private copier:Program;
 private environment:WebGLTexture;private environmentReady=0;private zero:WebGLTexture;
 private velocity!:Pair;private density!:Pair;private pressure!:Pair;private divergence!:Target;
 private gridW=0;private gridH=0;private quality=.9;private revision=-1;private previousTime:number|null=null;
 constructor(canvas:HTMLCanvasElement){
  this.canvas=canvas;const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl)throw new Error('此浏览器未能启用 WebGL 2，请使用最新版 Chrome 并开启图形加速。');this.gl=gl;
  if(!gl.getExtension('EXT_color_buffer_float'))throw new Error('液态水银需要浮点纹理支持，请开启浏览器图形加速后刷新。');
  gl.getExtension('OES_texture_float_linear');gl.bindVertexArray(gl.createVertexArray());
  this.visual=this.program(fragment,['uResolution','uFluidSize','uFluid','uEnvironment','uEnvironmentReady']);
  this.solver=this.program(fluidFragment,['uVelocity','uDensity','uPressure','uDivergence','uGrid','uDt','uTime','uPass','uSegment','uImpulse','uRadius','uInputDt','uAgeDt']);
  this.copier=this.program(copyFragment,['uSource','uGrid']);
  this.environment=this.texture(gl.RGBA8,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));
  this.zero=this.texture(gl.RGBA8,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
  void this.loadEnvironment();
 }
 private async loadEnvironment(){
  if(location.protocol==='file:')return;
  try{
   const response=await fetch(new URL('environment/studio.bin',document.baseURI));if(!response.ok)return;
   const buffer=await response.arrayBuffer();if(buffer.byteLength!==512*256*16||this.gl.isContextLost())return;
   const gl=this.gl;gl.activeTexture(gl.TEXTURE0+1);gl.bindTexture(gl.TEXTURE_2D,this.environment);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,512,256,0,gl.RGBA,gl.FLOAT,new Float32Array(buffer));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);this.environmentReady=1;
  }catch{/* The built-in studio rig remains available if HDR loading fails. */}
 }
 private program(source:string,names:string[]):Program{
  const gl=this.gl,handle=gl.createProgram()!;
  for(const [type,text]of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,source]]as const){const shader=gl.createShader(type)!;gl.shaderSource(shader,text);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader)||'着色器编译失败');gl.attachShader(handle,shader);gl.deleteShader(shader);}
  gl.linkProgram(handle);if(!gl.getProgramParameter(handle,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(handle)||'图形程序链接失败');
  return {handle,uniforms:new Map(names.map(n=>[n,gl.getUniformLocation(handle,n)]))};
 }
 private texture(internal:number,type:number,data:Uint8Array|null,w=1,h=1){
  const gl=this.gl,t=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,internal,w,h,0,gl.RGBA,type,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;
 }
 private target(){
  const gl=this.gl,texture=this.texture(gl.RGBA16F,gl.HALF_FLOAT,null,this.gridW,this.gridH),framebuffer=gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('当前设备无法建立流体模拟纹理。');
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return {texture,framebuffer};
 }
 private bind(p:Program,name:string,texture:WebGLTexture,unit:number){const gl=this.gl;gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(p.uniforms.get(name)!,unit);}
 private swap(pair:Pair){[pair.read,pair.write]=[pair.write,pair.read];}
 private targets(){return [this.velocity.read,this.velocity.write,this.density.read,this.density.write,this.pressure.read,this.pressure.write,this.divergence];}
 private pass(pass:number,target:Target,state:LiquidState,dt:number,impulse?:FlowImpulse,ageDt=dt){
  const gl=this.gl,p=this.solver;gl.useProgram(p.handle);gl.bindFramebuffer(gl.FRAMEBUFFER,target.framebuffer);gl.viewport(0,0,this.gridW,this.gridH);
  const inputs=[['uVelocity',this.velocity.read],['uDensity',this.density.read],['uPressure',this.pressure.read],['uDivergence',this.divergence]]as const;
  inputs.forEach(([name,input],i)=>this.bind(p,name,input.texture===target.texture?this.zero:input.texture,i));
  gl.uniform2f(p.uniforms.get('uGrid')!,this.gridW,this.gridH);gl.uniform1f(p.uniforms.get('uDt')!,dt);gl.uniform1f(p.uniforms.get('uTime')!,state.time);gl.uniform1i(p.uniforms.get('uPass')!,pass);gl.uniform1f(p.uniforms.get('uAgeDt')!,ageDt);gl.uniform1f(p.uniforms.get('uInputDt')!,impulse?.dt??1/30);
  if(impulse){gl.uniform4f(p.uniforms.get('uSegment')!,...impulse.from,...impulse.to);gl.uniform2f(p.uniforms.get('uImpulse')!,...impulse.velocity);gl.uniform1f(p.uniforms.get('uRadius')!,impulse.radius);}
  gl.drawArrays(gl.TRIANGLES,0,3);
 }
 private copy(source:Target,target:Target){
  const gl=this.gl,p=this.copier;gl.useProgram(p.handle);gl.bindFramebuffer(gl.FRAMEBUFFER,target.framebuffer);gl.viewport(0,0,this.gridW,this.gridH);this.bind(p,'uSource',source.texture,0);gl.uniform2f(p.uniforms.get('uGrid')!,this.gridW,this.gridH);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 private configure(state:LiquidState){
  const gl=this.gl,h=256,w=Math.max(96,Math.min(768,Math.round(h*this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight))));
  if(w!==this.gridW||h!==this.gridH){
   const old=this.gridW?{all:this.targets(),v:this.velocity.read,d:this.density.read,p:this.pressure.read}:null;
   const preserve=old&&this.revision===state.revision;this.gridW=w;this.gridH=h;
   this.velocity={read:this.target(),write:this.target()};this.density={read:this.target(),write:this.target()};this.pressure={read:this.target(),write:this.target()};this.divergence=this.target();
   if(preserve){this.copy(old.v,this.velocity.read);this.copy(old.d,this.density.read);this.copy(old.p,this.pressure.read);}else this.revision=-1;
   if(old)for(const t of old.all){gl.deleteTexture(t.texture);gl.deleteFramebuffer(t.framebuffer);}
  }
  if(this.revision!==state.revision){for(const t of this.targets()){gl.bindFramebuffer(gl.FRAMEBUFFER,t.framebuffer);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);}this.revision=state.revision;this.previousTime=state.time;}
 }
 private step(state:LiquidState,dt:number,ageDt:number){
  this.pass(1,this.velocity.write,state,dt);this.swap(this.velocity);this.pass(2,this.divergence,state,dt);
  for(let i=0;i<12;i++){this.pass(3,this.pressure.write,state,dt);this.swap(this.pressure);}
  this.pass(4,this.velocity.write,state,dt);this.swap(this.velocity);this.pass(5,this.density.write,state,dt,undefined,ageDt);this.swap(this.density);
 }
 setQuality(q:number){this.quality=Math.max(.45,Math.min(1.15,q));}getQuality(){return this.quality;}
 render(state:LiquidState,_video:HTMLVideoElement,_live:boolean){
  const gl=this.gl;this.configure(state);const elapsed=Math.max(0,state.time-(this.previousTime??state.time));
  // Bulk physics runs at ~30 Hz; the fingertip source and final image update
  // on every display frame. Never stack catch-up solves after a slow frame.
  if(elapsed>=1/30-1e-5){this.step(state,Math.min(elapsed,1/30),elapsed);this.previousTime=state.time;}
  for(const impulse of state.impulses.splice(0)){this.pass(7,this.velocity.write,state,0,impulse);this.swap(this.velocity);this.pass(8,this.density.write,state,0,impulse);this.swap(this.density);}
  const ratio=Math.min(devicePixelRatio,1.5)*this.quality,w=Math.max(1,Math.round(this.canvas.clientWidth*ratio)),h=Math.max(1,Math.round(this.canvas.clientHeight*ratio));
  if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(this.visual.handle);this.bind(this.visual,'uFluid',this.density.read.texture,0);this.bind(this.visual,'uEnvironment',this.environment,1);
  gl.uniform2f(this.visual.uniforms.get('uResolution')!,w,h);gl.uniform2f(this.visual.uniforms.get('uFluidSize')!,this.gridW,this.gridH);gl.uniform1f(this.visual.uniforms.get('uEnvironmentReady')!,this.environmentReady);gl.drawArrays(gl.TRIANGLES,0,3);
 }
}
