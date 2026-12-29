import { MCPAdapter } from "@langchain/mcp-adapters";

export const getMCPTools = async () => {
    // forma antiga de fazer conexão MCP (v1)
    // const mcpClient = new MultiServerMCPClient({
    //     filesystem: {
    //         transport: 'stdio',
    //         command: 'npx',
    //         args: [
    //             '-y',
    //             '@modelcontextprotocol/server-filesystem',
    //             process.cwd()
    //         ]
    //     }
    // })

    // return mcpClient.getTools();

    // forma nova de fazer conexão MCP (v2)
    const mcpClient = new MCPAdapter({
        servers: {
            filesystem: {
                transport: 'stdio',
                command: 'npx',
                args: [
                    '-y',
                    '@modelcontextprotocol/server-filesystem',
                    process.cwd()
                ]
            }
        }
    });

    // pega as ferramentas injetadas para documentar e pôr no prompt
    const tools = await mcpClient.listTools();
    return { mcpClient, tools };
}