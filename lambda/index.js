const Alexa = require('ask-sdk-core');
const fetch = require('node-fetch');

// Sua chave de API do Gemini
const GEMINI_API_KEY = "REMOVED_SECRET";

const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    handle(handlerInput) {
        const speakOutput = "Modo Jarvis iniciado. O que deseja, mestre César?";
        return handlerInput.responseBuilder
            .speak(speakOutput)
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
                .reprompt("O que você quer saber?")
                .withShouldEndSession(false)
                .getResponse();
        }

        try {
            console.log("Pergunta capturada:", userInput);

            // Adicionamos um limite de tempo na chamada da API (7 segundos)
            const responseText = await callGemini(userInput);
            
            const cleanText = responseText
                .replace(/[*_#]/g, '')
                .replace(/(\r\n|\n|\r)/gm, " ")
                .trim();

            const finalSpeech = cleanText + ". Algo mais, senhor?";

            return handlerInput.responseBuilder
                .speak(finalSpeech) 
                .reprompt("Ainda estou à disposição. Algo mais?")
                .withShouldEndSession(false)
                .getResponse();

        } catch (error) {
            console.error("ERRO NO NÚCLEO:", error);
            // Se der timeout ou erro, avisamos rápido para não travar a skill
            return handlerInput.responseBuilder
                .speak("Desculpe senhor, o sistema demorou a responder. Pode tentar de novo de forma mais curta?")
                .reprompt("Ainda estou aqui.")
                .withShouldEndSession(false)
                .getResponse();
        }
    }
};

async function callGemini(prompt) {
    // Usando 1.5-flash que é mais rápido para evitar o timeout de 8s da Alexa
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6500); // Aborta em 6.5s

    const systemInstruction = "Responda em português, de forma muito breve e direta para voz. No máximo 3 frases. ";

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: systemInstruction + prompt }]
                }]
            }),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) throw new Error(`Erro na API: ${response.status}`);

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    } catch (e) {
        throw e;
    }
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

// HANDLER FALTANTE: Resolve o erro "Unable to find a suitable request handler"
const SessionEndedRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'SessionEndedRequest';
    },
    handle(handlerInput) {
        console.log(`Sessão encerrada por: ${handlerInput.requestEnvelope.reason}`);
        return handlerInput.responseBuilder.getResponse();
    }
};

const ErrorHandler = {
    canHandle() { return true; },
    handle(handlerInput, error) {
        console.log(`~~~~ Error: ${error.stack}`);
        return handlerInput.responseBuilder
            .speak("Tive um problema técnico, mestre. Pode repetir?")
            .reprompt("Estou aguardando.")
            .withShouldEndSession(false)
            .getResponse();
    }
};

exports.handler = Alexa.SkillBuilders.custom()
    .addRequestHandlers(
        LaunchRequestHandler,
        ChatIntentHandler,
        CancelAndStopIntentHandler,
        SessionEndedRequestHandler // Adicionado aqui
    )
    .addErrorHandlers(ErrorHandler)
    .lambda();