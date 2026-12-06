(() => {
  // src/formless/camera.ts
  var cameraMessage = (error) => {
    const name = error?.name;
    const messages = {
      NotAllowedError: "\u6444\u50CF\u5934\u6743\u9650\u88AB\u62D2\u7EDD\u3002\u8BF7\u70B9\u51FB\u6D4F\u89C8\u5668\u5730\u5740\u680F\u5DE6\u4FA7\u7684\u6743\u9650\u56FE\u6807\uFF0C\u5141\u8BB8\u6444\u50CF\u5934\u540E\u91CD\u8BD5\u3002\u5982\u679C\u5728\u5185\u5D4C\u7A97\u53E3\u4E2D\u65E0\u6CD5\u6388\u6743\uFF0C\u8BF7\u7528 Chrome \u65B0\u6807\u7B7E\u9875\u6253\u5F00\u6B64\u7F51\u5740\u3002",
      CameraPolicyError: "\u5F53\u524D\u7A97\u53E3\u7684\u5B89\u5168\u7B56\u7565\u7981\u6B62\u8C03\u7528\u6444\u50CF\u5934\u3002\u5237\u65B0\u6216\u91CD\u590D\u70B9\u51FB\u65E0\u6CD5\u89E3\u9664\u8FD9\u4E00\u9650\u5236\uFF0C\u8BF7\u590D\u5236\u7F51\u5740\u5230\u4F60\u7535\u8111\u81EA\u5DF1\u7684 Chrome \u5730\u5740\u680F\u6253\u5F00\u3002",
      PlaybackError: "\u6444\u50CF\u5934\u5DF2\u6388\u6743\uFF0C\u4F46\u6D4F\u89C8\u5668\u963B\u6B62\u4E86\u89C6\u9891\u64AD\u653E\u3002\u8BF7\u5C06\u7F51\u5740\u590D\u5236\u5230 Chrome \u72EC\u7ACB\u7A97\u53E3\uFF0C\u518D\u70B9\u51FB\u5F00\u542F\u6444\u50CF\u5934\u3002",
      NotFoundError: "\u6CA1\u6709\u627E\u5230\u6444\u50CF\u5934\u3002\u8BF7\u8FDE\u63A5\u6444\u50CF\u5934\uFF0C\u6216\u5728\u5E26\u6444\u50CF\u5934\u7684\u7535\u8111\u4E0A\u6253\u5F00\u3002\u4E5F\u53EF\u4EE5\u624B\u52A8\u9009\u62E9\u300C\u9F20\u6807\u6F14\u793A\u300D\u3002",
      NotReadableError: "\u6444\u50CF\u5934\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u3002\u8BF7\u5173\u95ED\u6B63\u5728\u4F7F\u7528\u76F8\u673A\u7684\u89C6\u9891\u4F1A\u8BAE\u6216\u5176\u4ED6\u9875\u9762\uFF0C\u7136\u540E\u91CD\u8BD5\u3002",
      OverconstrainedError: "\u9009\u4E2D\u7684\u6444\u50CF\u5934\u4E0D\u53EF\u7528\u3002\u8BF7\u91CD\u65B0\u9009\u62E9\u8BBE\u5907\u540E\u91CD\u8BD5\u3002",
      SecurityError: "\u6D4F\u89C8\u5668\u963B\u6B62\u4E86\u6444\u50CF\u5934\u3002\u8BF7\u7528\u6700\u65B0\u7248 Chrome \u5728\u65B0\u6807\u7B7E\u9875\u6253\u5F00\u6B64 HTTPS \u7F51\u5740\u3002",
      TimeoutError: "\u7B49\u5F85\u6444\u50CF\u5934\u8D85\u65F6\u3002\u8BF7\u786E\u8BA4\u6D4F\u89C8\u5668\u6743\u9650\u63D0\u793A\uFF0C\u68C0\u67E5\u8BBE\u5907\u662F\u5426\u53EF\u7528\uFF0C\u7136\u540E\u91CD\u8BD5\u3002",
      AbortError: "\u6444\u50CF\u5934\u542F\u52A8\u88AB\u4E2D\u65AD\uFF0C\u8BF7\u91CD\u8BD5\u3002"
    };
    return messages[name] || "\u6444\u50CF\u5934\u672A\u80FD\u542F\u52A8\u3002\u8BF7\u68C0\u67E5\u6D4F\u89C8\u5668\u6743\u9650\u3001\u8BBE\u5907\u8FDE\u63A5\uFF0C\u5E76\u7528 Chrome \u65B0\u6807\u7B7E\u9875\u91CD\u8BD5\u3002";
  };
  function cameraPolicyAllowed() {
    if (typeof document === "undefined") return null;
    const doc = document;
    try {
      return (doc.permissionsPolicy || doc.featurePolicy)?.allowsFeature("camera") ?? null;
    } catch {
      return null;
    }
  }
  var CameraController = class {
    constructor(video2, trackEnded, media = navigator.mediaDevices) {
      this.video = video2;
      this.trackEnded = trackEnded;
      this.media = media;
    }
    generation = 0;
    stream = null;
    trackEnded;
    media;
    get active() {
      return !!this.stream?.getVideoTracks().some((t) => t.readyState === "live") && this.video.readyState >= 2;
    }
    async start(deviceId) {
      this.stop();
      const generation = this.generation;
      if (!window.isSecureContext) throw new DOMException("HTTPS required", "SecurityError");
      if (!this.media?.getUserMedia) throw new DOMException("getUserMedia unavailable", "SecurityError");
      if (cameraPolicyAllowed() === false) throw new DOMException("Permissions Policy blocks camera", "CameraPolicyError");
      let accepting = true;
      let permissionTimer;
      const request = this.media.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 }, ...deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" } } }).then((stream2) => {
        if (!accepting || this.generation !== generation) {
          stream2.getTracks().forEach((t) => t.stop());
          return null;
        }
        return stream2;
      });
      let stream = null;
      try {
        stream = await Promise.race([request, new Promise((_, reject) => {
          permissionTimer = setTimeout(() => reject(new DOMException("Camera timeout", "TimeoutError")), 3e4);
        })]);
      } finally {
        accepting = false;
        clearTimeout(permissionTimer);
      }
      if (!stream || this.generation !== generation) {
        stream?.getTracks().forEach((t) => t.stop());
        return false;
      }
      this.stream = stream;
      this.video.srcObject = stream;
      this.video.muted = true;
      try {
        await this.playReady();
        if (this.generation !== generation) {
          stream.getTracks().forEach((t) => t.stop());
          return false;
        }
        if (!this.active) throw new DOMException("No live video", "NotReadableError");
        stream.getVideoTracks().forEach((t) => t.addEventListener("ended", () => {
          if (this.stream === stream) {
            this.stop();
            this.trackEnded();
          }
        }, { once: true }));
        return true;
      } catch (error) {
        if (this.stream === stream) this.stop();
        else stream.getTracks().forEach((t) => t.stop());
        throw error;
      }
    }
    async playReady() {
      let timer;
      let clean = () => {
      };
      const ready2 = new Promise((resolve, reject) => {
        const check = () => {
          if (this.video.readyState >= 2 && this.video.videoWidth > 0) resolve();
        };
        const fail = () => reject(new DOMException("Video unreadable", "NotReadableError"));
        this.video.addEventListener("loadeddata", check);
        this.video.addEventListener("canplay", check);
        this.video.addEventListener("error", fail);
        clean = () => {
          this.video.removeEventListener("loadeddata", check);
          this.video.removeEventListener("canplay", check);
          this.video.removeEventListener("error", fail);
        };
        check();
      });
      const play = this.video.play().catch((error) => {
        if (error.name === "NotAllowedError") throw new DOMException("Playback blocked", "PlaybackError");
        throw error;
      });
      try {
        await Promise.race([Promise.all([play, ready2]), new Promise((_, reject) => {
          timer = setTimeout(() => reject(new DOMException("Video timeout", "TimeoutError")), 12e3);
        })]);
      } finally {
        clearTimeout(timer);
        clean();
      }
    }
    stop() {
      this.generation++;
      this.stream?.getTracks().forEach((t) => t.stop());
      this.stream = null;
      this.video.pause();
      this.video.srcObject = null;
    }
    async devices() {
      try {
        return (await this.media.enumerateDevices()).filter((d) => d.kind === "videoinput");
      } catch {
        return [];
      }
    }
  };

  // src/formless/gestures.ts
  var clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  function coverPoint(x, y, viewW, viewH, videoW, videoH) {
    const scale = Math.max(viewW / videoW, viewH / videoH);
    return [((1 - x) * videoW * scale - (videoW * scale - viewW) / 2) / viewW, (y * videoH * scale - (videoH * scale - viewH) / 2) / viewH];
  }

  // src/formless/fingertips.ts
  var BRIDGE_MS = 1100;
  var RELEASE_MS = 140;
  function fingerPose(points, videoAspect = 1) {
    const vector = (a2, b2) => [(points[b2].x - points[a2].x) * videoAspect, points[b2].y - points[a2].y, (points[b2].z - points[a2].z) * videoAspect];
    const a = vector(5, 6), b = vector(6, 8), full = vector(5, 8), len = (v) => Math.hypot(...v);
    const cosine = a.reduce((sum, x, i) => sum + x * b[i], 0) / Math.max(len(a) * len(b), 1e-7), reach = len(full) / Math.max(len(a), 1e-5);
    if (cosine > 0.45 && reach > 1.65) return "extended";
    if (cosine < -0.12 && reach < 1.5 || cosine < 0.35 && reach < 1.15) return "folded";
    return "uncertain";
  }
  var HandSlots = class {
    slots = [];
    reset() {
      this.slots = [];
    }
    assign(hands2, now) {
      if (!hands2.length) return [];
      const cost = (hand, slot) => {
        const memory = this.slots[slot];
        if (!memory || now - memory.seen > BRIDGE_MS) return 0.5 + slot * 1e-3;
        const palm = hand.points[9];
        return Math.hypot(palm.x - memory.anchor[0], palm.y - memory.anchor[1]) + (hand.label === memory.label ? 0 : 0.025);
      };
      const chosen = hands2.length < 2 ? [cost(hands2[0], 0) <= cost(hands2[0], 1) ? 0 : 1] : cost(hands2[0], 0) + cost(hands2[1], 1) <= cost(hands2[0], 1) + cost(hands2[1], 0) ? [0, 1] : [1, 0];
      hands2.forEach((hand, i) => {
        const palm = hand.points[9];
        this.slots[chosen[i]] = { anchor: [palm.x, palm.y], seen: now, label: hand.label };
      });
      return chosen;
    }
  };
  var FingertipSource = class {
    emitting = false;
    lastSeen = -Infinity;
    candidate = "uncertain";
    candidateAt = 0;
    candidateCount = 0;
    point = null;
    output = null;
    observedAt = 0;
    drawnAt = 0;
    velocity = [0, 0];
    pointer = false;
    reset() {
      this.emitting = false;
      this.candidate = "uncertain";
      this.candidateCount = 0;
      this.point = null;
      this.output = null;
      this.lastSeen = -Infinity;
      this.velocity = [0, 0];
      this.drawnAt = 0;
    }
    expire(now) {
      if (now - this.lastSeen > BRIDGE_MS) {
        this.reset();
        return true;
      }
      return false;
    }
    update(position, pose, now, _radius, immediate = false, capturedAt = now) {
      if (!immediate) this.expire(now);
      this.pointer = immediate;
      this.lastSeen = now;
      const state2 = typeof pose === "boolean" ? pose ? "extended" : "folded" : pose, wasEmitting = this.emitting;
      if (immediate) this.emitting = state2 === "extended";
      else {
        if (state2 !== this.candidate) {
          this.candidate = state2;
          this.candidateAt = now;
          this.candidateCount = 1;
        } else this.candidateCount++;
        if (state2 === "extended" && this.candidateCount >= 2 && now - this.candidateAt >= 40) this.emitting = true;
        if (state2 === "folded" && this.candidateCount >= 2 && now - this.candidateAt >= RELEASE_MS) this.emitting = false;
      }
      const sampleTime = Math.min(now, capturedAt), dt = Math.max(1e-3, (sampleTime - this.observedAt) / 1e3);
      let target = [clamp(position[0], 0, 1), clamp(position[1], 0, 1)];
      if (this.point && sampleTime > this.observedAt) {
        const speed = Math.hypot(target[0] - this.point[0], target[1] - this.point[1]) / dt;
        const alpha = 1 - Math.exp(-dt / (0.018 / (1 + speed * 10)));
        target = [this.point[0] + (target[0] - this.point[0]) * alpha, this.point[1] + (target[1] - this.point[1]) * alpha];
        const vx = clamp((target[0] - this.point[0]) / dt, -1.4, 1.4), vy = clamp((target[1] - this.point[1]) / dt, -1.4, 1.4);
        this.velocity = [this.velocity[0] * 0.25 + vx * 0.75, this.velocity[1] * 0.25 + vy * 0.75];
      }
      if (!wasEmitting || !this.emitting) {
        this.output = null;
        this.drawnAt = 0;
        if (!this.emitting) this.velocity = [0, 0];
      }
      this.point = target;
      this.observedAt = sampleTime;
      return { position: target, emitting: this.emitting };
    }
    advance(now, radius2, aspect = 1) {
      if (!this.point) return null;
      const dt = this.drawnAt ? clamp((now - this.drawnAt) / 1e3, 1e-3, 1 / 30) : 1 / 60;
      this.drawnAt = now;
      const from = this.output ? [...this.output] : [...this.point];
      let target = [...this.point];
      if (this.emitting && !this.pointer && this.output) {
        const lead = clamp((now - this.observedAt) / 1e3, 0, 0.08);
        const dx2 = this.velocity[0] * lead, dy2 = this.velocity[1] * lead;
        const scale = Math.min(1, 0.04 / Math.max(Math.hypot(dx2 * aspect, dy2), 1e-6));
        target = [clamp(target[0] + dx2 * scale, 0, 1), clamp(target[1] + dy2 * scale, 0, 1)];
      }
      const dx = target[0] - from[0], dy = target[1] - from[1], distance = Math.hypot(dx * aspect, dy);
      const motion = Math.hypot(this.velocity[0] * aspect, this.velocity[1]);
      const speed = Math.min(3.6, Math.max(0.45, motion * 1.35 + distance * 7));
      const maxStep = Math.min(speed * dt, radius2 * 0.65);
      const alpha = Math.min(1 - Math.exp(-dt / 0.012), maxStep / Math.max(distance, 1e-6));
      const to = this.output ? [from[0] + dx * alpha, from[1] + dy * alpha] : [...this.point];
      this.output = [...to];
      const fresh = this.pointer || now - this.lastSeen <= 260;
      const velocity = [clamp((to[0] - from[0]) / dt, -1.4, 1.4), clamp((to[1] - from[1]) / dt, -1.4, 1.4)];
      const impulse = this.emitting && fresh ? { from, to: [...to], radius: radius2 * (0.9 + Math.min(Math.hypot(...velocity), 1.5) * 0.14), velocity, dt } : null;
      return { position: to, emitting: this.emitting, impulse };
    }
  };

  // src/formless/glass.frag?raw
  var glass_default = "#version 300 es\nprecision highp float;\nuniform vec2 uResolution;\nuniform vec2 uFluidSize;\nuniform sampler2D uFluid;\nuniform sampler2D uEnvironment;\nuniform float uEnvironmentReady;\nout vec4 fragColor;\nconst float PI=3.14159265359;\nfloat heightAt(vec2 uv){vec3 f=texture(uFluid,uv).rgb;return sqrt(max(f.r-.22,0.))*.062+f.g*2.4;}\nvec3 studio(vec3 r){\n vec3 c=mix(vec3(.018,.022,.029),vec3(.7,.73,.76),smoothstep(-.5,.9,r.y));\n c+=vec3(3.)*pow(max(dot(r,normalize(vec3(-.6,.8,1.))),0.),18.);\n c+=vec3(3.)*exp(-pow((r.x+r.z*.32-.16)*18.,2.));\n c*=1.-.95*exp(-pow((r.y+.16)*9.,2.))*smoothstep(-.6,.3,r.x);return c;\n}\nvec3 environment(vec3 r){\n if(uEnvironmentReady<.5)return studio(r);\n vec2 uv=vec2(fract(atan(r.z,r.x)/(2.*PI)+.10),1.-acos(clamp(r.y,-1.,1.))/PI);\n return texture(uEnvironment,uv).rgb;\n}\nvec3 tone(vec3 x){x=max(x,vec3(0.));return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}\nvoid main(){\n vec2 uv=gl_FragCoord.xy/uResolution,e=1./uFluidSize;\n float density=texture(uFluid,uv).r;\n float aa=max(fwidth(density),.003);\n float mask=smoothstep(.22-aa,.22+aa,density);\n if(mask<.002){fragColor=vec4(0.);return;}\n float dx=1./uFluidSize.y;\n vec2 slope=vec2(heightAt(uv+vec2(e.x,0))-heightAt(uv-vec2(e.x,0)),heightAt(uv+vec2(0,e.y))-heightAt(uv-vec2(0,e.y)))/(2.*dx);\n vec3 n=normalize(vec3(-slope,1.));\n vec3 view=normalize(vec3((uv-.5)*vec2(uResolution.x/uResolution.y,1.)*.18,1.));\n vec3 r=reflect(-view,n);\n float facing=max(dot(n,view),0.);\n // Opaque mercury: only reflected light contributes to the body. The camera\n // remains visible around strokes; it is never transmitted through them.\n vec3 f0=vec3(.955,.952,.942);\n vec3 fresnel=f0+(1.-f0)*pow(1.-facing,5.);\n vec3 col=environment(r)*fresnel*.55;\n col+=environment(reflect(-normalize(vec3(-.15,.1,1.)),n))*.025;\n fragColor=vec4(tone(col),mask);\n}\n";

  // src/formless/fluid.frag?raw
  var fluid_default = "#version 300 es\nprecision highp float;\nuniform sampler2D uVelocity;\nuniform sampler2D uDensity;\nuniform sampler2D uPressure;\nuniform sampler2D uDivergence;\nuniform vec2 uGrid;\nuniform float uDt;\nuniform float uTime;\nuniform int uPass;\nuniform vec4 uSegment;\nuniform vec2 uImpulse;\nuniform float uRadius;\nuniform float uInputDt;\nuniform float uAgeDt;\nout vec4 fragColor;\nvec2 texel(){return 1./uGrid;}\nvec2 domain(){return vec2(uGrid.x/uGrid.y,1.);}\nvec2 velocity(vec2 p){return texture(uVelocity,clamp(p,texel()*.5,1.-texel()*.5)).xy;}\nfloat curl(vec2 p){vec2 e=texel();return .5*(velocity(p+vec2(e.x,0)).y-velocity(p-vec2(e.x,0)).y-velocity(p+vec2(0,e.y)).x+velocity(p-vec2(0,e.y)).x)*uGrid.y;}\nvec2 current(vec2 p){\n p*=domain();float x=p.x*5.1+uTime*.18,y=p.y*5.1-uTime*.13;\n return vec2(cos(y)*sin(x),-cos(x)*sin(y))*.085\n +vec2(cos(p.y*9.3+uTime*.11)*sin(p.x*9.3),-cos(p.x*9.3)*sin(p.y*9.3+uTime*.11))*.035;\n}\nfloat footprint(vec2 uv){\n vec2 p=uv*domain(),a=uSegment.xy*domain(),b=uSegment.zw*domain(),ab=b-a;\n float t=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-8),0.,1.);\n float d=length(p-a-ab*t);\n float wave=1.+.13*sin(p.x*16.+p.y*11.+uTime*2.1)+.09*sin(p.y*23.-p.x*9.-uTime*1.4);\n return exp(-2.*d*d/(uRadius*uRadius*wave*wave));\n}\nvoid main(){\n vec2 uv=gl_FragCoord.xy/uGrid,e=texel();float dx=1./uGrid.y;\n if(uPass==1){\n  vec2 v=velocity(uv);v=velocity(uv-v*uDt/domain());float w=curl(uv);\n  vec2 grad=vec2(abs(curl(uv+vec2(e.x,0)))-abs(curl(uv-vec2(e.x,0))),abs(curl(uv+vec2(0,e.y)))-abs(curl(uv-vec2(0,e.y))));\n  grad/=max(length(grad),.0001);\n  v+=uDt*(current(uv)*.90+vec2(grad.y,-grad.x)*w*.006);\n  v*=exp(-uDt*.65);\n  if(uv.x<e.x||uv.x>1.-e.x)v.x=0.;if(uv.y<e.y||uv.y>1.-e.y)v.y=0.;\n  fragColor=vec4(clamp(v,vec2(-1.5),vec2(1.5)),0.,1.);return;\n }\n if(uPass==2){\n  float div=.5*(velocity(uv+vec2(e.x,0)).x-velocity(uv-vec2(e.x,0)).x+velocity(uv+vec2(0,e.y)).y-velocity(uv-vec2(0,e.y)).y)/dx;\n  fragColor=vec4(div,0.,0.,1.);return;\n }\n if(uPass==3){\n  float l=texture(uPressure,uv-vec2(e.x,0)).r,r=texture(uPressure,uv+vec2(e.x,0)).r;\n  float b=texture(uPressure,uv-vec2(0,e.y)).r,t=texture(uPressure,uv+vec2(0,e.y)).r;\n  fragColor=vec4((l+r+b+t-texture(uDivergence,uv).r*dx*dx)*.25,0.,0.,1.);return;\n }\n if(uPass==4){\n  float l=texture(uPressure,uv-vec2(e.x,0)).r,r=texture(uPressure,uv+vec2(e.x,0)).r;\n  float b=texture(uPressure,uv-vec2(0,e.y)).r,t=texture(uPressure,uv+vec2(0,e.y)).r;\n  vec2 v=velocity(uv)-.5*vec2(r-l,t-b)/dx;\n  if(uv.x<e.x||uv.x>1.-e.x)v.x=0.;if(uv.y<e.y||uv.y>1.-e.y)v.y=0.;\n  fragColor=vec4(v,0.,1.);return;\n }\n if(uPass==7){\n  float f=footprint(uv);vec2 v=velocity(uv);\n  vec2 delta=(uv-uSegment.zw)*domain();\n  v=mix(v,uImpulse*domain()*.50,f*(1.-exp(-uInputDt*34.)));\n  v+=vec2(-delta.y,delta.x)*f*min(length(uImpulse),1.)*.75*min(uInputDt*30.,1.);\n  fragColor=vec4(clamp(v,vec2(-1.5),vec2(1.5)),0.,1.);return;\n }\n if(uPass==8){\n  vec3 old=texture(uDensity,uv).rgb;float fresh=footprint(uv)*.98;\n  float gain=max(fresh-old.r,0.);\n  float wave=gain*.0014*sin(uv.x*48.+uv.y*31.+uTime*4.);\n  fragColor=vec4(max(old.r,fresh),clamp(old.g+wave,-.012,.012),old.b,1.);return;\n }\n // This is the previous fluid solver's thickness transport and wave system.\n // Input is broad, temporary fluid: every frame moves the field itself.\n vec2 back=clamp(uv-velocity(uv)*uDt/domain(),e*.5,1.-e*.5);\n vec3 old=texture(uDensity,back).rgb;\n float mean=(texture(uDensity,back+vec2(e.x,0)).r+texture(uDensity,back-vec2(e.x,0)).r+texture(uDensity,back+vec2(0,e.y)).r+texture(uDensity,back-vec2(0,e.y)).r)*.25;\n float c=mix(old.r,mean,1.-exp(-uDt*.55));\n c+=uDt*.25*c*(1.-c)*(c-.35);\n c*=exp(-uAgeDt*.55);\n float lap=texture(uDensity,back+vec2(e.x,0)).g+texture(uDensity,back-vec2(e.x,0)).g+texture(uDensity,back+vec2(0,e.y)).g+texture(uDensity,back-vec2(0,e.y)).g-4.*old.g;\n float hv=(old.b+lap*420.*uDt)*exp(-uDt*1.4);\n hv+=clamp(curl(uv),-8.,8.)*.003*smoothstep(.1,.4,c)*uDt;\n float h=clamp(old.g+hv*uDt,-.012,.012);\n if(c<.02){c=0.;h=0.;hv=0.;}\n fragColor=vec4(clamp(c,0.,1.15),h,hv,1.);\n}\n";

  // src/formless/renderer.ts
  var vertex = "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}";
  var copyFragment = "#version 300 es\nprecision highp float;uniform sampler2D uSource;uniform vec2 uGrid;out vec4 fragColor;void main(){fragColor=texture(uSource,gl_FragCoord.xy/uGrid);}";
  var GlassRenderer = class {
    canvas;
    gl;
    visual;
    solver;
    copier;
    environment;
    environmentReady = 0;
    zero;
    velocity;
    density;
    pressure;
    divergence;
    gridW = 0;
    gridH = 0;
    quality = 0.9;
    revision = -1;
    previousTime = null;
    constructor(canvas2) {
      this.canvas = canvas2;
      const gl = canvas2.getContext("webgl2", { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: false, powerPreference: "high-performance" });
      if (!gl) throw new Error("\u6B64\u6D4F\u89C8\u5668\u672A\u80FD\u542F\u7528 WebGL 2\uFF0C\u8BF7\u4F7F\u7528\u6700\u65B0\u7248 Chrome \u5E76\u5F00\u542F\u56FE\u5F62\u52A0\u901F\u3002");
      this.gl = gl;
      if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("\u6DB2\u6001\u6C34\u94F6\u9700\u8981\u6D6E\u70B9\u7EB9\u7406\u652F\u6301\uFF0C\u8BF7\u5F00\u542F\u6D4F\u89C8\u5668\u56FE\u5F62\u52A0\u901F\u540E\u5237\u65B0\u3002");
      gl.getExtension("OES_texture_float_linear");
      gl.bindVertexArray(gl.createVertexArray());
      this.visual = this.program(glass_default, ["uResolution", "uFluidSize", "uFluid", "uEnvironment", "uEnvironmentReady"]);
      this.solver = this.program(fluid_default, ["uVelocity", "uDensity", "uPressure", "uDivergence", "uGrid", "uDt", "uTime", "uPass", "uSegment", "uImpulse", "uRadius", "uInputDt", "uAgeDt"]);
      this.copier = this.program(copyFragment, ["uSource", "uGrid"]);
      this.environment = this.texture(gl.RGBA8, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
      this.zero = this.texture(gl.RGBA8, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      void this.loadEnvironment();
    }
    async loadEnvironment() {
      if (location.protocol === "file:") return;
      try {
        const response = await fetch(new URL("environment/studio.bin", document.baseURI));
        if (!response.ok) return;
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength !== 512 * 256 * 16 || this.gl.isContextLost()) return;
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0 + 1);
        gl.bindTexture(gl.TEXTURE_2D, this.environment);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 512, 256, 0, gl.RGBA, gl.FLOAT, new Float32Array(buffer));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        this.environmentReady = 1;
      } catch {
      }
    }
    program(source, names) {
      const gl = this.gl, handle = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, source]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, text);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "\u7740\u8272\u5668\u7F16\u8BD1\u5931\u8D25");
        gl.attachShader(handle, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(handle);
      if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(handle) || "\u56FE\u5F62\u7A0B\u5E8F\u94FE\u63A5\u5931\u8D25");
      return { handle, uniforms: new Map(names.map((n) => [n, gl.getUniformLocation(handle, n)])) };
    }
    texture(internal, type, data, w = 1, h = 1) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, type, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    target() {
      const gl = this.gl, texture = this.texture(gl.RGBA16F, gl.HALF_FLOAT, null, this.gridW, this.gridH), framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("\u5F53\u524D\u8BBE\u5907\u65E0\u6CD5\u5EFA\u7ACB\u6D41\u4F53\u6A21\u62DF\u7EB9\u7406\u3002");
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return { texture, framebuffer };
    }
    bind(p, name, texture, unit) {
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(p.uniforms.get(name), unit);
    }
    swap(pair) {
      [pair.read, pair.write] = [pair.write, pair.read];
    }
    targets() {
      return [this.velocity.read, this.velocity.write, this.density.read, this.density.write, this.pressure.read, this.pressure.write, this.divergence];
    }
    pass(pass, target, state2, dt, impulse, ageDt = dt) {
      const gl = this.gl, p = this.solver;
      gl.useProgram(p.handle);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      gl.viewport(0, 0, this.gridW, this.gridH);
      const inputs = [["uVelocity", this.velocity.read], ["uDensity", this.density.read], ["uPressure", this.pressure.read], ["uDivergence", this.divergence]];
      inputs.forEach(([name, input], i) => this.bind(p, name, input.texture === target.texture ? this.zero : input.texture, i));
      gl.uniform2f(p.uniforms.get("uGrid"), this.gridW, this.gridH);
      gl.uniform1f(p.uniforms.get("uDt"), dt);
      gl.uniform1f(p.uniforms.get("uTime"), state2.time);
      gl.uniform1i(p.uniforms.get("uPass"), pass);
      gl.uniform1f(p.uniforms.get("uAgeDt"), ageDt);
      gl.uniform1f(p.uniforms.get("uInputDt"), impulse?.dt ?? 1 / 30);
      if (impulse) {
        gl.uniform4f(p.uniforms.get("uSegment"), ...impulse.from, ...impulse.to);
        gl.uniform2f(p.uniforms.get("uImpulse"), ...impulse.velocity);
        gl.uniform1f(p.uniforms.get("uRadius"), impulse.radius);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    copy(source, target) {
      const gl = this.gl, p = this.copier;
      gl.useProgram(p.handle);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      gl.viewport(0, 0, this.gridW, this.gridH);
      this.bind(p, "uSource", source.texture, 0);
      gl.uniform2f(p.uniforms.get("uGrid"), this.gridW, this.gridH);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    configure(state2) {
      const gl = this.gl, h = 256, w = Math.max(96, Math.min(768, Math.round(h * this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight))));
      if (w !== this.gridW || h !== this.gridH) {
        const old = this.gridW ? { all: this.targets(), v: this.velocity.read, d: this.density.read, p: this.pressure.read } : null;
        const preserve = old && this.revision === state2.revision;
        this.gridW = w;
        this.gridH = h;
        this.velocity = { read: this.target(), write: this.target() };
        this.density = { read: this.target(), write: this.target() };
        this.pressure = { read: this.target(), write: this.target() };
        this.divergence = this.target();
        if (preserve) {
          this.copy(old.v, this.velocity.read);
          this.copy(old.d, this.density.read);
          this.copy(old.p, this.pressure.read);
        } else this.revision = -1;
        if (old) for (const t of old.all) {
          gl.deleteTexture(t.texture);
          gl.deleteFramebuffer(t.framebuffer);
        }
      }
      if (this.revision !== state2.revision) {
        for (const t of this.targets()) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, t.framebuffer);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        this.revision = state2.revision;
        this.previousTime = state2.time;
      }
    }
    step(state2, dt, ageDt) {
      this.pass(1, this.velocity.write, state2, dt);
      this.swap(this.velocity);
      this.pass(2, this.divergence, state2, dt);
      for (let i = 0; i < 12; i++) {
        this.pass(3, this.pressure.write, state2, dt);
        this.swap(this.pressure);
      }
      this.pass(4, this.velocity.write, state2, dt);
      this.swap(this.velocity);
      this.pass(5, this.density.write, state2, dt, void 0, ageDt);
      this.swap(this.density);
    }
    setQuality(q) {
      this.quality = Math.max(0.45, Math.min(1.15, q));
    }
    getQuality() {
      return this.quality;
    }
    render(state2, _video, _live) {
      const gl = this.gl;
      this.configure(state2);
      const elapsed = Math.max(0, state2.time - (this.previousTime ?? state2.time));
      if (elapsed >= 1 / 30 - 1e-5) {
        this.step(state2, Math.min(elapsed, 1 / 30), elapsed);
        this.previousTime = state2.time;
      }
      for (const impulse of state2.impulses.splice(0)) {
        this.pass(7, this.velocity.write, state2, 0, impulse);
        this.swap(this.velocity);
        this.pass(8, this.density.write, state2, 0, impulse);
        this.swap(this.density);
      }
      const ratio = Math.min(devicePixelRatio, 1.5) * this.quality, w = Math.max(1, Math.round(this.canvas.clientWidth * ratio)), h = Math.max(1, Math.round(this.canvas.clientHeight * ratio));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.useProgram(this.visual.handle);
      this.bind(this.visual, "uFluid", this.density.read.texture, 0);
      this.bind(this.visual, "uEnvironment", this.environment, 1);
      gl.uniform2f(this.visual.uniforms.get("uResolution"), w, h);
      gl.uniform2f(this.visual.uniforms.get("uFluidSize"), this.gridW, this.gridH);
      gl.uniform1f(this.visual.uniforms.get("uEnvironmentReady"), this.environmentReady);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };

  // src/fluid-experience.ts
  var byId = (id) => document.getElementById(id);
  var experiment = byId("liquid-flow");
  var pool = experiment.querySelector(".pool");
  var fluidView = byId("fluid-view");
  var canvas = byId("fluid-canvas");
  var video = byId("fluid-camera");
  var slider = byId("fluid-intensity");
  var reading = byId("fluid-reading");
  var status = byId("fluid-state");
  var help = byId("fluid-help");
  var pauseButton = byId("fluid-pause");
  var clearButton = byId("fluid-clear");
  var cameraButton = byId("fluid-camera-toggle");
  var injectButton = byId("fluid-inject");
  var saveButton = byId("fluid-save");
  var fullscreenButton = byId("fluid-fullscreen");
  var handCount = byId("hand-count");
  var handLabel = byId("hand-count-label");
  var markers = [...fluidView.querySelectorAll(".fluid-markers span")];
  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  var state = { time: 0, revision: 0, impulses: [] };
  var fingers = [new FingertipSource(), new FingertipSource()];
  var hands = new HandSlots();
  var pointerIds = /* @__PURE__ */ new Map();
  var mouseHint = "\u6309\u4F4F\u6C34\u9762\u62D6\u52A8\uFF0C\u677E\u5F00\u540E\u89C2\u5BDF\u6DB2\u6D41\u6E10\u6E10\u6D88\u6563\u3002";
  var gestureHint = "\u4F38\u51FA\u98DF\u6307\u7275\u5F15\u6DB2\u6D41\uFF0C\u6536\u56DE\u98DF\u6307\u505C\u6B62\u6CE8\u5165\u3002\u955C\u50CF\u548C\u8BC6\u522B\u5728\u672C\u673A\u5904\u7406\u3002";
  var camera = new CameraController(video, () => stopCamera("\u6444\u50CF\u5934\u5DF2\u65AD\u5F00\uFF0C\u53EF\u4EE5\u7EE7\u7EED\u7528\u9F20\u6807\u6216\u89E6\u5C4F\u64CD\u4F5C\u3002"));
  var renderer;
  var worker;
  var visible = false;
  var cameraState = "off";
  var cameraSequence = 0;
  var trackerTimer = 0;
  var frameBusy = false;
  var lastCapture = 0;
  var lastVideoFrame = -1;
  var frame = 0;
  var lastTick = 0;
  var settlingUntil = 0;
  var paused = reduce.matches;
  var unavailable = false;
  var strength = () => Number(slider.value) / 100;
  var radius = () => (canvas.clientWidth < 700 ? 0.064 : 0.081) * (0.56 + strength() * 0.83);
  var ready = () => !!renderer && !unavailable;
  var inView = () => visible || document.fullscreenElement === pool;
  function tell(message) {
    if (help.textContent !== message) help.textContent = message;
  }
  function resetSources() {
    for (const id of pointerIds.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    pointerIds.clear();
    fingers.forEach((finger) => finger.reset());
    hands.reset();
    markers.forEach((marker) => {
      marker.hidden = true;
    });
    state.impulses.length = 0;
  }
  function updateControls() {
    const value = Number(slider.value);
    reading.firstChild.nodeValue = `${value} `;
    slider.style.setProperty("--fill", `${value}%`);
    slider.setAttribute("aria-valuetext", value ? `\u76F8\u5BF9\u5F3A\u5EA6 ${value} / 100` : "\u505C\u6B62\u6CE8\u5165");
    const live = cameraState === "loading" || cameraState === "ready";
    fluidView.classList.toggle("is-live", live);
    handLabel.hidden = !live;
    cameraButton.textContent = {
      off: "\u5F00\u542F\u624B\u52BF",
      requesting: "\u53D6\u6D88\u5F00\u542F",
      loading: "\u5173\u95ED\u6444\u50CF\u5934",
      ready: "\u5173\u95ED\u6444\u50CF\u5934"
    }[cameraState];
    pauseButton.textContent = paused ? "\u64AD\u653E\u52A8\u753B" : "\u6682\u505C\u52A8\u753B";
    const modeText = {
      off: "\u9F20\u6807 / \u89E6\u5C4F",
      requesting: "\u7B49\u5F85\u6444\u50CF\u5934\u6743\u9650",
      loading: "\u6B63\u5728\u52A0\u8F7D\u624B\u52BF\u8BC6\u522B",
      ready: "\u6307\u5C16\u8FFD\u8E2A\u5DF2\u5C31\u7EEA"
    }[cameraState];
    status.textContent = unavailable ? "\u6DB2\u6D41\u6682\u4E0D\u53EF\u7528" : paused && cameraState !== "requesting" ? "\u52A8\u753B\u5DF2\u6682\u505C" : modeText;
    pauseButton.disabled = clearButton.disabled = cameraButton.disabled = saveButton.disabled = unavailable;
    injectButton.disabled = unavailable || strength() <= 0;
  }
  function schedule() {
    if (!frame && ready() && inView() && !document.hidden) frame = requestAnimationFrame(renderFrame);
  }
  function enqueue(impulse) {
    if (!impulse || !strength()) return;
    if (state.impulses.length === 8) state.impulses.shift();
    state.impulses.push(impulse);
    settlingUntil = state.time + 3.65;
  }
  function stopTracker() {
    clearTimeout(trackerTimer);
    worker?.terminate();
    worker = void 0;
    frameBusy = false;
    lastVideoFrame = -1;
    lastCapture = 0;
    resetSources();
  }
  function stopCamera(message = mouseHint) {
    cameraSequence++;
    stopTracker();
    camera.stop();
    cameraState = "off";
    updateControls();
    tell(message);
    schedule();
  }
  function trackingFailed() {
    stopCamera("\u624B\u52BF\u8BC6\u522B\u672A\u80FD\u52A0\u8F7D\u3002\u53EF\u4EE5\u91CD\u8BD5\u5F00\u542F\u624B\u52BF\uFF0C\u6216\u7EE7\u7EED\u7528\u9F20\u6807\u62D6\u52A8\u3002");
  }
  function showMarker(index, position, emitting) {
    const marker = markers[index];
    marker.style.left = position[0] * 100 + "%";
    marker.style.top = (1 - position[1]) * 100 + "%";
    marker.classList.toggle("is-emitting", emitting && strength() > 0);
    marker.hidden = false;
  }
  function receiveHands(observed, capturedAt) {
    if (paused || cameraState !== "ready") return;
    const time = performance.now();
    const visibleHands = observed.slice(0, 2);
    const slots = hands.assign(visibleHands, time);
    const aspect = video.videoWidth / video.videoHeight;
    visibleHands.forEach((hand, index) => {
      const tip = hand.points[8];
      const [x, y] = coverPoint(tip.x, tip.y, canvas.clientWidth, canvas.clientHeight, video.videoWidth, video.videoHeight);
      if (x < -0.06 || x > 1.06 || y < -0.06 || y > 1.06) {
        fingers[slots[index]].reset();
        markers[slots[index]].hidden = true;
        return;
      }
      fingers[slots[index]].update(
        [clamp(x, 0, 1), 1 - clamp(y, 0, 1)],
        fingerPose(hand.points, aspect),
        time,
        radius(),
        false,
        capturedAt
      );
    });
  }
  function startTracker() {
    stopTracker();
    cameraState = "loading";
    updateControls();
    tell("\u6444\u50CF\u5934\u5DF2\u5F00\u542F\uFF0C\u6B63\u5728\u52A0\u8F7D\u624B\u52BF\u6A21\u578B\u3002");
    try {
      const tracker = new Worker(new URL("vision/tracker.js", document.baseURI));
      worker = tracker;
      trackerTimer = window.setTimeout(trackingFailed, 45e3);
      tracker.onerror = () => {
        if (worker === tracker) trackingFailed();
      };
      tracker.onmessage = ({ data }) => {
        if (worker !== tracker) return;
        clearTimeout(trackerTimer);
        if (data.type === "ready") {
          cameraState = "ready";
          updateControls();
          tell(gestureHint);
          schedule();
        } else if (data.type === "result") {
          frameBusy = false;
          receiveHands(data.hands, data.capturedAt ?? performance.now());
        } else if (data.type === "error") {
          trackingFailed();
        }
      };
      tracker.postMessage({ type: "init", origin: location.origin, numHands: Number(handCount.value) });
    } catch {
      trackingFailed();
    }
  }
  async function capture(now) {
    if (paused || cameraState !== "ready" || !camera.active || frameBusy || !worker || now - lastCapture < 33 || lastVideoFrame === video.currentTime) return;
    const tracker = worker;
    frameBusy = true;
    lastCapture = now;
    lastVideoFrame = video.currentTime;
    try {
      const bitmap = await createImageBitmap(video, {
        resizeWidth: 640,
        resizeHeight: Math.round(640 * video.videoHeight / video.videoWidth)
      });
      if (tracker !== worker) {
        bitmap.close();
        return;
      }
      tracker.postMessage({ type: "frame", bitmap, timestamp: now }, [bitmap]);
      trackerTimer = window.setTimeout(trackingFailed, 1e4);
    } catch {
      if (tracker === worker) trackingFailed();
    }
  }
  async function startCamera() {
    if (location.protocol === "file:") {
      tell("\u624B\u52BF\u6A21\u5F0F\u8BF7\u6253\u5F00\u5728\u7EBF\u7248\uFF0C\u6216\u7528\u672C\u5730 HTTP \u670D\u52A1\u6253\u5F00\u3002\u5F53\u524D\u53EF\u4EE5\u7528\u9F20\u6807\u6216\u89E6\u5C4F\u3002");
      return;
    }
    resetSources();
    const sequence = ++cameraSequence;
    cameraState = "requesting";
    updateControls();
    tell("\u8BF7\u5728\u6D4F\u89C8\u5668\u63D0\u793A\u4E2D\u5141\u8BB8\u6444\u50CF\u5934\u3002");
    try {
      const opened = await camera.start();
      if (sequence !== cameraSequence) return;
      if (!opened || !ready()) {
        stopCamera();
        return;
      }
      startTracker();
    } catch (error) {
      if (sequence === cameraSequence) stopCamera(cameraMessage(error));
    }
  }
  function renderFrame(now) {
    frame = 0;
    if (!ready() || !inView() || document.hidden) {
      lastTick = 0;
      return;
    }
    if (!paused) {
      if (lastTick) state.time += Math.min(0.15, (now - lastTick) / 1e3);
      void capture(now);
      const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
      fingers.forEach((finger, index) => {
        if (cameraState === "ready" && finger.expire(now)) {
          markers[index].hidden = true;
          return;
        }
        const current = finger.advance(now, radius(), aspect);
        if (!current) return;
        if (cameraState === "ready") showMarker(index, current.position, current.emitting);
        enqueue(current.impulse);
      });
    }
    lastTick = now;
    try {
      renderer.render(state, video, camera.active);
    } catch {
      renderer = void 0;
      unavailable = true;
      stopCamera("\u5F53\u524D\u6D4F\u89C8\u5668\u6682\u65F6\u65E0\u6CD5\u6E32\u67D3\u6DB2\u6D41\u3002\u53EF\u4EE5\u8FD4\u56DE\u6C34\u6EF4\u6C34\u7EB9\uFF0C\u6216\u5728\u5F00\u542F\u56FE\u5F62\u52A0\u901F\u7684\u6D4F\u89C8\u5668\u4E2D\u91CD\u8BD5\u3002");
      return;
    }
    if (!paused && (cameraState === "ready" || pointerIds.size || state.time < settlingUntil)) schedule();
    else lastTick = 0;
  }
  function initRenderer() {
    if (renderer) return;
    try {
      renderer = new GlassRenderer(canvas);
      unavailable = false;
    } catch (error) {
      unavailable = true;
      tell(error instanceof Error ? error.message : "\u6B64\u8BBE\u5907\u6682\u65F6\u65E0\u6CD5\u6E32\u67D3\u6DB2\u6D41\u3002");
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (inView()) {
      initRenderer();
      updateControls();
      schedule();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTick = 0;
      if (cameraState !== "off") stopCamera("\u79BB\u5F00\u6DB2\u6D41\u677F\u5757\u540E\uFF0C\u6444\u50CF\u5934\u5DF2\u5173\u95ED\u3002");
      else if (pointerIds.size) resetSources();
    }
  }).observe(experiment);
  function pointerPoint(event) {
    const area = canvas.getBoundingClientRect();
    return [clamp((event.clientX - area.left) / area.width, 0, 1), 1 - clamp((event.clientY - area.top) / area.height, 0, 1)];
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (!ready() || paused || cameraState !== "off" || !strength() || event.button !== 0 || pointerIds.size === 2) return;
    const index = [...pointerIds.values()].includes(0) ? 1 : 0;
    pointerIds.set(event.pointerId, index);
    canvas.setPointerCapture(event.pointerId);
    fingers[index].update(pointerPoint(event), true, performance.now(), radius(), true);
    schedule();
  });
  canvas.addEventListener("pointermove", (event) => {
    const index = pointerIds.get(event.pointerId);
    if (index !== void 0) fingers[index].update(pointerPoint(event), true, performance.now(), radius(), true);
  });
  function finishPointer(event) {
    const index = pointerIds.get(event.pointerId);
    if (index !== void 0) fingers[index].reset();
    pointerIds.delete(event.pointerId);
  }
  canvas.addEventListener("pointerup", finishPointer);
  canvas.addEventListener("pointercancel", finishPointer);
  canvas.addEventListener("lostpointercapture", finishPointer);
  window.addEventListener("blur", () => {
    if (pointerIds.size) resetSources();
  });
  slider.addEventListener("input", () => {
    if (!strength()) resetSources();
    updateControls();
  });
  cameraButton.addEventListener("click", () => {
    if (cameraState !== "off") stopCamera();
    else void startCamera();
  });
  handCount.addEventListener("change", () => {
    if (camera.active) startTracker();
  });
  pauseButton.addEventListener("click", () => {
    paused = !paused;
    lastTick = 0;
    resetSources();
    updateControls();
    schedule();
  });
  reduce.addEventListener("change", ({ matches }) => {
    paused = matches;
    lastTick = 0;
    resetSources();
    updateControls();
    schedule();
  });
  clearButton.addEventListener("click", () => {
    resetSources();
    state.revision++;
    settlingUntil = state.time;
    schedule();
  });
  injectButton.addEventListener("click", () => {
    enqueue({ from: [0.43, 0.48], to: [0.54, 0.52], radius: radius() * 1.28, velocity: [0.4, 0.09], dt: 1 / 17 });
    schedule();
  });
  fullscreenButton.hidden = !pool.requestFullscreen || !document.fullscreenEnabled;
  fullscreenButton.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement === pool) await document.exitFullscreen();
      else await pool.requestFullscreen();
    } catch {
      tell("\u5F53\u524D\u6D4F\u89C8\u5668\u7A97\u53E3\u65E0\u6CD5\u5F00\u542F\u5168\u5C4F\u3002");
    }
  });
  document.addEventListener("fullscreenchange", () => {
    fullscreenButton.textContent = document.fullscreenElement === pool ? "\u9000\u51FA\u5168\u5C4F" : "\u5168\u5C4F";
    schedule();
  });
  saveButton.addEventListener("click", () => {
    if (!ready()) return;
    try {
      renderer.render(state, video, camera.active);
      const out = document.createElement("canvas");
      out.width = canvas.width;
      out.height = canvas.height;
      const ctx = out.getContext("2d");
      if (camera.active) {
        const scale = Math.max(out.width / video.videoWidth, out.height / video.videoHeight);
        const w = video.videoWidth * scale, h = video.videoHeight * scale;
        ctx.save();
        ctx.translate(out.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, (out.width - w) / 2, (out.height - h) / 2, w, h);
        ctx.restore();
      } else {
        ctx.fillStyle = "#d9e3df";
        ctx.fillRect(0, 0, out.width, out.height);
      }
      ctx.drawImage(canvas, 0, 0);
      out.toBlob((blob) => {
        if (!blob) {
          tell("\u6682\u65F6\u65E0\u6CD5\u4FDD\u5B58\u753B\u9762\uFF0C\u8BF7\u91CD\u8BD5\u3002");
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "\u6C34\u75D5\u7559\u58F0-\u6DB2\u6D41.png";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1e4);
      }, "image/png");
    } catch {
      tell("\u6682\u65F6\u65E0\u6CD5\u4FDD\u5B58\u753B\u9762\uFF0C\u8BF7\u91CD\u8BD5\u3002");
    }
  });
  new ResizeObserver(() => {
    if (ready()) schedule();
  }).observe(pool);
  document.addEventListener("visibilitychange", () => {
    lastTick = 0;
    if (document.hidden && cameraState !== "off") stopCamera("\u9875\u9762\u5207\u6362\u540E\uFF0C\u6444\u50CF\u5934\u5DF2\u5173\u95ED\u3002");
    else schedule();
  });
  window.addEventListener("pagehide", () => stopCamera());
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    renderer = void 0;
    unavailable = true;
    stopCamera("\u6DB2\u6D41\u753B\u5E03\u5DF2\u6682\u505C\uFF0C\u6B63\u5728\u7B49\u5F85\u6D4F\u89C8\u5668\u6062\u590D\u56FE\u5F62\u5904\u7406\u3002");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    if (!inView()) return;
    initRenderer();
    updateControls();
    if (ready()) tell(mouseHint);
    schedule();
  });
  updateControls();
})();
