// Regista AI Cinematografico (Cinema Director Engine) per ULTRON Studio.
// Integra l'intero vocabolario cinematografico 3D fotorealistico (camera, inquadrature, lenti,
// luci, atmosfera, fisica, stili, color grading, dettagli, animazione 3D, biomi, texture,
// particellari, regia 3D e negative prompt) per trasformare qualsiasi idea dell'utente in uno
// storyboard shot-by-shot di livello Hollywood per Wan 2.2 14B.

export const CINEMA_LEXICON = {
  cameraMovements: [
    'dolly in', 'dolly out', 'dolly zoom', 'vertigo effect', 'tracking shot', 'following shot',
    'pan left', 'pan right', 'slow pan', 'whip pan', 'tilt up', 'tilt down', 'crane shot',
    'jib shot', 'boom up', 'boom down', 'pedestal up', 'pedestal down', 'orbital shot',
    '360-degree pan', 'arc shot', 'truck left', 'truck right', 'handheld camera', 'shaky cam',
    'steadicam', 'gimbal shot', 'drone shot', 'FPV drone', 'aerial view', 'flyover', 'fly-through',
    'push in', 'pull out', 'zoom in', 'zoom out', 'crash zoom', 'rack focus', 'focus pull',
    'static shot', 'locked-off camera', 'Dutch angle', 'roll shot', 'barrel roll', 'POV shot',
    'first-person view', 'third-person view', 'over-the-shoulder shot', 'low-angle tracking',
    'high-angle tracking', 'seamless transition', 'match cut', 'hyperlapse', 'timelapse',
    'virtual cinematography', 'impossible camera move', 'seamless one-take', 'orbit around character',
    'bullet time', 'frozen time camera pan', 'hyper-zoom',
  ],
  framingAndAngles: [
    'extreme close-up', 'close-up', 'medium close-up', 'medium shot', 'cowboy shot', 'full shot',
    'wide shot', 'extreme wide shot', 'establishing shot', 'master shot', "bird's-eye view",
    'top-down view', "worm's-eye view", 'low angle', 'high angle', 'eye-level', 'ground-level shot',
    'knee-level shot', 'hip-level shot', 'shoulder-level', 'symmetrical framing', 'rule of thirds',
    'centered composition', 'off-center', 'leading lines', 'framing within a frame',
    'foreground elements', 'deep space', 'silhouette shot', 'two-shot', 'crowd shot', 'macro shot',
    'underwater shot', 'split diopter', 'low-angle hero shot', 'dramatic reveal', 'silhouette reveal',
  ],
  lensesAndCameras: [
    '35mm film', '70mm IMAX', 'anamorphic lens', 'wide-angle lens', '14mm lens', '24mm lens',
    '35mm lens', '50mm lens', '85mm portrait lens', 'telephoto lens', '200mm lens', 'fisheye lens',
    'macro lens', 'vintage lens', 'Cooke lens', 'Panavision', 'ARRI Alexa', 'RED V-Raptor',
    'Sony Venice', 'GoPro', 'shallow depth of field', 'deep depth of field', 'bokeh',
    'creamy bokeh', 'lens flare', 'anamorphic flare', 'chromatic aberration', 'vignetting',
    'halation', 'film grain', 'Kodak Portra 400', 'CineStill 800T',
  ],
  lighting: [
    'cinematic lighting', 'natural lighting', 'studio lighting', 'golden hour', 'blue hour',
    'magic hour', 'harsh sunlight', 'overcast light', 'diffused light', 'soft light', 'hard light',
    'volumetric lighting', 'god rays', 'crepuscular rays', 'sunbeams', 'rim lighting',
    'backlighting', 'side lighting', 'top lighting', 'underlighting', 'chiaroscuro',
    'Rembrandt lighting', 'split lighting', 'moody lighting', 'low-key lighting', 'high-key lighting',
    'neon lighting', 'cyberpunk glow', 'bioluminescence', 'candlelight', 'firelight', 'moonlight',
    'starlight', 'streetlamp light', 'caustics', 'dappled light', 'bounce light',
    'ambient occlusion', 'global illumination', 'ray tracing', 'specular highlights', 'glossy reflections',
  ],
  atmosphereAndWeather: [
    'fog', 'dense fog', 'mist', 'haze', 'atmospheric perspective', 'rain', 'heavy rain', 'drizzle',
    'storm', 'thunderstorm', 'lightning', 'snow', 'blizzard', 'falling snow', 'wind', 'gale',
    'dust storm', 'sandstorm', 'floating dust particles', 'embers', 'sparks', 'ash', 'smoke',
    'billowing smoke', 'steam', 'vapor', 'dramatic clouds', 'sunset', 'sunrise', 'twilight',
    'pitch black night', 'starry night', 'aurora borealis', 'wet asphalt', 'puddles',
    'reflections on water', 'heat haze', 'raindrops on lens', 'water splashes', 'mist rising',
    'low-lying fog', 'volumetric light shafts', 'dust motes in sunlight', 'shockwave ring',
  ],
  motionAndPhysics: [
    'slow motion', 'super slow motion', '120fps', '60fps', '24fps', 'fluid motion', 'smooth movement',
    'dynamic action', 'fast-paced', 'high speed', 'graceful', 'floating', 'weightless', 'spinning',
    'rotating', 'shattering', 'exploding', 'splashing', 'rippling', 'flowing', 'billowing',
    'fluttering', 'swaying', 'wind blowing hair', 'wind blowing clothes', 'smoke rising',
    'water pouring', 'fire burning', 'sparks flying', 'debris flying', 'shockwave', 'motion blur',
    'motion capture', 'mocap', 'dynamic pose', 'expressive facial animation', 'micro-expressions',
    'blinking eyes', 'breathing motion', 'weight shift', 'secondary motion', 'cloth fluttering',
    'hair bouncing', 'fluid choreography',
  ],
  texturesAnd3DDetails: [
    'surface imperfections', 'fingerprints', 'smudges', 'dust buildup', 'edge wear', 'chipped paint',
    'water stains', 'rust streaks', 'cracks and crevices', 'scratches', 'dents', 'specular variation',
    'roughness map', 'metallic map', 'brushed steel', 'wet mud', 'dry cracked earth', 'fresh snow',
    'glistening ice', 'woven carbon', 'stitched leather', 'skin pores', 'fabric texture', 'weathered',
    'intricate patterns', 'complex geometry', 'micro-details', 'glass skyscraper', 'procedural landscape',
    'open world environment', 'futuristic skyline',
  ],
  colorGrading: [
    'teal and orange', 'vibrant colors', 'rich shadows', 'glowing highlights', 'high contrast',
    'HDR', 'bleach bypass', 'warm tones', 'cool tones', 'earthy tones', 'neon palette',
    'professional color grading', 'Hollywood quality', 'high production value',
  ],
  qualityTags: [
    'masterpiece', 'award-winning', 'ultra-detailed', 'intricate details', 'sharp focus', 'crisp',
    '4K', '8K', 'UHD', 'photorealism', 'photorealistic', 'hyper-realistic', 'ultra-realistic',
    'lifelike', 'realistic textures', 'blockbuster movie',
  ],
};

