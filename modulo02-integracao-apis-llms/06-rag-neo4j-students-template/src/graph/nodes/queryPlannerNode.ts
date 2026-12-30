import { getSystemPrompt, getUserPromptTemplate, QueryAnalysisSchema } from '../../prompts/v1/queryAnalyzer.ts';
import { OpenRouterService } from '../../services/openrouterService.ts';
import type { GraphState } from '../graph.ts';

export function createQueryPlannerNode(llmClient: OpenRouterService) {

  return async (state: GraphState): Promise<Partial<GraphState>> => {

    try {
      const systemPrompt = getSystemPrompt();
      const userPrompt = getUserPromptTemplate(state.question!);
      const { data, error } = await llmClient.generateStructured(
        systemPrompt,
        userPrompt,
        QueryAnalysisSchema
      );

      if(error) {
        console.log('⚠️  Failed to analyze query, assuming simple');
        return {
          ...state,
          error,
          isMultiStep: false,
        }
      }

      // caso sejam multiplas perguntas, retorna as multiplas perguntas para que sejam tratadas uma a uma
      if(data?.requiresDecomposition && !!data.subQuestions?.length) {
        const subQuestionsFormatted = data.subQuestions
          .map((q: string, i: number) => `\n   ${i + 1}. ${q}`)
          .join('');
        
        console.log(`📊 Complex query - ${data.subQuestions.length} steps:${subQuestionsFormatted}`);

        return {
          isMultiStep: false,
          // isMultiStep: true, // TODO: Temporário para não ficar dando erro durante a implementação
          subQuestions: data.subQuestions,
          currentStep: 0,
          subQueries:[],
          subResults: []
        }
      }

      return {
        ...state,
      };
    } catch (error: any) {
      console.error('❌ Error analyzing query:', error.message);
      return {
        ...state,
        isMultiStep: false,
      };
    }
  }
}
