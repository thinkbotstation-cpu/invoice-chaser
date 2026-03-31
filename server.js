const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.post('/generate', async (req, res) => {
  const { businessName, clientName, amount, description, invoiceDate, dueDate, daysOverdue } = req.body;

  if (!businessName || !clientName || !amount || !description) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const prompt = `You are a professional business communication assistant based in New Zealand.

Generate 3 escalating invoice follow-up emails for:
- Business sending the email: ${businessName}
- Client who owes money: ${clientName}
- Invoice amount: $${amount} NZD
- Work description: ${description}
- Invoice date: ${invoiceDate || 'not specified'}
- Due date: ${dueDate || 'not specified'}
- Days overdue: ${daysOverdue || 'a few days'}

Write 3 emails:
Email 1 — Friendly reminder: warm, polite, assume it slipped through the cracks, no blame whatsoever
Email 2 — Firm reminder: professional, reference that a reminder was already sent, politely firm but not aggressive
Email 3 — Final notice: serious and professional, mention that further action may be required if not resolved, but not threatening

Rules:
- NZ tone (professional but not stiff)
- Keep each email under 150 words
- Each must have a Subject line
- Sign off with the sender's business name

Return ONLY valid JSON in this exact format:
{
  "email1": { "subject": "...", "body": "..." },
  "email2": { "subject": "...", "body": "..." },
  "email3": { "subject": "...", "body": "..." }
}`;

  try {
    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }]
    });

    const text = message.content[0].text.trim();
    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');
    const emails = JSON.parse(jsonMatch[0]);
    res.json({ ok: true, emails });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate emails. Please try again.' });
  }
});

app.listen(PORT, () => {
  console.log(`Invoice Chaser running on http://localhost:${PORT}`);
});
