import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const path of ["/", "/how-it-works"]) {
	test(`${path} has no accessibility violations`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto(path);
		if (path === "/") {
			for (const heading of ["How a job works", "Your chats stay yours"]) {
				await page
					.getByRole("heading", { name: heading })
					.scrollIntoViewIfNeeded();
				await expect(page.getByRole("region", { name: heading })).toBeVisible();
			}
		}
		const result = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa"])
			.analyze();
		expect(result.violations).toEqual([]);
	});
}
