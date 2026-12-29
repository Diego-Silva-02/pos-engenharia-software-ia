import { PromptTemplate } from '@langchain/core/prompts';
import { OpenRouterService } from '../../services/openrouterService.ts';
import type { GraphState } from '../state.ts';
import { prompts } from '../../config.ts';

export const createGuardrailsCheckNode = (openRouterService: OpenRouterService) => {
    return async (state: GraphState): Promise<Partial<GraphState>> => {
        try {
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

            const msg = systemPrompt.concat('\n', userPrompt);

            const result = await openRouterService.checkGuardRails(
                msg,
                state.guardrailsEnabled
            );

            return {
                guardrailCheck: result,
            };
        } catch (error) {
            console.error('Guardrails check failed:', error);

            return {
                guardrailCheck: {
                    reason: 'Guardrail service unavailable - request bloqued for safety',
                    safe: false,
                },
            };
        }
    }
}
