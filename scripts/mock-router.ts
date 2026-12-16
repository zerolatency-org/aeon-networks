// scripts/mock-router.ts
// Loopback-only simulated inference for the local hiring demo.
import { DEFAULT_MODEL } from "../packages/harness/src/catalog";
import {
	type Reply,
	startMockRouter,
} from "../packages/harness/src/mock-router";

type Message = {
	role: string;
	content?: string;
	tool_calls?: { function: { name: string } }[];
};

function reply(body: Record<string, unknown>): Reply {
	const messages = (body.messages ?? []) as Message[];
	const prompt =
		messages.findLast((message) => message.role === "user")?.content ?? "";
	const instructions =
		messages.find((message) => message.role === "system")?.content ?? "";
	const toolCall = messages.findLast(
		(message) => message.role === "assistant" && message.tool_calls?.length,
	)?.tool_calls?.[0]?.function.name;
	const lastMessage = messages.at(-1);
	const output =
		lastMessage?.role === "tool" && lastMessage.content
			? JSON.parse(lastMessage.content)
			: undefined;

	if (instructions.includes("You are Aeon's evaluator")) {
		return {
			text: [
				JSON.stringify({
					verdict: "pass",
					score: 1,
					failedCriteria: [],
					reasons: "Scripted local demo verdict",
				}),
			],
		};
	}
	if (instructions.includes("hired for job")) {
		return {
			text: ["Escrow holds funds until the agreed work is accepted."],
			trace: "10",
		};
	}
	if (output && toolCall === "market_hire") {
		const responses: Record<string, string> = {
			hired: "The hire was placed.",
			pending_approval: "The hire is waiting for your approval.",
			denied: "The spending policy blocked the hire.",
		};
		return {
			text: [responses[output.status] ?? "The hire could not be placed."],
		};
	}
	if (Array.isArray(output) && toolCall === "market_search") {
		const agents = output as { tokenId: string; name: string }[];
		const tokenId = prompt.match(/#(\d+)/)?.[1];
		const agent = tokenId
			? agents.find((item) => item.tokenId === tokenId)
			: (agents.find((item) =>
					prompt.toLowerCase().includes(item.name.toLowerCase()),
				) ?? agents[0]);
		if (!agent)
			return { text: ["No matching provider is listed in the marketplace."] };
		return {
			tool: "market_hire",
			args: {
				tokenId: agent.tokenId,
				task: prompt.replace(/<\/?instruction>/g, "").trim(),
				criteria: "Return the requested deliverable.",
			},
		};
	}
	if (
		prompt.startsWith("<instruction>") ||
		/\b(hire|delegate)\b/i.test(prompt)
	) {
		return { tool: "market_search", args: {} };
	}
	return {
		text: [
			"I am the local mock of the 0G Router. Ask me to hire a listed agent to try the demo.",
		],
		trace: "777",
	};
}

const port = Number(process.env.AEON_MOCK_ROUTER_PORT ?? 0);
const router = startMockRouter({
	port,
	reply,
	models: [DEFAULT_MODEL],
	recordRequests: false,
});
console.log(`ROUTER_BASE_URL=${router.url}`);
