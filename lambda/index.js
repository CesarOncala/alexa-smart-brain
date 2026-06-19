const Alexa = require('ask-sdk-core');
const fetch = require('node-fetch');

const apiKey = 'REMOVED_SECRET'

/**
 * Chame a API do Gemini usando o fetch nativo do Node.js
 * @param {string} userPrompt - O texto capturado pela Alexa
 * @returns {Promise<string>} - A resposta de volta para a Skill
 */
async function askSmartBrainWithFetch(userPrompt) {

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
                { text: "Você é a Smart Brain, uma assistente virtual integrada à Alexa. Seja útil, concisa, direta e responda com frases naturais para serem faladas em voz alta." }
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



const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak("Mestre, que a força esteja com você! Em que posso servi-lo senhor?")
            .reprompt("Estou ouvindo. Diga-me oque deseja.")
            .withShouldEndSession(false)
            .getResponse();
    }
};

const ChatIntentHandler = 
{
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

            const responseText = await askSmartBrainWithFetch(userInput);
            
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
            return handlerInput.responseBuilder
                .speak("Senhor, houve algum problema no momento de pegar a sua mensagem. Pode repetir a pergunta?")
                .withShouldEndSession(false)
                .getResponse();
        }
    }
};



const CancelAndStopIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && (Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.CancelIntent'
                || Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StopIntent');
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak("Obrigado por utilizar o smart brain senhor! Até a próxima.")
            .withShouldEndSession(true)
            .getResponse();
    }
};

const ErrorHandler = {
    canHandle() { return true; },
    handle(handlerInput, error) {
        console.log(`~~~~ Error: ${error.stack}`);
        return handlerInput.responseBuilder
            .speak("Handle de erro acionado, houve alguma problema senhor!")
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