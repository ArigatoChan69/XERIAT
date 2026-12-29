import { chromium } from "playwright";
export async function launch(width = 1280, height = 720) {
	const browser = await chromium.launch({
		executablePath: process.env.CHROME || "/usr/bin/chromium",
		headless: true,
		args: [
			"--no-sandbox",
			"--enable-unsafe-swiftshader",
			"--disable-dev-shm-usage",
			"--autoplay-policy=no-user-gesture-required",
		],
	});
	const page = await browser.newPage({ viewport: { width, height } });
	page.on("pageerror", (e) => console.error(e));
	page.on("console", (m) => {
		if (m.type() === "error") console.error(m.text());
	});
	page.setDefaultTimeout(50000);
	await page.goto(process.env.URL || "http://127.0.0.1:5173/");
	await page.waitForFunction(() => window.xeriat?.snapshot.screen === "home");
	const click = async (id) => {
		await page.waitForSelector('[data-do="' + id + '"]');
		return page.evaluate(
			(id) => document.querySelector('[data-do="' + id + '"]').click(),
			id,
		);
	};
	const set = (id, value) =>
		page.evaluate(
			([id, v]) => {
				const el = document.querySelector('[data-key="' + id + '"]');
				el.value = v;
				el.dispatchEvent(new Event("change", { bubbles: true }));
			},
			[id, String(value)],
		);
	const snap = () => page.evaluate(() => window.xeriat.snapshot);
	const shot = async (name) => {
		await page.waitForTimeout(550);
		await page.screenshot({
			path: ".cache/" + name + ".jpg",
			quality: 94,
			timeout: 60000,
		});
	};
	async function drive(car, cp, weather = 2, mode = 0) {
		await click("new");
		for (const [k, v] of Object.entries({ car, checkpoint: cp, mode, weather }))
			await set(k, v);
		await click("start");
		await page.waitForFunction(() => window.xeriat.snapshot.screen === "drive");
	}
	return { browser, page, click, set, snap, shot, drive };
}
