/* Живое море на главной: фото заката, слово встаёт из воды и отражается в волнах. Без WebGL остаётся обычная картинка. */
(function (w) {
  'use strict';
  var stopOld = null;
  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = ['precision highp float;',
    'uniform vec2 R;uniform float T,HY,RISE,TH,IH,K,D,IS,KS;uniform sampler2D S,W;uniform vec3 P[4];',
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'vec3 sea(vec2 p){float up=step(p.y,HY),H=mix(IH,IS,up);float d=(p.x-R.x*.5)/(H*1.7778);d=d+mix(K,KS,up)*d*d*d;return texture2D(S,vec2(.5008+d,clamp(.502+(p.y-HY)/H,.002,.998))).rgb;}',
    'vec4 word(vec2 p){p.y-=RISE*TH;if(p.y>HY||p.y<0.)return vec4(0.);return texture2D(W,vec2(p.x/R.x,p.y/HY));}',
    'void main(){vec2 p=vec2(gl_FragCoord.x,0.)/D;p.y=R.y-gl_FragCoord.y/D;vec3 c;',
    'if(p.y<HY){c=sea(p);c=mix(c,vec3(.03,.16,.21),smoothstep(HY*.55,0.,p.y)*.55);vec4 t=word(p);c=mix(c,t.rgb/max(t.a,.001),t.a);}',
    'else{float d=p.y-HY,z=1./(d+14.),k=clamp(d/(R.y-HY),0.,1.);',
    'vec2 q=vec2((p.x-R.x*.5)*z*3.,z*420.);',
    'float a=n(q+vec2(T*.25,T*.9))-.5,b=n(q*2.1+vec2(-T*.4,T*1.3))-.5;',
    'vec2 o=vec2(a*1.4+b*.8,b*1.2+a*.6)*(1.5+d*.075);',
    'float E=0.;for(int i=0;i<4;i++){float g=T-P[i].z;if(g>0.&&g<3.5){vec2 v=(p-P[i].xy)*vec2(1.,2.6);float l=length(v),r=g*95.;float e=sin((l-r)*.16)*exp(-abs(l-r)*.035)*exp(-g*1.1);o+=normalize(v+.01)*e*14.;E+=e;}}',
    'vec2 sp=p+o;sp.y=max(sp.y,HY+.5);c=sea(sp)+vec3(1.,.82,.55)*E*.3;',
    'float cx=abs(p.x-R.x*.5+o.x);float gl=pow(n(q*vec2(7.,3.)+vec2(T*.8,T*2.2)),5.)*exp(-cx/(10.+d*.22));c+=vec3(1.,.66,.28)*gl*1.5;',
    'vec2 m=vec2(p.x+o.x*1.8,HY-d*1.12+o.y*1.6),j=vec2(.6,1.)*(1.+d*.03);vec4 t=(word(m)+word(m+j)+word(m-j)+word(m+vec2(j.x,-j.y)*1.8)+word(m-vec2(j.x,-j.y)*1.8))*.2;float f=.8*exp(-d/(TH*.75))*(.55+.9*(n(q*vec2(1.,2.4)+vec2(0.,T*1.5))));',
    'c=mix(c,t.rgb/max(t.a,.001)*.95,clamp(t.a*f,0.,1.));',
    'c=mix(c,vec3(.055,.078,.067),smoothstep(.3,.95,k)*.82);}',
    'gl_FragColor=vec4(c,1.);}'].join('\n');

  function sea(box, wordEl) {
    if (stopOld) stopOld();
    var cv = box.querySelector('canvas'), gl = cv && cv.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['R', 'T', 'HY', 'RISE', 'TH', 'IH', 'K', 'IS', 'KS', 'D', 'S', 'W', 'P'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    function tex(u) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); }); }
    tex(0); tex(1); gl.uniform1i(U.S, 0); gl.uniform1i(U.W, 1);
    var still = matchMedia('(prefers-reduced-motion:reduce)').matches, dead = false, ready = false, seen = true, raf = 0, last = 0, t0 = 0, L = {}, rp = [], img = new Image();

    function layout() {
      var b = box.getBoundingClientRect(), r = wordEl.getBoundingClientRect(), D = Math.min(w.devicePixelRatio || 1, b.width > 900 ? 1.25 : 2), W = b.width, H = b.height, hy = r.bottom - b.top;
      if (!W || !hy) return;
      cv.width = Math.round(W * D); cv.height = Math.round(H * D); gl.viewport(0, 0, cv.width, cv.height);
      var ih = Math.max(hy / .5, (H - hy) / .497, W / 1.7778), is = Math.max(hy / .5, W / 1.7778), kk = function (h) { var f = W / 2 / (h * 1.7778); return f < .36 ? (.36 - f) / Math.pow(f, 3) : 0; };
      var c = document.createElement('canvas'), x = c.getContext('2d'), cs = getComputedStyle(wordEl), fs = parseFloat(cs.fontSize);
      c.width = cv.width; c.height = Math.max(1, Math.round(hy * D)); x.scale(D, D); x.font = '800 ' + fs + 'px Golos'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing;
      var g = x.createLinearGradient(0, hy - fs * .72, 0, hy); g.addColorStop(0, '#fffaf0'); g.addColorStop(.55, '#ffe2a6'); g.addColorStop(1, '#ff9d3c');
      x.fillStyle = g; x.fillText(wordEl.textContent, W / 2, hy + fs * .012);
      gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.uniform2f(U.R, W, H); gl.uniform1f(U.HY, hy); gl.uniform1f(U.TH, fs * .76); gl.uniform1f(U.IH, ih); gl.uniform1f(U.D, D);
      gl.uniform1f(U.K, kk(ih)); gl.uniform1f(U.IS, is); gl.uniform1f(U.KS, kk(is)); L = { hy: hy };
    }
    function draw(now) {
      var t = (now - t0) / 1000, k = still ? 1 : Math.min(1, t / 2.4); gl.uniform1f(U.T, still ? 3 : t); gl.uniform1f(U.RISE, Math.pow(1 - k, 3));
      var a = []; for (var i = 0; i < 4; i++) a.push.apply(a, rp[i] || [0, 0, -99]); gl.uniform3fv(U.P, a); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function loop(now) { if (dead) return; if (!box.isConnected) return stop(); raf = requestAnimationFrame(loop); if (!seen || document.hidden || now - last < 28) return; last = now; draw(now); }
    function stop() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    var ro = new ResizeObserver(function () { if (ready) { layout(); draw(performance.now()); } }), io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; });
    stopOld = stop;
    cv.addEventListener('webglcontextlost', function () { dead = true; box.classList.remove('live'); });
    box.addEventListener('pointerdown', function (e) { var b = box.getBoundingClientRect(), y = e.clientY - b.top; if (ready && y > L.hy) { rp.unshift([e.clientX - b.left, y, (performance.now() - t0) / 1000]); rp.length = Math.min(rp.length, 4); } });
    img.onload = function () {
      (document.fonts ? document.fonts.load('800 100px Golos', 'СОЧИ') : Promise.resolve()).catch(function () {}).then(function () {
        if (dead) return; gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        layout(); ready = true; t0 = performance.now(); draw(t0); box.classList.add('live'); ro.observe(box); io.observe(box); if (!still) raf = requestAnimationFrame(loop);
      });
    };
    img.src = 'media/sea.webp';
  }
  w.AVsea = sea;
})(window);
