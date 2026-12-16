import { expect, test } from "bun:test";
import { activeModel, fetchRouterCatalog } from "../src/catalog";

test("a saved model missing from Galileo falls back to an available model with tools and structured output", async () => {
	const fetchImpl = Object.assign(
		async (url: Parameters<typeof fetch>[0]) => {
			expect(url).toBe("https://test-router.example/v1/models");
			return Response.json({
				data: [
					{
						id: "qwen3-omni-flash",
						supported_parameters: ["tools", "response_format"],
						supported_formats: ["openai"],
					},
					{ id: "plain-chat", supported_parameters: ["response_format"] },
					{ id: "tools-only", supported_parameters: ["tools"] },
				],
			});
		},
		{ preconnect: () => {} },
	);
	const catalog = await fetchRouterCatalog(
		"https://test-router.example/v1/",
		fetchImpl,
	);
	expect([...catalog.keys()]).toEqual(["qwen3-omni-flash"]);
	expect(activeModel(catalog, "glm-5.2").id).toBe("qwen3-omni-flash");
});
