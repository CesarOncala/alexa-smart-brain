const SECRET_KEY = process.env.GROQ_API_KEY;
const url = "https://api.groq.com/openai/v1/chat/completions";
const fetch = require('node-fetch');


let chatHistory = [
    { 
        role: "system", 
        content: "Você é um assistente de voz integrado na Alexa. Seja sempre amigável, preciso e evite respostas excessivamente longas." 
    }
];

const resetChatHistory = () => {
    chatHistory = [
        { role: "system", content: "Você é um assistente de voz integrado na Alexa. Seja sempre amigável, preciso e evite respostas excessivamente longas." }
    ];
};

const callGroq = async (prompt) => {
    try {
        chatHistory.push({ role: "user", content: prompt });
    
        if (chatHistory.length > 11) {
            chatHistory.splice(1, 2); 
        }

        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${SECRET_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: chatHistory, 
                temperature: 0.7
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Erro na API da Groq: ${response.status} - ${JSON.stringify(errorData)}`);
        }

        const data = await response.json();
        const result = data.choices[0].message.content;

        chatHistory.push({ role: "assistant", content: result });

        return result;

    } catch (error) {
        console.error("Falha ao buscar dados da Groq:", error);
        if (chatHistory[chatHistory.length - 1]?.role === "user") {
            chatHistory.pop();
        }
        throw error;
    }
};

module.exports = {
    callGroq,
    resetChatHistory
};