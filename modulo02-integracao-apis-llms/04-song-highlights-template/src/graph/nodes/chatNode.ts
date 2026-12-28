import type { Runtime } from '@langchain/langgraph';
import { OpenRouterService } from '../../services/openrouterService.ts';
import type { GraphState } from '../graph.ts';
import { ChatResponseSchema, getSystemPrompt, getUserPromptTemplate } from '../../prompts/v1/chatResponse.ts';
import { AIMessage, HumanMessage } from 'langchain';
import { PreferencesService } from '../../services/preferencesService.ts';

export function createChatNode(
  llmClient: OpenRouterService,
  preferencesService: PreferencesService
) {
  return async (state: GraphState, runtime?: Runtime): Promise<Partial<GraphState>> => {
    // aqui vai pegar os dados já salvos do usuário na conversa
    const userId = String(runtime?.context?.userId || state.userId || 'unknown');
    // aqui vai pegar as preferências especificamente
    const userContext = state.userContext ?? await preferencesService.getBasicInfo(userId);
    const systemPrompt = getSystemPrompt(userContext);

    // Determina quais as mensagens são do usuário e quais são da IA
    const conversationHistory = state.messages
      .map(msg => `${HumanMessage.isInstance(msg) ? 'User' : 'AI'}: ${msg.content}`)
      .join('\n')

    // Pega a última mensagem do usuário para gerar o prompt
    const userMessage = state.messages.at(-1)?.text as string;
    const userPrompt = getUserPromptTemplate(
      userMessage,
      conversationHistory
    );

    const result = await llmClient.generateStructured(
      systemPrompt,
      userPrompt,
      ChatResponseSchema
    );

    if (!result.success || !result.data) {
      console.error('❌ Falha ao gerar resposta:', result.error);
      return {
        messages: [
          new AIMessage('Desculpe, encontrei um erro. Pode tentar novamente?')
        ]
      }
    }

    const response = result.data;

    return {
      messages: [
        new AIMessage(response.message)
      ],
      extractedPreferences: response.shouldSavePreferences ? response.preferences : undefined,
      needsSummarization: false,
    };
  };
}
