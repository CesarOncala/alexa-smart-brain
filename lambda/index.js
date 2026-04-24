const Alexa = require('ask-sdk-core');
const fetch = require('node-fetch');

// Sua chave (Mantenha ela segura!)
const GEMINI_API_KEY = "REMOVED_SECRET";

const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak("Oi Cesar! O SmartBrain está ativo. O que você quer perguntar ao Gemini?")
            .reprompt("Estou ouvindo, pode perguntar.")
            .getResponse();
    }
};

const ChatIntentHandler = {
    canHandle(handlerInput) {
        // AJUSTE: Agora ele aceita ChatIntent OU qualquer IntentRequest que não seja as padrão
        const request = handlerInput.requestEnvelope.request;
        return request.type === 'IntentRequest' && 
               (request.intent.name === 'ChatIntent' || request.intent.name === 'HelloWorldIntent');
    },
    async handle(handlerInput) {
        // Tenta pegar o valor do slot 'searchQuery'
        let userInput = Alexa.getSlotValue(handlerInput.requestEnvelope, 'searchQuery');
        
        // Se o slot vier vazio (comum em testes), tentamos pegar o que a Alexa entendeu no "input" bruto
        if (!userInput) {
            userInput = "Me dê uma curiosidade sobre tecnologia"; 
        }

        try {
            const text = await callGemini(userInput);
            
            // Limpa Markdown e caracteres que fazem a Alexa "engasgar"
            const cleanText = text.replace(/[*_#]/g, '').replace(/(\r\n|\n|\r)/gm, " ");

            return handlerInput.responseBuilder
                .speak(cleanText)
                .reprompt("Deseja saber algo mais?")
                .getResponse();
        } catch (error) {
            console.error("ERRO NA CHAMADA:", error);
            return handlerInput.responseBuilder
                .speak("Desculpe Cesar, o Gemini demorou para responder ou houve um erro na conexão.")
                .getResponse();
        }
    }
};

// Função manual via Fetch (Ideal para Node 16)
async function callGemini(prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
        })
    });

    if (!response.ok) {
        throw new Error(`Erro na API: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Navegação no JSON de resposta do Gemini
    if (data.candidates && data.candidates[0].content) {
        return data.candidates[0].content.parts[0].text;
    }
    
    return "Não consegui gerar uma resposta agora.";
}

const CancelAndStopIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && (Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.CancelIntent'
                || Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StopIntent');
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak("Até logo, Cesar!")
            .withShouldEndSession(true)
            .getResponse();
    }
};

const ErrorHandler = {
    canHandle() { return true; },
    handle(handlerInput, error) {
        console.log(`~~~~ Error handled: ${error.stack}`);
        return handlerInput.responseBuilder
            .speak("Aconteceu um erro no processamento. Tente perguntar de outra forma.")
            .getResponse();
    }
};

exports.handler = Alexa.SkillBuilders.custom()
    .addRequestHandlers(
        LaunchRequestHandler,
        ChatIntentHandler, // Esse cara agora é o "coringa"
        CancelAndStopIntentHandler
    )
    .addErrorHandlers(ErrorHandler)
    .lambda();