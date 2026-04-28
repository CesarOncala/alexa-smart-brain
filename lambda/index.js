const Alexa = require('ask-sdk-core');
const fetch = require('node-fetch');

// Chave de API OpenAI
const OPENAI_API_KEY = "REMOVED_SECRET";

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

            // Chamada direta para o GPT
            const responseText = await callGPT(userInput);
            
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
            console.error("ERRO NO GPT:", error);
            return handlerInput.responseBuilder
                .speak("Senhor, tive uma falha nos meus processadores centrais. Pode repetir a pergunta?")
                .withShouldEndSession(false)
                .getResponse();
        }
    }
};

// Função focada exclusivamente no ChatGPT
async function callGPT(prompt) {
    const systemPrompt = "Aja como o Jarvis do Homem de Ferro. Seja muito direto, curto e use um tom formal e prestativo.";
    const chatGptUrl = "https://api.openai.com/v1/chat/completions";

    try {
        const res = await fetch(chatGptUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: "gpt-4o-mini", // O modelo mais rápido da OpenAI atualmente
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: prompt }
                ],
                max_tokens: 150, // Suficiente para uma resposta média, mas sem estourar o tempo
                temperature: 0.7
            }),
            timeout: 7000 // Deixa quase o tempo total da Alexa (8s) para o GPT processar
        });

        if (!res.ok) {
            const errorBody = await res.json();
            throw new Error(`OpenAI Error: ${res.status} - ${JSON.stringify(errorBody)}`);
        }

        const data = await res.json();
        return data.choices[0].message.content;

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

const ErrorHandler = {
    canHandle() { return true; },
    handle(handlerInput, error) {
        console.log(`~~~~ Error: ${error.stack}`);
        return handlerInput.responseBuilder
            .speak("Tive um erro interno de conexão. Vamos tentar de novo?")
            .withShouldEndSession(false)
            .getResponse();
    }
};

exports.handler = Alexa.SkillBuilders.custom()
    .addRequestHandlers(
        LaunchRequestHandler, 
        ChatIntentHandler, 
        CancelAndStopIntentHandler
    )
    .addErrorHandlers(ErrorHandler)
    .lambda();