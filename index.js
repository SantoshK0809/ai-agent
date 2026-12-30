import dotenv from 'dotenv'
dotenv.config();
import express from 'express'
import { ChatGroq } from "@langchain/groq"
import { tool1 } from './src/tool.js';
import { tool2, tool3 } from './src/tool.js';
import { createAgent } from 'langchain';
import { ToolNode } from "@langchain/langgraph/prebuilt"
import { MessagesAnnotation, StateGraph } from '@langchain/langgraph';

const app = express();
const port = process.env.PORT || 4000;

app.use(express.json());

const tools = [tool1, tool2, tool3];

const llm = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: "openai/gpt-oss-120b"
}).bindTools(tools);

const toolNode = new ToolNode(tools)

const agent = async (state) => {
    const result = await llm.invoke(
        state.messages
    )
    return {
        // messages: result.messages
        messages: [result]
    }
}

const shouldInvokeAgent = async (state) => {
    // console.log("Checking if agent should be invoked with state:", state);
    // if (state.messages && state.messages.length > 0) {
    //     return "toolNode";
    // } else {
    //     return "__end__";
    // }

    const lastMessage = state.messages.at(-1);
    console.log("Checking if agent should be invoked with state:", lastMessage);

    if (lastMessage.tool_calls?.length > 0) {
        return "toolNode";
    }

    return "__end__";
}

const graph = new StateGraph(MessagesAnnotation)
    .addNode("agent", agent)
    .addNode("toolNode", toolNode)
    .addEdge("__start__", "agent")
    .addConditionalEdges("agent", shouldInvokeAgent)
    .addEdge("toolNode", "agent")
    .compile()

app.post('/chat-graph', async (req, res) => {
    try {
        const { prompt } = req.body;
        const response = await graph.invoke({
            messages: [
                {
                    role: "user",
                    content: prompt
                }
            ]
        });

        const finalAnswer = response.messages.at(-1).content;
        // console.log('Response from agent -' + response.messages);

        return res.json({
            message: "Response returned successfully.",
            response: finalAnswer
        })
    } catch (error) {
        console.log(`Something went wrong - ${error}`)
        console.error(error.stack);
        return res.status(500).json({
            message: "Internal server error"
        });
    }
})

app.post('/chat', async (req, res) => {
    try {
        const { prompt } = req.body;

        const agent = new createAgent({
            model: llm,
            tools: [tool1, tool2, tool3],
            // apiKey: process.env.GROQ_API_KEY
        });
        // const response = await agent.invoke(prompt);

        const response = await agent.invoke({
            messages: [
                {
                    role: "user",
                    content: prompt
                }
            ]
        });
        console.log('Response from agent -' + response.messages);
        console.dir(response.messages, { depth: null });

        const finalAnswer = response.messages.at(-1).content;
        console.log('Final Answer - ' + finalAnswer);
        return res.json({
            message: "Response returned successfully.",
            response: finalAnswer
        })

    } catch (error) {
        console.log(`Something went wrong - ${error}`)
        return res.status(500).json({
            message: "Internal server error"
        });
    }
})

app.listen(port, () => {
    console.log(`Listening on port - ${port}`);
})