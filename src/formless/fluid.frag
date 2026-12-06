#version 300 es
precision highp float;
uniform sampler2D uVelocity;
uniform sampler2D uDensity;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
uniform vec2 uGrid;
uniform float uDt;
uniform float uTime;
uniform int uPass;
uniform vec4 uSegment;
uniform vec2 uImpulse;
uniform float uRadius;
uniform float uInputDt;
uniform float uAgeDt;
out vec4 fragColor;
vec2 texel(){return 1./uGrid;}
vec2 domain(){return vec2(uGrid.x/uGrid.y,1.);}
vec2 velocity(vec2 p){return texture(uVelocity,clamp(p,texel()*.5,1.-texel()*.5)).xy;}
float curl(vec2 p){vec2 e=texel();return .5*(velocity(p+vec2(e.x,0)).y-velocity(p-vec2(e.x,0)).y-velocity(p+vec2(0,e.y)).x+velocity(p-vec2(0,e.y)).x)*uGrid.y;}
vec2 current(vec2 p){
 p*=domain();float x=p.x*5.1+uTime*.18,y=p.y*5.1-uTime*.13;
 return vec2(cos(y)*sin(x),-cos(x)*sin(y))*.085
 +vec2(cos(p.y*9.3+uTime*.11)*sin(p.x*9.3),-cos(p.x*9.3)*sin(p.y*9.3+uTime*.11))*.035;
}
float footprint(vec2 uv){
 vec2 p=uv*domain(),a=uSegment.xy*domain(),b=uSegment.zw*domain(),ab=b-a;
 float t=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-8),0.,1.);
 float d=length(p-a-ab*t);
 float wave=1.+.13*sin(p.x*16.+p.y*11.+uTime*2.1)+.09*sin(p.y*23.-p.x*9.-uTime*1.4);
 return exp(-2.*d*d/(uRadius*uRadius*wave*wave));
}
void main(){
 vec2 uv=gl_FragCoord.xy/uGrid,e=texel();float dx=1./uGrid.y;
 if(uPass==1){
  vec2 v=velocity(uv);v=velocity(uv-v*uDt/domain());float w=curl(uv);
  vec2 grad=vec2(abs(curl(uv+vec2(e.x,0)))-abs(curl(uv-vec2(e.x,0))),abs(curl(uv+vec2(0,e.y)))-abs(curl(uv-vec2(0,e.y))));
  grad/=max(length(grad),.0001);
  v+=uDt*(current(uv)*.90+vec2(grad.y,-grad.x)*w*.006);
  v*=exp(-uDt*.65);
  if(uv.x<e.x||uv.x>1.-e.x)v.x=0.;if(uv.y<e.y||uv.y>1.-e.y)v.y=0.;
  fragColor=vec4(clamp(v,vec2(-1.5),vec2(1.5)),0.,1.);return;
 }
 if(uPass==2){
  float div=.5*(velocity(uv+vec2(e.x,0)).x-velocity(uv-vec2(e.x,0)).x+velocity(uv+vec2(0,e.y)).y-velocity(uv-vec2(0,e.y)).y)/dx;
  fragColor=vec4(div,0.,0.,1.);return;
 }
 if(uPass==3){
  float l=texture(uPressure,uv-vec2(e.x,0)).r,r=texture(uPressure,uv+vec2(e.x,0)).r;
  float b=texture(uPressure,uv-vec2(0,e.y)).r,t=texture(uPressure,uv+vec2(0,e.y)).r;
  fragColor=vec4((l+r+b+t-texture(uDivergence,uv).r*dx*dx)*.25,0.,0.,1.);return;
 }
 if(uPass==4){
  float l=texture(uPressure,uv-vec2(e.x,0)).r,r=texture(uPressure,uv+vec2(e.x,0)).r;
  float b=texture(uPressure,uv-vec2(0,e.y)).r,t=texture(uPressure,uv+vec2(0,e.y)).r;
  vec2 v=velocity(uv)-.5*vec2(r-l,t-b)/dx;
  if(uv.x<e.x||uv.x>1.-e.x)v.x=0.;if(uv.y<e.y||uv.y>1.-e.y)v.y=0.;
  fragColor=vec4(v,0.,1.);return;
 }
 if(uPass==7){
  float f=footprint(uv);vec2 v=velocity(uv);
  vec2 delta=(uv-uSegment.zw)*domain();
  v=mix(v,uImpulse*domain()*.50,f*(1.-exp(-uInputDt*34.)));
  v+=vec2(-delta.y,delta.x)*f*min(length(uImpulse),1.)*.75*min(uInputDt*30.,1.);
  fragColor=vec4(clamp(v,vec2(-1.5),vec2(1.5)),0.,1.);return;
 }
 if(uPass==8){
  vec3 old=texture(uDensity,uv).rgb;float fresh=footprint(uv)*.98;
  float gain=max(fresh-old.r,0.);
  float wave=gain*.0014*sin(uv.x*48.+uv.y*31.+uTime*4.);
  fragColor=vec4(max(old.r,fresh),clamp(old.g+wave,-.012,.012),old.b,1.);return;
 }
 // This is the previous fluid solver's thickness transport and wave system.
 // Input is broad, temporary fluid: every frame moves the field itself.
 vec2 back=clamp(uv-velocity(uv)*uDt/domain(),e*.5,1.-e*.5);
 vec3 old=texture(uDensity,back).rgb;
 float mean=(texture(uDensity,back+vec2(e.x,0)).r+texture(uDensity,back-vec2(e.x,0)).r+texture(uDensity,back+vec2(0,e.y)).r+texture(uDensity,back-vec2(0,e.y)).r)*.25;
 float c=mix(old.r,mean,1.-exp(-uDt*.55));
 c+=uDt*.25*c*(1.-c)*(c-.35);
 c*=exp(-uAgeDt*.55);
 float lap=texture(uDensity,back+vec2(e.x,0)).g+texture(uDensity,back-vec2(e.x,0)).g+texture(uDensity,back+vec2(0,e.y)).g+texture(uDensity,back-vec2(0,e.y)).g-4.*old.g;
 float hv=(old.b+lap*420.*uDt)*exp(-uDt*1.4);
 hv+=clamp(curl(uv),-8.,8.)*.003*smoothstep(.1,.4,c)*uDt;
 float h=clamp(old.g+hv*uDt,-.012,.012);
 if(c<.02){c=0.;h=0.;hv=0.;}
 fragColor=vec4(clamp(c,0.,1.15),h,hv,1.);
}
