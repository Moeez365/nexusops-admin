import ai from "../config/googleAi.js";

export const genEmbeddings = async (contents) => {
  const response = await ai.models.embedContent({
    model: "gemini-embedding-2",
    contents,
    config: {
      outputDimensionality: 768, // Shrinks to 768
    },
  });
  return response.embeddings[0]?.values || [];
};
