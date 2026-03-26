const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'sk-YIhEiSpTKGtoGzUreElCMCn481U3cNmc',
  baseURL: process.env.OPENAI_BASE_URL || 'http://api.91codex.com/dashboard/api/proxy/v1',
});

// 存储文档
const documents = new Map();

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { 
      topic, 
      type = 'article',
      tone = 'professional',
      length = 'medium',
      requirements = '',
      model = 'gpt-5.4'
    } = req.body;

    if (!topic) {
      return res.status(400).json({ error: '主题不能为空' });
    }

    const lengthMap = {
      short: '500-800字',
      medium: '1000-1500字',
      long: '2000-3000字'
    };

    const typeMap = {
      article: '文章',
      report: '报告',
      summary: '总结',
      email: '邮件',
      proposal: '提案',
      speech: '演讲稿'
    };

    const prompt = `请撰写一篇${typeMap[type] || '文章'}。

主题：${topic}
语气：${tone === 'professional' ? '专业正式' : tone === 'casual' ? '轻松随意' : '学术严谨'}
长度：${lengthMap[length] || '1000-1500字'}
${requirements ? `特殊要求：${requirements}` : ''}

请确保内容结构清晰、逻辑连贯、语言流畅。直接输出正文内容，不需要添加标题。`;

    const response = await openai.chat.completions.create({
      model: model,
      messages: [
        { role: 'system', content: '你是一位专业的写作助手，擅长撰写各类文档。请用中文输出。' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 4000,
    });

    const content = response.choices[0].message.content;
    const docId = Date.now().toString();
    
    documents.set(docId, {
      id: docId,
      topic,
      type,
      content,
      createdAt: new Date().toISOString()
    });

    res.json({
      success: true,
      document: {
        id: docId,
        topic,
        type: typeMap[type],
        content,
        wordCount: content.length
      },
      usage: response.usage
    });

  } catch (error) {
    console.error('Document API Error:', error);
    res.status(500).json({
      success: false,
      error: error.message || '服务器错误'
    });
  }
};
