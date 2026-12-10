import 'dotenv/config';

const key = process.env.OPENROUTER_API_KEY;
const model = process.env.OPENROUTER_DEFAULT_MODEL ?? 'anthropic/claude-sonnet-5.5';
console.log('model:', model);
if (!key) {
  console.error('No OPENROUTER_API_KEY');
  process.exit(1);
}
const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    authorization: `Bearer ${key}`,
    'http-referer': 'http://localhost:5173',
  },
  body: JSON.stringify({
    model,
    messages: [{ role: 'user', content: 'Return JSON {"ok":true} only.' }],
    response_format: { type: 'json_object' },
    max_tokens: 32,
  }),
});
const text = await res.text();
console.log(res.status, text.slice(0, 240));