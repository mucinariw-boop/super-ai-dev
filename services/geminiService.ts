import { GoogleGenAI, GenerateContentResponse, Part } from "@google/genai";
import { CreativeDirection, PhotoStyle, UploadedImage, CreativeConcept, PosterConfig, Actor, LpFramework, LpSection, LpResult, AdGenResult } from "../types";

// --- API Key Management ---
class ApiKeyManager {
  private backupKeys: string[] = [];

  constructor() {
    this.loadKeys();
  }

  private loadKeys() {
    try {
      const stored = localStorage.getItem('backup_api_keys');
      if (stored) {
        this.backupKeys = JSON.parse(stored);
      }
    } catch (e) {
      console.error("Failed to load backup keys", e);
    }
  }

  updateBackupKeys(keys: string[]) {
    this.backupKeys = keys;
    localStorage.setItem('backup_api_keys', JSON.stringify(keys));
  }

  getApiKey(): string {
    // Priority: Env Var > Backup Keys
    if (process.env.API_KEY) return process.env.API_KEY;
    if (this.backupKeys.length > 0) return this.backupKeys[0]; 
    throw new Error("API Key not found. Please configure it in environment variables or settings.");
  }
}

export const apiKeyManager = new ApiKeyManager();

// --- Model Settings ---
export interface ModelSettings {
  image: string;
  text: string;
  video_fast: string;
  video_hq: string;
  tts: string;
}

class ModelManager {
  private settings: ModelSettings = {
    image: 'gemini-2.5-flash-image', // nano banana
    text: 'gemini-2.5-flash',
    video_fast: 'veo-3.1-fast-generate-preview', // Veo fast
    video_hq: 'veo-3.1-generate-preview', // Veo
    tts: 'gemini-2.5-flash-preview-tts',
  };

  constructor() {
    this.loadSettings();
  }

  private loadSettings() {
    try {
      const stored = localStorage.getItem('model_settings');
      if (stored) {
        this.settings = { ...this.settings, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.error("Failed to load model settings", e);
    }
  }

  updateSettings(newSettings: ModelSettings) {
    this.settings = newSettings;
    localStorage.setItem('model_settings', JSON.stringify(newSettings));
  }

  getSettings() {
    return this.settings;
  }

  getModel(type: keyof ModelSettings) {
    return this.settings[type];
  }
}

export const modelManager = new ModelManager();

// --- Helper Functions ---

const getAiClient = () => new GoogleGenAI({ apiKey: apiKeyManager.getApiKey() });

async function runGemini<T>(callback: (ai: GoogleGenAI) => Promise<T>): Promise<T> {
  const ai = getAiClient();
  try {
    return await callback(ai);
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error(`AI Service Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// --- Images ---

export const identifyProduct = async (image: UploadedImage): Promise<string> => {
  return runGemini(async (ai) => {
    const response = await ai.models.generateContent({
      model: modelManager.getModel('text'),
      contents: {
        parts: [
          { inlineData: { mimeType: image.mimeType, data: image.base64 } },
          { text: "Identify the main product in this image. Return ONLY the product name (e.g., 'Red Leather Handbag'). Be concise." }
        ]
      }
    });
    return response.text?.trim() || "Product";
  });
};

export const generateShortProductDescription = async (productName: string): Promise<string> => {
  return runGemini(async (ai) => {
    const response = await ai.models.generateContent({
        model: modelManager.getModel('text'),
        contents: `Write a short, engaging commercial description (max 2 sentences) for a product named "${productName}". Language: Bahasa Indonesia.`
    });
    return response.text?.trim() || "";
  });
};

export const getPromptRecommendations = async (image: UploadedImage, description: string, count: number): Promise<string[]> => {
    return runGemini(async (ai) => {
        const prompt = `Analyze this product image and description: "${description}".
        Suggest ${count} distinct, creative, and professional photography prompts to showcase this product for a marketing campaign.
        Each prompt should describe the setting, lighting, and mood.
        Return ONLY the prompts as a JSON array of strings.`;
        
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        
        try {
            return JSON.parse(response.text || '[]');
        } catch {
            return [];
        }
    });
};

export const analyzeProductContext = async (image: UploadedImage, style: PhotoStyle): Promise<any> => {
    return runGemini(async (ai) => {
        const prompt = `Analyze this product image. Based on the "${style}" photography style, suggest context details.
        Return a JSON object with keys: productName, useCase, relevantSurfaces (array), relevantSettings (array), relevantActions (array).`;
        
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        
        return JSON.parse(response.text || '{}');
    });
};

export const fleshOutConcept = async (image: UploadedImage, description: string, userConcept: string, count: number): Promise<string[]> => {
    return runGemini(async (ai) => {
        const prompt = `Act as a creative director. The product is "${description}". The user's concept is: "${userConcept}".
        Develop this concept into ${count} detailed, photorealistic image generation prompts.
        Return ONLY the prompts as a JSON array of strings.`;
        
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '[]');
    });
};

export const generateProductPhoto = async (image: UploadedImage, prompt: string, referenceImage?: UploadedImage | null): Promise<{ imageUrl: string }> => {
    return runGemini(async (ai) => {
        const parts: Part[] = [
            { inlineData: { mimeType: image.mimeType, data: image.base64 } },
            { text: prompt }
        ];
        
        if (referenceImage) {
             parts.splice(1, 0, { inlineData: { mimeType: referenceImage.mimeType, data: referenceImage.base64 } });
        }

        const response = await ai.models.generateContent({
            model: modelManager.getModel('image'),
            contents: { parts }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return { imageUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` };
            }
        }
        throw new Error("No image generated.");
    });
};

