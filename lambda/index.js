const Alexa = require('ask-sdk-core');
const fetch = require('node-fetch');

const GEMINI_API_KEY = "REMOVED_SECRET";

const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak("Oi Cesar! O Gemini via HTTP está pronto. O que quer saber?")
            .reprompt("Pode perguntar.")
            .getResponse();
    }
};

const ChatIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && Alexa.getIntentName(handlerInput.requestEnvelope) === 'ChatIntent';
    },
    async handle(handlerInput) {
        const userInput = Alexa.getSlotValue(handlerInput.requestEnvelope, 'searchQuery');
        
        try {
            const text = await callGemini(userInput);
            const cleanText = text.replace(/[*_#]/g, ''); // Limpa markdown

            return handlerInput.responseBuilder
                .speak(cleanText)
                .reprompt("Mais alguma dúvida?")
                .getResponse();
        } catch (error) {
            console.log("ERRO:", error);
            return handlerInput.responseBuilder
                .speak("Tive um problema ao conectar com o Gemini.")
                .getResponse();
        }
    }
};

// Função manual para chamar a API sem precisar da biblioteca pesada
async function callGemini(prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
        })
    });

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}

const CancelAndStopIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && (Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.CancelIntent'
                || Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StopIntent');
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder.speak("Até mais, Cesar!").getResponse();
    }
};

const ErrorHandler = {
    canHandle() { return true; },
    handle(handlerInput, error) {
        console.log(`Error: ${error.stack}`);
        return handlerInput.responseBuilder.speak("Erro técnico, verifique os logs.").getResponse();
    }
};

exports.handler = Alexa.SkillBuilders.custom()
    .addRequestHandlers(LaunchRequestHandler, ChatIntentHandler, CancelAndStopIntentHandler)
    .addErrorHandlers(ErrorHandler)
    .lambda();