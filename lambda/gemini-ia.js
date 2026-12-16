const apiKey = process.env.GEMINI_API_KEY
const fetch = require('node-fetch');

/**
 * Chame a API do Gemini usando o fetch nativo do Node.js
 * @param {string} userPrompt - O texto capturado pela Alexa
 * @returns {Promise<string>} - A resposta de volta para a Skill
 */
async function callGemini(userPrompt) {

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const requestBody = {
        contents: [
            {
                parts: [
                    { text: userPrompt }
                ]
            }
        ],
        systemInstruction: {
            parts: [
                { text: "Você é o Jarvis, assistente virtual pessoal do mestre César. Seja extremamente inteligente, preciso e conciso nas respostas. Ao terminar de responder, termine sempre de forma sutil que convide à continuação, ou apenas encerre a frase de forma natural para que o usuário continue o diálogo." }
            ]
        },
        generationConfig: {
            temperature: 0.7
        }
    };

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Erro na API do Gemini (${response.status}): ${errorText}`);
        }

        const data = await response.json();

        if (data.candidates && data.candidates[0].content && data.candidates[0].content.parts) {
            const replyText = data.candidates[0].content.parts[0].text;
            return replyText;
        }

        return "Desculpe, não consegui extrair uma resposta válida.";

    } catch (error) {
        console.error("Erro na requisição HTTP do Gemini:", error);
        return "Tive um problema de conexão para processar isso agora.";
    }
}



module.exports = {
   callGemini
};