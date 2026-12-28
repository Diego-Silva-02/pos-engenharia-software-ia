import type { Runtime } from '@langchain/langgraph';
import { OpenRouterService } from '../../services/openrouterService.ts';
import type { GraphState } from '../graph.ts';
import { ChatResponseSchema, getSystemPrompt, getUserPromptTemplate } from '../../prompts/v1/chatResponse.ts';
import { AIMessage, HumanMessage } from 'langchain';
import { PreferencesService } from '../../services/preferencesService.ts';
import { config } from '../../config.ts';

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

    // Calculate if summarization is needed based on total message count
    // After summarization, we keep 2 messages (1 user + 1 AI)
    // So we trigger summarization when we have 6+ messages (3 exchanges)
    // This gives: initial 2 + 4 new messages = 6 messages total
    const totalMessages = state.messages.length;
    const needsSummarization = totalMessages >= config.maxMessagesToSumary;

    return {
      messages: [
        new AIMessage(response.message)
      ],
      extractedPreferences: response.shouldSavePreferences ? response.preferences : undefined,
      needsSummarization: needsSummarization,
    };
  };
}
