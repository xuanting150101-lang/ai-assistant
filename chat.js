const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'sk-YIhEiSpTKGtoGzUreElCMCn481U3cNmc',
  baseURL: process.env.OPENAI_BASE_URL || 'http://api.91codex.com/dashboard/api/proxy/v1',
});

// 存储对话历史 (注意：Vercel是无状态的，生产环境建议使用Redis或数据库)
const chatHistory = new Map();

module.exports = async (req, res) => {
  // 设置CORS头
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
    const { message, sessionId = 'default', model = 'gpt-5.4' } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: '消息不能为空' });
    }

    // 获取或创建对话历史
    if (!chatHistory.has(sessionId)) {
      chatHistory.set(sessionId, []);
    }
    const history = chatHistory.get(sessionId);

    history.push({ role: 'user', content: message });

    if (history.length > 20) {
      history.splice(0, history.length - 20);
    }

    const response = await openai.chat.completions.create({
      model: model,
      messages: [
        { 
          role: 'system', 
          content: '你是一个专业的AI助手，擅长对话交流和文档撰写。请用中文回复，保持友好、专业的语气。'
        },
        ...history
      ],
      temperature: 0.7,
      max_tokens: 4000,
    });

    const aiMessage = response.choices[0].message.content;
    history.push({ role: 'assistant', content: aiMessage });

    res.json({
      success: true,
      message: aiMessage,
      usage: response.usage,
      model: model
    });

  } catch (error) {
    console.error('Chat API Error:', error);
    res.status(500).json({
      success: false,
      error: error.message || '服务器错误'
    });
  }
};
