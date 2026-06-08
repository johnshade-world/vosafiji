import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: NextRequest) {
  const auth = request.headers.get('authorization');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey || auth !== `Bearer ${serviceKey}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (!openaiKey) {
    return NextResponse.json({ error: 'OpenAI API key not configured' }, { status: 500 });
  }

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey);

  // Ensure storage bucket exists
  await supabase.storage.createBucket('audio', {
    public: true,
    allowedMimeTypes: ['audio/mpeg'],
  });

  // Fetch all vocabulary (re-generate if forced, or skip those with audio_url)
  const force = request.nextUrl.searchParams.get('force') === 'true';
  let query = supabase.from('vocabulary').select('id, fijian, pronunciation');
  if (!force) query = query.is('audio_url', null);
  const { data: vocab, error } = await query;

  if (error || !vocab) {
    return NextResponse.json({ error: 'Failed to fetch vocabulary' }, { status: 500 });
  }

  const results: { id: string; word: string; status: string; url?: string; error?: string }[] = [];

  for (const word of vocab) {
    try {
      // Use pronunciation guide so learners hear the phonetic breakdown clearly
      const text = word.pronunciation
        ? word.pronunciation.replace(/\//g, '').trim()
        : word.fijian;

      const ttsResponse = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'tts-1',
          voice: 'nova',
          input: text,
          speed: 0.85,
        }),
      });

      if (!ttsResponse.ok) {
        throw new Error(`TTS API error: ${ttsResponse.status} ${ttsResponse.statusText}`);
      }

      const audioBuffer = await ttsResponse.arrayBuffer();
      const fileName = `vocab-${word.id}.mp3`;

      const { error: uploadError } = await supabase.storage
        .from('audio')
        .upload(fileName, audioBuffer, { contentType: 'audio/mpeg', upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('audio').getPublicUrl(fileName);

      await supabase.from('vocabulary').update({ audio_url: publicUrl }).eq('id', word.id);
      await supabase.from('flashcards').update({ audio_url: publicUrl }).eq('vocabulary_id', word.id);

      results.push({ id: word.id, word: word.fijian, status: 'ok', url: publicUrl });
    } catch (err: any) {
      results.push({ id: word.id, word: word.fijian, status: 'error', error: err.message });
    }
  }

  return NextResponse.json({
    processed: results.length,
    succeeded: results.filter(r => r.status === 'ok').length,
    failed: results.filter(r => r.status === 'error').length,
    results,
  });
}