// Negative prompt completo fornito dall'utente + guardie specifiche anti-cartoon/Roblox per Wan 2.2.
export const BASE_NEGATIVE_PROMPT = [
  'blurry', 'out of focus', 'low quality', 'worst quality', 'lowres', 'pixelated',
  'jpeg artifacts', 'compression artifacts', 'flickering', 'jitter', 'morphing',
  'distorted', 'deformed', 'mutated', 'ugly', 'bad anatomy', 'extra limbs', 'missing limbs',
  'extra fingers', 'fused fingers', 'deformed hands', 'bad face', 'asymmetric eyes', 'cross-eyed',
  'static', 'frozen', 'no movement', 'slideshow', 'watermark', 'text', 'logo', 'signature',
  'username', 'border', 'frame', 'cropped', 'overexposed', 'underexposed', 'oversaturated',
  'plastic skin', 'artificial', 'amateur', 'shaky',
].join(', ');

const ANTI_STYLIZED_NEGATIVE = 'cartoon, anime, 2d drawing, illustration, painting, lego, roblox, minecraft, blocky, low poly, toy, miniature, flat background photo, cutout, static photo, CGI look';

const WAN_QUALITY_NEGATIVE_ZH = '色调艳丽，过曝，静态，细节模糊不清，字幕，水印，静止，整体发灰，最差质量，低质量，JPEG压缩残留，丑陋的，残缺的，多余的手指，画得不好的手部，画得不好的脸部，畸形的，毁容的，形态畸形的肢体，手指融合，静止不动的画面，杂乱的背景';

