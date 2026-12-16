import { expect, test } from "@playwright/test";
import { mockApi, ownedWallet, walletUser } from "./support";

const id = "489c6c80-ad54-431f-93ad-cb66919844f9";
const approval = {
	id,
	kind: "hire",
	status: "pending",
	agentId: null,
	tokenId: "7",
	amount: "1000000000000000",
	reason: "CHAT_NEEDS_OWNER",
	requestedAt: "2026-11-13T14:30:00.000Z",
	decidedAt: null,
};

test("the owner reviews a hiring request and follows the escrow job after approving", async ({
	page,
}) => {
	await mockApi(page, { user: walletUser, wallets: [ownedWallet] });
	let approved = false;
	await page.route("**/rpc/approvals/list", (route) =>
		route.fulfill({
			json: { json: { approvals: approved ? [] : [approval] }, meta: [] },
		}),
	);
	await page.route("**/rpc/approvals/get", (route) =>
		route.fulfill({
			json: {
				json: {
					...approval,
					status: approved ? "done" : "pending",
					chainJobId: approved ? "101" : null,
					hire: approved
						? null
						: {
								task: "Write one sentence about escrow.",
								criteria: "Describe when funds are released.",
							},
				},
				meta: [],
			},
		}),
	);
	await page.route("**/rpc/approvals/decide", async (route) => {
		expect(route.request().postDataJSON()).toMatchObject({
			json: { id, approve: true },
		});
		approved = true;
		await route.fulfill({
			json: { json: { ...approval, status: "approved" }, meta: [] },
		});
	});

	await page.goto("/approvals");
	await page
		.getByRole("link", { name: "Review hiring request for Agent #7" })
		.click();
	await expect(
		page.getByText("Write one sentence about escrow."),
	).toBeVisible();
	await expect(page.getByText("Escrow amount: 0.001 0G")).toBeVisible();
	await page.getByRole("button", { name: "Approve", exact: true }).click();
	await expect(
		page.getByRole("link", { name: "Open job #101" }),
	).toHaveAttribute("href", "/jobs/101");
});
