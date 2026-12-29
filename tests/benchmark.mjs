import { launch } from "./browser.mjs";
import { writeFileSync } from "node:fs";
import { cpus, platform, release } from "node:os";
const { page, browser, click, drive, set } = await launch(960, 540);
try {
	const rows = [];
	for (const [stage, cp, mode] of [
		["Campus", 0, 0],
		["Expressway", 2, 0],
		["KLCC", 3, 0],
		["Karak", 5, 0],
		["Forest", 8, 0],
		["Monsoon", 7, 2],
		["Night", 2, 3],
		["Kelantan", 11, 0],
		["Wet city", 12, 2],
		["Kota Bharu", 12, 0],
	]) {
		await click("settings");
		await set("quality", 0);
		await click("back");
		await drive(0, cp, 2, mode);
		await page.keyboard.down("w");
		const row = await page.evaluate(async () => {
			const frame = () => new Promise(requestAnimationFrame);
			for (let i = 0; i < 3; i++) await frame();
			const start = await frame(),
				delta = [];
			let last = start;
			for (let i = 0; i < 14; i++) {
				const t = await frame();
				delta.push(t - last);
				last = t;
			}
			const a = window.xeriat.snapshot,
				g = document.querySelector("#view").getContext("webgl2");
			const gpu = g.getExtension("WEBGL_debug_renderer_info");
			delta.sort((a, b) => a - b);
			return {
				durationMs: Math.round(last - start),
				fps: +(14000 / (last - start)).toFixed(2),
				meanMs: +((last - start) / 14).toFixed(2),
				p50Ms: Math.round(delta[7]),
				p95Ms: Math.round(delta[13]),
				heapMB: performance.memory?.usedJSHeapSize / 1048576,
				wasmBytes: a.wasm,
				calls: a.render.calls,
				triangles: a.render.triangles,
				renderer: gpu ? g.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : "unknown",
			};
		});
		await page.keyboard.up("w");
		rows.push({ stage, quality: "Potato", size: "960x540", ...row });
		console.log(stage, row.fps);
		const info = await page.evaluate(() =>
			performance
				.getEntriesByType("resource")
				.map((r) => [r.name.split("/").pop(), r.decodedBodySize]),
		);
		writeFileSync(
			"docs/benchmarks/chromium.json",
			JSON.stringify(
				{
					cpu: cpus()[0].model,
					os: platform() + " " + release(),
					browser: browser.version(),
					rows,
					initial: info.slice(0, 12),
				},
				null,
				2,
			),
		);
		writeFileSync(
			"docs/benchmarks/chromium.csv",
			[
				Object.keys(rows[0]).join(","),
				...rows.map((r) =>
					Object.values(r)
						.map((v) => JSON.stringify(v))
						.join(","),
				),
			].join("\n"),
		);
		await page.keyboard.press("p");
		await click("exit");
	}
} finally {
	await browser.close();
}
