import type { GraphState } from '../state.ts';
import { AIMessage } from '@langchain/core/messages';
import { OpenRouterService } from '../../services/openrouterService.ts';
import { PromptTemplate } from '@langchain/core/prompts';
import { getUser, prompts } from '../../config.ts';

export const createChatNode = (openRouterService: OpenRouterService) => {
    return async (state: GraphState): Promise<Partial<GraphState>> => {
        try {
            // only for LangSmith Studio - set defaults if not present
            if(!state.user) {
                state.user = getUser('ananeri')!;
                state.guardrailsEnabled = false;
            }

            const userPrompt = state.messages.at(-1)?.text!;
            // importando o template para mandar
            const template = PromptTemplate.fromTemplate(prompts.system)
            // alterando os valores que são mandados no template
            const systemPrompt = await template.format({
                USER_NAME: state.user.displayName,
                USER_ROLE: state.user.role,
            });
            // exemplo abaixo é mais inseguro!!
            // const systemPrompt = prompts.system
            //  .replace('{USER_ROLE}', state.user.role);
            //  .replace('{USER_NAME}', state.user.displayName);

            // Por isso, use sempre o PromptTemplate caso não vá usar JsonPrompt!!!
            
            const response = await openRouterService.generate(
                systemPrompt,
                userPrompt,
            );

            return {
                messages: [new AIMessage(response)],
            };
        } catch (error) {
            console.error('Chat node error:', error);
            return {
                messages: [new AIMessage('I apologize, but I encountered an error processing your request. Please try again later.')],
            };
        }
    }
}
