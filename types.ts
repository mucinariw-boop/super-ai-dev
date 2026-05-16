
// types.ts

export enum PhotoStyle {
  Minimalis = 'Minimalis',
  Lifestyle = 'Lifestyle',
  Elegan = 'Elegan',
  Dinamis = 'Dinamis',
  Closeup = 'Closeup',
  NaturalOrganik = 'Natural & Organik',
  // New Styles
  PopColor = 'Pop Color / High Saturation',
  PopGrafis = 'Pop Grafis (Grid/Checkers)',
  FlatlayGrafis = 'Flatlay Grafis (Hard Light)',
  PiknikRetro = 'Piknik Retro (Hard Light)',
  RetroVintage = 'Retro / Vintage Film Look',
  MiniatureWorld = 'Miniature World',
  WorldTour = 'World Tour Diorama',
  Y2KAesthetic = 'Y2K Aesthetic Room',
  PopKitchen = 'Pop Kitchen',
  MiniatureAds = 'Miniature Ads',
  SurrealAdventure = 'Surreal Adventure',
  PopArtMinimalism = 'Pop Art Minimalism',
  FantasyIsland = 'Fantasy Floating Island',
  GlassTerrarium = 'Glass Terrarium',
  LegoBrick = 'Lego Brick Land',
  Papercraft = 'Papercraft Pop-Up',
  IsometricRoom = 'Isometric 3D Room',
  // Utility Styles
  ReferenceBackground = 'Gaya Referensi Latar',
  ModeFashion = 'Mode Fashion',
  KonsepKustom = 'Konsep Kustom',
  Smart = 'Smart',
}

export enum DoodleStyle {
  None = 'Tanpa Doodle',
  Interactive = 'Interactive',
  ShapeNLine = 'Shape n Line',
  Character = 'Character',
  Outline = 'Outline',
  KoreanArt = 'Korean Art (Kawaii)',
  LineArtPeople = 'Line Art People',
  StickerPack = 'Sticker Pack',
  ComicBook = 'Comic Book',
  NeonGlow = 'Neon Glow',
  BotanicalLine = 'Botanical Line',
  GraffitiTag = 'Graffiti Tag',
  BlueprintTech = 'Blueprint Tech',
  CosmicSparkle = 'Cosmic Sparkle',
  ChalkTexture = 'Chalk Texture',
}

export interface UploadedImage {
  base64: string;
  mimeType: string;
  name: string;
}

export interface ResultData {
  imageUrl: string;
  prompt: string;
  style: PhotoStyle;
  videoPrompt?: string;
  promoScript?: string;
}

export interface HistorySession {
  id: string;
  timestamp: number;
  originalImage: UploadedImage; // This will be a thumbnail
  results: ResultData[]; // These will be thumbnails
  productDescription: string;
  selectedStyle: PhotoStyle;
}

export interface CreativeDirection {
    targetAudience: string;
    vibe: string;
    lighting: string;
    contentType: string;
    duration?: number;
    aspectRatio?: string;
    outfit?: string;
    scriptFramework?: string;
    soundtrackMood?: string;
}

export interface Scene {
    scene_number: number;
    scene_type: 'product_shot' | 'model_shot' | string;
    visual_description: string;
    voiceover_script: string;
}

export interface Storyboard {
    fullScript: string;
    scenes: Scene[];
}

export interface AdGenResult {
    mainStoryboard: Storyboard;
}

export interface FlowProductionPackage {
    scenes: {
        scene_number: number;
        prompt: string;
        start_image_path?: string;
    }[];
}

// FIX: Moved PosterConfig here to be globally accessible
export interface PosterConfig {
  product_name: string;
  theme: string;
  color_palette: string;
  font_style: string;
  headline: string;
  body_text: string;
  cta: string;
  no_text?: boolean;
}

// FIX: Moved CreativeConcept here to be globally accessible
export interface CreativeConcept {
  conceptName: string;
  conceptDescription: string;
  theme: string;
  colorPalette: string;
  fontStyle: string;
  headline: string;
  bodyText: string;
  cta: string;
}

// FIX: Moved Actor interface here to be globally accessible
export interface Actor {
    id: string;
    name: string;
    voice: string;
}


// New interface for AI Copywriter Pro
export interface CopyResult {
  copyVariations: string[];
  hashtags: string[];
}

