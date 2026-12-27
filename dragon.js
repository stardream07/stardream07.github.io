// Aster. Local axes: +X snout, +Y dorsal, ±Z wings. Lengths in chest units.
// Rings follow the tangent of each bone chain. The skin and spars share joints.
window.createDragon = function createDragon(canvas) {
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false});
  if(!gl) return null;
  const program=gl.createProgram();
  function shader(kind,code){
    const s=gl.createShader(kind);
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,`
    in vec3 position,normal,skin;
    uniform vec4 frame;
    uniform vec3 pose;
    out vec3 n,tex,v;
    mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    vec3 rotate(vec3 p){
      p.yz=spin(-pose.y)*p.yz;
      p.xy=spin(pose.z)*p.xy;
      p.xz=spin(1.570796-pose.x)*vec2(p.x,-p.z);
      return p;
    }
    void main(){
      v=rotate(position);n=rotate(normal);tex=skin;
      float w=1.-v.z*.049;
      gl_Position=vec4(frame.xy*w+frame.zw*v.xy,-v.z*.06,w);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    in vec3 n,tex,v;
    out vec4 color;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
    void main(){
      vec3 N=normalize(n);
      if(N.z<0.)N=-N;
      vec3 L=normalize(vec3(-.35,.84,-.46));
      float edge=pow(1.-abs(N.z),3.);
      float moon=max(0.,dot(N,L));
      float grain=hash(floor(tex.xy*280.))-.5;
      vec2 tile=tex.xy*vec2(14.,15.);
      tile.x+=mod(floor(tile.y),2.)*.5;
      vec2 st=fract(tile)-.5;
      float arc=smoothstep(.23,.49,st.y+st.x*st.x*.94);
      float relief=(.3+.7*hash(floor(tile)))*arc;
      vec3 steel=vec3(.37,.55,.77);
      vec3 c=vec3(.021,.034,.069)+steel*(.62*moon*moon+.39*edge+.06*max(0.,N.y));
      c+=steel*((.12+.6*moon)*relief+.04*grain);
      float a=1.;
      if(tex.z>0.5 && tex.z<1.5){
        float fold=sin(tex.x*67.+sin(tex.y*14.)*1.6);
        float vein=pow(abs(sin(64.*tex.x+sin(tex.y*9.+tex.x*48.))),24.);
        float thin=smoothstep(.28,1.,tex.y);
        c=vec3(.035,.048,.098)+vec3(.115,.13,.21)*(.22+thin*.55+.18*fold+.15*grain-.24*vein)+steel*(.19*moon+.1*edge);
        a=.985-.16*thin;
      }
      if(tex.z>1.5)c=c*1.36+vec3(.045,.036,.026);
      if(tex.z>2.5)c=vec3(1.,.73,.31);
      if(tex.z>3.5)c=vec3(.006,.009,.021);
      color=vec4(c,a);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vertices=new Float32Array(9*65000), indices=new Uint16Array(360000);
  const vb=gl.createBuffer(),ib=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.byteLength,gl.DYNAMIC_DRAW);
  ['position','normal','skin'].forEach((name,i)=>{
    const k=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(k);
    gl.vertexAttribPointer(k,3,gl.FLOAT,false,36,12*i);
  });
  gl.enable(gl.DEPTH_TEST);
  const frame=gl.getUniformLocation(program,'frame'),pose=gl.getUniformLocation(program,'pose');
  const {sin,cos,PI}=Math, add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
    sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,x)=>[a[0]*x,a[1]*x,a[2]*x],
    cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
    unit=a=>mul(a,1/(Math.hypot(...a)||1)),lerp=(a,b,t)=>add(a,mul(sub(b,a),t));
  let nv,ni;
  function vertex(p,n,u,v,m){
    const i=nv*9;
    vertices[i]=p[0];vertices[i+1]=p[1];vertices[i+2]=p[2];
    vertices[i+3]=n[0];vertices[i+4]=n[1];vertices[i+5]=n[2];
    vertices[i+6]=u;vertices[i+7]=v;vertices[i+8]=m;nv++;
  }
  function quad(w){
    const a=nv-1,b=a-w;
    indices[ni++]=a;indices[ni++]=b;indices[ni++]=a-1;
    indices[ni++]=b;indices[ni++]=b-1;indices[ni++]=a-1;
  }
  function tube(points,radii,m=0,sides=9,aspect=1){
    let dist=0,axis=[0,0,1];
    for(let j=0;j<points.length;j++){
      const p=points[j],prev=points[j-1]||p,next=points[j+1]||p,r=radii[j];
      dist+=Math.hypot(...sub(p,prev));
      const d=unit(sub(next,prev));
      if(Math.abs(d[2])>.94&&j===0)axis=[1,0,0];
      const up=unit(cross(axis,d));axis=unit(cross(d,up));
      const slope=((radii[j-1]??r)-(radii[j+1]??r))/(Math.hypot(...sub(next,prev))||1);
      for(let k=0;k<=sides;k++){
        const a=k/sides*2*PI,radial=add(mul(up,cos(a)),mul(axis,sin(a)*aspect));
        vertex(add(p,mul(radial,r)),add(radial,mul(d,slope)),dist,k/sides*1.6,m);
        if(j&&k)quad(sides+1);
      }
    }
  }
  function spine(p,x,y,z,r,m=2){
    tube([p,add(p,[x*.36,y*.68,z*.52]),add(p,[x,y,z])],[r,r*.59,.001],m,7);
  }
  const ease=t=>.5-.5*cos(PI*Math.min(1,Math.max(0,t)));
  function beat(t){
    return .13+.12*sin(t*1.85)+.97*ease((t-2.22)/.84)-1.77*ease((t-3.06)/.77)+.92*ease((t-3.83)/1.08)+.32*ease((t-5.05)/1.36);
  }
  function wing(s,t){
    // Humerus drives the forearm. Successive phalanges trail and furl in recovery.
    const root=[.51,.17,s*.23],a=beat(t),b=beat(t-.135),fold=Math.max(0,a-.25);
    const joint=(p,x,len,r)=>add(p,[x,len*sin(r),s*len*cos(r)]);
    const elbow=joint(root,-.54,1.47,a+.12),wrist=joint(elbow,1.13+.34*fold,1.76,b-.08);
    tube([root,lerp(root,elbow,.42),elbow,lerp(elbow,wrist,.54),wrist],[.25,.19,.136,.104,.106],0,14);
    spine(wrist,.37,.31,s*.09,.096);spine(elbow,-.39,.11,s*.11,.09);
    const rays=[];
    for(let j=0;j<5;j++){
      const ray=[wrist],len=[3.73,3.34,2.74,1.98,1.15][j];
      for(let k=1;k<=12;k++){
        const u=k/12,ang=beat(t-.14-.22*u-.033*j)-.25*u-.10*j-.22*fold;
        const sweep=[-.14,-.67,-1.05,-1.44,-1.75][j]-.49*u-.34*fold;
        const push=(j===0?.28:0)*sin(u*PI);
        ray.push(joint(ray[k-1],(len*sweep+push)/12,len/12,ang));
      }
      rays.push(ray);
      tube(ray,ray.map((_,k)=>(.082-j*.009)*(1-k/12)+.004),0,8);
    }
    // Continuous triangular sails, with an inward scallop on each free edge.
    const side=[[-1.54,-.13,.13*s],[-.72,.02,.26*s],root,elbow,wrist];
    const inside=Array.from({length:13},(_,k)=>{
      const f=4-k/3,j=Math.floor(f);return lerp(side[j],side[Math.min(j+1,4)],f-j);
    });
    rays.push(inside);
    for(let j=0;j<5;j++){
      const surf=(u,k)=>{
        const q=lerp(rays[j][k],rays[j+1][k],u),v=k/12,arch=sin(PI*u);
        const p=lerp(q,wrist,arch*(j===4?.13:.105)*v**4);
        p[1]+=arch*v*(.14+.11*sin(t*3-v)-.038*j)+.018*sin(u*PI*4)*v;
        return p;
      };
      for(let k=0;k<=12;k++)for(let i=0;i<=14;i++){
        const u=i/14,p=surf(u,k),along=sub(surf(u,Math.min(k+1,12)),surf(u,Math.max(0,k-1)));
        const n=unit(cross(along,sub(surf(u+.01,k),surf(u-.01,k))));
        vertex(p,n,u,k/12,1);if(i&&k)quad(15);
      }
    }
  }
  function creature(t){
    const lift=.11*sin(2*t-.35),headY=.22-lift*.65;
    const body=[[2.89,headY,0],[2.51,headY+.04,0],[2.18,.21-lift,0],[1.84,.13-lift,0],[1.51,.06,0],[1.2,.055,0],[.88,.008,0],[.51,0,0],[.13,-.046,0],[-.32,-.07,0],[-.73,-.06,0],[-1,-.08,0]];
    const sizes=[.06,.208,.18,.19,.213,.29,.415,.478,.44,.362,.306,.247];
    for(let i=1;i<=34;i++){
      const f=i/34;
      body.push([-1-5.25*f,-.08-.53*sin(f*4.6)+.4*f*sin(t*2.4-f*6),f*1.54*sin(t*1.86-f*5.2)]);
      sizes.push(.246*(1-f)**1.28+.004);
    }
    tube(body,sizes,0,20,.82);
    for(let i=1;i<body.length-3;i++){
      const p=body[i],r=sizes[i];spine(add(p,[0,r*.75,0]),-r*.97,r*(i<8?1.16:.87),0,r*.31,0);
      if(i<10)spine(add(lerp(p,body[i+1],.5),[0,r*.73,0]),-r*.68,r*.69,0,r*.19,2);
    }
    const face=(x,y,z)=>[x,headY+y,z];
    tube([face(2.35,0,0),face(2.62,.025,0),face(2.82,.04,0),face(3,.012,0),face(3.26,-.04,0),face(3.45,-.018,0),face(3.53,-.047,0)],[.14,.278,.25,.168,.112,.121,.039],0,18,1.07);
    tube([face(2.65,-.08,0),face(2.96,-.165,0),face(3.4,-.19,0),face(3.5,-.14,0)],[.139,.097,.046,.014],0,12,1.2);
    for(const s of [-1,1]){
      const h=(x,y,z)=>face(x,y,z*s);
      tube([h(2.71,.17,.15),h(2.47,.31,.27),h(2.17,.42,.35),h(1.87,.54,.4),h(1.66,.74,.49)],[.142,.11,.074,.042,.001],2,12);
      for(let i=0;i<4;i++)spine(h(2.68-i*.054,.135-i*.085,.18),-.64+i*.09,.24-i*.108,s*.26,.08,0);
      tube([h(2.57,.14,.21),h(2.83,.157,.243),h(3.07,.066,.14)],[.09,.055,.013],0);
      tube([h(2.81,.082,.253),h(2.91,.058,.221),h(2.97,.055,.17)],[.011,.036,.002],3);
      spine(h(3.38,.029,.099),.04,.027,s*.024,.031,4);
      for(let i=0;i<4;i++)spine(h(3.12+i*.09,-.114,.092),.009,-.07,0,.019,2);
      for(const rear of [false,true]){
        const x=rear?-.65:.76,r=rear?.21:.134;
        const points=[[x,.015,s*.216],[x-.19,-.236,s*.35],[x-.38,-.42,s*.39],[x-.72,-.44,s*.4],[x-1.04,-.56,s*.42]];
        tube(points,[r*.84,r,r*.67,r*.39,.066],0,10);
        for(let k=-1;k<=1;k++)spine(points[4],-.23,-.086,k*.133,.045);
      }
      wing(s,t);
    }
  }
  function draw({time,x,y,size,yaw,bank,pitch}){
    nv=0;ni=0;creature(time);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
    gl.uniform4f(frame,2*x-1,1-2*y,size*2*canvas.height/canvas.width,size*2);
    gl.uniform3f(pose,yaw,bank,pitch);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices,0,nv*9);
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,indices,0,ni);
    gl.drawElements(gl.TRIANGLES,ni,gl.UNSIGNED_SHORT,0);
  }
  return {draw,dispose(){gl.deleteProgram(program);gl.deleteBuffer(vb);gl.deleteBuffer(ib)}};
};


;
