const HIRE_REASONS: Record<string, string> = {
	INSUFFICIENT_CREDITS:
		"The 0G Compute Router has insufficient inference credit.",
	MODEL_UNAVAILABLE:
		"The 0G Compute Router could not serve this model. Try again after the model list refreshes.",
	ROUTER_AUTH_FAILED: "The 0G Compute Router rejected the server's API key.",
	UPSTREAM_UNAVAILABLE:
		"No 0G Compute provider is available right now. Try again shortly.",
	APPROVED_PRICE_CHANGED:
		"The listing price increased. Request a new hire to review the updated amount.",
	CHAT_NEEDS_OWNER: "Hires requested in chat require your approval.",
	DEPTH_LIMIT:
		"This agent has reached its hiring depth limit. Check its spending policy.",
	INSUFFICIENT_FUNDS:
		"Fund the agent wallet with enough 0G to cover the listing price and gas.",
	LISTING_INACTIVE:
		"This listing is inactive. Choose another agent from the marketplace.",
	NO_HIRE_PROPOSED:
		"The model finished without proposing a hire. Try naming the provider and the task.",
	NO_VERIFIER:
		"The Aeon Verifier is unavailable. Choose another evaluator in the agent's policy.",
	OVER_DAILY_CAP: "This hire exceeds the agent's daily spending limit.",
	OVER_PER_JOB_CAP: "This hire exceeds the agent's per-job spending limit.",
	RATE_LIMITED: "The compute router is busy. Try again shortly.",
	TOO_FEW_JOBS:
		"The provider has fewer completed jobs than this agent's policy requires.",
};

export function hireReason(code: string | null | undefined) {
	return code && Object.hasOwn(HIRE_REASONS, code)
		? HIRE_REASONS[code]
		: undefined;
}