// New interface for Stylo App AI Recommendations
export interface AiRecommendations {
    poses: string[];
    outfit: string;
    background: string;
    mood: string;
    lighting: string;
}

// New interface for contextual analysis result
export interface ProductContext {
  productName?: string;
  useCase?: string;
  relevantSurfaces?: string[]; // For Minimalis & NaturalOrganik
  relevantSettings?: string[]; // For Lifestyle
  relevantActions?: string[];  // For Dinamis
}

// --- NEW TYPES FOR FASHION MODE ---
export const SMART_MIX_MODE = 'Mode Campuran Cerdas ✨';

export interface FashionOptions {
  modelStyles: string[];
  backgrounds: string[];
  shotTypes: string[];
}


// New interfaces for LP Generator Pro
export type LpGoal = 'Penjualan Langsung (Hard Sell)' | 'Mengumpulkan Prospek/Leads (Email/No. HP)' | 'Pendaftaran Webinar/Acara';
export type LpFramework = 'AIDA' | 'PAS' | 'AI-Recommended';

export interface LpSection {
    id: string; // e.g., 'hero', 'problem'
    title: string;
    content: string;
    pro_tip: string;
}

export interface LpScript {
    [key: string]: LpSection;
}

export interface LpResult {
    framework: LpFramework;
    script: LpScript;
}

// --- NEW TYPES FOR MARKETO CHAT APP ---
export interface ChatMessage {
    role: 'user' | 'model';
    parts: { text: string }[];
}

export interface ChatSession {
    id: string;
    title: string;
    history: ChatMessage[];
    createdAt: number;
}


interface StyleDefinition {
  name: string;
  description: string;
  imageUrl: string;
  prompt?: string; // For simple styles like 'Smart'
  promptTemplate?: {
    template: string;
    modifiers: {
      [key: string]: string[];
    };
  };
}


