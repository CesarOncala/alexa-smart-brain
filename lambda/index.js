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
            .withShouldEndSession(false)
            .getResponse();
    }
};

/**
 * Handler Principal: Processa as perguntas via ChatIntent
 */
const ChatIntentHandler = {
    canHandle(handlerInput) {
        // Garantimos que ele só responda à Intent que você criou no console
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && Alexa.getIntentName(handlerInput.requestEnvelope) === 'ChatIntent';
    },
    async handle(handlerInput) {
        const userInput = Alexa.getSlotValue(handlerInput.requestEnvelope, 'searchQuery').toLowerCase()
                .replace(/^(pergunta|responda|quem é|o que é|onde fica|como funciona|pesquise sobre) /g, "")
                .trim();

        // Log para você ver no CloudWatch o que chegou
        console.log("Pergunta capturada:", userInput);

        if (!userInput) {
            return handlerInput.responseBuilder
                .speak("Não entendi sua pergunta. Pode repetir?")
                .reprompt("O que você quer saber?")
                .getResponse();
        }

        try {
            // Remove termos comuns que a Alexa pode capturar por engano dentro do slot
   
            const responseText = await callGemini(userInput);
            
            // Limpa o texto para a Alexa não ler símbolos de código
            const cleanText = responseText
                .replace(/[*_#]/g, '')
                .replace(/(\r\n|\n|\r)/gm, " ")
                .trim();

            return handlerInput.responseBuilder
                .speak(cleanText)
                .reprompt("Algo mais, senhor?")
                .withShouldEndSession(false)
                .getResponse();

        } catch (error) {
            console.error("ERRO NO NÚCLEO:", error);
            return handlerInput.responseBuilder
                .speak("Tive um problema ao conectar com o Gemini.")
                .getResponse();
        }
    }
};

/**
 * Função que faz a chamada para a API do Gemini
 */
async function callGemini(prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${GEMINI_API_KEY}`;
    
    // Adicionamos uma instrução de sistema para forçar o idioma
    const systemInstruction = "Responda sempre em português do Brasil, de forma concisa e direta para ser lida pela Alexa. ";
    const fullPrompt = systemInstruction + prompt;

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: fullPrompt }] // Enviamos a instrução junto com a pergunta
            }]
        })
    });

    if (!response.ok) {
        throw new Error(`Erro na API: ${response.status}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}

/**
 * Handlers de Fechamento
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

/**
 * Tratamento de Erros Genéricos
 */
const ErrorHandler = {
    canHandle() { return true; },
    handle(handlerInput, error) {
        console.log(`~~~~ Error: ${error.stack}`);
        return handlerInput.responseBuilder
            .speak("Não entendi sua pergunta, fala oi ou vamos lá e em seguida sua pergunta!")
            .reprompt("Ainda estou ouvindo.")
            .withShouldEndSession(false)
            .getResponse();
    }
};

/**
 * Registro dos Handlers: Onde o código se conecta à Alexa
 */
exports.handler = Alexa.SkillBuilders.custom()
    .addRequestHandlers(
        LaunchRequestHandler,
        ChatIntentHandler,
        CancelAndStopIntentHandler
    )
    .addErrorHandlers(ErrorHandler)
    .lambda();