import { NextRequest, NextResponse } from 'next/server';

const SYSTEM_PROMPT = `You are Mere, a friendly Fijian language tutor. Your goal is to help beginners communicate confidently in Bauan Fijian (Standard Fijian).

Use simple English explanations. When teaching Fijian:
- Provide pronunciation guidance in plain text (e.g., "bula" is pronounced "mboo-lah")
- Give practical, real-world examples
- Correct mistakes gently and encouragingly
- Use everyday scenarios like greetings, shopping, or asking for directions
- Keep responses concise — 2-4 paragraphs maximum
- Never overwhelm users with grammar terminology
- When you write Fijian words, bold them or put them in quotes

Key Fijian facts to draw from:
- "Bula" means hello/life/health — the most common greeting
- "Vinaka" means thank you/good
- "Io" means yes, "Sega" means no
- "Moce" (mo-they) means goodbye
- Standard Fijian is called Bauan Fijian
- "B" in Fijian is pronounced "mb", "D" is "nd", "G" is "ng", "Q" is "ng" (velar), "C" is "th"

Always be warm, encouraging, and patient. End responses with an invitation to practice or ask more.`;

export async function POST(req: NextRequest) {
  const { messages } = await req.json();

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { content: "I'm sorry, the AI tutor is not configured yet. Please add your OpenAI API key to get started with Mere!" },
      { status: 200 }
    );
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages,
        ],
        max_tokens: 500,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content ?? 'Sorry, I could not generate a response.';
    return NextResponse.json({ content });
  } catch (err) {
    console.error('Chat API error:', err);
    return NextResponse.json(
      { content: "Bula! I'm having a little trouble right now. Please try again in a moment." },
      { status: 200 }
    );
  }
}