// --- Fashion ---

export const generateFashionOptions = async (image: UploadedImage, productName: string): Promise<any> => {
    return runGemini(async (ai) => {
        const prompt = `Analyze this fashion product ("${productName}"). Suggest creative options for a photoshoot.
        Return a JSON object with:
        - modelStyles: array of 5 string descriptions of suitable models.
        - backgrounds: array of 5 string descriptions of suitable backgrounds.
        - shotTypes: array of 5 string descriptions of shot compositions (e.g., full body, waist up).`;

        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '{}');
    });
};

export const generateStyloImage = async (prompt: string, modelImage: UploadedImage, productImage: UploadedImage | null, backgroundImage: UploadedImage | null): Promise<{ imageUrl: string }> => {
    return runGemini(async (ai) => {
        const parts: Part[] = [
            { inlineData: { mimeType: modelImage.mimeType, data: modelImage.base64 } }
        ];
        
        if (productImage) {
            parts.push({ inlineData: { mimeType: productImage.mimeType, data: productImage.base64 } });
        }
        if (backgroundImage) {
            parts.push({ inlineData: { mimeType: backgroundImage.mimeType, data: backgroundImage.base64 } });
        }
        
        parts.push({ text: prompt });

        const response = await ai.models.generateContent({
            model: modelManager.getModel('image'),
            contents: { parts }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return { imageUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` };
            }
        }
        throw new Error("No image generated.");
    });
};

export const generatePoseIdeas = async (image: UploadedImage, description: string, count: number): Promise<string[]> => {
    return runGemini(async (ai) => {
        const prompt = `Based on this model image and product description ("${description}"), suggest ${count} creative pose descriptions for a fashion shoot. Return a JSON array of strings.`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '[]');
    });
};

export const expandProductDescription = async (shortDesc: string): Promise<{ description: string }> => {
    return runGemini(async (ai) => {
        const prompt = `Expand this short product description into a detailed paragraph suitable for briefing a photographer: "${shortDesc}". Return JSON { "description": string }.`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '{}');
    });
};

export const getAiPhotoshootRecommendations = async (image: UploadedImage, description: string, size: string, count: number, backgrounds: string[], moods: string[], lighting: string[], hijab: boolean): Promise<any> => {
    return runGemini(async (ai) => {
        const prompt = `Act as a fashion director. Product: ${description}. Size: ${size}. Hijab required: ${hijab}.
        Available backgrounds: ${JSON.stringify(backgrounds)}.
        Available moods: ${JSON.stringify(moods)}.
        Available lighting: ${JSON.stringify(lighting)}.
        Recommend ${count} distinct photoshoot concepts.
        Return JSON object with:
        - poses: array of ${count} strings.
        - outfit: string (one best recommendation).
        - background: string (one best from available).
        - mood: string (one best from available).
        - lighting: string (one best from available).`;

        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '{}');
    });
};

export const estimateProductSize = async (image: UploadedImage): Promise<{ estimatedSize: string }> => {
    return runGemini(async (ai) => {
        const prompt = `Estimate the real-world size dimensions of the object in this image. Return JSON { "estimatedSize": string } (e.g. "15cm x 10cm").`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '{}');
    });
};

export const generatePromoPoses = async (image: UploadedImage, description: string, promoType: string, count: number): Promise<string[]> => {
    return runGemini(async (ai) => {
        const prompt = `Suggest ${count} pose descriptions for a "${promoType}" promotion featuring this product ("${description}"). Return JSON array of strings.`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '[]');
    });
};

// --- Video ---

export const generateVideo = async (prompt: string, aspectRatio: '16:9' | '9:16', image?: UploadedImage, withAudio: boolean = false, model: string = 'veo-3.1-fast-generate-preview'): Promise<any> => {
    return runGemini(async (ai) => {
        const params: any = {
            model: model,
            prompt: prompt,
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: aspectRatio,
            }
        };
        if (image) {
            params.image = {
                imageBytes: image.base64,
                mimeType: image.mimeType
            };
        }
        return await ai.models.generateVideos(params);
    });
};

export const checkVideoStatus = async (operation: any): Promise<any> => {
    return runGemini(async (ai) => {
        return await ai.operations.getVideosOperation({ operation: operation });
    });
};

export const generateVideoConceptIdea = async (image: UploadedImage): Promise<string> => {
    return runGemini(async (ai) => {
        const prompt = `Analyze this image and suggest a creative 5-second video concept to bring it to life. Describe the camera movement and action.`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            }
        });
        return response.text?.trim() || "";
    });
};

export const generateVideoPromptFromImage = async (base64: string, mimeType: string, guidance: string): Promise<string> => {
    return runGemini(async (ai) => {
        const prompt = `Write a precise video generation prompt for this image. Guidance: ${guidance}. Focus on visual description, movement, and atmosphere.`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: base64 } },
                    { text: prompt }
                ]
            }
        });
        return response.text?.trim() || "";
    });
};

export const generatePromotionalScript = async (image: UploadedImage, description: string): Promise<string> => {
    return runGemini(async (ai) => {
        const prompt = `Write a short, punchy 8-second promotional voiceover script for this product. Description: ${description}. Language: Bahasa Indonesia.`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            }
        });
        return response.text?.trim() || "";
    });
};

// --- Editing ---

export const removeBackground = async (base64: string, mimeType: string, mask?: string | null): Promise<{ imageUrl: string }> => {
    return runGemini(async (ai) => {
        const parts: Part[] = [
            { inlineData: { mimeType: mimeType, data: base64 } },
            { text: "Remove the background of the main subject. Return the image with a white or transparent background." }
        ];
        
        const response = await ai.models.generateContent({
            model: modelManager.getModel('image'),
            contents: { parts }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return { imageUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` };
            }
        }
        throw new Error("Failed to remove background.");
    });
};

