import { OpenRouterService } from '../../services/openrouterService.ts';
import { Neo4jService } from '../../services/neo4jService.ts';
import type { GraphState } from '../graph.ts';
import { CypherQuerySchema, getSystemPrompt, getUserPromptTemplate } from '../../prompts/v1/cypherGenerator.ts';
import { SALES_CONTEXT } from '../../prompts/v1/salesContext.ts';

// Pegando o step em que estiver e passando paro o próximo
function getCurrentStepQuestion(state: GraphState) {
  if(!state.isMultiStep || !state.subQuestions?.length || state.currentStep === undefined) {
    return null;
  }

  // validando se já passou do total de steps determinado
  if (state.currentStep >= state.subQuestions.length) {
    return null;
  }

  return {
    question: state.subQuestions[state.currentStep],
    stepNumber: state.currentStep + 1
  }
}

export function createCypherGeneratorNode(
  llmClient: OpenRouterService,
  neo4jService: Neo4jService,
) {

  return async (state: GraphState): Promise<Partial<GraphState>> => {
    try {
      const stepInfo = getCurrentStepQuestion(state);
      // Pega a question que está sendo trabalhada no momento (se for complexa)
      // Pega a pergunta do cliente (se for simples)
      const targetQuestion = stepInfo?.question ?? state.question!;

      if (stepInfo) {
        const totalSteps = state.subQuestions?.length ?? 0;
        console.log(`🤖 Generating Cypher query for step ${stepInfo.stepNumber}/${totalSteps}: "${targetQuestion}"`);
      } else {
        console.log('🤖 Generating Cypher query...');
      }

      const schema = await neo4jService.getSchema();
      // gerando o prompt do sistema com o schema definido e as regras de negócio no context
      const systemPrompt = await getSystemPrompt(schema, SALES_CONTEXT);
      const userPrompt = await getUserPromptTemplate(targetQuestion);

      // gerando os dados de query com os prompts e o schema
      const { data, error } = await llmClient.generateStructured(
        systemPrompt,
        userPrompt,
        CypherQuerySchema
      );

      if(error) {
        return {
          error: `Failed to generate query: ${error ?? 'Unknown error'}`,
        }
      }

      console.log(`✅ Generated Cypher query: ${data?.query}`);
      // atualizando as queries (adicionando a nova as que já existem para serem executadas uma a uma)
      if(state.isMultiStep && state.subQueries?.length) {
        return {
          query: data?.query,
          subQueries: [...state.subQueries, data?.query ?? ""]
        }
      }

      return {
        query: data?.query,
      };
    } catch (error: any) {
      console.error('Error generating Cypher query:', error.message);
      return {
        ...state,
        error: `Failed to generate query: ${error.message}`,
      };
    }
  };
}
