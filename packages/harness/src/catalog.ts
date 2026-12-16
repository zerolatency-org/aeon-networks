// packages/harness/src/catalog.ts
// Models an agent may use. Prices are only a fallback for when a response carries no
// x_0g_trace billing (the Router normally reports the exact cost per request).

export type ModelInfo = {
	id: string;
	label: string;
	toolCalling: boolean;
	/** neuron per input / output token, when known */
	inputPrice?: bigint;
	outputPrice?: bigint;
};

export type Catalog = ReadonlyMap<string, ModelInfo>;

export function defineCatalog(models: ModelInfo[]): Catalog {
	return new Map(models.map((m) => [m.id, m]));
}

/** Testnet default. Check pc.testnet.0g.ai for the current model list and prices. */
export const DEFAULT_CATALOG = defineCatalog([
	{ id: "glm-5.2", label: "GLM 5.2", toolCalling: true },
	{
		id: "qwen3-omni-flash",
		label: "Qwen3 Omni Flash",
		toolCalling: true,
		inputPrice: 1170000000000n,
		outputPrice: 4710000000000n,
	},
]);

export const DEFAULT_MODEL = "qwen3-omni-flash";

export class UnknownModelError extends Error {
	constructor(readonly model: string) {
		super(`UNKNOWN_MODEL: ${model}`);
		this.name = "UnknownModelError";
	}
}

export function requireModel(catalog: Catalog, id: string): ModelInfo {
	const m = catalog.get(id);
	if (!m) throw new UnknownModelError(id);
	return m;
}

/** Existing agents can outlive the models they were minted with. */
export function activeModel(catalog: Catalog, savedId: string): ModelInfo {
	const model =
		catalog.get(savedId) ??
		catalog.get(DEFAULT_MODEL) ??
		catalog.values().next().value;
	if (!model) throw new UnknownModelError(savedId);
	return model;
}

/** Load models that can use Aeon's tools and produce evaluator verdicts. */
export async function fetchRouterCatalog(
	baseURL: string,
	fetchImpl: typeof fetch = fetch,
): Promise<Catalog> {
	const response = await fetchImpl(`${baseURL.replace(/\/+$/, "")}/models`, {
		signal: AbortSignal.timeout(4_000),
	});
	if (!response.ok)
		throw new Error(`Router catalog returned HTTP ${response.status}`);
	const payload: unknown = await response.json();
	if (
		!payload ||
		typeof payload !== "object" ||
		!("data" in payload) ||
		!Array.isArray(payload.data)
	) {
		throw new Error("Invalid Router model catalog");
	}
	const available: ModelInfo[] = [];
	for (const item of payload.data) {
		if (
			!item ||
			typeof item.id !== "string" ||
			!Array.isArray(item.supported_parameters)
		)
			continue;
		if (
			!item.supported_parameters.includes("tools") ||
			!item.supported_parameters.includes("response_format")
		)
			continue;
		if (
			Array.isArray(item.supported_formats) &&
			!item.supported_formats.includes("openai")
		)
			continue;
		available.push(
			DEFAULT_CATALOG.get(item.id) ?? {
				id: item.id,
				label: typeof item.name === "string" ? item.name : item.id,
				toolCalling: true,
			},
		);
	}
	if (available.length === 0)
		throw new Error("No compatible models in Router catalog");
	return defineCatalog(available);
}