export const addShadow = async (base64: string, mimeType: string): Promise<{ imageUrl: string }> => {
    return runGemini(async (ai) => {
        const parts: Part[] = [
            { inlineData: { mimeType: mimeType, data: base64 } },
            { text: "Add a realistic drop shadow to the subject on the current background." }
        ];
        const response = await ai.models.generateContent({
            model: modelManager.getModel('image'),
            contents: { parts }
        });
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return { imageUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` };
            }
        }
        throw new Error("Failed to add shadow.");
    });
};

export const replaceBackground = async (base64: string, mimeType: string, promptText: string): Promise<{ imageUrl: string }> => {
    return runGemini(async (ai) => {
        const parts: Part[] = [
            { inlineData: { mimeType: mimeType, data: base64 } },
            { text: `Change background to: ${promptText}` }
        ];
        const response = await ai.models.generateContent({
            model: modelManager.getModel('image'),
            contents: { parts }
        });
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return { imageUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` };
            }
        }
        throw new Error("Failed to replace background.");
    });
};

// --- Storyboard / Script ---

export const generateAdStoryboard = async (productImage: UploadedImage, direction: CreativeDirection, modelImages?: UploadedImage[] | null): Promise<AdGenResult> => {
    return runGemini(async (ai) => {
        const parts: Part[] = [
            { inlineData: { mimeType: productImage.mimeType, data: productImage.base64 } }
        ];
        if (modelImages) {
            modelImages.forEach(m => parts.push({ inlineData: { mimeType: m.mimeType, data: m.base64 } }));
        }
        
        const prompt = `Create a complete video ad storyboard for this product.
        Target Audience: ${direction.targetAudience}. Vibe: ${direction.vibe}. Lighting: ${direction.lighting}. Content Type: ${direction.contentType}. Duration: ${direction.duration}s.
        Return JSON object "mainStoryboard" with "fullScript" and "scenes" array (scene_number, scene_type, visual_description, voiceover_script).`;
        
        parts.push({ text: prompt });

        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: { parts },
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '{}');
    });
};

