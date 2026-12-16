# Smart Brain: skill de Alexa com LLM

Skill de Alexa em português que responde perguntas livres usando um modelo de linguagem (Llama 3.3 70B via Groq) em vez das respostas padrão da assistente. Backend em Node.js com o ASK SDK, rodando em AWS Lambda.

> 🇺🇸 English version below.

## Funcionalidades

- Nome de invocação **"smart brain"** (ex.: "Alexa, abrir smart brain").
- `ChatIntent` com um slot de texto livre (`searchQuery`) que captura a pergunta do usuário (frases como "me fala ...", "você ...").
- A pergunta é enviada à Groq (`llama-3.3-70b-versatile`); a resposta tem markdown e quebras de linha removidos antes de ser falada.
- Conversa contínua: a sessão fica aberta após cada resposta ("Algo mais, Senhor?") e o histórico das últimas mensagens é mantido em memória para dar contexto às perguntas seguintes.
- Cancelar/Parar encerra a sessão com uma mensagem de despedida.
- Há também um cliente para o Google Gemini (`lambda/gemini-ia.js`), que está no projeto mas não é chamado pelo handler atual.

## Tecnologias

Node.js · Alexa Skills Kit (ASK SDK Core) · AWS Lambda · Groq API (Llama 3.3 70B) · Google Gemini API

## Arquitetura

```
skill-package/
  skill.json                           manifesto da skill (pt-BR)
  interactionModels/custom/pt-BR.json  modelo de interação (invocação, intents, slots)
lambda/
  index.js        handlers da Alexa (Launch, ChatIntent, Cancel/Stop, erro)
  groq-ia.js      cliente da Groq com histórico de conversa
  gemini-ia.js    cliente do Gemini (não usado no fluxo atual)
  util.js         helper de URL pré-assinada do S3 (template da Alexa)
```

## Configuração

As chaves ficam em variáveis de ambiente da função Lambda (no console da AWS, em *Configuration > Environment variables*). Para referência, veja `lambda/.env.example`:

| Variável | Uso |
|---|---|
| `GROQ_API_KEY` | Chave da API da Groq, usada pelo `ChatIntent` |
| `GEMINI_API_KEY` | Chave da API do Gemini, usada só se `gemini-ia.js` for ligado ao handler |

Não há chave da OpenAI: a URL `api.groq.com/openai/...` é o endpoint compatível com OpenAI da própria Groq.

## Como rodar

1. Crie uma skill customizada em pt-BR no [Alexa Developer Console](https://developer.amazon.com/alexa/console/ask) (backend Node.js, Alexa-hosted ou Lambda própria).
2. Cole o conteúdo de `skill-package/interactionModels/custom/pt-BR.json` no editor JSON do modelo de interação e faça o build.
3. Envie o código da pasta `lambda/` para a função e instale as dependências:
   ```bash
   cd lambda
   npm install
   ```
4. Defina as variáveis de ambiente da seção acima.
5. Teste na aba *Test* do console ou num Echo: "Alexa, abrir smart brain".

O código usa o `fetch` global, então o runtime da Lambda precisa ser Node.js 18 ou mais novo.

---

## 🇺🇸 English

Portuguese-language Alexa skill ("smart brain") that answers free-form questions with an LLM instead of Alexa's default answers. A `ChatIntent` captures the user's question in a free-text slot, sends it to Groq (`llama-3.3-70b-versatile`), strips markdown and speaks the reply, keeping the session open and a short in-memory chat history for follow-up questions. Built with Node.js and the ASK SDK on AWS Lambda. A Google Gemini client is included but not wired to the handler.

**Configuration:** set `GROQ_API_KEY` (and optionally `GEMINI_API_KEY`) as Lambda environment variables; see `lambda/.env.example`.

**Run:** create a pt-BR custom skill in the Alexa Developer Console, paste `skill-package/interactionModels/custom/pt-BR.json` into the interaction model, deploy `lambda/` (`npm install`) to a Node.js 18+ Lambda, and say "Alexa, abrir smart brain".
