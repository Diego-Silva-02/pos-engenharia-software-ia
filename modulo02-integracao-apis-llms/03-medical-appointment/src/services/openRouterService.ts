import { ChatOpenAI } from "@langchain/openai";
import { config, type ModelConfig } from "../config.ts";
import { z } from "zod/v4";
import { createAgent, HumanMessage, providerStrategy, SystemMessage } from "langchain";

export class OpenRouterService {
    private config: ModelConfig;
    private llmClient: ChatOpenAI;
    constructor(configOverride: ModelConfig) {
        this.config = configOverride ?? config;
        this.llmClient = new ChatOpenAI({
            apiKey: this.config.apiKey,
            modelName: this.config.models.at(0),
            temperature: this.config.temperature,
            configuration: {
                baseURL: 'https://openrouter.ai/api/v1',
                defaultHeaders: {
                    'HTTP-Referer': this.config.httpReferer,
                    'X-Title': this.config.xTitle,
                },
            },

            // aqui vai a configuração do OpenRouter (smart models)
            modelKwargs: {
                models: this.config.models,
                provider: this.config.provider,
            },
        });
    }

    // Aqui retorna os dados estruturados do modelo, que podem ser usados para identificar a intenção do usuário
    async generateStructured<T>(
        systemPrompt: string,
        userPrompt: string,
        // se der erro, utilize z.ZodSchema mesmo (que era o padrão do zod/v3)
        schema: z.ZodType<T> // Aqui é um genérico (T) porque não tá pra saber qual schema vai vir (identify, generateMessage e afins)
    ) {
        // criando um agente dentro do langchain
        try {
            const agent = createAgent({
                model: this.llmClient,
                // tools são os mcps
                tools: [],
                responseFormat: providerStrategy(schema)
            });
    
            const messages = [
                new SystemMessage(systemPrompt),
                new HumanMessage(userPrompt)
            ];
    
            const data = await agent.invoke({ messages });
            
            return {
                success: true,
                data: data.structuredResponse
            }
        } catch (error) {
            console.error('Error OpenRouterService', error);

            return {
                success: true,
                error: error instanceof Error ? 
                    error.message :
                    String(error)
            }
        }
    }
}