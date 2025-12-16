import { GoogleGenAI } from "@google/genai";
import { ImageSize } from "../types";

// Helper to convert file/blob to base64
export const fileToGenerativePart = async (file: File | Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Generates a product mockup using the logo and a product type.
 * Uses gemini-2.5-flash-image (Nano Banana).
 */
export const generateMockup = async (
  logoBase64: string,
  productType: string,
  customInstructions: string
): Promise<string> => {
  // Always instantiate fresh to pick up any new API keys from selection
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    Create a high-quality, realistic product photography shot of a ${productType}.
    Place the logo provided in the image on the product. 
    The logo should be clearly visible, realistically warped to fit the product's surface (e.g. curved on a mug), and well-lit.
    ${customInstructions ? `Additional instructions: ${customInstructions}` : ''}
    Return only the image.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png', // Assumed for simplicity, or detect from file
              data: logoBase64,
            },
          },
          { text: prompt },
        ],
      },
    });

    // Extract image from response
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated.");
  } catch (error) {
    console.error("Mockup generation failed:", error);
    throw error;
  }
};

/**
 * Edits an existing image based on a text prompt.
 * Uses gemini-2.5-flash-image.
 */
export const editImage = async (
  imageBase64: string,
  instructions: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: imageBase64,
            },
          },
          { text: instructions },
        ],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No edited image returned.");
  } catch (error) {
    console.error("Image editing failed:", error);
    throw error;
  }
};

/**
 * Generates a high-quality image from scratch.
 * Uses gemini-3-pro-image-preview (Nano Banana Pro).
 */
export const generateProImage = async (
  prompt: string,
  size: ImageSize
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          imageSize: size,
          aspectRatio: "1:1", // Default to square
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated.");
  } catch (error) {
    console.error("Pro generation failed:", error);
    throw error;
  }
};