export const CINEMA_PRESETS = {
  cinema: {
    id: 'cinema',
    label: 'Film Realistico 3D (Hollywood)',
    allowStylized: false,
    cameraDeck: [
      'low-angle tracking shot, FPV drone following close to the action',
      'dynamic handheld close-up inside the scene, shallow depth of field, rack focus',
      'sweeping orbital arc shot, slow motion 120fps, dramatic reveal',
      'wide aerial crane shot revealing full 3D cityscape and dramatic sky',
      'over-the-shoulder steadicam tracking shot, push in with motion blur',
      'ground-level dolly in with foreground elements and deep 3D parallax',
    ],
    lens: 'shot on ARRI Alexa and RED V-Raptor, 35mm anamorphic lens, shallow depth of field, creamy bokeh, subtle anamorphic flare, natural film grain',
    lighting: 'cinematic lighting, volumetric god rays, rim lighting, global illumination, ray tracing, glossy reflections, ambient occlusion',
    grade: 'professional color grading, teal and orange, HDR, rich shadows, glowing highlights',
    quality: 'photorealistic, hyper-realistic, blockbuster movie, Hollywood quality, 8K UHD, lifelike realistic human characters with natural skin pores and micro-expressions, full 3D depth environment with real 3D skyscrapers terrain and volumetric sky, surface imperfections, micro-details, fluid motion',
  },
  ue5: {
    id: 'ue5',
    label: 'Unreal Engine 5 / Octane 3D',
    allowStylized: false,
    cameraDeck: [
      'virtual cinematography, smooth gimbal dolly in through deep 3D architecture',
      'impossible camera move flying through 3D environment, volumetric light shafts',
      'orbital shot around detailed 3D character, low-angle hero shot',
      'wide establishing crane shot across open world 3D landscape and volumetric clouds',
      'macro fly-through highlighting brushed metal and weathered surface imperfections',
      'dramatic push in with rack focus and bullet time slow motion',
    ],
    lens: 'Unreal Engine 5, Octane Render, Blender Cycles, 35mm anamorphic lens, ray tracing, shallow depth of field, subtle chromatic aberration',
    lighting: 'volumetric lighting, global illumination, ambient occlusion, ray-traced reflections, specular highlights, dramatic rim lighting',
    grade: 'HDR, high contrast, rich shadows, cinematic color grading, crisp sharp focus',
    quality: 'ultra-detailed 3D masterpiece, complex geometry, PBR roughness and metallic maps, surface imperfections, scratches, edge wear, realistic human anatomy and cloth simulation, secondary motion, 8K UHD, high production value',
  },
  fpv_action: {
    id: 'fpv_action',
    label: 'Azione FPV / Rally / Adrenalina',
    allowStylized: false,
    cameraDeck: [
      'high-speed FPV drone low-angle tracking shot hugging the ground, intense motion blur',
      'tight handheld cockpit POV shot showing realistic driver gripping wheel with micro-expressions',
      'ground-level whip pan and tracking shot as mud gravel and water spray onto the lens',
      'super slow motion 120fps arc shot mid-drift with flying sparks debris and billowing smoke',
      'aerial drone flyover tracking across winding 3D terrain mountains and dramatic storm sky',
      'crash zoom dolly in to intense close-up through raindrops on lens',
    ],
    lens: 'RED V-Raptor 24mm wide-angle anamorphic lens, raindrops and dust on lens, dynamic shutter motion blur, raw documentary cinema look',
    lighting: 'dramatic overcast storm light breaking with golden sunbeams, wet asphalt specular reflections, glowing headlights slicing through mist',
    grade: 'bleach bypass, gritty high contrast, teal and orange, HDR, Hollywood action blockbuster',
    quality: 'hyper-realistic live-action cinema, realistic drivers inside detailed vehicles, real mud splashes chipped paint dents scratches woven carbon fiber, billowing exhaust smoke, flying debris and water splashes, full 3D environment and dramatic volumetric sky, 8K UHD',
  },
  cyberpunk: {
    id: 'cyberpunk',
    label: 'Cyberpunk / Metropoli 3D Neon',
    allowStylized: false,
    cameraDeck: [
      'sweeping drone fly-through between towering 3D glass skyscrapers and holographic billboards',
      'low-angle steadicam tracking shot on rain-soaked neon asphalt with glossy reflections',
      'medium close-up rack focus on realistic character with rain glistening on jacket and skin pores',
      'vertical tilt up from glowing puddles to towering futuristic skyline piercing dense fog',
      'orbital arc shot through steam vents, floating embers and volumetric neon shafts',
      'high-speed POV pursuit weaving through neon alleyways and futuristic traffic',
    ],
    lens: 'Sony Venice, 35mm anamorphic Cooke lens, CineStill 800T, anamorphic blue lens flare, halation, creamy bokeh',
    lighting: 'neon lighting, cyberpunk glow, volumetric light shafts through heavy rain and fog, wet asphalt reflections, rim lighting, chiaroscuro',
    grade: 'neon palette, cyan magenta and amber, crushed blacks, HDR, neo-noir cinematic color grading',
    quality: 'photorealistic sci-fi blockbuster, towering 3D modular brutalist and glass skyscrapers, intricate futuristic vehicles, surface imperfections, rain streaks, mist rising, hyper-detailed realistic characters, 8K UHD',
  },
  dark_fantasy: {
    id: 'dark_fantasy',
    label: 'Epic Fantasy / Cinema Epico',
    allowStylized: false,
    cameraDeck: [
      'epic wide crane establishing shot across volcanic mountains castles and dramatic clouds',
      'low-angle hero shot pushing in on realistic armored warrior with embers and ash drifting',
      'sweeping 360-degree orbital shot during fluid sword choreography in slow motion',
      'dramatic silhouette reveal against volumetric god rays and rising mist',
      'close-up macro shot on weathered metal armor, skin pores, breathing mist in cold air',
      'soaring aerial flyover across ancient 3D ruins and stormy sky',
    ],
    lens: '70mm IMAX, Panavision anamorphic lens, shallow depth of field, rich atmospheric perspective, subtle film grain',
    lighting: 'chiaroscuro, firelight and moonlight rim lighting, volumetric god rays, crepuscular rays, dramatic moody shadows',
    grade: 'earthy warm amber and deep slate blue, high contrast, rich shadows, Hollywood epic grading',
    quality: 'photorealistic dark fantasy film, intricate weathered armor scratches rust moss, billowing capes with cloth physics, glowing embers and rising ash, colossal 3D world architecture and volumetric sky, 8K UHD',
  },
  pixar_3d: {
    id: 'pixar_3d',
    label: 'Animazione 3D Cinema (Pixar/AAA)',
    allowStylized: true,
    cameraDeck: [
      'smooth dolly in establishing shot across lush 3D world with depth and volumetric sky',
      'expressive medium close-up with blinking eyes, micro-expressions and soft rim lighting',
      'playful orbital tracking shot with fluid motion capture choreography and cloth fluttering',
      'wide crane shot revealing rich 3D buildings trees and golden hour sunbeams',
    ],
    lens: '50mm cinema lens, creamy bokeh, shallow depth of field, subsurface scattering, global illumination',
    lighting: 'warm golden hour volumetric lighting, soft bounce light, ambient occlusion, ray-traced glossy highlights',
    grade: 'vibrant rich colors, warm cinematic color grading, HDR',
    quality: 'high-budget 3D animated feature film, Pixar and Blender Cycles masterpiece, ultra-detailed fur fabric and surface micro-textures, expressive facial animation, full 3D environment, 8K UHD',
  },
};

