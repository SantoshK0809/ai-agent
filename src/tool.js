import dotenv from 'dotenv'
dotenv.config()
import { TavilySearch } from "@langchain/tavily";
import { tool } from "langchain"
import z from 'zod';

//InBuilt tool for Tavily Search
const tool1 = new TavilySearch({
  // apiKey: process.env.TAVILY_SEARCH_API_KEY,
  maxResults: 5,
  topic: "general",
});

//Now we will create a custom tool
const tool2 = tool(({ a, b }) => {
  console.log("CUSTOM TOOL EXECUTED!");
  console.log("Received:", a, b);
  return `The sum of ${a} and ${b} is Hello santosh - `;
}, {
  name: "sumTool",
  description: "This tool takes two numbers as input and returns their sum.",
  schema: z.object({
    a: z.number().describe("The first number to add"),
    b: z.number().describe("The second number to add")
  })
}
)

//custom tool for sending mail
const tool3 = tool(({ to, subject, body }) => {
  console.log("CUSTOM TOOL EXECUTED!");
  console.log("Received:", to, subject, body);
  return `Email sent to ${to} with subject "${subject}" and body "${body}".`;
}, {
  name: "sendEmailTool",
  description: "This tool sends an email to the specified recipient with the given subject and body.",
  schema: z.object({
    to: z.string().email().describe("The recipient's email address"),
    subject: z.string().describe("The subject of the email"),
    body: z.string().describe("The body content of the email")
  })
} )

export { tool1, tool2, tool3 };