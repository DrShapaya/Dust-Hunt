// Solid rounded dishes: side walls, rolled rim, recessed inner deck, and lowered front lip.
function createSandProps(gl,program,lighting,lightMatrix,depthSize,side) {
  const vs=`layout(location=0) in vec3 point;layout(location=1) in float shade;
  uniform mat4 viewProjection,lightProjection;uniform vec3 origin;uniform float shrink;
  out float value;out vec4 shadow;
  void main(){vec3 world=origin+point*vec3(shrink,1.,shrink);value=shade;shadow=lightProjection*vec4(world,1.);gl_Position=viewProjection*vec4(world,1.);}`;
  const lit=program(vs,lighting+`in float value;in vec4 shadow;uniform vec4 tint;out vec4 color;
  void main(){color=vec4(clamp(tint.rgb*value,0.,1.)*mix(.73,1.,sunlight(shadow,.0002)),tint.a);}`);
  const dep=program(vs,'precision highp float;void main(){}');
  const U=new Map([lit,dep].map(p=>[p,Object.fromEntries(['viewProjection','lightProjection','origin','shrink','tint'].map(k=>[k,gl.getUniformLocation(p,k)]))]));
  gl.useProgram(lit);gl.uniform1i(gl.getUniformLocation(lit,'shadowMap'),0);gl.uniform1f(gl.getUniformLocation(lit,'shadowTexel'),1/depthSize);
  function shape(rings,ramp=false){
    const verts=[];const pt=(r,c,i)=>{
      const [x,z,radius,y,shade]=r, sign=[[1,1],[-1,1],[-1,-1],[1,-1]][c],a=(c+i/5)*Math.PI/2;
      const xx=sign[0]*(x-radius)+radius*Math.cos(a),zz=sign[1]*(z-radius)+radius*Math.sin(a);
      let h=y;if(ramp&&zz<-.64&&Math.abs(xx)<.66)h=Math.min(h,.075);
      return [xx,h,zz,shade];
    };
    const loops=rings.map(r=>Array.from({length:24},(_,j)=>pt(r,Math.floor(j/6),j%6)));
    const tri=(a,b,c)=>verts.push(...a,...b,...c);
    for(let k=1;k<loops.length;k++)for(let i=0;i<24;i++){let j=(i+1)%24;tri(loops[k-1][i],loops[k][i],loops[k][j]);tri(loops[k-1][i],loops[k][j],loops[k-1][j]);}
    const top=loops.at(-1),last=rings.at(-1);for(let i=0;i<24;i++)tri([0,last[3],0,last[4]],top[i],top[(i+1)%24]);
    let vao=gl.createVertexArray();gl.bindVertexArray(vao);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,16,12);
    return {vao,count:verts.length/4};
  }
  const half=side/2;
  const board=shape([[half-.035,half-.035,.19,-.19,.67],[half,half,.21,-.14,.79],[half,half,.21,-.042,.91],[half-.055,half-.055,.18,0,1.02],[half-.16,half-.16,.14,0,1.0]]);
  const socket=shape([[1.04,1.10,.22,-.19,.66],[1.12,1.18,.25,-.11,.82],[1.12,1.18,.25,-.045,.90],[1.07,1.13,.23,-.025,1.0],[.96,1.02,.16,-.05,.975]]);
  const tray=shape([[.81,.91,.19,-.042,.56],[.91,1.00,.24,.0,.68],[.91,1.00,.24,.18,.78],[.88,.97,.22,.215,1.10],[.78,.86,.16,.215,1.19],[.71,.79,.13,.115,.85],[.67,.75,.11,.105,1.0]],true);
  function draw(view,snap,layout,dark,depth=false){
    const p=depth?dep:lit,u=U.get(p);
    gl.useProgram(p);gl.uniformMatrix4fv(u.viewProjection,false,view);gl.uniformMatrix4fv(u.lightProjection,false,lightMatrix);
    gl.disable(gl.CULL_FACE);
    const item=(m,x,y,z,c,a=1)=>{
      if(a<=.007)return;
      gl.uniform3f(u.origin,x,y,z);gl.uniform1f(u.shrink,.94+.06*a);
      if(!depth)gl.uniform4f(u.tint,...c,a);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.count);
    };
    item(board,0,0,0,dark?[.66,.59,.49]:[.86,.80,.69]);
    for(let i=0;i<5;i++)item(socket,(i-2)*2.6,0,snap.dockZ,[.991,.986,.969]);
    for(const t of snap.trays){
      const c=layout.colors[t.color].rgb.map(v=>.105+.865*v/255);
      if(t.alpha<.999 && !depth){gl.enable(gl.BLEND);gl.depthMask(false);}
      item(tray,t.x,t.baseY,t.z,c,t.alpha);
      if(t.alpha<.999 && !depth){gl.depthMask(true);gl.disable(gl.BLEND);}
    }
    gl.enable(gl.CULL_FACE);
  }
  return {draw};
}