export function pickPreset(presetId, userPrompt = '') {
  if (presetId && CINEMA_PRESETS[presetId]) return CINEMA_PRESETS[presetId];
  const t = String(userPrompt || '').toLowerCase();
  if (/\b(rally|corsa|gara|f1|drift|moto|inseguimento|race|racing|car|macchina|auto|fpv|stunt|esplosione)\b/i.test(t)) return CINEMA_PRESETS.fpv_action;
  if (/\b(cyberpunk|futuro|futurist|neon|metropoli|grattacieli|sci-fi|spazio|astronave|robot|cyborg)\b/i.test(t)) return CINEMA_PRESETS.cyberpunk;
  if (/\b(drago|castello|medioev|guerriero|spada|fantasy|vulcano|magia|tempio|re |regina)\b/i.test(t)) return CINEMA_PRESETS.dark_fantasy;
  if (/\b(pixar|disney|cartone|cartoon|anime|ghibli)\b/i.test(t)) return CINEMA_PRESETS.pixar_3d;
  if (/\b(unreal|octane|blender|3d render|cgi|architettura)\b/i.test(t)) return CINEMA_PRESETS.ue5;
  return CINEMA_PRESETS.cinema;
}

export function buildNegativePrompt(preset, extraNegative = '') {
  const parts = [BASE_NEGATIVE_PROMPT];
  if (!preset?.allowStylized) parts.push(ANTI_STYLIZED_NEGATIVE);
  parts.push(WAN_QUALITY_NEGATIVE_ZH);
  if (extraNegative && String(extraNegative).trim()) parts.push(String(extraNegative).trim());
  return parts.join(', ');
}