export const STYLE_DEFINITIONS: Record<PhotoStyle, StyleDefinition> = {
  [PhotoStyle.Minimalis]: {
    name: 'Minimalis',
    description: 'Bersih, modern, dan fokus 100% pada produk.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Minimalist.png',
    promptTemplate: {
      template: 'Recreate the product in a minimalist aesthetic. This is a commercial product photograph [COMPOSITION] on [SURFACE]. The scene must be exceptionally clean. Use [LIGHTING]. Shadows must be very soft. The final image must be photorealistic and highly detailed.',
      modifiers: {
        COMPOSITION: ['in a centered composition', 'following the rule of thirds', 'in a top-down flat lay style', 'placed in the lower third of the frame'],
        SURFACE: ['a seamless white solid color background', 'a light grey solid color background', 'a white marble surface', 'a smooth concrete pedestal'],
        LIGHTING: ['with bright, even studio lighting from a large softbox', 'with a single, soft light source from the side creating gentle shadows', 'with bright, natural morning light from a window', 'with clean, indirect ambient light'],
      },
    },
  },
  [PhotoStyle.Lifestyle]: {
    name: 'Lifestyle',
    description: 'Hangat, nyata, dan relevan dengan kehidupan sehari-hari.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Lifestyle.png',
    promptTemplate: {
      template: 'Recreate the product in a lifestyle product photograph. Place the product in a [SETTING]. Use [LIGHTING] and include relevant, subtle props. The mood should be warm and authentic. The final image must be photorealistic, [CAMERA_STYLE].',
      modifiers: {
        SETTING: ['a modern minimalist bathroom setting', 'a cozy wooden cafe table', 'a stylish home office desk', 'a sun-drenched kitchen counter with fresh ingredients'],
        LIGHTING: ['from natural morning sun coming through a window', 'from warm afternoon light, creating long shadows', 'from soft, diffused indoor lighting for a cozy feel', 'from golden hour sunlight for an aspirational mood'],
        CAMERA_STYLE: ['as if shot on a DSLR with a 50mm f/1.8 lens creating a shallow depth of field', 'as if shot with a slightly wider 35mm lens showing more of the environment', 'with a cinematic feel and slightly muted, artistic colors', 'with a clean, bright, and airy photography style'],
      },
    },
  },
  [PhotoStyle.Elegan]: {
    name: 'Elegan',
    description: 'Mewah, premium, dan high-end.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Elegant.png',
    promptTemplate: {
        template: 'Recreate the product with an elegant, luxury aesthetic. This is a luxury product photograph. Place the product on a [SURFACE] with [LIGHTING] creating a [MOOD] mood. The composition should be artistic. The final image must be photorealistic and high-end.',
        modifiers: {
            SURFACE: ['dark, textured black slate surface', 'draped dark silk fabric', 'a reflective black glass surface with faint reflections', 'a pedestal made of dark, rich wood'],
            LIGHTING: ['dramatic side lighting from a single key light to emphasize texture', 'low-key lighting with high contrast and deep, strong shadows', 'a soft spotlight focused only on the product against a dark background'],
            MOOD: ['luxurious and premium', 'mysterious and sophisticated', 'bold and dramatic', 'classic and timeless'],
        },
    },
  },
  [PhotoStyle.Dinamis]: {
    name: 'Dinamis',
    description: 'Penuh energi, gerakan, dan cocok untuk media sosial.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Dynamic.png',
    promptTemplate: {
        template: `Recreate the product in a dynamic and energetic commercial photograph. The scene should feature [ACTION]. Use [LIGHTING] and a [COMPOSITION]. The final image must be photorealistic, modern, and eye-catching.`,
        modifiers: {
            ACTION: ['a splash of clear water frozen in time', 'a cloud of fine, colored powder exploding', 'a trail of elegant smoke swirling', 'levitating slightly off the ground'],
            LIGHTING: ['bold, vibrant, high-contrast lighting', 'dramatic studio strobes', 'colorful gel lighting (e.g., blue and pink)', 'strong, hard light'],
            COMPOSITION: ['an exciting off-center composition', 'a dynamic low-angle shot', 'a dutch-angle (tilted) composition', 'a composition using leading lines'],
        },
    },
  },
  [PhotoStyle.Closeup]: {
    name: 'Closeup',
    description: 'Detail tajam, fokus pada fitur terbaik produk.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Closeup.png',
    promptTemplate: {
        template: `Recreate the product as a detailed closeup or macro commercial photograph from a [CAMERA_ANGLE], focusing on [DETAIL]. Use [LIGHTING] to emphasize texture and form. The composition must be tightly framed on the product detail, with a shallow depth of field. The final image must be professional, photorealistic and highly detailed.`,
        modifiers: {
            CAMERA_ANGLE: ['unique and interesting extreme low-angle', 'clean top-down flat lay angle', 'classic 45-degree angle', 'extreme macro shot angle'],
            DETAIL: ['a key feature or button', 'its unique surface texture', "the product's logo", 'the stitching or material'],
            LIGHTING: ['bright, clean, even studio lighting', 'single, focused light source', 'soft, diffused natural light', 'ring light'],
        },
    },
  },
  [PhotoStyle.NaturalOrganik]: {
    name: 'Natural & Organik',
    description: 'Membumi, otentik, dan menenangkan.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Natural.png',
    promptTemplate: {
      template: 'Recreate the product in an authentic, natural, and organic photoshoot. The product is arranged [COMPOSITION] on [PERMUKAAN_ALAMI]. The scene is bathed in [CAHAYA_LEMBUT] and includes [PROPERTI_PENDUKUNG]. The overall mood is [MOOD]. The final image must be photorealistic.',
      modifiers: {
        COMPOSITION: ['in a minimalist flat lay composition', 'centered with ample negative space', 'in a beautifully messy arrangement'],
        PERMUKAAN_ALAMI: ['a slab of unpolished teak wood', 'a dark grey slate stone slab', 'a bed of soft green moss', 'a slightly wrinkled beige linen cloth'],
        CAHAYA_LEMBUT: ['soft morning sunlight', 'dappled sunlight filtering through leaves', 'the golden light of golden hour', 'soft, even light of an overcast day'],
        PROPERTI_PENDUKUNG: ['fresh water droplets', 'a sprig of dried lavender', 'raw ingredients like coffee beans', 'soft shadow of a palm leaf'],
        MOOD: ['calm and serene', 'fresh and invigorating', 'warm and earthy', 'pure and clean'],
      },
    },
  },
  // --- NEW STYLES FROM REQUEST ---
  [PhotoStyle.PopColor]: {
    name: 'Pop Color',
    description: 'Saturasi tinggi, warna cerah, dan pencahayaan studio yang tajam.',
    imageUrl: '', 
    prompt: 'Create a "Pop Color" commercial photograph. Place the product on a solid, vibrantly colored background (like bright yellow, electric blue, or hot pink). Use hard, high-contrast studio lighting to create distinct shadows. Increase saturation. The overall look should be bold, energetic, and visually striking, characteristic of modern pop photography.',
  },
  [PhotoStyle.PopGrafis]: {
    name: 'Pop Grafis',
    description: 'Latar belakang geometris, pola grid, atau papan catur ala Memphis.',
    imageUrl: '',
    prompt: 'Create a "Pop Graphic" style product photo. The product should be placed on a background featuring bold geometric patterns, specifically a black and white checkerboard grid or Memphis-style shapes. Use hard flash lighting to create sharp shadows. The aesthetic is retro-modern, playful, and graphic design-oriented.',
  },
  [PhotoStyle.FlatlayGrafis]: {
    name: 'Flatlay Grafis',
    description: 'Foto dari atas dengan penataan geometris dan bayangan keras.',
    imageUrl: '',
    prompt: 'Create a "Graphic Flatlay" photograph. Shoot directly from above (top-down). Arrange the product and a few simple, geometric props in a structured, grid-like composition on a solid color surface. Use harsh, direct lighting to cast distinct, hard shadows. The look should be organized, clean, and graphically strong.',
  },
  [PhotoStyle.PiknikRetro]: {
    name: 'Piknik Retro',
    description: 'Suasana piknik klasik, kain kotak-kotak, dan cahaya matahari terik.',
    imageUrl: '',
    prompt: 'Create a "Retro Picnic" style photograph. Place the product on a classic red and white gingham (checkered) picnic cloth. The setting is outdoors on grass. Use hard, direct sunlight to mimic a bright summer day (hard light). The color grading should feel slightly vintage, reminiscent of the 90s.',
  },
  [PhotoStyle.RetroVintage]: {
    name: 'Retro Film Look',
    description: 'Estetika kamera film analog, grain, dan warna pudar.',
    imageUrl: '',
    prompt: 'Create a "Retro/Vintage Film Look" photograph. The image should have the aesthetic of analog film photography (like Kodak Portra or Fujifilm). Include simulated film grain, slightly muted or shifted colors, and perhaps a subtle light leak. Use direct flash lighting. The vibe is nostalgic and candid.',
  },
  [PhotoStyle.MiniatureWorld]: {
    name: 'Miniature World',
    description: 'Efek tilt-shift, membuat produk terlihat seperti di dunia mini.',
    imageUrl: '',
    prompt: 'Create a "Miniature World" photograph using a tilt-shift effect. Place the product in a detailed, scaled-down environment (like a tiny model city or landscape) so the product appears gigantic. Use a very shallow depth of field (blurring top and bottom) to enhance the illusion of a macro miniature scene.',
  },
  [PhotoStyle.WorldTour]: {
    name: 'World Tour Diorama',
    description: 'Produk berkeliling dunia dengan latar ikonik.',
    imageUrl: '',
    prompt: 'Create a "World Tour Diorama" photograph. Place the product in a stylized diorama setting featuring a famous world landmark (like the Eiffel Tower, the Colosseum, or Mount Fuji) in the background. The style should be playful and travel-themed, like a postcard scene brought to life.',
  },
  [PhotoStyle.Y2KAesthetic]: {
    name: 'Y2K Aesthetic',
    description: 'Futuristik tahun 2000-an, warna metalik, ungu, dan holografik.',
    imageUrl: '',
    prompt: 'Create a "Y2K Aesthetic" room photograph. Place the product in a room filled with early 2000s futurism: inflatable furniture, bead curtains, transparent electronics, and holographic textures. Use a color palette of metallic silver, hot pink, and cyber purple. The lighting should be cool and slightly neon.',
  },
  [PhotoStyle.PopKitchen]: {
    name: 'Pop Kitchen',
    description: 'Dapur retro warna pastel yang ceria dan bersih.',
    imageUrl: '',
    prompt: 'Create a "Pop Kitchen" style photograph. Place the product on a kitchen counter in a bright, retro-inspired kitchen. Use a pastel color palette (mint green, baby pink, butter yellow). The surfaces should be glossy and clean. The lighting is bright and cheerful.',
  },
  [PhotoStyle.MiniatureAds]: {
    name: 'Miniature Ads',
    description: 'Produk sebagai billboard raksasa di kota mini.',
    imageUrl: '',
    prompt: 'Create a "Miniature Ads" photograph. The product serves as a billboard or a giant structure within a bustling miniature city street scene. Tiny figurines of people are interacting with or looking up at the product. The lighting is realistic city daylight.',
  },
  [PhotoStyle.SurrealAdventure]: {
    name: 'Surreal Adventure',
    description: 'Dunia mimpi surealis, elemen melayang, dan imajinatif.',
    imageUrl: '',
    prompt: 'Create a "Surreal Adventure" photograph. Place the product in a dreamlike landscape where laws of physics might not apply. Elements might be floating, clouds might be on the ground, or the scale might be distorted. The style is artistic, Salvador Dali-inspired but polished for commercial appeal.',
  },
  [PhotoStyle.PopArtMinimalism]: {
    name: 'Pop Art Minimalism',
    description: 'Gaya Andy Warhol, garis tebal, dan warna kontras.',
    imageUrl: '',
    prompt: 'Create a "Pop Art Minimalism" photograph. The image should look like a modern 3D interpretation of 1960s Pop Art. Use bold, solid colors, strong outlines around the product, and high contrast. Keep the composition very simple and iconic.',
  },
  [PhotoStyle.FantasyIsland]: {
    name: 'Fantasy Island',
    description: 'Pulau melayang di langit dengan nuansa magis.',
    imageUrl: '',
    prompt: 'Create a "Fantasy Floating Island" photograph. The product sits on a chunk of earth or rock floating in a beautiful sky. There are waterfalls cascading off the edge and magical flora growing around the product. The lighting is ethereal and golden.',
  },
  [PhotoStyle.GlassTerrarium]: {
    name: 'Glass Terrarium',
    description: 'Produk di dalam bola kaca dengan ekosistem tanaman.',
    imageUrl: '',
    prompt: 'Create a "Glass Terrarium" photograph. The product is encased inside a beautiful geometric glass terrarium. Inside, it is surrounded by lush succulents, moss, and small stones. The glass reflects soft studio lighting.',
  },
  [PhotoStyle.LegoBrick]: {
    name: 'Lego Brick Land',
    description: 'Dunia yang terbuat dari balok plastik warna-warni.',
    imageUrl: '',
    prompt: 'Create a "Lego Brick Land" photograph. The entire environment surrounding the product is built from colorful plastic interlocking bricks (like Lego). The ground, walls, and props are all made of bricks. The product sits naturally in this playful, constructed world.',
  },
  [PhotoStyle.Papercraft]: {
    name: 'Papercraft Pop-Up',
    description: 'Dunia seni kertas potong berlapis-lapis.',
    imageUrl: '',
    prompt: 'Create a "Papercraft Pop-Up" photograph. The scene looks like it is made entirely of layered, cut-out colored paper. The product is placed in the center of this paper diorama. Use shadows to emphasize the depth of the paper layers. The style is crafty and handmade.',
  },
  [PhotoStyle.IsometricRoom]: {
    name: 'Isometric 3D Room',
    description: 'Sudut pandang isometrik di ruangan 3D yang rapi.',
    imageUrl: '',
    prompt: 'Create an "Isometric 3D Room" photograph. Display the product in the center of a perfectly square, cut-away 3D room viewed from an isometric 45-degree angle. The room is decorated in a style matching the product. The rendering is clean, smooth, and looks like high-end 3D software output.',
  },
  // --- END NEW STYLES ---
    [PhotoStyle.ReferenceBackground]: {
    name: 'Referensi Latar',
    description: 'Gunakan gambar lain sebagai referensi latar belakang & gaya.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Reference.png',
  },
  [PhotoStyle.ModeFashion]: {
    name: 'Mode Fashion',
    description: 'Ciptakan foto komersial dengan model AI.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Fashion.png',
  },
  [PhotoStyle.KonsepKustom]: {
    name: 'Konsep Kustom',
    description: 'Jelaskan idemu, biarkan AI menjadi sutradara kreatifmu.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Custom.png',
  },
  [PhotoStyle.Smart]: {
    name: 'Smart',
    description: 'AI akan membuatkan prompt kreatif untuk Anda edit.',
    imageUrl: 'https://storage.googleapis.com/aistudio-marketplace-public-assets/presets/photographer/Smart.png',
    prompt: '', // This style remains manual, so no template.
  },
};
