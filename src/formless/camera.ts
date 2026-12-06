export const cameraMessage=(error:unknown)=>{
 const name=(error as DOMException)?.name;
 const messages:Record<string,string>={
  NotAllowedError:'摄像头权限被拒绝。请点击浏览器地址栏左侧的权限图标，允许摄像头后重试。如果在内嵌窗口中无法授权，请用 Chrome 新标签页打开此网址。',
  CameraPolicyError:'当前窗口的安全策略禁止调用摄像头。刷新或重复点击无法解除这一限制，请复制网址到你电脑自己的 Chrome 地址栏打开。',
  PlaybackError:'摄像头已授权，但浏览器阻止了视频播放。请将网址复制到 Chrome 独立窗口，再点击开启摄像头。',
  NotFoundError:'没有找到摄像头。请连接摄像头，或在带摄像头的电脑上打开。也可以手动选择「鼠标演示」。',
  NotReadableError:'摄像头暂时无法读取。请关闭正在使用相机的视频会议或其他页面，然后重试。',
  OverconstrainedError:'选中的摄像头不可用。请重新选择设备后重试。',
  SecurityError:'浏览器阻止了摄像头。请用最新版 Chrome 在新标签页打开此 HTTPS 网址。',
  TimeoutError:'等待摄像头超时。请确认浏览器权限提示，检查设备是否可用，然后重试。',
  AbortError:'摄像头启动被中断，请重试。'
 };return messages[name]||'摄像头未能启动。请检查浏览器权限、设备连接，并用 Chrome 新标签页重试。';
};
export function cameraPolicyAllowed():boolean|null {
 if(typeof document==='undefined')return null;
 const doc=document as Document&{permissionsPolicy?:{allowsFeature(name:string):boolean};featurePolicy?:{allowsFeature(name:string):boolean}};
 try{return (doc.permissionsPolicy||doc.featurePolicy)?.allowsFeature('camera')??null;}catch{return null;}
}
export class CameraController{
 private generation=0;private stream:MediaStream|null=null;private trackEnded:()=>void;private media:MediaDevices;
 constructor(private video:HTMLVideoElement,trackEnded:()=>void,media:MediaDevices=navigator.mediaDevices){this.trackEnded=trackEnded;this.media=media;}
 get active(){return !!this.stream?.getVideoTracks().some(t=>t.readyState==='live')&&this.video.readyState>=2;}
 async start(deviceId?:string):Promise<boolean>{
  this.stop();const generation=this.generation;
  if(!window.isSecureContext)throw new DOMException('HTTPS required','SecurityError');
  if(!this.media?.getUserMedia)throw new DOMException('getUserMedia unavailable','SecurityError');
  if(cameraPolicyAllowed()===false)throw new DOMException('Permissions Policy blocks camera','CameraPolicyError');
  // A late permission answer must never leave a camera running after timeout/cancel.
  let accepting=true;let permissionTimer:ReturnType<typeof setTimeout>|undefined;
  const request=this.media.getUserMedia({audio:false,video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30},...(deviceId?{deviceId:{exact:deviceId}}:{facingMode:'user'})}}).then(stream=>{
   if(!accepting||this.generation!==generation){stream.getTracks().forEach(t=>t.stop());return null;}return stream;
  });
  let stream:MediaStream|null=null;
  try{
   stream=await Promise.race([request,new Promise<never>((_,reject)=>{permissionTimer=setTimeout(()=>reject(new DOMException('Camera timeout','TimeoutError')),30000);})]);
  }finally{accepting=false;clearTimeout(permissionTimer);}
  if(!stream||this.generation!==generation){stream?.getTracks().forEach(t=>t.stop());return false;}
  this.stream=stream;this.video.srcObject=stream;this.video.muted=true;
  try{
   await this.playReady();
   if(this.generation!==generation){stream.getTracks().forEach(t=>t.stop());return false;}
   if(!this.active)throw new DOMException('No live video','NotReadableError');
   stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{if(this.stream===stream){this.stop();this.trackEnded();}},{once:true}));return true;
  }catch(error){if(this.stream===stream)this.stop();else stream.getTracks().forEach(t=>t.stop());throw error;}
 }
 private async playReady(){
  let timer:ReturnType<typeof setTimeout>|undefined;
  let clean=()=>{};
  const ready=new Promise<void>((resolve,reject)=>{
   const check=()=>{if(this.video.readyState>=2&&this.video.videoWidth>0)resolve();};
   const fail=()=>reject(new DOMException('Video unreadable','NotReadableError'));
   this.video.addEventListener('loadeddata',check);this.video.addEventListener('canplay',check);this.video.addEventListener('error',fail);
   clean=()=>{this.video.removeEventListener('loadeddata',check);this.video.removeEventListener('canplay',check);this.video.removeEventListener('error',fail);};check();
  });
  const play=this.video.play().catch(error=>{if((error as DOMException).name==='NotAllowedError')throw new DOMException('Playback blocked','PlaybackError');throw error;});
  try{await Promise.race([Promise.all([play,ready]),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new DOMException('Video timeout','TimeoutError')),12000);})]);}
  finally{clearTimeout(timer);clean();}
 }
 stop(){this.generation++;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.video.pause();this.video.srcObject=null;}
 async devices(){try{return (await this.media.enumerateDevices()).filter(d=>d.kind==='videoinput');}catch{return [];}}
}
