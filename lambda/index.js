const Alexa = require('ask-sdk-core');
const fetch = require('node-fetch');

// Sua chave de API do Gemini
const GEMINI_API_KEY = "REMOVED_SECRET";

/**
 * Handler de Início: Ativado ao dizer "Abrir Smart Brain"
 */
const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak("Protocolo Jarvis iniciado. O que deseja, Cesar?")
            .reprompt("Estou ouvindo. Pode mandar o comando.")
            .withShouldEndSession(false) // MANTÉM O MICROFONE ABERTO
            .getResponse();
    }
};

/**
 * Handler Principal: Processa as perguntas e mantém a conversa ativa
 */


const ChatIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && Alexa.getIntentName(handlerInput.requestEnvelope) === 'ChatIntent';
    },
    async handle(handlerInput) {
        // ESSA LINHA É A CHAVE:
        // O segundo parâmetro tem que ser 'searchQuery' igualzinho ao print
        const userInput = Alexa.getSlotValue(handlerInput.requestEnvelope, 'searchQuery');

        console.log("LOG DO CESAR - Pergunta capturada:", userInput);

        // Se o userInput chegar vazio, o Gemini não tem o que responder
        if (!userInput || userInput === "") {
            return handlerInput.responseBuilder
                .speak("Não entendi sua pergunta, pode repetir?")
                .reprompt("O que você quer saber?")
                .getResponse();
        }

        try {
            const responseText = await callGemini(userInput);
            
            // Remove asteriscos que o Gemini manda e a Alexa lê como erro
            const cleanText = responseText.replace(/[*_#]/g, '');

            return handlerInput.responseBuilder
                .speak(cleanText)
                .reprompt("Algo mais?")
                .withShouldEndSession(false)
                .getResponse();
        } catch (error) {
            console.error("ERRO NA CHAMADA:", error);
            return handlerInput.responseBuilder
                .speak("Tive um problema com o meu cérebro digital agora.")
                .getResponse();
        }
    }
};



/**
 * Função Auxiliar: Chamada direta via HTTP (para rodar no Node 16)
 */
async function callGemini(prompt) {
    const cleanKey = "REMOVED_SECRET"; // Sua chave validada
    
    // URL EXATA que funcionou no seu terminal
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${cleanKey}`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: prompt }]
            }]
        })
    });

    if (!response.ok) {
        const errorDetail = await response.text();
        console.error("ERRO GOOGLE:", errorDetail);
        throw new Error(`Status: ${response.status}`);
    }

    const data = await response.json();
    
    // Acessando o caminho correto do JSON que você recebeu no terminal
    return data.candidates[0].content.parts[0].text;
}

/**
 * Handlers Padrão de Fechamento e Erro
 */
const CancelAndStopIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && (Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.CancelIntent'
                || Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StopIntent');
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak("Sistema encerrado.")
            .withShouldEndSession(true)
            .getResponse();
    }
};

const ErrorHandler = {
    canHandle() { return true; },
    handle(handlerInput, error) {
        console.log(`~~~~ Error: ${error.stack}`);
        return handlerInput.responseBuilder
            .speak("Tive um erro de processamento. Vamos tentar de novo?")
            .reprompt("Ainda estou ouvindo.")
            .withShouldEndSession(false)
            .getResponse();
    }
};

/**
 * Registro dos Handlers
 */
exports.handler = Alexa.SkillBuilders.custom()
    .addRequestHandlers(
        LaunchRequestHandler,
        ChatIntentHandler,
        CancelAndStopIntentHandler
    )
    .addErrorHandlers(ErrorHandler)
    .lambda();