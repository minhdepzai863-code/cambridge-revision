// A perspective camera looks down at the desk. World coordinates use Y up.
const {sin,cos,PI}=Math;
const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
const mix=(a,b,t)=>a+(b-a)*t;
const random=i=>Math.abs(sin(i*137.71)*43987.5)%1;

function bookRenderer(canvas){
 const labels=canvas.parentElement.querySelectorAll('.paper-labels span');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl)return;
 const program=gl.createProgram();
 function shader(kind,source){
  const s=gl.createShader(kind);
  gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s);
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,normal,colour;
 attribute vec2 uv;
 uniform vec4 camera;
 uniform float yaw;
 varying vec3 ink;
 varying vec2 coord;
 void main(){
  float ca=cos(yaw),sa=sin(yaw);
  float x=ca*pos.x-sa*pos.z,z=sa*pos.x+ca*pos.z;
  float d=0.948*z+0.318*pos.y;
  float w=1.0-d/1550.0;
  gl_Position=vec4(vec2(x,0.948*pos.y-0.318*z)*camera.xy+camera.zw*w,-d/1300.0,w);
  float light=abs(dot(normal,normalize(vec3(-.34,.88,-.42))));
  float lamp=clamp(1.08-length(pos.xz-vec2(-50.,-180.))/830.,.32,1.);
  ink=colour*(.37+.72*light)*mix(lamp,1.,clamp(pos.y/360.,0.,1.));
  coord=uv;
 }`);
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 uniform float opacity;
 varying vec3 ink;
 varying vec2 coord;
 void main(){
  float grain=fract(sin(dot(mod(gl_FragCoord.xy,128.),vec2(12.3,37.2)))*98.);
  float tone=.987+grain*.026;
  if(coord.x>=0.){
   float row=floor(coord.y*34.);
   float margin=.75+.14*fract(sin(row*4.3)*33.);
   if(coord.x>.12&&coord.x<margin&&row>4.&&row<30.&&mod(row,7.)!=0.&&fract(coord.y*34.)<.23)
     tone*=.84+.12*fract(coord.x*74.);
   if(row==3.&&coord.x>.12&&coord.x<.53)tone*=.77;
   tone*=.95+.05*sin(coord.x*3.14);
  }
  gl_FragColor=vec4(ink*tone*opacity,opacity);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [name,n,off] of [['pos',3,0],['normal',3,3],['colour',3,6],['uv',2,9]]){
  const loc=gl.getAttribLocation(program,name);
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,44,off*4);
 }
 gl.enable(gl.DEPTH_TEST);
 const opacity=gl.getUniformLocation(program,'opacity');
 const camera=gl.getUniformLocation(program,'camera'),yaw=gl.getUniformLocation(program,'yaw');
 const data=new Float32Array(600000);
 let index, bookDrop;
 function quad(a,b,c,d,col,u=-1,v=-1,r=-1,s=-1){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],i=d[0]-a[0],j=d[1]-a[1],k=d[2]-a[2];
  const nx=y*k-z*j,ny=z*i-x*k,nz=x*j-y*i,len=Math.hypot(nx,ny,nz)||1;
  function vertex(p,U,V){
   for (let axis=0;axis<3;axis++) data[index++]=p[axis]-(axis===1?bookDrop:0);
   data[index++]=nx/len;data[index++]=ny/len;data[index++]=nz/len;
   data.set(col,index);index+=3;data[index++]=U;data[index++]=V;
  }
  vertex(a,u,v);vertex(b,r,v);vertex(c,r,s);
  vertex(a,u,v);vertex(c,r,s);vertex(d,u,s);
 }
 const cream=[.94,.965,1],leather=[.105,.215,.52],ribbon=[.38,.54,1];
 function slab(x,y,z,w,h,l,col){
  const a=[x,y,z],b=[x+w,y,z],c=[x+w,y,z+l],d=[x,y,z+l];
  const e=[x,y+h,z],f=[x+w,y+h,z],g=[x+w,y+h,z+l],i=[x,y+h,z+l];
  quad(a,b,c,d,col);quad(e,f,g,i,col);quad(e,i,d,a,col);quad(b,c,g,f,col);quad(d,c,g,i,col);quad(a,b,f,e,col);
 }
 function render(t,width,height){
  const phone=width<760;
  const rise=ease((t-.06)/.48),finish=ease((t-.59)/.41);
  const scale=Math.min(width/(phone?960:1310),height/(phone?870:700))*mix(1,.81,rise);
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const cx=phone?.03:.27+.12*rise,cy=phone?.30:-.41-.18*finish*Math.min(1,Math.max(0,(1180-width)/230));
  const angle=.73-.56*rise+.13*finish;
  gl.uniform4f(camera,2*scale/width,2*scale/height,cx,cy);
  gl.uniform1f(yaw,angle);
  // Project each label above the far edge of the stack using the shader's camera.
  if(t>.81)labels.forEach((label,i)=>{
   const lane=i-1, x=300*lane,z=-47*lane,y=48;
   const heading=(random(i+9)-.5)*.022;
   // Project both back corners of the last sheet with the same yaw and perspective as WebGL.
   const corner=side=>{
    const px=x+side*129*cos(heading)+176*sin(heading);
    const pz=z+side*129*sin(heading)-176*cos(heading);
    const depth=sin(angle)*px+cos(angle)*pz;
    const zoom=scale/(1-(.948*depth+.318*y)/1550);
    return [(1+cx)*width/2+(cos(angle)*px-sin(angle)*pz)*zoom,
            (1-cy)*height/2-(.948*y-.318*depth)*zoom];
   };
   const [ax,ay]=corner(-1),[bx,by]=corner(1);
   label.style.left=(ax+bx)/2+'px';
   label.style.top=(ay+by)/2-Math.max(10,scale*15)+'px';
   label.style.transform='translate(-50%,-100%) rotate('+Math.atan2(by-ay,bx-ax)+'rad)';
   label.style.setProperty('--label-width',Math.floor(bx-ax)+'px');
  });
  canvas.parentElement.style.setProperty('--label-opacity',ease((t-.88)/.11));
  index=0;
  const base=0;
  // Transform the entire binding and page block together, including the edge lines.
  const exit=ease((t-.46)/.19);
  bookDrop=125*exit;
  if(exit<1){
   slab(-352,base-11,-234,704,11,468,leather);
   slab(-23,base-16,-235,46,15,470,leather);
   const top=u=>base+34+27*sin(PI*u)+9*(1-u)-13*Math.exp(-u*35);
   for(const dir of [-1,1]){
    const p=(u,z,h)=>[dir*(2+u*331),h,z];
    for(let n=0;n<48;n++){
     const a=n/48,b=(n+1)/48,A=top(a),B=top(b);
     quad(p(a,-222,A),p(b,-222,B),p(b,222,B),p(a,222,A),cream,a,0,b,1);
     for(const z of [-222,222]){
      quad(p(a,z,0),p(b,z,0),p(b,z,B),p(a,z,A),[.65,.7,.81]);
      for(let j=1;j<11;j++){
       const y=A*j/11,h=B*j/11;
       quad(p(a,z*1.001,y),p(b,z*1.001,h),p(b,z*1.001,h+.55),p(a,z*1.001,y+.55),[.29,.35,.47]);
      }
     }
    }
    for(let j=0;j<30;j++)slab(dir*332,base+j*1.14,-222,dir*(1+random(j)*2),1.15,444,j%3?[.71,.76,.87]:[.52,.59,.73]);
   }
   for(let i=0;i<18;i++){
    const p=(x,u)=>[x,base+34-55*u*u,199+53*u];
    quad(p(-6,i/18),p(6,i/18),p(6,(i+1)/18),p(-6,(i+1)/18),ribbon);
   }
  }
  const bindingCount=index/11;
  bookDrop=0;
  const stack=ease((t-.755)/.19);
  if(stack>0){
   for(const lane of [-1,0,1]){
    for(let j=0;j<24;j++){
     const offset=random(j+lane*37)*2;
     slab(lane*300-129+offset,j*1.7*stack,-lane*47-176+offset,258,1.7*stack,352,j%3?[.66,.72,.84]:cream);
    }
   }
  }
  // High leaves launch first and settle last. Each column has its own flight corridor.
  for(let i=0;i<12;i++){
   const lane=i%3-1,row=Math.floor(i/3);
   const u=ease((t-.022-(11-i)*.018)/.27);
   if(!u)continue;
   const v=ease((t-.51-i*.021)/.25);
   const air=u*(1-v),side=i%2?1:-1;
   const X=lane*mix(166,300,u)+air*(side*27+32*sin(i*7+5*t));
   const Z=-lane*47+air*(row-1.5)*42;
   const Y=mix(83+(54+row*119+24*sin(i*13+6*t))*u,1.2+stack*40.8+row*2,v);
   const roll=air*(random(i+63)-.5)*.53+side*sin(PI*u)*.47;
   const pitch=air*(-.38+.11*sin(i+u*PI+6*t));
   const heading=air*(random(i+16)-.5)*.68+v*(random(i)-.5)*.022;
   const size=mix(.44*ease(u*2.2),.8,v);
   function point(a,b){
    const x=(a-.5)*322*size,z=(b-.5)*440*size;
    const y=sin(PI*(a*1.35+u*1.3+v+t)+b*.6)*air*21+v*.45*sin(b*PI);
    const xx=x*cos(roll)-y*sin(roll),yy=x*sin(roll)+y*cos(roll);
    const zz=z*cos(pitch)+yy*sin(pitch);
    return [X+xx*cos(heading)-zz*sin(heading),Y+yy*cos(pitch)-z*sin(pitch),Z+xx*sin(heading)+zz*cos(heading)];
   }
   const strips=36;
   for(let j=0;j<strips;j++){
    const a=j/strips,b=(j+1)/strips;
    quad(point(a,0),point(b,0),point(b,1),point(a,1),cream,a,0,b,1);
   }
  }
  gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,index),gl.DYNAMIC_DRAW);
  if(bindingCount){
   gl.uniform1f(opacity,1-exit);
   gl.drawArrays(gl.TRIANGLES,0,bindingCount);
   gl.clear(gl.DEPTH_BUFFER_BIT);
  }
  gl.uniform1f(opacity,1);
  gl.drawArrays(gl.TRIANGLES,bindingCount,index/11-bindingCount);
 }
 return {render,dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program)}};
}

export function mountFilm(root,signal,enabled){
 const stage=root.querySelector('.film-track'),canvas=stage.querySelector('canvas');
 let model,raf=0,last=-1;
 try{model=bookRenderer(canvas)}catch(error){console.warn(error)}
 const frame=canvas.parentElement;
 frame.classList.toggle('no-model',!model);
 function paint(){
  raf=0;
  const rect=stage.getBoundingClientRect(),width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height||rect.bottom<0||rect.top>innerHeight)return;
  const t=enabled()?Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-height)*1.14)):0;
  const scene=t<.33?0:t<.82?1:2;
  if(last!==scene){
   stage.dataset.scene=String(scene);
   const link=stage.querySelector('.film-links a');
   link.textContent=['Open the library ↓','Browse topics →','Build a paper →'][scene];
   link.href='/workspace#'+['papers','bank','builder'][scene];
   last=scene;
  }
  if(model)model.render(t,width,height);
 }
 function request(){if(!raf&&!signal.aborted)raf=requestAnimationFrame(paint)}
 function resize(){
  const ratio=Math.min(devicePixelRatio,1.6,2200/canvas.clientWidth);
  canvas.width=Math.round(canvas.clientWidth*ratio);
  canvas.height=Math.round(canvas.clientHeight*ratio);
  request();
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();model=null;frame.classList.add('no-model')},{signal});
 canvas.addEventListener('webglcontextrestored',()=>{model=bookRenderer(canvas);frame.classList.toggle('no-model',!model);resize()},{signal});
 window.addEventListener('scroll',request,{passive:true,signal});
 window.addEventListener('resize',resize,{signal});
 signal.addEventListener('abort',()=>{cancelAnimationFrame(raf);model?.dispose()});
 resize();
 return request;
}
