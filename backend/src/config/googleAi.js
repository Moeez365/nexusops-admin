import { GoogleGenAI } from "@google/genai";
import config from "./env.js";

const ai = new GoogleGenAI({ apiKey: config.GOOGLE_AI_API_KEY });
export default ai;
