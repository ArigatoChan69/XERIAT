import { launch } from "./browser.mjs";
import assert from "node:assert/strict";
const { browser, page, click, set, snap, drive } = await launch(960, 540);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
	await click("settings");
	await set("quality", 0);
	await click("back");
	for (const car of [0, 1]) {
		await drive(car, car ? 2 : 0, car ? 4 : 2);
		await page.keyboard.down("w");
		await page.waitForFunction(() => window.xeriat.snapshot.speed > 3);
		await page.keyboard.down("a");
		await page.waitForFunction(() => window.xeriat.snapshot.steering < -0.05);
		await page.keyboard.up("a");
		await page.keyboard.up("w");
		await page.keyboard.press("c");
		const a = await snap();
		assert.equal(a.cfg.car, car);
		assert.equal(a.cfg.quality, 0);
		assert.equal(a.state.cam, 1);
		assert.equal(a.audio, "running");
		assert(a.state.meters > 0);
		if (car) assert(a.wet > 0.35);
		await page.keyboard.down("s");
		await page.waitForFunction(
			() => Math.abs(window.xeriat.snapshot.speed) < 0.15,
		);
		await page.keyboard.up("s");
		await page.keyboard.press("p");
		await click("save");
		await click("exit");
		await click("continue");
		await page.waitForFunction(() => window.xeriat.snapshot.screen === "drive");
		const b = await snap();
		assert(b.state.meters >= a.state.meters);
		console.log("Car", car, "saved at", b.state.s, "m, audio", b.audio);
		await page.keyboard.press("p");
		await click("exit");
	}
	// Place a saved car just before the end to exercise the real arrival handler.
	await page.evaluate(() => {
		const a = JSON.parse(localStorage["xeriat-save-0"]);
		a.state.s = 533939;
		a.motion.v = 4;
		localStorage["xeriat-save-0"] = JSON.stringify(a);
	});
	await click("continue");
	await page.keyboard.down("w");
	await page.waitForFunction(() => window.xeriat.snapshot.screen === "arrival");
	assert.deepEqual(errors, []);
	console.log("Arrival OK");
} finally {
	await browser.close();
}
