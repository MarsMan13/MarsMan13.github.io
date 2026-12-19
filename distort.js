// Two moving prints. Positions are screen-normalized, with the paper's origin at top left.
window.afterimage ||= {};
window.afterimage.glitch = `
  float cut(float x, float width) {
    return 1. - smoothstep(width * .55, width, abs(x));
  }
  float dust(vec2 p) {
    vec2 i = floor(p);
    vec2 f = smoothstep(vec2(0.), vec2(1.), fract(p));
    return mix(mix(hash(i), hash(i + vec2(1.,0.)), f.x),
               mix(hash(i + vec2(0.,1.)), hash(i + 1.), f.x), f.y);
  }
  float word(vec2 p) {
    vec2 top = (p - vec2(.065,.049)) / vec2(.9,.393);
    vec2 bottom = (p - vec2(.062,.541)) / vec2(.899,.408);
    top.x += top.y * .029;
    bottom.x -= bottom.y * .031;
    return max(typeAt(0, top), typeAt(1, bottom));
  }
  vec3 scene(vec2 uv) {
    vec3 white = vec3(.963,.947,.912);
    vec3 black = vec3(.009,.009,.014);
    vec3 red = vec3(1.,.032,.015);
    vec3 cyan = vec3(.03,.9,.98);
    float portrait = 1. - smoothstep(.61, 1.2, aspect);
    vec2 drag = (mouse - .5) * energy;
    vec2 d = (uv - mouse) * vec2(aspect,1.);
    float touch = exp(-10. * dot(d,d)) * (energy + 1.7 * pressure);

    // Reel transport, a travelling tear and a sheared block of type.
    vec2 paper = uv - .5;
    paper.y += paper.x * (.074 + .026 * sin(.75 * t) + drag.y * .23);
    paper.y -= travel * .16;
    float line = floor(paper.y * 175.);
    float tooth = hash(vec2(line, 7.));
    float sweep = cut(fract(paper.y - .117 * t) - .50, .125);
    float ripped = dust(vec2(paper.y * 24., .83 * t)) - .5;
    float displacement = (tooth - .5) * (.006 + .095 * sweep + .056 * touch);
    displacement += ripped * (.035 + .18 * touch + .17 * pressure);
    float splice = step(.78, hash(vec2(floor(paper.y * 14.), 3.)));
    paper.x += displacement + splice * (.032 * sin(1.4 * t) + .12 * drag.x);
    paper.x -= d.x * .23 * touch;
    paper.y += .013 * sin(paper.x * 5. - .91 * t) - d.y * .11 * touch;
    vec2 pos = paper + .5;
    vec2 offset = vec2(.006 + .019 * sweep + .032 * touch, -.002);
    float letter = word(pos);
    float fringe = word(pos + offset);
    float bleed = word(pos - offset * 1.5);
    float echo = word(pos + vec2(.13 + drag.x * .25, -.026));
    float screen = step(.52, fract(pos.y * 210.));
    vec3 ink = paper.y < 0. ? white : red;
    vec3 ground = black + echo * screen * vec3(.19,.16,.17);
    ground += fringe * cyan * .88 + bleed * red * .87;
    ground = mix(ground, ink, letter);

    // The cut through the middle of the poster contains a second, recursively
    // exposed negative. Each exposure uses the same photographic pupil as its origin.
    vec2 center = vec2(.476,.486) + .21 * drag + .024 * vec2(sin(.9*t), cos(.72*t));
    vec2 eye = (uv - center) * vec2(mix(1.65,.683,portrait),1. + portrait * .225);
    eye.y -= eye.x * (.11 + .18 * drag.x);
    eye.x += displacement * .51;
    eye *= 1. - .41 * pressure;
    float raw = dust(vec2(eye.x * 35., 12.)) * .037 + hash(floor(uv * 320.)) * .008;
    float border = abs(eye.y + .043 * sin(6. * eye.x - .64 * t))
                   + .375 * abs(eye.x) + raw;
    float ripMask = 1. - smoothstep(.241, .25, border);
    float pupil = length(eye);
    vec2 gaze = eye - drag * .087 * cut(pupil, .31);
    float radius = length(gaze);
    float loop = fract(.22 * t);
    float depth = -log2(max(.0001, radius) * 8.) - loop;
    float zoom = 1. + .11 * sin(1.3 * t);
    vec2 film = gaze * zoom;
    float inner = 1. - smoothstep(.07,.136,radius);
    vec2 recursion = gaze * exp2(floor(depth) + loop);
    film = mix(film, .99 * rot(loop * TAU) * recursion, inner);
    vec2 source = vec2(.316,.502) + film * vec2(.572,1.015);
    vec3 negative = texture(photo, source).rgb;
    float luminance = dot(negative, vec3(.42,.44,.14));
    vec2 printPos = rot(.36) * uv * vec2(aspect,1.) * 164.;
    float dotScreen = length(fract(printPos) - .5);
    float printTone = smoothstep(.065,.55,luminance);
    float halftone = smoothstep(dotScreen - .09, dotScreen + .09, .73 * printTone);
    vec3 photograph = mix(black, white, mix(printTone, halftone, .53));
    photograph += vec3(.93,.012,.0) * max(0., negative.r - negative.g);
    photograph += cyan * max(0., negative.b - negative.r) * .83;
    photograph = mix(photograph, red * (printTone + .25), letter * .45);
    photograph += letter * cyan * screen * .13;
    vec3 color = mix(ground, photograph, ripMask);

    // Registration marks, punched-out iris, torn duplicate strips and a wire orbit.
    float retina = 1. - smoothstep(.087,.105,radius);
    color = mix(color, red * (.41 + .79 * negative.r), retina * .59);
    float ring = fract(-log2(max(radius,.001)) - t * .28);
    color = mix(color, white, cut(ring - .5,.038) * retina * .78);
    color *= smoothstep(.017,.019,radius);
    vec2 orbit = rot(-.22 + .14 * sin(.57 * t) + drag.y) * gaze;
    float orbitRadius = length(orbit / vec2(.63, .166 + .071 * sin(.8 * t) + .13 * pressure));
    float stroke = clamp(.76 * fwidth(orbitRadius), .009, .016);
    color = mix(color, cyan, cut(orbitRadius - 1., stroke) * .96);
    color = mix(color, red, cut(orbitRadius - 1.048, stroke * .75));
    vec2 flash = rot(.4 * sin(.6 * t)) * (gaze + vec2(.036,.03));
    float glitter = cut(flash.x * flash.y, .000105) * cut(length(flash),.068);
    color += glitter * white;

    vec2 tape = vec2(uv.x + .12 * drag.x, uv.y + .21 * (uv.x - .5) - .018 * sin(t));
    if (abs(tape.y - .704) < .027 && tape.x > .32) {
      float repeatX = fract((tape.x + .035 * t - .33) * mix(1.55,.89,portrait));
      color = mix(cyan, black, typeAt(6, vec2(repeatX * 1.07, (tape.y - .688) / .031)));
    }
    vec2 strip = vec2(uv.x - .052, uv.y - .318 + .051 * sin(.79 * t));
    if (strip.x > 0. && strip.x < .335 && abs(strip.y) < .026) {
      vec2 crop = vec2(.142,.499) + strip * vec2(.64,1.44);
      color = mix(red, black, smoothstep(.07,.52,texture(photo,crop).g));
      color = mix(color, white, typeAt(2,vec2((strip.x - .013)/.306, .5+strip.y/.033)));
    }
    float grain = hash(floor(uv * vec2(aspect,1.) * 914.) + floor(t * 7.));
    color += (grain - .5) * .154;
    return color;
  }
`;

