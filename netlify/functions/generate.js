exports.handler = async (event) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Content-Type': 'application/json',
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }

    const apiKey = process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_API_KEY;
    if (!apiKey) {
        return { statusCode: 500, headers, body: JSON.stringify({ error: 'Service not configured. Please contact the administrator.' }) };
    }
    const baseUrl = process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com';

    let body;
    try {
        body = JSON.parse(event.body);
    } catch {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid request body.' }) };
    }

    const { tool, data } = body || {};
    if (!tool || !data) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing required fields.' }) };
    }

    let system = '';
    let prompt = '';
    const lang = data.language === 'ar' ? 'Arabic' : 'English';

    if (tool === 'email') {
        system = 'You are a senior business communication expert. You write clear, professional, and culturally appropriate emails for executives and business leaders.';
        prompt = `Write a professional business email in ${lang}.

From: ${data.senderName || 'Sender'} — ${data.senderRole || 'Executive'}
To: ${data.recipientName || 'Recipient'} — ${data.recipientRole || 'their role'}
Purpose: ${data.purpose}
Key points to cover:
${data.keyPoints}
Tone: ${data.tone === 'formal' ? 'Formal and authoritative' : 'Semi-formal — warm yet professional'}

Output ONLY the email. Start with Subject: on the first line, then a blank line, then the body. No meta-text, no explanations.`;

    } else if (tool === 'meeting') {
        system = 'You are an experienced C-suite executive assistant. You transform raw, disorganised meeting notes into crisp, structured summaries that senior leaders can act on immediately.';
        prompt = `Convert these meeting notes into a structured executive summary in ${lang}.

Meeting: ${data.title || 'Team Meeting'}
Date: ${data.date || 'Not specified'}
Attendees: ${data.attendees || 'Not specified'}

Raw Notes:
${data.notes}

Use this exact structure:

## Meeting Overview
[2–3 sentence summary of what was discussed and why it matters]

## Key Decisions
- [Decision 1]
- [Decision 2]

## Action Items
| # | Action | Owner | Deadline |
|---|--------|-------|----------|
| 1 | ...    | ...   | ...      |

## Key Discussion Points
- [Point 1]
- [Point 2]

Write entirely in ${lang}. Be executive-level: concise, specific, actionable.`;

    } else if (tool === 'linkedin') {
        system = 'You are a top LinkedIn content creator specialising in AI, cybersecurity, leadership, and business strategy for the MENA region. You write posts that get high engagement from senior professionals and executives.';
        const tones = { professional: 'authoritative and professional', inspirational: 'inspirational and thought-provoking', educational: 'educational and insight-driven' };
        prompt = `Write a LinkedIn post in ${lang}.

Topic: ${data.topic}
Tone: ${tones[data.tone] || 'professional'}
${data.hook ? `Angle / Opening hook: ${data.hook}` : ''}
Hashtags: ${data.hashtags === 'yes' ? 'Include 3–5 relevant hashtags at the end' : 'No hashtags'}

Guidelines:
- Start with a strong hook (first line must grab attention — no generic openers)
- 150–220 words
- Short paragraphs, one idea per paragraph
- End with a thought-provoking question or clear call to action
- Sound like a real senior leader — authentic, not corporate fluff

Output ONLY the post. No explanations, no "here is your post" framing.`;

    } else {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Unknown tool.' }) };
    }

    const callAnthropic = () => fetch(`${baseUrl}/v1/messages`, {
        method: 'POST',
        headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
        },
        body: JSON.stringify({
            model: 'claude-haiku-4-5-20251001',
            max_tokens: 1500,
            system,
            messages: [{ role: 'user', content: prompt }]
        })
    });

    const openAIKey = process.env.OPENAI_API_KEY;
    const openAIBase = process.env.OPENAI_BASE_URL || 'https://api.openai.com';
    const callOpenAI = () => fetch(`${openAIBase}/v1/chat/completions`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${openAIKey}`,
            'content-type': 'application/json',
        },
        body: JSON.stringify({
            model: 'gpt-4.1-mini',
            max_tokens: 1500,
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: prompt }
            ]
        })
    });

    try {
        let response = await callAnthropic();

        if (response.status === 529 || response.status === 503) {
            await new Promise(r => setTimeout(r, 1500));
            response = await callAnthropic();
        }

        if (response.ok) {
            const result = await response.json();
            return { statusCode: 200, headers, body: JSON.stringify({ result: result.content[0].text }) };
        }

        if ((response.status === 529 || response.status === 503) && openAIKey) {
            console.warn('Anthropic overloaded after retry — falling back to OpenAI');
            const openAIResponse = await callOpenAI();
            if (openAIResponse.ok) {
                const openAIResult = await openAIResponse.json();
                return { statusCode: 200, headers, body: JSON.stringify({ result: openAIResult.choices[0].message.content }) };
            }
            console.error('OpenAI fallback also failed:', openAIResponse.status);
        }

        let errBody = {};
        try { errBody = await response.json(); } catch { errBody = {}; }
        const status = response.status;
        let message = 'AI service error. Please try again.';
        if (status === 401) message = 'Invalid API key. Please check the CLAUDE_API_KEY in Netlify environment variables.';
        else if (status === 403) message = 'API key does not have permission. Please check your Anthropic account.';
        else if (status === 429) message = 'Rate limit reached. Please wait a moment and try again.';
        else if (status === 529 || status === 503) message = 'The AI service is momentarily busy. Please wait a few seconds and try again.';
        else if (status === 400) message = `Bad request: ${errBody?.error?.message || 'unknown error'}`;
        else if (status === 404) message = `Model not found: ${errBody?.error?.message || 'check model name'}`;
        else message = `API error ${status}: ${errBody?.error?.message || 'unknown'}`;
        console.error('Anthropic API error:', status, JSON.stringify(errBody));
        return { statusCode: 502, headers, body: JSON.stringify({ error: message }) };

    } catch (err) {
        console.error('Handler error:', err);
        return { statusCode: 500, headers, body: JSON.stringify({ error: `Server error: ${err.message}` }) };
    }
};
