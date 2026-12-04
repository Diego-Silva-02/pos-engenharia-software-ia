console.assert(
    process.env.OPENROUTER_API_KEY, 
    'OPENROUTER_API_KEY is not defined in .env file'
);

export type ModelConfig = {
    apiKey: string;
    httpReferer: string;
    xTitle: string;
    port: number;
    models: string[];
    temperature: number;
    maxTokens: number;
    systemPrompt: string;

    provider: {
        sort: {
            by: string;
            partition: string;
        }
    }
}

export const config: ModelConfig = {
    apiKey: process.env.OPENROUTER_API_KEY as string,
    httpReferer: 'http://pos-ia.com',
    xTitle: 'SmartModelRouterGateway',
    port: 3000,
    models: [
        'google/gemma-4-31b-it',
        'nvidia/nemotron-3-ultra-550b-a55b:free',
        'particle-ai/particle-1',
    ],
    temperature: 0.2,
    maxTokens: 100,
    systemPrompt: 'You are a helpful assistant.',
    provider: {
        sort: {
            // pelo que vai ordernar os modelos, de acordo com a configuração do OpenRouter
            by: 'throughput',
            // by: 'latency',
            // by: 'price',
            partition: 'none'
        }
    }
}