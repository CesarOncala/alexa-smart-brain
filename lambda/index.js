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
    // Lista de modelos para tentar em sequência caso um falhe
    const models = [
        "gemini-3.1-flash-lite-preview",
        "gemini-flash-latest"
    ];

    let lastError;

    for (const modelName of models) {
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${GEMINI_API_KEY}`;
            
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        role: "user", // Adicionado role explicitamente
                        parts: [{ text: "Responda como o Jarvis, de forma curta e em português: " + prompt }]
                    }],
                    generationConfig: {
                        maxOutputTokens: 200, // Limita para ser rápido na Alexa
                        temperature: 0.7
                    }
                })
            });

            if (!response.ok) {
                const errorLog = await response.json();
                console.error(`Erro no modelo ${modelName}:`, JSON.stringify(errorLog));
                continue; // Tenta o próximo modelo da lista
            }

            const data = await response.json();
            
            // Validação da estrutura de resposta do Gemini 3.1
            if (data.candidates && data.candidates[0].content && data.candidates[0].content.parts) {
                return data.candidates[0].content.parts[0].text;
            }
        } catch (err) {
            lastError = err;
            console.error(`Falha catastrófica no modelo ${modelName}:`, err);
        }
    }

    throw new Error(lastError || "Nenhum modelo disponível respondeu.");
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