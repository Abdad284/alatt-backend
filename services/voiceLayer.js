// services/voiceLayer.js
//
// Real YarnGPT text-to-speech integration with native Pidgin support.
// Falls back safely if the API key is missing or the call fails.

const SUPPORTED_LANGUAGES = ['yoruba', 'igbo', 'hausa', 'english', 'pidgin'];

// Native language list including Pidgin directly for YarnGPT
const YARNGPT_NATIVE_LANGUAGES = ['yoruba', 'igbo', 'hausa', 'english', 'pidgin'];

const LANGUAGE_FALLBACK_MAP = {};

function resolveYarnGptLanguage(language) {
  return LANGUAGE_FALLBACK_MAP[language] || language;
}

// Default language parameter set to 'english'
async function synthesizeVoice(text, { language = 'english', voice, format = 'mp3' } = {}) {
  if (!SUPPORTED_LANGUAGES.includes(language)) {
    return { success: false, error: `Unsupported language "${language}"` };
  }

  const apiKey = process.env.YARNGPT_API_KEY;
  const baseUrl = process.env.YARNGPT_BASE_URL || 'https://yarngpt.ai';

  if (!apiKey) {
    return { success: false, error: 'YARNGPT_API_KEY is not set', mocked: true };
  }

  const yarnGptLanguage = resolveYarnGptLanguage(language);

  try {
    const response = await fetch(`${baseUrl}/api/v1/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        text,
        language: yarnGptLanguage,
        ...(voice ? { voice } : {}),
        response_format: format
      })
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`YarnGPT API returned ${response.status}: ${body}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const audioBase64 = Buffer.from(arrayBuffer).toString('base64');

    return {
      success: true,
      language,
      yarnGptLanguage,
      format,
      audioBase64,
      audioDataUrl: `data:audio/${format === 'mp3' ? 'mpeg' : format};base64,${audioBase64}`,
      source: 'yarngpt'
    };
  } catch (error) {
    console.error('[voiceLayer] YarnGPT call failed:', error.message);
    return { success: false, error: error.message, mocked: false };
  }
}

module.exports = { synthesizeVoice, SUPPORTED_LANGUAGES, YARNGPT_NATIVE_LANGUAGES };