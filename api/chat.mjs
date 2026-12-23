// Vercel 함수: AI 도우미 (환경 변수 GEMINI_API_KEY)
import { handleChat } from '../server/chat.mjs';

export const POST = (request) => handleChat(request, process.env);
