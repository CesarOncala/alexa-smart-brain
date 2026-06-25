const Alexa = require('ask-sdk-core');
const { callGroq } = require('./groq-ia')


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

            const responseText = await callGroq(userInput);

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