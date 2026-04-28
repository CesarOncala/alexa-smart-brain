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

            .withShouldEndSession(false) // Mantém aberto no início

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

                .speak("Não entendi sua pergunta. Pode repetir?")

                .reprompt("O que você quer saber?")

                .withShouldEndSession(false)

                .getResponse();

        }



        try {

            // Limpeza básica do input

            userInput = userInput.toLowerCase()

                .replace(/^(pergunta|responda|quem é|o que é|onde fica|como funciona|pesquise sobre) /g, "")

                .trim();



            console.log("Pergunta capturada:", userInput);



            const responseText = await callGemini(userInput);

            

            // Limpa o texto para a Alexa ler corretamente

            const cleanText = responseText

                .replace(/[*_#]/g, '')

                .replace(/(\r\n|\n|\r)/gm, " ")

                .trim();



            // O SEGREDO ESTÁ AQUI: O .speak() precisa terminar com a pergunta

            const finalSpeech = cleanText + ". Algo mais, senhor?";



            return handlerInput.responseBuilder

                .speak(finalSpeech) 

                .reprompt("Ainda estou à disposição. Algo mais?") // O reprompt é o "backup"

                .withShouldEndSession(false) // ISSO mantém o anel de luz aceso

                .getResponse();



        } catch (error) {

            console.error("ERRO NO NÚCLEO:", error);

            return handlerInput.responseBuilder

                .speak("Tive um problema ao conectar com a IA. Deseja tentar outra pergunta?")

                .reprompt("Ainda estou aqui.")

                .withShouldEndSession(false)

                .getResponse();

        }

    }

};


async function callGemini(prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${GEMINI_API_KEY}`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{
                role: "user",
                parts: [{ text: "Responda em uma frase curta ou lista simples de no máximo 3 itens: " + prompt }]
            }],
            generationConfig: {
                maxOutputTokens: 100, // Se passar disso, ele corta. Isso economiza tempo.
                temperature: 0.1      // Deixa ele mais 'robótico' e rápido
            }
        })
    });

    if (!response.ok) throw new Error(`Erro: ${response.status}`);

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

        return handlerInput.responseBuilder

            .speak("Sistema encerrado. Até logo, senhor.")

            .withShouldEndSession(true) // Aqui sim ele deve encerrar

            .getResponse();

    }

};



const ErrorHandler = {

    canHandle() { return true; },

    handle(handlerInput, error) {

        console.log(`~~~~ Error: ${error.stack}`);

        return handlerInput.responseBuilder

            .speak("Desculpe, mestre. Tive um erro interno. Pode repetir?")

            .reprompt("Estou aguardando sua pergunta.")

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