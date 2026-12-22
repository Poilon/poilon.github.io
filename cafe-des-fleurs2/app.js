(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.documentElement.classList.add('js');
if (!calme) document.documentElement.classList.add('anime');
const borne = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- Horaires, à l'heure de Châlons ---------- */
{
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const jour = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  const date = p.month + '-' + p.day, min = +p.hour * 60 + +p.minute;
  const ferme = jour === 0 || date === '12-25' || date === '01-01';
  const fin = date === '12-24' || date === '12-31' ? 16 : 18;
  
  const ouvert = !ferme && min >= 510 && min < fin * 60;
  const texte = ouvert ? `Ouvert jusqu’à ${fin}h` : !ferme && min < 510 ? 'Ouvre à 8h30' : ferme ? 'Fermé aujourd’hui' : 'Fermé pour ce soir';
  for (const e of $$('[data-etat]')) { e.classList.toggle('ouvert', ouvert); e.textContent = texte; }
  $(`tr[data-j="${jour}"]`).classList.add('jour');
  $('[data-fetes]').hidden = !(p.month === '12' || date === '01-01');
}

/* ne dessine que ce qui est à l'écran */
const visible = (el, cb) => new IntersectionObserver(e => cb(e.at(-1).isIntersecting), { rootMargin: '60px' }).observe(el);

/* ---------- La nappe : une surface d'onde, éclairée comme un tissu ---------- */
const nappe = $('.nappe');
const onde = (() => {
  const cv = $('.tissu'), gl = !/simple/.test(location.search) && cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { nappe.classList.add('simple'); return { frappe() {} }; }
  const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D H;uniform vec2 R,O,N;uniform float C,P,D;out vec4 o;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float bord(float x){return P*(R.y+260.*D)-120.*D+sin(x/R.x*9.+P*5.)*34.*D*(1.-P*.6)+sin(x/R.x*23.)*9.*D;}
float haut(vec2 q){
  float h=texture(H,q/R).r;
  float b=bord(q.x)-q.y;h+=(1.-smoothstep(.93,1.,P))*(1.7*exp(-pow((b-60.*D)/(48.*D),2.))+.6*exp(-pow((b-210.*D)/(70.*D),2.)));
  return h;}
float pli(float x){return exp(-x*x*.018/(D*D))*.55;}
void main(){
  vec2 q=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  float b=bord(q.x)-q.y;
  if(b<0.&&P<1.){float s=.42*exp(b/(42.*D));o=vec4(0,0,0,s);return;}
  float e=5.*D;
  vec2 g=vec2(haut(q+vec2(e,0))-haut(q-vec2(e,0)),haut(q+vec2(0,e))-haut(q-vec2(0,e)));
  vec2 u=(q-O+g*46.*D)/C;
  vec2 w=u+(vec2(no(u*7.),no(u*7.+9.))-.5)*.035;
  vec2 t=abs(fract(w*.5)-.5)*2.-.5;vec2 a=fwidth(w)*1.1;
  vec2 k=smoothstep(-a,a,t);
  float ch=mix(k.x,1.-k.x,k.y);
  vec3 rouge=vec3(.972,.672,.735),beurre=vec3(1.,.962,.89);
  float lav=no(u*2.3)*.6+no(u*9.)*.4;
  rouge*=.92+.17*lav;beurre*=.965+.05*lav;
  vec3 c=mix(rouge,beurre,ch);
  vec2 f=q/D;float tr=sin(f.x*2.1)*.5+sin(f.y*2.1)*.5;c*=1.+tr*.022+(h2(floor(f))-.5)*.035;
  // plis de repassage
  vec2 m=vec2(R.x*.333,R.y*.5);vec2 dx=vec2(abs(q.x-m.x)<abs(q.x-2.*m.x)?q.x-m.x:q.x-2.*m.x,q.y-m.y);
  vec2 n=g*2.6+vec2(sign(dx.x)*pli(dx.x),sign(dx.y)*pli(dx.y))*.11;
  n+=(vec2(no(q/(300.*D)+3.),no(q/(260.*D)+20.))-.5)*.14;
  float l=dot(n,normalize(vec2(-.6,-.8)));
  c*=1.-l*vec3(.42,.56,.5);c+=max(-l-.12,0.)*.1;
  o=vec4(clamp(c,0.,1.),1);
}`;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { nappe.classList.add('simple'); return { frappe() {} }; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), uR = U('R'), uO = U('O'), uC = U('C'), uP = U('P'), uD = U('D');
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  let GX, GY, h, v, D = 1, sale = true, energie = 0, vu = true, t0 = null, pose = calme ? 1 : 0, avant = 0;
  function taille() {
    D = Math.min(devicePixelRatio || 1, 2);
    const w = nappe.clientWidth, H = nappe.clientHeight, et = $('.etiquette');
    cv.width = w * D; cv.height = H * D; gl.viewport(0, 0, cv.width, cv.height);
    GX = Math.ceil(w / 11); GY = Math.ceil(H / 11); h = new Float32Array(GX * GY); v = new Float32Array(GX * GY);
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uD, D);
    gl.uniform2f(uO, et.offsetLeft * D, et.offsetTop * D);
    gl.uniform1f(uC, et.offsetWidth / getComputedStyle(nappe).getPropertyValue('--nx') * D);
    sale = true;
  }
  function pas() {
    energie = 0;
    for (let y = 1; y < GY - 1; y++) for (let x = 1, i = y * GX + 1; x < GX - 1; x++, i++) {
      const l = (h[i - 1] + h[i + 1] + h[i - GX] + h[i + GX]) * .25 - h[i];
      v[i] = (v[i] + l * .5 - h[i] * .004) * .962;
    }
    for (let i = 0; i < h.length; i++) { h[i] += v[i]; energie = Math.max(energie, Math.abs(h[i])); }
  }
  let reste = 0;
  function image(t) {
    requestAnimationFrame(image);
    if (!vu) { avant = t; return; }
    if (t0 === null) t0 = t + 120;
    if (pose < 1) { const k = borne((t - t0) / 1500, 0, 1); pose = 1 - Math.pow(1 - k, 2.4); sale = true; }
    if (energie > .002) { reste = Math.min(reste + (t - avant) / 16.7, 3); while (reste >= 1) { pas(); reste--; } sale = true; }
    avant = t;
    if (!sale) return;
    sale = false;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, GX, GY, 0, gl.RED, gl.FLOAT, h);
    gl.uniform1f(uP, pose);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frappe(px, py, force, ray = 4) {
    if (calme) return;
    const cx = px / nappe.clientWidth * GX, cy = py / nappe.clientHeight * GY, r = ray * 2 | 0;
    for (let y = Math.max(1, cy - r | 0); y < Math.min(GY - 1, cy + r); y++) for (let x = Math.max(1, cx - r | 0); x < Math.min(GX - 1, cx + r); x++)
      v[y * GX + x] += force * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (ray * ray * .6));
    energie = 1;
  }
  taille(); new ResizeObserver(taille).observe(nappe); visible(nappe, x => vu = x);
  requestAnimationFrame(image);
  let lx, ly, ds = scrollY, ts = 0;
  // le défilement fait onduler la nappe
  addEventListener('scroll', () => {
    const n = performance.now(), d = scrollY - ds; ds = scrollY;
    if (!vu || pose < 1 || n - ts < 70) return; ts = n;
    frappe(Math.random() * nappe.clientWidth, borne(scrollY + innerHeight * (.35 + Math.random() * .5), 0, nappe.clientHeight - 20), -borne(Math.abs(d) * .014, .05, .4), 8);
  }, { passive: true });
  nappe.addEventListener('pointermove', e => {
    const r = nappe.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (lx !== undefined && pose >= 1) frappe(x, y, -borne(Math.hypot(x - lx, y - ly) * .006, 0, .17), 4.5);
    lx = x; ly = y;
  });
  nappe.addEventListener('pointerleave', () => lx = undefined);
  return { frappe };
})();

/* ---------- Les fleurs posées dessus ---------- */
{
  const boite = $('.fleurs'), etroit = matchMedia('(max-width:760px)').matches;
  // nom, x %, y %, hauteur (en % du petit repère), rotation
  const place = etroit
? [['rose', 12, 12, 54, -28], ['lilas', 55, 1, 40, -168], ['iris-bleu', 91, 15, 52, 16], ['rose-jaune', 13, 90, 52, 10], ['tulipe', 53, 101, 42, 6], ['anemones', 88, 89, 54, -14]]
    : [['rose', 13, 27, 60, -16], ['lilas', 32, 6, 46, -152], ['iris-bleu', 87, 25, 62, 17], ['camelia', 66, 95, 50, 64], ['rose-jaune', 21, 84, 56, -58], ['anemones', 88, 84, 54, -20], ['tulipe', 3, 78, 58, 12]];
  const poser = ([n, x, y, t, r], delai, petite) => {
    const im = new Image(); im.alt = ''; im.draggable = false;
    im.src = `img/${n}${petite || etroit ? '-s' : ''}.webp`;
    im.style.cssText = `left:${x}%;top:${y}%;height:${etroit ? t * 1.15 + 'cqw' : `min(${t}cqh,${t * .62}cqw)`};--r:${r}deg;--d:${delai}s`;
    if (!etroit) im.style.height = `min(${t * .92}svh,${t * .6}cqw)`;
    if (!calme) {
      im.className = 'tombe';
      im.addEventListener('animationend', () => { im.classList.remove('tombe'); onde.frappe(x / 100 * nappe.clientWidth, y / 100 * nappe.clientHeight, -.34, 7); });
    }
    boite.append(im); return im;
  };
  place.forEach((p, i) => poser(p, .75 + i * .13));

  const sorte = ['camelia', 'dahlia', 'iris', 'anemones', 'fraisier', 'rose', 'tulipe', 'rose-jaune', 'lilas', 'iris-bleu']; let k = 0; const ajout = [];
  let tenue = null, bouge = false;
  boite.addEventListener('pointerdown', e => {
    if (e.target.tagName !== 'IMG' || e.pointerType !== 'mouse' || e.button) return;
    e.preventDefault(); const im = e.target;
    tenue = { im, dx: e.clientX - im.offsetLeft, dy: e.clientY - im.offsetTop }; bouge = false;
    im.setPointerCapture(e.pointerId); im.classList.add('tient'); boite.append(im); 
  });
  boite.addEventListener('pointermove', e => {
    if (!tenue) return; bouge = true;
    tenue.im.style.left = (e.clientX - tenue.dx) / nappe.clientWidth * 100 + '%';
    tenue.im.style.top = (e.clientY - tenue.dy) / nappe.clientHeight * 100 + '%';
  });
  const lache = () => { if (!tenue) return; const im = tenue.im; im.classList.remove('tient'); tenue = null; if (bouge) onde.frappe(im.offsetLeft, im.offsetTop, -.4, 7); };
  addEventListener('pointerup', lache); addEventListener('pointercancel', lache);

  nappe.addEventListener('click', e => {
    if (bouge) { bouge = false; return; }
    if (e.target.closest('.etiquette')) return;
    const r = nappe.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
    ajout.push(poser([sorte[k++ % sorte.length], x, y, etroit ? 40 : 34, Math.random() * 90 - 45], 0, true));
    if (ajout.length > 24) ajout.shift().remove();
  });
}

/* ---------- La carte : de vraies feuilles qui se courbent ----------
   La page qui tourne est découpée en bandes articulées, chacune accrochée à la précédente.
   Grand écran : elle s'enroule par le bas et passe derrière la planchette, au rythme du défilement.
   Téléphone : elle se tourne par la droite et suit le doigt. */
{
  const s = $('.carte'), f = $$('.feuille'), ol = $('.sommaire ol'), pl = $('.planchette'), fin = f.length - 1;
  const large = matchMedia('(min-width:940px) and (min-height:640px) and (prefers-reduced-motion:no-preference)');
  const teintes = [['#f7afbd', '#fcdce1'], ['#ffdf8a', '#ffefc4'], ['#b9dcea', '#d6eaf2'], ['#d3bfe6', '#e6daf0'], ['#c3dba0', '#dcead0'], ['#ffc7a8', '#ffe1d0'], ['#f7afbd', '#fcdce1']];
  const fleurs = ['tulipe', 'rose', 'iris-bleu', 'lilas', 'iris', 'rose-jaune', 'anemones'];
  f.forEach((x, i) => x.style.setProperty('--rouge', teintes[i][0]));

  // une fleur par page, qui sort de derrière la planchette
  const tiges = fleurs.map(n => { const im = new Image(); im.className = 'tige'; im.alt = ''; im.loading = 'lazy'; im.src = `img/${n}.webp`; pl.prepend(im); return im; });

  /* --- le papier --- */
  const rad = Math.PI / 180, doux = t => t * t * (3 - 2 * t);
  let papier = null;
  function plie(i) {
    if (papier?.i === i && papier.large === large.matches) return papier;
    range();
    const page = f[i], G = large.matches, NB = G ? 18 : 14, W = page.offsetWidth, H = G ? page.offsetHeight : hauteur(i), L = G ? H : W, pas = L / NB;
    const el = document.createElement('div'); el.className = 'papier'; el.inert = true; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = `--dos:${teintes[i][0]};left:${page.offsetLeft}px;top:${page.offsetTop}px;width:${W}px;height:${H}px`;
    const copie = k => { const c = page.cloneNode(true); c.inert = false; c.classList.remove('cachee'); c.style.cssText += `;position:absolute;inset:auto;margin:0;transform:none;opacity:1;visibility:visible;transition:none;box-shadow:none;width:${W}px;height:${H}px;${G ? `left:0;top:${-k * pas}px` : `top:0;left:${-k * pas}px;transform-origin:${k * pas + (pas + (k < NB - 1 ? .8 : 0)) / 2}px 50%`}`; return c; };
    let mere = el; const bandes = [];
    for (let k = 0; k < NB; k++) {
      const b = document.createElement('div'); b.className = 'bande';
      b.style.cssText = G ? `width:${W}px;height:${pas}px;top:${k ? pas : 0}px;left:0;transform-origin:50% 0` : `width:${pas}px;height:${H}px;left:${k ? pas : 0}px;top:0;transform-origin:0 50%`;
      const bord = k < NB - 1 ? .8 : 0, dim = G ? `width:${W}px;height:${pas + bord}px` : `width:${pas + bord}px;height:${H}px`;
      const r = document.createElement('div'), v = document.createElement('div'); r.className = 'recto'; v.className = 'verso'; r.style.cssText = v.style.cssText = dim;
      r.append(copie(k)); v.append(copie(k));
      const o1 = document.createElement('i'), o2 = document.createElement('i'); r.append(o1); v.append(o2);
      b.append(r, v); mere.append(b); mere = b; bandes.push({ b, o1, o2 });
    }
    pl.append(el); page.classList.add('cachee');
    return papier = { i, el, bandes, large: G };
  }
  function range() { if (!papier) return; papier.el.remove(); f[papier.i].classList.remove('cachee'); papier = null; }
  function courbe(i, q) { // q : 0 à plat, 1 tournée
    const { bandes, large: G } = plie(i), A = G ? 286 : 172, w = G ? .5 : .62, NB = bandes.length; let av = 0, loin = 0, bout = 0;
    for (let k = 0; k < NB; k++) {
      const t = A * doux(borne(q * (1 + w) - w * (1 - k / (NB - 1)), 0, 1)), d = t - av; av = t;
      bandes[k].b.style.transform = G ? `rotateX(${d.toFixed(3)}deg)` : `rotateY(${(-d).toFixed(3)}deg)`;
      const c = Math.cos(t * rad), sn = Math.sin(t * rad); loin += c / NB; bout = Math.max(bout, loin);
      bandes[k].o1.style.opacity = (borne(1 - c, 0, 1) * .3).toFixed(3);
      bandes[k].o2.style.opacity = (borne(.02 + sn * .2 + (c > 0 ? .1 : 0), 0, 1)).toFixed(3);
    }
    pl.style.setProperty('--ombre', borne(Math.min(q * 9, (1 - q) * 3.2), 0, 1).toFixed(3)); pl.style.setProperty('--pli', (bout * 100).toFixed(2) + '%');
  }

  /* --- le sommaire --- */
  let n = -1;
  const b = f.map((x, i) => {
    x.style.setProperty('--i', i);
    const li = document.createElement('li'), bt = document.createElement('button');
    bt.type = 'button'; bt.textContent = x.dataset.nom; li.append(bt); ol.append(li);
    bt.onclick = () => va(i); return bt;
  });
  const hauteur = i => { const x = f[i]; return Math.max(Math.max(...[...x.children].filter(e => getComputedStyle(e).position !== 'absolute').map(e => e.offsetTop + e.offsetHeight)) + 28 + ($('.bas', x) ? 108 : 0), 440); };
  const taille = () => pl.style.height = large.matches ? '' : hauteur(n) + 'px';
  function marque(k) {
    if (k === n) return; n = k;
    b.forEach((x, i) => i === n ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'));
    tiges.forEach((x, i) => x.classList.toggle('sortie', i === n));
    f.forEach((x, i) => x.inert = i !== n);
    s.style.setProperty('--fond', teintes[n][1]);
    $('[data-prec]').disabled = n === 0; $('[data-suiv]').disabled = n === fin;
    taille();
    if (!large.matches) ol.scrollTo({ left: b[n].offsetLeft - (ol.clientWidth - b[n].offsetWidth) / 2, behavior: calme ? 'auto' : 'smooth' });
  }

  /* --- la position, en pages : 2,4 = la troisième page est tournée à 40 % --- */
  let pos = 0, but = 0, vit = 0, vu = false, avant = 0, dernier = 0, doigt = null, ix = 0, iy = 0, bx = 0, by = 0, peint = -1;
  const course = () => s.offsetHeight - (innerHeight - 56);
  const brut = () => borne((scrollY - s.offsetTop + 56) / course() * fin, 0, fin);
  function va(k) {
    k = borne(k, 0, fin);
    if (large.matches) return scrollTo({ top: s.offsetTop - 56 + k / fin * course(), behavior: 'smooth' });
    but = k; if (calme) { pos = k; pose(); } marque(k);
  }
  function pose() {
    const i = borne(Math.floor(pos + 1e-4), 0, fin), q = pos - i;
    if (q > .002 && i < fin && !calme) courbe(i, q); else { range(); pl.style.setProperty('--ombre', 0); }
    f.forEach((x, k) => {
      x.classList.toggle('passee', k < i); x.classList.toggle('dessous', k === i + 1);
      const p = Math.max(0, k - pos);
      x.style.transform = large.matches ? `translateZ(${(fin - k) * .4 + 1}px)` : `translateY(${Math.min(p, 3) * 11}px) rotate(${(k % 2 ? 1 : -1) * Math.min(p, 1) * 2.2}deg) scale(${1 - Math.min(p, 3) * .035})`;
      x.style.opacity = large.matches || p <= 3 ? 1 : 0;
    });
    peint = pos;
  }
  function boucle(t) {
    if (!vu) return; requestAnimationFrame(boucle);
    const dt = Math.min(t - avant, 40) / 16.7; avant = t;
    if (large.matches) {
      const r = brut(), i = Math.floor(r), x = r - i;
      // au repos la page se repose toujours à plat ; en défilant elle suit la molette
      but = t - dernier > 170 ? Math.round(r) : i + doux(borne((x - .2) / .6, 0, 1));
      marque(Math.round(r));
      bx += (ix - bx) * .07 * dt; by += (iy - by) * .07 * dt;
      const e = borne(but - pos, -1, 1);
      pl.style.transform = `perspective(2000px) rotateX(${(by * -3.5 + e * 2.4).toFixed(3)}deg) rotateY(${(bx * 5).toFixed(3)}deg) rotateZ(1.2deg)`;
    }
    if (doigt === null) {
      // ressort légèrement amorti, comme une feuille qu'on lâche
      const k = large.matches ? .02 : .026, a = large.matches ? .76 : .74;
      vit = (vit + (but - pos) * k * dt * 1.6) * Math.pow(a, dt * .9); pos = borne(pos + vit * dt, 0, fin);
      if (Math.abs(but - pos) < .0015 && Math.abs(vit) < .0015) { pos = but; vit = 0; }
    }
    if (pos !== peint) pose();
  }
  const mode = () => { range(); pl.style.transform = pl.style.height = ''; doigt = null; vit = 0; const k = large.matches ? Math.round(brut()) : 0; n = -1; pos = but = k; marque(k); pose(); };
  addEventListener('scroll', () => dernier = performance.now(), { passive: true });
  addEventListener('resize', () => { range(); peint = -1; taille(); });
  large.addEventListener('change', mode); mode();
  document.fonts.ready.then(taille); addEventListener('load', taille);
  $('[data-prec]').onclick = () => va(n - 1); $('[data-suiv]').onclick = () => va(n + 1);
  s.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; ix = e.clientX / innerWidth * 2 - 1; iy = e.clientY / innerHeight * 2 - 1; });
  s.addEventListener('pointerleave', () => ix = iy = 0);
  if (!calme) visible(s, x => { if (x && !vu) { vu = true; avant = performance.now(); requestAnimationFrame(boucle); } else vu = x; });

  /* --- le doigt --- */
  let x0 = 0, dx = 0, t0 = 0, p0 = 0, prise = false;
  pl.addEventListener('pointerdown', e => { if (large.matches || e.button) return; prise = true; x0 = e.clientX; dx = 0; t0 = e.timeStamp; p0 = Math.round(but); });
  addEventListener('pointermove', e => {
    if (!prise) return; dx = e.clientX - x0; if (doigt === null && Math.abs(dx) < 7) return;
    doigt = true; vit = 0; pl.classList.add('glisse');
    let d = -dx / (pl.clientWidth * .95); if ((d < 0 && p0 === 0) || (d > 0 && p0 === fin)) d *= .1;
    if (!calme) pos = borne(p0 + borne(d, -1, 1), 0, fin);
  });
  const lache = e => {
    if (!prise) return; prise = false; doigt = null; pl.classList.remove('glisse');
    const vif = Math.abs(dx) / Math.max(e.timeStamp - t0, 1) > .4 && Math.abs(dx) > 24;
    va(e.type === 'pointerup' && (vif || Math.abs(dx) > pl.clientWidth * .28) ? p0 - Math.sign(dx) : p0);
  };
  addEventListener('pointerup', lache); addEventListener('pointercancel', lache);
  // le coin de la page se soulève une fois, pour montrer qu'elle se tourne
  if (!calme) new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); if (large.matches || n) return; setTimeout(() => { if (!prise && !n) but = .2; }, 350); setTimeout(() => { if (!prise && !n) but = 0; }, 950); }, { threshold: .5 }).observe(pl);
}

/* ---------- Le manège ---------- */
{
  const cv = $('.manege'), c = cv.getContext('2d'), noms = ['rose', 'iris', 'rose-jaune', 'dahlia', 'iris-bleu', 'camelia', 'tulipe', 'lilas'];
  const im = noms.map(n => Object.assign(new Image(), { src: `img/${n}-s.webp`, onload: () => sale = true }));
  let W, H, a = .3, va = calme ? 0 : .006, vu = false, sale = true, prise = null, avant = 0;
  const TAU = Math.PI * 2, R1 = '#f5a3b5', B = '#fff6e6', OR = '#dcae5c', K = .17;
  const taille = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); sale = true; };
  function dessin() {
    c.clearRect(0, 0, W, H);
    const cx = W / 2, R = W * .46, yT = H * .27, yB = H * .86, r = R * .8, N = 20, lamp = H * .055;
    const P = (t, ray, y) => [cx + Math.sin(t) * ray, y + Math.cos(t) * ray * K];
    // plateau
    c.fillStyle = '#c97389'; c.beginPath(); c.ellipse(cx, yB + H * .05, R * .97, R * .97 * K, 0, 0, Math.PI); c.lineTo(cx - R * .97, yB); c.ellipse(cx, yB, R * .97, R * .97 * K, 0, Math.PI, 0, true); c.fill();
    for (let i = 0; i < 40; i++) { // damier de la tranche
      const t0 = a + i * TAU / 40, t1 = t0 + TAU / 40, m = (t0 + t1) / 2; if (Math.cos(m) < -.05) continue;
      for (let j = 0; j < 2; j++) { const y = yB + j * H * .026, q = R * .97; c.fillStyle = (i + j) % 2 ? R1 : B; c.beginPath(); c.moveTo(...P(t0, q, y)); c.lineTo(...P(t1, q, y)); c.lineTo(...P(t1, q, y + H * .0265)); c.lineTo(...P(t0, q, y + H * .0265)); c.fill(); }
    }
    c.fillStyle = '#f8dfae'; c.beginPath(); c.ellipse(cx, yB, R * .97, R * .97 * K, 0, 0, TAU); c.fill();
    c.strokeStyle = '#e6c483'; c.lineWidth = 1.5; for (const q of [.72, .46]) { c.beginPath(); c.ellipse(cx, yB, R * q, R * q * K, 0, 0, TAU); c.stroke(); }
    // dessous du toit
    c.fillStyle = '#c4677f'; c.beginPath(); c.ellipse(cx, yT, R, R * K, 0, 0, TAU); c.fill();
    const mat = () => { const l = R * .1; const g = c.createLinearGradient(cx - l, 0, cx + l, 0); g.addColorStop(0, '#e58ba1'); g.addColorStop(.4, '#fbc6d1'); g.addColorStop(1, '#d6748c'); c.fillStyle = g; c.fillRect(cx - l, yT, l * 2, yB - yT); c.beginPath(); c.ellipse(cx, yB, l, l * K, 0, 0, Math.PI); c.fill(); };
    const tr = im.map((g, i) => ({ g, i, t: a + i * TAU / im.length })).sort((p, q) => Math.cos(p.t) - Math.cos(q.t));
    let m = false;
    for (const { g, i, t } of tr) {
      const z = Math.cos(t); if (z > 0 && !m) { mat(); m = true; }
      const [x, yb] = P(t, r, yB), yt = yT + z * r * K, s = .78 + .22 * z, hf = H * .37 * s;
      c.strokeStyle = z < 0 ? '#c39d57' : OR; c.lineWidth = 5 * s * W / 600; c.beginPath(); c.moveTo(x, yt); c.lineTo(x, yb); c.stroke();
      c.fillStyle = 'rgb(120 70 40/.2)'; c.beginPath(); c.ellipse(x, yb, hf * .2, hf * .05, 0, 0, TAU); c.fill();
      if (g.complete && g.naturalWidth) {
        const w = hf * g.naturalWidth / g.naturalHeight, y = yb - hf * 1.18 + Math.sin(t * 2 + i * 1.9) * H * .032;
        c.save(); c.translate(x, y + hf / 2); c.rotate(Math.sin(t) * -.07);
        if (z < 0) c.filter = `brightness(${(1 + z * .3).toFixed(2)})`;
        c.drawImage(g, -w / 2, -hf / 2, w, hf); c.restore();
      }
    }
    // toit
    const S = [cx, H * .055];
    for (let i = 0; i < N; i++) {
      const t0 = a + i * TAU / N, t1 = t0 + TAU / N; const p = P(t0, R * 1.02, yT), q = P(t1, R * 1.02, yT);
      if ((p[0] - S[0]) * (q[1] - S[1]) - (p[1] - S[1]) * (q[0] - S[0]) > 0) continue; // face cachée
      const mid = (t0 + t1) / 2; c.fillStyle = i % 2 ? R1 : B;
      c.beginPath(); c.moveTo(...S); c.quadraticCurveTo(cx + (p[0] - cx) * .36, S[1] + (p[1] - S[1]) * .56, ...p); c.lineTo(...q); c.quadraticCurveTo(cx + (q[0] - cx) * .36, S[1] + (q[1] - S[1]) * .56, ...S); c.fill();
      c.fillStyle = `rgb(150 50 80/${(.02 + .16 * (1 - Math.sin(mid + 1.9)) / 2).toFixed(3)})`; c.fill();
    }
    for (let i = 0; i < N; i++) { // festons
      const t0 = a + i * TAU / N, t1 = t0 + TAU / N, mid = (t0 + t1) / 2; if (Math.cos(mid) < -.02) continue;
      const p = P(t0, R * 1.02, yT), q = P(t1, R * 1.02, yT); c.fillStyle = i % 2 ? B : R1;
      c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.bezierCurveTo(q[0], q[1] + lamp * 1.25, p[0], p[1] + lamp * 1.25, ...p); c.fill();
      const l = P(t0, R * 1.03, yT); c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(l[0], l[1], W * .0075, 0, TAU); c.fill();
    }
    c.fillStyle = OR; c.beginPath(); c.arc(cx, S[1] - W * .012, W * .018, 0, TAU); c.fill();
  }
  function boucle(t) {
    if (!vu) return; requestAnimationFrame(boucle);
    const dt = Math.min((t - avant) / 16.7, 3); avant = t;
    if (!prise) { a += va * dt; if (!calme) va += ((va < 0 ? -.006 : .006) - va) * .02 * dt; else va *= .94; }
    if (sale || prise || Math.abs(va) > 1e-4) { sale = false; dessin(); }
  }
  cv.addEventListener('pointerdown', e => { prise = e.clientX; va = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (prise === null) return; const d = (e.clientX - prise) / (W * .4); a += d; va = va * .5 + d * .5; prise = e.clientX; });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => prise = null);
  taille(); new ResizeObserver(taille).observe(cv);
  visible(cv, x => { if (x && !vu) { vu = true; avant = performance.now(); requestAnimationFrame(boucle); } else vu = x; });
}

/* ---------- La peinture au numéro ---------- */
{
  const D = window.PEINTURE, cv = $('.toile'), c = cv.getContext('2d'), E = 2, { w, h } = D;
  cv.width = w * E; cv.height = h * E;
  const hex = D.pal.map(p => [1, 3, 5].map(i => parseInt(p.slice(i, i + 2), 16)));
  const pots = D.pal.map((p, i) => { const li = document.createElement('li'); li.style.setProperty('--p', p); li.textContent = i + 1; $('.pots').append(li); return li; });
  const total = D.pal.map(() => 0), fait = D.pal.map(() => 0); D.num.forEach((n, i) => i && n && total[n - 1]++);
  const src = new Image();
  src.onload = () => {
    const t = document.createElement('canvas'); t.width = w; t.height = h; const tc = t.getContext('2d', { willReadFrequently: true });
    tc.drawImage(src, 0, 0); const px = tc.getImageData(0, 0, w, h).data, ids = new Uint16Array(w * h), pix = D.num.map(() => []);
    for (let i = 0; i < ids.length; i++) { const r = ids[i] = px[i * 4] + px[i * 4 + 1] * 256; if (r) pix[r].push(i); }
    const coul = tc.createImageData(w, h), etat = new Uint8Array(D.num.length), cours = new Map();
    // le trait : là où deux zones se touchent
    const tr = document.createElement('canvas'); tr.width = w * E; tr.height = h * E; const T = tr.getContext('2d');
    T.strokeStyle = '#6b866c'; T.lineWidth = innerWidth < 760 ? 2.2 : 1; T.beginPath();
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; if (ids[i] !== ids[i + 1]) { T.moveTo((x + 1) * E, y * E); T.lineTo((x + 1) * E, (y + 1) * E); } if (ids[i] !== ids[i + w]) { T.moveTo(x * E, (y + 1) * E); T.lineTo((x + 1) * E, (y + 1) * E); } }
    T.stroke();
    let raf = 0;
    function dessin() {
      raf = 0; const now = performance.now();
      for (const [r, q] of cours) {
        const k = calme ? 1 : (now - q.t) / q.d, ray = k * q.max, rgb = hex[D.num[r] - 1];
        while (q.n < q.p.length && (q.p[q.n][1] <= ray || k >= 1)) { const j = q.p[q.n++][0] * 4; coul.data[j] = rgb[0]; coul.data[j + 1] = rgb[1]; coul.data[j + 2] = rgb[2]; coul.data[j + 3] = 255; }
        if (q.n >= q.p.length) cours.delete(r);
      }
      tc.putImageData(coul, 0, 0);
      c.clearRect(0, 0, cv.width, cv.height);
      c.globalAlpha = 1; c.drawImage(tr, 0, 0); c.globalAlpha = 1;
      c.fillStyle = '#5b715a'; c.textAlign = 'center'; c.textBaseline = 'middle';
      D.pts.forEach(([x, y, r], i) => { if (r < 4.2 || etat[i + 1]) return; c.font = `${borne(r * 1.15, 8, 15) * E}px Cabin,sans-serif`; c.fillText(D.num[i + 1], x * E, y * E); });
      c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, w * E, h * E);
      if (cours.size) raf = requestAnimationFrame(dessin);
    }
    const demande = () => raf ||= requestAnimationFrame(dessin);
    function peint(r, x, y, retard = 0) {
      if (!r || !D.num[r] || etat[r]) return; etat[r] = 1;
      const p = pix[r].map(i => [i, Math.hypot(i % w - x, (i / w | 0) - y) + (i * 7919 % 13) * .45]).sort((a, b) => a[1] - b[1]);
      const max = p.at(-1)[1]; cours.set(r, { p, n: 0, max, t: performance.now() + retard, d: 260 + max * 3 });
      const n = D.num[r] - 1; pots[n].style.setProperty('--n', ++fait[n] / total[n]); demande();
    }
    const pinceau = (x, y, ray) => { for (let k = 0; k < 17; k++) { const q = k ? k > 8 ? ray / 2 : ray : 0, X = Math.round(x + Math.cos(k * .785) * q), Y = Math.round(y + Math.sin(k * .785) * q); if (X >= 0 && Y >= 0 && X < w && Y < h) peint(ids[Y * w + X], X, Y); } };
    const suit = e => { for (const v of e.getCoalescedEvents?.() ?? [e]) { const b = cv.getBoundingClientRect(); pinceau((v.clientX - b.left) / b.width * w, (v.clientY - b.top) / b.height * h, e.pointerType === 'mouse' ? 9 : 40); } };
    cv.addEventListener('pointermove', suit); cv.addEventListener('pointerdown', suit);
    $('[data-tout]').onclick = () => D.pts.forEach(([x, y], i) => peint(i + 1, x, y, calme ? 0 : (h - y) * 1.7));
    $('[data-efface]').onclick = () => { etat.fill(0); cours.clear(); coul.data.fill(0); fait.fill(0); pots.forEach(p => p.style.setProperty('--n', 0)); demande(); };
    document.fonts.ready.then(demande); demande();
    // quelques coups de pinceau pour donner envie
    if (!calme) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); D.pts.forEach(([x, y], i) => { if (innerWidth < 760 ? y < 330 : y < 130 && x > 330) peint(i + 1, x, y, 300 + y * 5); }); } }, { threshold: .45 }).observe(cv);
  };
  src.src = D.ids;
}

/* ---------- Les photos qui éclosent ---------- */
{
  const l = $$('.eclot'); let raf = 0;
  const forme = (el, k) => {
    const n = +el.dataset.petales, a = .27 * k, R = 26 + 24 * k, tour = (1 - k) * -1.1; let p = '';
    for (let i = 0; i < 180; i++) {
      const t = i / 180 * Math.PI * 2, r = R * (1 - a * (1 - Math.pow(Math.abs(Math.cos(t * n / 2)), .62)));
      p += `${i ? ',' : ''}${(50 + r * Math.sin(t + tour)).toFixed(2)}% ${(50 - r * Math.cos(t + tour)).toFixed(2)}%`;
    }
    el.style.clipPath = `polygon(${p})`;
  };
  const maj = () => { raf = 0; for (const el of l) { const b = el.getBoundingClientRect(); if (b.top > innerHeight + 80 || b.bottom < -80) continue; const k = borne((innerHeight - b.top - b.height * .1) / (innerHeight * .55), 0, 1); forme(el, 1 - (1 - k) ** 2); } };
  if (calme) l.forEach(el => forme(el, 1));
  else { l.forEach(el => forme(el, 0)); maj(); for (const t of ['scroll', 'resize']) addEventListener(t, () => raf ||= requestAnimationFrame(maj), { passive: true }); }
}

/* ---------- Où l'on est, dans la barre ---------- */
{
  const li = $$('.barre nav a'), o = new IntersectionObserver(l => l.forEach(e => { const a = li.find(x => x.hash === '#' + e.target.id); e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }), { rootMargin: '-50% 0px -49% 0px' });
  li.forEach(a => o.observe($(a.hash)));
}

/* ---------- Les fleurs qui poussent ---------- */
{
  const l = $$('.pousse'), maj = () => l.forEach(x => { const b = x.getBoundingClientRect(); if (b.top + b.height * .45 < innerHeight && b.bottom > 0) x.classList.add('vu'); });
  addEventListener('scroll', maj, { passive: true }); addEventListener('load', maj); maj();
}
})();
