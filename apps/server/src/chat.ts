// apps/server/src/chat.ts
// POST /api/agents/:id/chat: stateless chat over SSE. The client sends the recent
// history plus the new message; nothing from the conversation is stored. Only token
// counts and cost go to usage_events.

import type { AeonServices } from "@aeon/api/context";
import { sealContext } from "@aeon/api/routers/agents";
import type { Auth } from "@aeon/auth";
import { fromUtf8 } from "@aeon/crypto/encoding";
import type { Database } from "@aeon/db";
import { agents, agentWallets } from "@aeon/db/schema/aeon";
import { usageEvents } from "@aeon/db/schema/runtime";
import {
	activeModel,
	CostMeter,
	chatRole,
	createRoleAgent,
	defineTools,
	routerErrorCode,
	routerModel,
	walletBalanceTool,
} from "@aeon/harness";
import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import type { Hex } from "viem";
import { z } from "zod";

import { loadHirer, marketTools } from "./hiring";

/** Router spend cap for one chat turn, in neuron (0.01 0G). */
export const CHAT_BUDGET_NEURON = 10n ** 16n;

const ChatBody = z.object({
	messages: z
		.array(
			z.object({
				role: z.enum(["user", "assistant"]),
				content: z.string().min(1).max(8000),
			}),
		)
		.min(1)
		.max(40),
});

const problem = (c: Context, status: 400 | 401 | 404 | 503, code: string) =>
	c.json({ code, message: code }, status);

export function chatHandler(deps: {
	db: Database;
	auth: Auth;
	aeon: AeonServices | null;
}) {
	return async (c: Context) => {
		const session = await deps.auth.api.getSession({
			headers: c.req.raw.headers,
		});
		if (!session) return problem(c, 401, "UNAUTHORIZED");
		const aeon = deps.aeon;
		if (!aeon) return problem(c, 503, "SERVICE_UNAVAILABLE");

		const id = c.req.param("id") ?? "";
		const body = ChatBody.safeParse(await c.req.json().catch(() => null));
		if (!z.string().uuid().safeParse(id).success || !body.success) {
			return problem(c, 400, "BAD_REQUEST");
		}

		const [row] = await deps.db
			.select({ agent: agents, wallet: agentWallets.address })
			.from(agents)
			.innerJoin(agentWallets, eq(agentWallets.agentId, agents.id))
			.where(and(eq(agents.id, id), eq(agents.ownerUserId, session.user.id)));
		if (!row) return problem(c, 404, "NOT_FOUND");
		const { agent, wallet } = row;

		const persona = agent.personaCipher
			? fromUtf8(
					await aeon.box.open(
						new Uint8Array(agent.personaCipher),
						sealContext.persona(wallet),
					),
				)
			: "";
		const model = activeModel(aeon.catalog, agent.model);
		const meter = new CostMeter(model);
		const hirer = await loadHirer(deps.db, aeon, agent.id, {
			hireDepth: 0,
			role: "chat",
		});
		const chat = createRoleAgent({
			role: {
				...chatRole,
				tools: [...chatRole.tools, "market_search", "market_hire"],
				instructions: (ctx, extra) =>
					[
						"When your owner explicitly asks you to hire another agent, search the marketplace, then propose one hire with a concrete task and acceptance criteria. The owner must approve it before it can run. Describe the tool's actual outcome.",
						chatRole.instructions(ctx, extra),
					].join("\n"),
			},
			model: routerModel(aeon.router, model.id, meter),
			tools: defineTools({
				...marketTools(deps.db, aeon, hirer),
				wallet_balance: walletBalanceTool(() =>
					aeon.client.getBalance({ address: wallet as Hex }),
				),
			}),
			ctx: {
				agentId: agent.id,
				tokenId: agent.tokenId,
				ownerUserId: session.user.id,
				role: "chat",
				hireDepth: 0,
				budgetNeuron: CHAT_BUDGET_NEURON,
			},
			meter,
			persona,
		});

		const result = await chat.stream({
			messages: body.data.messages,
			abortSignal: c.req.raw.signal,
		});

		// Record usage once the turn ends (finished, failed or cancelled). Counts only.
		Promise.resolve(result.finishReason)
			.catch((err) => console.error("chat failed", routerErrorCode(err)))
			.finally(async () => {
				await meter.settled();
				await deps.db
					.insert(usageEvents)
					.values({
						userId: session.user.id,
						agentId: agent.id,
						kind: "chat",
						model: model.id,
						promptTokens: meter.inputTokens,
						completionTokens: meter.outputTokens,
						cost: meter.costNeuron(),
						traceId: meter.traceIds[0] ?? null,
					})
					.catch((err) =>
						console.error("usage row failed", (err as Error).name),
					);
			});

		return result.toUIMessageStreamResponse({
			onError: (err) => routerErrorCode(err),
		});
	};
}
