import { launch } from "./browser.mjs";
const { browser, page, click, drive, shot } = await launch();
try {
	if (!process.env.REGIONS_ONLY) {
		await shot("xeriat-banner");
		await click("map");
		await shot("route-map");
		await click("back");
		await drive(0, 0);
		await shot("port-dickson");
		await page.keyboard.down("w");
		await page.keyboard.press("c");
		await page.waitForTimeout(1500);
		await shot("cockpit");
		await page.keyboard.up("w");
		await page.keyboard.press("p");
		await click("exit");
		await click("car");
		await shot("myvi");
		await click("car");
		await shot("civic-fc");
	}
	for (const [cp, mode, filename] of [
		[3, 0, "kuala-lumpur"],
		[5, 0, "mountain-road"],
		[10, 0, "kelantan"],
		[12, 0, "kota-bharu"],
		[2, 3, "night-driving"],
		[7, 2, "monsoon"],
		[1, 0, "telemetry"],
	]) {
		if (process.env.REGIONS_ONLY && [3, 5].includes(cp)) continue;
		await drive(cp % 2, cp, 2, mode);
		if (filename === "telemetry") await page.keyboard.press("t");
		await page.keyboard.down("w");
		await page.waitForTimeout(2200);
		await shot(filename);
		await page.keyboard.up("w");
		await page.keyboard.press("p");
		await click("exit");
	}
} finally {
	await browser.close();
}
