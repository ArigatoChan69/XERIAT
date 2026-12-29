import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { initSync, Drive } from "../src/wasm/xeriat.js";
const wasm = initSync({ module: readFileSync("src/wasm/xeriat_bg.wasm") });
const load = (name) =>
	JSON.parse(readFileSync("public/routes/" + name + ".json", "utf8"));
for (const route of load("manifest"))
	for (const car of [0, 1]) {
		const d = new Drive(car);
		let n = -1,
			pack = [],
			next = [],
			s = 0,
			t = 0,
			peak = 0,
			used = 0;
		const sample = (i) => pack[i] || next[i - 2000] || pack.at(-1);
		while (s < route.length && t < 6e6) {
			if (n !== Math.floor(s / 1e4)) {
				n++;
				pack = next.length ? next : load(route.name + n);
				next = (n + 1) * 1e4 < route.length ? load(route.name + (n + 1)) : [];
			}
			const i = Math.floor((s % 1e4) / 5),
				p = sample(i),
				q = sample(i + 1),
				curve = Math.max(-0.08, Math.min(0.08, (q[3] - p[3]) / 5));
			let target = 25;
			for (let j = 0; j <= 20; j += 2)
				target = Math.min(
					target,
					Math.sqrt(2.8 / (0.0001 + Math.abs(sample(i + j)[4])) + 4 * j * 5),
				);
			const ds = d.step(
				(target - d.v) * 0.6,
				Math.max(0, (d.v - target) * 0.5),
				0,
				1,
				true,
				(q[2] - p[2]) / 5,
				curve,
				Math.sin(t / 5000) * 0.4 + 0.5,
				true,
			);
			assert(Number.isFinite(ds + d.v + d.offset + d.rpm));
			s += ds;
			peak = Math.max(peak, Math.abs(d.offset));
			t++;
			used += d.fuel / 216000;
		}
		assert(s >= route.length);
		console.log({
			route: route.name,
			car,
			meters: s,
			steps: t,
			liters: used,
			maxOffset: peak,
			contacts: d.hits,
			pages: wasm.memory.buffer.byteLength / 65536,
		});
		d.free();
	}