export const generateVoiceoverScript = async (image: UploadedImage, direction: CreativeDirection, idea: string, modelImages?: UploadedImage[] | null): Promise<string> => {
    return runGemini(async (ai) => {
        const parts: Part[] = [
            { inlineData: { mimeType: image.mimeType, data: image.base64 } }
        ];
        if (modelImages) {
            modelImages.forEach(m => parts.push({ inlineData: { mimeType: m.mimeType, data: m.base64 } }));
        }
        
        const prompt = `Create a ${direction.duration}-second voiceover script for a video ad based on this product/model.
        Target Audience: ${direction.targetAudience}. Vibe: ${direction.vibe}. Idea: ${idea}.
        Format the output as a clean text script (lines of dialogue). Language: Bahasa Indonesia.`;
        
        parts.push({ text: prompt });

        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: { parts }
        });
        return response.text?.trim() || "";
    });
};

export const generateVisualsFromScript = async (script: string, productImage: UploadedImage, modelImages?: UploadedImage[] | null): Promise<AdGenResult> => {
    return runGemini(async (ai) => {
        const prompt = `Analyze this voiceover script: "${script}".
        Break it down into visual scenes for a storyboard.
        For each scene, provide:
        - scene_number (integer)
        - scene_type ('product_shot' or 'model_shot')
        - visual_description (detailed prompt for image generation)
        - voiceover_script (segment of text for this scene)
        Return JSON object with key "mainStoryboard" containing "scenes" array.`;

        const parts: Part[] = [
            { inlineData: { mimeType: productImage.mimeType, data: productImage.base64 } }
        ];
        if (modelImages) {
            modelImages.forEach(m => parts.push({ inlineData: { mimeType: m.mimeType, data: m.base64 } }));
        }
        parts.push({ text: prompt });

        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: { parts },
            config: { responseMimeType: 'application/json' }
        });
        
        const json = JSON.parse(response.text || '{}');
        return json as AdGenResult;
    });
};

