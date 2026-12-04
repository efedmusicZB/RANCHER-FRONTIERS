// Offline art pipeline. The depth channel in the scene target also supplies silhouette ink.
window.Surface=(()=>{
  const vertex=`attribute vec3 pos,normal,col; attribute float mat;
  uniform mat4 vp,lightVP;uniform vec4 placement;uniform vec2 spin;
  uniform vec3 stretch;uniform vec4 lean; uniform float time,staticMesh;
  varying vec3 vWorld,vColor,vNormal;varying vec3 vShadow;varying float vMat,vDepth;
  vec3 rotateBody(vec3 p){
    p=vec3(p.x,p.y*lean.x-p.z*lean.y,p.y*lean.y+p.z*lean.x);
    p=vec3(p.x*lean.z-p.y*lean.w,p.x*lean.w+p.y*lean.z,p.z);
    return vec3(p.x*spin.x+p.z*spin.y,p.y,p.z*spin.x-p.x*spin.y);
  }
  void main(){if(staticMesh>.5){vWorld=pos;vNormal=normal;}else{vWorld=rotateBody(pos*stretch)*placement.w+placement.xyz;vNormal=rotateBody(normal/stretch);}
    if(mat>9.5&&mat<10.5){float wave=sin(vWorld.x*1.7+vWorld.z+.9*time);vWorld.z+=.066*wave;vWorld.y+=.025*wave;}
    vColor=col;vMat=mat;vShadow=(lightVP*vec4(vWorld,1.)).xyz*.5+.5;
    gl_Position=vp*vec4(vWorld,1.);vDepth=gl_Position.w;
  }`;
  const fragment=`precision highp float;
  uniform vec3 eye,fog; uniform vec4 groundA,groundB;
  uniform float time,flash,detail;uniform sampler2D shadeMap;
  varying vec3 vWorld,vColor,vNormal,vShadow;varying float vMat,vDepth;
  float shadeAt(vec2 off,float bias){
    vec2 z=texture2D(shadeMap,vShadow.xy+off).rg;
    return step(vShadow.z-bias,z.x+z.y/255.);
  }
  float foot(vec4 body){
    vec2 d=(vWorld.xz-body.xz-vec2(.21,-.16)*body.w)/max(body.w,.01);
    return (1.-smoothstep(.04,1.,dot(d,d*vec2(1.45,2.3))))*(1.-smoothstep(.13,.42,vWorld.y-body.y))*step(0.01,body.w);
  }
  void main(){
    vec3 N=normalize(vNormal),L=normalize(vec3(-.50,.83,.38)),V=normalize(eye-vWorld);
    float nl=dot(N,L), key=smoothstep(-.32,-.02,nl)*.28+smoothstep(.27,.47,nl)*.25+smoothstep(-.65,.95,nl)*.47;
    float vis=1.;
    if(detail>.5&&vShadow.x>0.002&&vShadow.x<.998&&vShadow.y>.002&&vShadow.y<.998){
      float bias=.0017+.0012*(1.-abs(nl));vec2 s=vec2(.00073,0.);
      vis=.34*shadeAt(s.xy,bias)+.33*shadeAt(-s.yx,bias)+.33*shadeAt(s.yx-s.xy,bias);
    }
    float occl=max(foot(groundA),foot(groundB));
    vec3 base=vColor;float mat=vMat;vec2 uv=vWorld.xz;
    if(mat>1.5&&mat<2.5){
      vec2 grain=vec2(uv.x+vWorld.y*.61,uv.y+vWorld.y*.27);
      float mark=sin(grain.y*38.+2.8*sin(grain.x*1.6+grain.y*6.));
      base*=1.-.046*smoothstep(.57,.99,mark)/(1.+vDepth*.05);
    }
    if(mat>3.5&&mat<4.5)base*=.97+.03*cos(vWorld.y*18.+dot(uv,vec2(1.2,2.5)));
    if(mat>4.5&&mat<5.5)base*=.96+.04*sin(dot(vWorld,vec3(2.9,4.1,2.7)));
    if(mat>8.5&&mat<9.5){float leaf=sin(vWorld.x*6.1+vWorld.y*3.)*sin(vWorld.z*5.3-vWorld.y*4.);
      base=mix(base,base*vec3(1.19,1.09,.96),smoothstep(.48,.9,leaf)*max(.12,N.y));}
    vec3 shadowTone=vec3(.49,.60,.72),sunTone=vec3(1.09,1.047,.97);
    vec3 c=base*mix(shadowTone,sunTone,.13+key*mix(.16,.87,vis));
    float rim=pow(1.-clamp(dot(N,V),0.,1.),3.2)*smoothstep(.05,.83,nl)*vis;
    c+=vec3(.96,.79,.46)*rim*(mat>7.5?.18:.10);
    if(mat>2.5&&mat<3.5){float spec=dot(N,normalize(L+V));c+=vec3(.94,.87,.66)*smoothstep(.83,.95,spec)*.49*vis;}
    if(mat>6.5&&mat<7.5)c=mix(base,vec3(1.,.99,.87),.22)+base*.19;
    if(mat>.5&&mat<1.5){
      float w=sin(uv.x*.53+sin(uv.y*.35)+time*.74)+sin(uv.y*2.1+uv.x*.20-time*.45);
      c=mix(base*vec3(.53,.80,.89),base*vec3(1.06,1.15,1.04),.5+w*.19);
      c+=vec3(.47,.52,.40)*smoothstep(1.82,1.97,w)*(.45+pow(max(0.,dot(V,reflect(-L,vec3(0,1,0)))),6.));
    }
    c*=mix(vec3(1.),vec3(.54,.64,.69),occl*.68);
    c=mix(c,vec3(1.,.91,.69),flash*.68);
    float haze=.19*smoothstep(11.,43.,vDepth)+.54*smoothstep(32.,116.,vDepth);
    gl_FragColor=vec4(mix(c,fog,haze),vDepth/(vDepth+10.));
  }`;
  const quad=`attribute vec2 point;varying vec2 uv;void main(){uv=point*.5+.5;gl_Position=vec4(point,0.,1.);}`;
  const postFS=`precision mediump float;uniform sampler2D source;uniform vec2 pixel;uniform float ink;varying vec2 uv;
  void main(){vec4 c=texture2D(source,uv),w=texture2D(source,uv-vec2(pixel.x,0)),e=texture2D(source,uv+vec2(pixel.x,0)),s=texture2D(source,uv-vec2(0,pixel.y)),n=texture2D(source,uv+vec2(0,pixel.y));
    float dz=max(max(w.a,e.a),max(n.a,s.a))-c.a;
    float edge=smoothstep(.007,.029,dz)*(1.-smoothstep(.73,.95,c.a));
    vec3 local=(w.rgb+e.rgb+s.rgb+n.rgb)*.25;
    float contrast=max(max(length(w.rgb-e.rgb),length(n.rgb-s.rgb)),length(c.rgb-local));
    vec3 col=mix(c.rgb,local,.32*smoothstep(.18,.64,contrast));
    col=mix(col,col*.20+vec3(.025,.062,.077),edge*ink);
    vec2 d=uv-vec2(.5,.53);col*=1.-.085*dot(d,d);
    gl_FragColor=vec4(clamp(col,0.,1.),1.);
  }`;
  const sv=`attribute vec3 pos;uniform mat4 lightVP;void main(){gl_Position=lightVP*vec4(pos,1.);}`;
  const sf=`precision highp float;void main(){float z=gl_FragCoord.z*255.;gl_FragColor=vec4(floor(z)/255.,fract(z),0.,1.);}`;
  function init(gl,program){
    function target(filter,packed=false){
      const tex=gl.createTexture(),fb=gl.createFramebuffer(),depth=gl.createRenderbuffer();let width=0,height=0;
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
      for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
      return {tex,fb,resize(w,h){
        if(width===w&&height===h)return;
        width=w;height=h;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
        gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,packed?gl.DEPTH_STENCIL:gl.DEPTH_COMPONENT16,w,h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,packed?gl.DEPTH_STENCIL_ATTACHMENT:gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('The graphics device could not allocate the scene surface.');
      }};
    }
    const shadow=target(gl.NEAREST),surface=target(gl.LINEAR,true),shadowProgram=program(sv,sf),post=program(quad,postFS);
    const uniforms=(p,names)=>Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]));
    const postU=uniforms(post,['pixel','source','ink']),shPos=gl.getAttribLocation(shadowProgram,'pos'),shVP=gl.getUniformLocation(shadowProgram,'lightVP'),pXY=gl.getAttribLocation(post,'point');
    // Orthographic sun projection centered on the playable ground.
    const lightVP=new Float32Array([.605/33,.657/33,.48/90,0,0,.564/33,-.81/90,0,.796/33,-.500/33,-.36/90,0,0,0,0,1]);
    function bake(buffer,render,size){
      shadow.resize(size,size);gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.fb);gl.viewport(0,0,size,size);gl.enable(gl.DEPTH_TEST);
      gl.clearColor(1,1,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(shadowProgram);gl.uniformMatrix4fv(shVP,false,lightVP);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(shPos);gl.vertexAttribPointer(shPos,3,gl.FLOAT,false,40,0,0);
      render();gl.disableVertexAttribArray(shPos);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    function begin(w,h){
      gl.activeTexture(gl.TEXTURE0);surface.resize(w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,surface.fb);
      gl.bindTexture(gl.TEXTURE_2D,shadow.tex);gl.viewport(0,0,w,h);
    }
    function finish(buf,w,h){
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.useProgram(post);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,surface.tex);gl.uniform1i(postU.source,0);
      gl.uniform2f(postU.pixel,1/w,1/h);gl.uniform1f(postU.ink,.78);
      gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(pXY);gl.vertexAttribPointer(pXY,2,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(pXY);
    }
    return {lightVP,bake,begin,finish};
  }
  return {init,vertex,fragment};
})();