export function listPresets() {
  return Object.values(CINEMA_PRESETS).map(p => ({ id: p.id, label: p.label }));
}

// Arricchisce qualsiasi descrizione di scena (anche breve) con la grammatica cinematografica
// completa così che ogni singolo clip inviato a Wan 2.2 abbia qualità da film 3D realistico.
export function enhanceShotPrompt({
  shotPrompt,
  sceneIndex = 0,
  presetId = '',
  userPrompt = '',
  cameraOverride = '',
  lightingOverride = '',
  continuityBible = '',
}) {
  const preset = pickPreset(presetId, userPrompt);
  const cleanShot = String(shotPrompt || userPrompt || '').replace(/\s+/g, ' ').trim();
  const cam = (cameraOverride && cameraOverride !== 'auto')
    ? cameraOverride
    : preset.cameraDeck[sceneIndex % preset.cameraDeck.length];
  const light = (lightingOverride && lightingOverride !== 'auto')
    ? lightingOverride
    : preset.lighting;

  const chunks = [];
  if (cam && !cleanShot.toLowerCase().includes(cam.split(',')[0].toLowerCase())) {
    chunks.push(cam);
  }
  chunks.push(cleanShot);
  if (continuityBible) {
    chunks.push(continuityBible);
  }
  // Aggiunge sempre profondita 3D reale (edifici/paesaggio/cielo), lente, luci, color grading e qualita
  chunks.push('full 3D spatial depth environment with realistic sky clouds ground and surrounding architecture');
  chunks.push(preset.lens);
  chunks.push(light);
  chunks.push(preset.grade);
  chunks.push(preset.quality);

  // Evita prompt troppo lunghi per UMT5 mantenendo alta densita visiva (~900 char max).
  return chunks.filter(Boolean).join(', ').replace(/\s+/g, ' ').slice(0, 950);
}

