export type Landmark={x:number;y:number;z:number};
export const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));
export function coverPoint(x:number,y:number,viewW:number,viewH:number,videoW:number,videoH:number):[number,number]{
 const scale=Math.max(viewW/videoW,viewH/videoH);
 return [((1-x)*videoW*scale-(videoW*scale-viewW)/2)/viewW,(y*videoH*scale-(videoH*scale-viewH)/2)/viewH];
}