export const visualizeScene = async (description: string, productImage: UploadedImage, modelImages?: UploadedImage[] | null): Promise<{ imageUrl: string }> => {
    return runGemini(async (ai) => {
        const prompt = `Create a photorealistic scene: ${description}. Keep product consistent.`;
        const parts: Part[] = [
            { inlineData: { mimeType: productImage.mimeType, data: productImage.base64 } }
        ];
        if (modelImages) {
            modelImages.forEach(m => parts.push({ inlineData: { mimeType: m.mimeType, data: m.base64 } }));
        }
        parts.push({ text: prompt });

        const response = await ai.models.generateContent({
            model: modelManager.getModel('image'),
            contents: { parts }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return { imageUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` };
            }
        }
        throw new Error("No image generated.");
    });
};

// --- Copywriting ---

export const generateGroundedDescriptionFromImage = async (image: UploadedImage): Promise<string> => {
    return runGemini(async (ai) => {
        const prompt = `Describe this product in detail, including material, color, type, and potential features. Use Google Search to find similar products if needed to add accurate details.`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { tools: [{ googleSearch: {} }] }
        });
        return response.text?.trim() || "";
    });
};

export const generateCopywriting = async (image: UploadedImage, type: string, tone: string, description: string, audience: string): Promise<any> => {
    return runGemini(async (ai) => {
        const prompt = `Write ${type} for this product. Tone: ${tone}. Audience: ${audience}. Description: ${description}.
        Return JSON with:
        - copyVariations: array of 3 distinct copy options.
        - hashtags: array of 10 relevant hashtags.`;
        
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '{}');
    });
};

export const refineCopywriting = async (image: UploadedImage, originalCopy: string, instruction: string): Promise<string> => {
    return runGemini(async (ai) => {
        const prompt = `Refine this copy: "${originalCopy}". Instruction: ${instruction}. Keep product context from image. Return ONLY the new copy.`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            }
        });
        return response.text?.trim() || "";
    });
};

// --- Voiceover ---

export const generateVoiceSample = async (voiceName: string): Promise<string> => {
    return runGemini(async (ai) => {
        const response = await ai.models.generateContent({
            model: modelManager.getModel('tts'),
            contents: { parts: [{ text: "Halo, ini adalah contoh suara saya." }] },
            config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName } }
                }
            }
        });
        return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
    });
};

export const refineScriptWithEmotions = async (script: string, context: any): Promise<string> => {
    return runGemini(async (ai) => {
        const prompt = `Refine this script for voiceover. Emotion: ${context.emotion}. Speed: ${context.speed}. Style: ${context.style}.
        Script: "${script}". Return ONLY the refined text suitable for TTS (clean text).`;
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: prompt
        });
        return response.text?.trim() || "";
    });
};

export const generateVoiceover = async (script: string, actors: Actor[], quality: string): Promise<string> => {
    return runGemini(async (ai) => {
        let config: any = { responseModalities: ['AUDIO'] };
        
        if (actors.length > 1) {
             config.speechConfig = {
                multiSpeakerVoiceConfig: {
                    speakerVoiceConfigs: actors.map(a => ({
                        speaker: a.name,
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: a.voice } }
                    }))
                }
            };
        } else {
             config.speechConfig = {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: actors[0]?.voice || 'Kore' } }
            };
        }

        const response = await ai.models.generateContent({
            model: modelManager.getModel('tts'),
            contents: { parts: [{ text: script }] },
            config: config
        });
        return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
    });
};

// --- Poster ---

export const generatePosterIdeas = async (product: string, themes: string[], palettes: string[], fonts: string[]): Promise<CreativeConcept[]> => {
    return runGemini(async (ai) => {
        const prompt = `Suggest 4 creative poster concepts for "${product}".
        Themes: ${JSON.stringify(themes)}. Palettes: ${JSON.stringify(palettes)}. Fonts: ${JSON.stringify(fonts)}.
        Return JSON array of objects with keys: conceptName, conceptDescription, theme, colorPalette, fontStyle, headline, bodyText, cta.`;
        
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '[]');
    });
};

export const generatePoster = async (image: UploadedImage, config: PosterConfig, refinement?: string): Promise<{ imageUrl: string }> => {
    return runGemini(async (ai) => {
        let prompt = `Create a poster for product: ${config.product_name}.
        Theme: ${config.theme}. Colors: ${config.color_palette}.`;

        if (config.no_text) {
             prompt += ` CRITICAL: DO NOT include any text, headlines, slogans, body copy, or call-to-action buttons. Create a clean, professional visual composition focusing solely on the product and the graphic design elements.`;
        } else {
             prompt += ` Font: ${config.font_style}.
             Text content - Headline: "${config.headline}", Body: "${config.body_text}", CTA: "${config.cta}".
             Ensure text is legible and design is professional.`;
        }
        
        if (refinement) {
            prompt += ` Refinement instruction: ${refinement}`;
        }

        const parts: Part[] = [
            { inlineData: { mimeType: image.mimeType, data: image.base64 } },
            { text: prompt }
        ];

        const response = await ai.models.generateContent({
            model: modelManager.getModel('image'),
            contents: { parts }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return { imageUrl: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` };
            }
        }
        throw new Error("No poster generated.");
    });
};

// --- Chat ---

export const generateChatTitle = async (firstMessage: string): Promise<string> => {
    return runGemini(async (ai) => {
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: `Generate a short (3-5 words) title for a chat that starts with: "${firstMessage}". Return ONLY the title.`
        });
        return response.text?.trim() || "New Chat";
    });
};

// --- Landing Page ---

export const generateLandingPageScript = async (image: UploadedImage, product: string, audience: string, goal: string, framework: string): Promise<LpResult> => {
    return runGemini(async (ai) => {
        const prompt = `Write a landing page script for "${product}". Audience: ${audience}. Goal: ${goal}. Framework: ${framework}.
        Return JSON object with:
        - framework: string
        - script: object where keys are section IDs (e.g. 'hero', 'features') and values are objects { id, title, content, pro_tip }.`;
        
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: {
                parts: [
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } },
                    { text: prompt }
                ]
            },
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || '{}');
    });
};

export const regenerateLpSectionScript = async (product: string, audience: string, goal: string, framework: string, sectionId: string, currentScript: any): Promise<string> => {
    return runGemini(async (ai) => {
        const prompt = `Regenerate the content for section "${sectionId}" of a landing page for "${product}".
        Context: Audience ${audience}, Goal ${goal}, Framework ${framework}.
        Current full script context provided. Return ONLY the new content string for this section.`;
        
        const response = await ai.models.generateContent({
            model: modelManager.getModel('text'),
            contents: prompt
        });
        return response.text?.trim() || "";
    });
};