window.afterimage.acid = `
  float stripe(float x, float width) {
    float aa = clamp(fwidth(x), .0005, .04);
    return 1. - smoothstep(width - aa, width + aa, abs(x));
  }
  vec3 scene(vec2 uv) {
    vec3 ink = vec3(.007,.008,.012);
    vec3 lime = vec3(.82,1.,.005);
    vec3 silver = vec3(.95,.991,.987);
    vec2 drag = (mouse - .5) * energy;
    vec2 center = vec2(.515,.487) + .24 * drag + .022 * vec2(sin(.82*t),cos(.71*t));
    // A perspective well, narrowed across its short axis on portrait screens.
    vec2 box = vec2(aspect,1.) / min(1.,aspect);
    vec2 q = (uv - center) * box;
    q /= mix(vec2(1.), box, .57);
    q = rot(.09 * sin(t * .86) + .4 * drag.x) * q;
    float dist = max(.0001,length(q));
    float a = atan(q.y,q.x);
    float vortex = sin(3. * a + .64 * t + dist * 5.);
    float pull = exp(-5. * length((uv - mouse) * box)) * energy;
    float radius = dist * (1. + (.086 + .055 * pressure) * vortex +
                   .075 * sin(a * 2. - .75 * t) + .33 * pull);
    // A tapering, twisted spiral of printing rollers. Mapping the type through
    // asin foreshortens each edge while preserving the broad face of the roller.
    float phase = .162 * t + travel * .69 + pressure * .68;
    float tunnel = log2(radius / .232) - phase;
    float turn = floor(tunnel);
    float loop = fract(tunnel);
    float side = mod(turn,2.);
    float edge = 2. * loop - 1.;
    float z = sqrt(max(0., 1. - edge * edge));
    float roll = .5 + asin(edge) / PI;
    float theta = a + (.32 + .09 * sin(a * 2. - .56 * t)) * log2(1. + radius * 4.);
    theta += .18 * sin(a - .8 * t) + .36 * drag.x + .92 * pressure + pull;
    float wind = (1. - 2. * side) * (.072 * t + .42 * travel);
    float x = fract(theta / PI + wind + turn * .215);
    float y = 1. - roll;
    vec2 font = vec2((x - .023) / .954, (y - .151) / .698);
    float lettering = typeAt(2,font);
    float bevel = typeAt(2,font + vec2(.004,.017));
    float printed = mix(lettering,1.-lettering,side);

    float light = .62 + .38 * cos(a * 2. + .7 * t + roll * 2.);
    float shine = pow(max(0., cos(roll * 11. - 4.45 + sin(theta*3. + t))), 11.);
    vec3 lacquer = lime * (.67 + .33 * light) * (.49 + .60 * z);
    vec3 color = mix(ink, lacquer, printed);
    color += abs(bevel - lettering) * silver * (.25 + .62 * light);
    color += silver * shine * (.075 + .12 * printed);
    color += lime * .083 * (1. - z);
    float squares = sin(theta * 36. + 2. * t) * (loop < .5 ? 1. : -1.);
    float aa = clamp(fwidth(squares),.01,.48);
    float check = smoothstep(-aa,aa,squares);
    float seam = abs(loop - .5);
    vec3 rim = mix(ink, silver, check);
    color = mix(color,rim,smoothstep(.433,.44,seam));
    color = mix(color,lime, stripe(seam - .423,.006));
    color *= .43 + .57 * smoothstep(.0,.36,z);

    // A polished miniature world seethes at the pupil of the well.
    float portal = radius / (.212 + .019 * sin(t) + .065 * pressure);
    vec2 face = rot(.15 * sin(.68 * t) - .19 * drag.x) * q;
    face *= .93 - .28 * pressure;
    face += .009 * sin(face.yx * 32. + t * vec2(1.1,1.6));
    vec2 photoPos = vec2(.709,.473) + face * vec2(.624,1.11);
    vec3 chrome = texture(photo,photoPos).rgb;
    float metal = smoothstep(.06,.88,dot(chrome,vec3(.24,.68,.08)));
    vec3 sun = mix(mix(ink,silver,metal),chrome,.47);
    float glint = stripe(fract(face.x * 1.4 + face.y * .91 - t * .24 + .09 * metal) - .5,.034);
    sun += silver * glint * .43;
    color = mix(color,sun,1.-smoothstep(.938,.959,portal));
    color = mix(color,ink,stripe(portal - .999,.056));
    color += lime * stripe(portal - .986,.016);
    color += lime * .22 * exp(-10. * abs(portal - 1.));
    return color;
  }
`;
