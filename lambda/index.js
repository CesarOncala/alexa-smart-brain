const Alexa = require('ask-sdk-core');
const fetch = require('node-fetch');

// Chaves de API
const GEMINI_API_KEY = "REMOVED_SECRET";
const OPENAI_API_KEY = "REMOVED_SECRET"; // Coloque sua chave da OpenAI aqui

const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak("Modo Jarvis iniciado. O que deseja, mestre César?")
            .reprompt("Estou ouvindo. Pode mandar o comando.")
            .withShouldEndSession(false)
            .getResponse();
    }
};

const ChatIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && Alexa.getIntentName(handlerInput.requestEnvelope) === 'ChatIntent';
    },
    async handle(handlerInput) {
        let userInput = Alexa.getSlotValue(handlerInput.requestEnvelope, 'searchQuery');
        
        if (!userInput) {
            return handlerInput.responseBuilder
                .speak("Não entendi. Pode repetir?")
                .reprompt("O que deseja saber?")
                .withShouldEndSession(false)
                .getResponse();
        }

        try {
            console.log("Pergunta capturada:", userInput);

            // Tenta obter a resposta (lógica de fallback interna)
            const responseText = await callAI(userInput);
            
            const cleanText = responseText
                .replace(/[*_#]/g, '')
                .replace(/(\r\n|\n|\r)/gm, " ")
                .trim();

            return handlerInput.responseBuilder
                .speak(`${cleanText}. Algo mais, senhor?`)
                .reprompt("Ainda estou à disposição.")
                .withShouldEndSession(false)
                .getResponse();

        } catch (error) {
            console.error("FALHA TOTAL:", error);
            return handlerInput.responseBuilder
                .speak("Senhor, todos os meus sistemas de IA estão indisponíveis no momento. Tente novamente em breve.")
                .withShouldEndSession(false)
                .getResponse();
        }
    }
};

// FUNÇÃO MESTRE: Tenta Gemini, se falhar tenta ChatGPT
async function callAI(prompt) {
    const systemPrompt = "Aja como o Jarvis. Responda de forma curtíssima (máximo 15 palavras).";

    // --- 1ª TENTATIVA: GEMINI 3.1 FLASH LITE ---
    try {
        console.log("Tentando Gemini 3.1...");
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${GEMINI_API_KEY}`;
        
        const res = await fetch(geminiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: `${systemPrompt} Pergunta: ${prompt}` }] }],
                generationConfig: { maxOutputTokens: 80, temperature: 0.5 }
            }),
            timeout: 5500 // Timeout agressivo para dar tempo de tentar o próximo
        });

        if (res.ok) {
            const data = await res.json();
            return data.candidates[0].content.parts[0].text;
        }
        console.log("Gemini falhou (Status " + res.status + "), tentando ChatGPT...");
    } catch (e) {
        console.log("Erro/Timeout no Gemini, pulando para ChatGPT...");
    }

    // --- 2ª TENTATIVA: CHATGPT (GPT-3.5 ou 4o-mini) ---
    try {
        console.log("Tentando ChatGPT...");
        const chatGptUrl = "https://api.openai.com/v1/chat/completions";
        
        const res = await fetch(chatGptUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: "gpt-4o-mini", // Modelo mais rápido e barato
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: prompt }
                ],
                max_tokens: 80
            }),
            timeout: 5500
        });

        if (res.ok) {
            const data = await res.json();
            return data.choices[0].message.content;
        }
    } catch (e) {
        console.log("ChatGPT também falhou.");
    }

    throw new Error("Sistemas fora do ar.");
}

const CancelAndStopIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && (Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.CancelIntent'
                || Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StopIntent');
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak("Sistema encerrado. Até logo, senhor.")
            .withShouldEndSession(true)
            .getResponse();
    }
};

const ErrorHandler = {
    canHandle() { return true; },
    handle(handlerInput, error) {
        return handlerInput.responseBuilder
            .speak("Tive um erro interno. Pode repetir?")
            .withShouldEndSession(false)
            .getResponse();
    }
};

exports.handler = Alexa.SkillBuilders.custom()
    .addRequestHandlers(LaunchRequestHandler, ChatIntentHandler, CancelAndStopIntentHandler)
    .addErrorHandlers(ErrorHandler)
    .lambda();