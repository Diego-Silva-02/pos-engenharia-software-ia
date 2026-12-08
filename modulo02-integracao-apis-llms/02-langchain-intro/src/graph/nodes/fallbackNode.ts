import { AIMessage } from "langchain";
import { type GraphState } from "../graph.ts";

export function fallbackNode(state: GraphState): GraphState {
    const message = "Unknown command. Try 'make this message uppercase' or 'make this message lowercase'.";
    const fallbackMessage = new AIMessage(message).content.toString();

    return {
        ...state,
        output: fallbackMessage,
        messages: [
            ...state.messages,
        ],
    };
}