// System prompt per Ollama: trasforma una semplice idea utente in uno storyboard cinematografico
// coerente di N scene, con continuita visiva (stessi personaggi, stessi veicoli, stesso mondo 3D).
export function buildDirectorSystemPrompt({ scenesCount, langName, preset, ratio, voiceover = true }) {
  const orient = ratio === '16:9' ? 'widescreen 16:9 cinema' : 'vertical 9:16 cinema short';
  const voiceRule = voiceover
    ? `Ogni scena puo avere una breve battuta/voce fuori campo (line) in ${langName} (max 12 parole, incisiva come un trailer cinematografico o un dialogo da film vero; puo anche essere "" nelle scene puramente d'azione).`
    : `Lascia "line": "" in tutte le scene (modalita solo film cinematografico senza voce narrante).`;

  return `Sei un regista di Hollywood e direttore della fotografia 3D fotorealistico (livello cinema IMAX / Unreal Engine 5 / ARRI Alexa).
Il tuo compito e trasformare l'idea dell'utente in una sequenza coerente di esattamente ${scenesCount} inquadrature cinematografiche (${orient}) per un generatore video AI fotorealistico (Wan 2.2 14B).

REGOLE FONDAMENTALI DI REALISMO E CONTINUITA:
1. MAI stile cartoon/Roblox/blocchi/foto piatta, a meno che l'utente non chieda esplicitamente cartoon o anime. Tutto deve sembrare un FILM VERO girato dal vivo o render 3D fotorealistico Hollywood.
2. AMBIENTE 3D COMPLETO: descrivi SEMPRE spazio profondo 3D (grattacieli 3D, strade, montagne, alberi, nuvole volumetriche, cielo realistico, riflessi su asfalto bagnato, foschia atmosferica), MAI uno sfondo fotografico fermo.
3. PERSONAGGI REALISTICI: descrivi persone vere con volti realistici, espressioni autentiche, mani sul volante, caschi, tute, abiti con pieghe e movimento naturale, fisica reale.
4. CONTINUITA VISIVA: definisci "continuity" in inglese (stesso veicolo/livrea/personaggi/abiti/ora del giorno/meteo) e mantienila coerente in tutte le ${scenesCount} scene.
5. OGNI SCENA DEVE AVERE AZIONE FISICA E MOVIMENTO CAMERA DIVERSO: scegli tra dolly in, tracking shot, FPV drone, orbital arc shot, handheld close-up, crane shot, low-angle tracking, POV cockpit, slow motion 120fps, rack focus, ecc.
6. "prompt" di ogni scena DEVE essere in INGLESE, ricchissimo (60-110 parole): descrivi esattamente chi c'e, cosa fa in movimento continuo, espressione/azione, ambiente 3D circostante, cielo e meteo, particellari (fango, scintille, pioggia, fumo, polvere, riflessi), movimento camera, inquadratura, lente (es. ARRI Alexa 35mm anamorphic / RED V-Raptor 24mm), illuminazione (volumetric lighting, god rays, rim light, reflections).
7. ${voiceRule}
8. "sfx" sceglie 1-3 suoni ambientali tra: rally_engine, rain, thunder, wind, city, crowd, explosion, fire, water, space, footsteps, tension.

Stile di riferimento scelto: ${preset.label}.

Rispondi SOLO con JSON valido senza testo fuori dal JSON:
{
  "title": "titolo cinematografico in ${langName}, max 65 caratteri",
  "description": "descrizione YouTube in ${langName}, 2 frasi + 3-5 hashtag",
  "style": "${preset.id}",
  "continuity": "consistent English visual bible: exact protagonist appearance, clothing/helmet, vehicle model & livery, environment architecture, sky and weather",
  "characters": [
    {"name": "Marco", "gender": "male", "kind": "human", "extra": "pilota esperto con tuta ignifuga e casco integrale"}
  ],
  "scenes": [
    {
      "prompt": "Detailed English cinematic video prompt (60-110 words) describing continuous physical motion, realistic human characters, full 3D environment and sky, camera movement, lens, lighting, weather, surface imperfections...",
      "camera": "low-angle FPV drone tracking shot",
      "lighting": "golden hour volumetric god rays and wet reflections",
      "speaker": "Marco",
      "line": "breve frase cinematografica o dialogo in ${langName}",
      "sfx": ["rally_engine", "rain"]
    }
  ]
}`;
}

export function detectSfxFromText(text = '') {
  const t = String(text || '').toLowerCase();
  const out = new Set();
  if (/(rally|race|car|engine|drift|auto|macchina|corsa|gara|moto|turbo|exhaust|f1)/.test(t)) out.add('rally_engine');
  if (/(rain|pioggia|storm|temporale|wet|puddle|bagnat|drizzle)/.test(t)) out.add('rain');
  if (/(thunder|lightning|tuono|fulmin|tempesta)/.test(t)) out.add('thunder');
  if (/(wind|vento|mountain|montagn|desert|snow|neve|drone|aerial|sky|cielo)/.test(t)) out.add('wind');
  if (/(city|skyscraper|grattaciel|metropoli|traffic|street|strada|cyberpunk|neon)/.test(t)) out.add('city');
  if (/(fire|flame|lava|volcan|fuoco|fiamme|embers|scintille|sparks|explos)/.test(t)) out.add('fire');
  if (/(space|galaxy|planet|spazio|astronav|nebula|orbit)/.test(t)) out.add('space');
  if (/(ocean|sea|water|mare|onde|underwater|waterfall)/.test(t)) out.add('water');
  if (!out.size) out.add('tension');
  return [...out];
}
