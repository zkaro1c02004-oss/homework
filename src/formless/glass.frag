#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform vec2 uFluidSize;
uniform sampler2D uFluid;
uniform sampler2D uEnvironment;
uniform float uEnvironmentReady;
out vec4 fragColor;
const float PI=3.14159265359;
float heightAt(vec2 uv){vec3 f=texture(uFluid,uv).rgb;return sqrt(max(f.r-.22,0.))*.062+f.g*2.4;}
vec3 studio(vec3 r){
 vec3 c=mix(vec3(.018,.022,.029),vec3(.7,.73,.76),smoothstep(-.5,.9,r.y));
 c+=vec3(3.)*pow(max(dot(r,normalize(vec3(-.6,.8,1.))),0.),18.);
 c+=vec3(3.)*exp(-pow((r.x+r.z*.32-.16)*18.,2.));
 c*=1.-.95*exp(-pow((r.y+.16)*9.,2.))*smoothstep(-.6,.3,r.x);return c;
}
vec3 environment(vec3 r){
 if(uEnvironmentReady<.5)return studio(r);
 vec2 uv=vec2(fract(atan(r.z,r.x)/(2.*PI)+.10),1.-acos(clamp(r.y,-1.,1.))/PI);
 return texture(uEnvironment,uv).rgb;
}
vec3 tone(vec3 x){x=max(x,vec3(0.));return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
void main(){
 vec2 uv=gl_FragCoord.xy/uResolution,e=1./uFluidSize;
 float density=texture(uFluid,uv).r;
 float aa=max(fwidth(density),.003);
 float mask=smoothstep(.22-aa,.22+aa,density);
 if(mask<.002){fragColor=vec4(0.);return;}
 float dx=1./uFluidSize.y;
 vec2 slope=vec2(heightAt(uv+vec2(e.x,0))-heightAt(uv-vec2(e.x,0)),heightAt(uv+vec2(0,e.y))-heightAt(uv-vec2(0,e.y)))/(2.*dx);
 vec3 n=normalize(vec3(-slope,1.));
 vec3 view=normalize(vec3((uv-.5)*vec2(uResolution.x/uResolution.y,1.)*.18,1.));
 vec3 r=reflect(-view,n);
 float facing=max(dot(n,view),0.);
 // Opaque mercury: only reflected light contributes to the body. The camera
 // remains visible around strokes; it is never transmitted through them.
 vec3 f0=vec3(.955,.952,.942);
 vec3 fresnel=f0+(1.-f0)*pow(1.-facing,5.);
 vec3 col=environment(r)*fresnel*.55;
 col+=environment(reflect(-normalize(vec3(-.15,.1,1.)),n))*.025;
 fragColor=vec4(tone(col),mask);
}
