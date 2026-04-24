const Alexa = require('ask-sdk-core');
const fetch = require('node-fetch');

// Sua chave de API do Gemini validada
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
 * Handler Principal: Processa as perguntas e mantém a conversa ativa
 */
const ChatIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && Alexa.getIntentName(handlerInput.requestEnvelope) === 'ChatIntent';
    },
    async handle(handlerInput) {
        // Captura o valor do slot 'searchQuery' definido no console
        const userInput = Alexa.getSlotValue(handlerInput.requestEnvelope, 'searchQuery');

        console.log("=== LOG SMART BRAIN ===");
        console.log("Input recebido:", userInput);

        // Se a Alexa não capturar texto nenhum, ela deve perguntar de novo em vez de chamar a API
        if (!userInput || userInput.trim() === "") {
            return handlerInput.responseBuilder
                .speak("Não consegui processar sua pergunta. Pode repetir, senhor?")
                .reprompt("Estou aguardando sua dúvida.")
                .withShouldEndSession(false)
                .getResponse();
        }

        // Lógica de encerramento rápido
        const exitWords = ['desligar', 'parar', 'tchau', 'encerrar', 'descansar', 'sair'];
        if (exitWords.some(word => userInput.toLowerCase().includes(word))) {
            return handlerInput.responseBuilder
                .speak("Entendido, Cesar. Sistema Smart Brain em stand-by. Até logo.")
                .withShouldEndSession(true)
                .getResponse();
        }

        try {
            // Chama o Gemini com a pergunta real
            const responseText = await callGemini(userInput);
            
            // Limpeza: Remove Markdown (*, #, _) e junta quebras de linha para a Alexa não "tropeçar" na fala
            const cleanText = responseText
                .replace(/[*_#]/g, '')
                .replace(/(\r\n|\n|\r)/gm, " ")
                .trim();

            return handlerInput.responseBuilder
                .speak(cleanText)
                .reprompt("Algo mais?")
                .withShouldEndSession(false)
                .getResponse();
                
        } catch (error) {
            console.error("ERRO NO NÚCLEO:", error);
            return handlerInput.responseBuilder
                .speak("Houve uma falha na conexão com o núcleo de dados do Gemini.")
                .reprompt("Pode repetir a pergunta?")
                .withShouldEndSession(false)
                .getResponse();
        }
    }
};

/**
 * Função Auxiliar: Chamada direta via HTTP para o modelo 3.1 Flash Lite
 */
async function callGemini(prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${GEMINI_API_KEY}`;
    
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
        console.error("ERRO GOOGLE API:", errorDetail);
        throw new Error(`Status: ${response.status}`);
    }

    const data = await response.json();
    
    // Retorna o texto da primeira resposta do modelo
    if (data.candidates && data.candidates.length > 0) {
        return data.candidates[0].content.parts[0].text;
    }
    
    return "Não obtive uma resposta válida do modelo.";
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