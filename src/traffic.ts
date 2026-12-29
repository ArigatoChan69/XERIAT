import * as T from "three";
const mat = (color: string) => new T.MeshLambertMaterial({ color });
import { lit, box, cyl, PI, batch, dispose } from "./mesh";
import { Frame } from "./route";
import type { Drive } from "./wasm/xeriat";
function vehicle(i: number) {
	const g = new T.Group(),
		dark = mat("#17212b"),
		metal = mat(
			["#a59985", "#98291d", "#cecbc2", "#315378", "#f2bd49", "#568481"][i % 6],
		),
		r = lit("#f23824"),
		w = lit("#fff9d6");
	const bike = i % 5 === 0,
		truck = i % 5 === 2,
		bus = i % 7 === 4;
	if (bike) {
		box(g, metal, 0, 0.53, 0, 0.32, 0.35, 1.68);
		box(g, dark, 0, 1, 0.12, 0.42, 0.68, 0.32).rotation.x = -0.15;
		cyl(g, metal, 0, 1.52, 0.02, 0.17, 0.312, 0.17, 8);
		box(g, w, 0, 0.86, -0.8, 0.24, 0.14, 0.1);
		box(g, r, 0, 0.73, 0.82, 0.141, 0.107, 0.07);
	} else {
		const l = truck || bus ? 9 : 4.28,
			x = truck || bus ? 1.14 : 0.86;
		box(g, metal, 0, 0.72, 0, 2 * x, 0.82, l);
		box(g, dark, 0, 1.33, 0.19, 2 * x - 0.2, 0.49, l * 0.59);
		box(g, metal, 0, 1.606, 0.19, 2 * x - 0.18, 0.119, l * 0.61);
		if (truck || bus) {
			box(g, metal, 0, 1.96, 0, 2 * x, 2, l);
			box(g, dark, 0, 2.15, -4.51, 2.11, 0.93, 0.06);
			if (truck) box(g, mat("#d1cec2"), 0, 2.07, 0.91, 2.37, 2.9, 7.31);
			else box(g, dark, 0, 2.15, 0, 2.31, 0.91, 8.7);
		}
		for (const k of [-1, 1]) {
			box(g, r, k * (x - 0.234), 0.866, l / 2, 0.34, 0.165, 0.07);
			box(g, w, k * (x - 0.234), 0.866, -l / 2, 0.34, 0.165, 0.07);
		}
	}
	for (const e of [-1, 1])
		cyl(
			g,
			dark,
			0,
			0.31,
			e * (bike ? 0.67 : truck || bus ? 3 : 1.389),
			0.324,
			bike ? 0.156 : truck || bus ? 2.31 : 1.78,
			0.324,
			10,
		).rotation.z = PI / 2;
	return batch(g);
}
export class Traffic {
	cars: {
		g: T.Group;
		s: number;
		lane: number;
		v: number;
		pace: number;
		cool: number;
	}[] = [];
	constructor(scene: T.Scene, count: number, start: number, scale: number) {
		for (let i = 0; i < count; i++) {
			const g = vehicle(i);
			scene.add(g);
			const pace = 12 + ((i * 11) % 17);
			this.cars.push({
				g,
				s: start + (i * 39 + (i === 0 ? -14 : 19)) * scale,
				lane: i % 2,
				v: pace,
				pace,
				cool: 0,
			});
		}
	}
	clear() {
		this.cars.forEach((a) => dispose(a.g));
	}
	update(
		f: Frame,
		s: number,
		drive: Drive,
		dt: number,
		wet: number,
		highway: boolean,
		active: boolean,
	) {
		const { scale, range } = f;
		for (const [i, a] of this.cars.entries()) {
			const dir = a.lane ? -1 : 1,
				delta = (a.s - s) / scale;
			const lateral = a.lane ? (highway ? 7.53 : 4) : i % 5 === 0 ? -1.42 : 0;
			if (delta < -120 || delta > range + 110) {
				a.s =
					s +
					(dir < 0 || delta < -120 ? range - 30 - i * 6 : -92 + i * 2) * scale;
			}
			let gap = Infinity;
			for (const b of this.cars) {
				const d = ((b.s - a.s) * dir) / scale;
				if (b.lane === a.lane && d > 0) gap = Math.min(gap, d);
			}
			if (
				active &&
				!a.lane &&
				delta < 0 &&
				Math.abs(drive.offset - lateral) < 1.4
			)
				gap = Math.min(gap, -delta);
			const p = f.at(a.s, lateral);
			const target = Math.min(
				a.pace * (highway ? 1.25 : 0.86) * (1 - 0.33 * wet),
				Math.sqrt(3.7 / (0.0001 + Math.abs(p.curve))),
				Math.max(0, (gap - 7) / 1.38),
			);
			a.v += Math.max(-6 * dt, Math.min(2 * dt, target - a.v));
			a.s += a.v * dir * dt * scale;
			a.cool -= dt;
			a.g.visible =
				delta > -110 && delta < range - 12 && a.s < f.road.route.length;
			a.g.position.set(p.x, p.y + 0.04, p.z);
			a.g.rotation.set(dir * p.grade, -p.a + (dir < 0 ? PI : 0), 0, "YXZ");
			if (
				active &&
				a.cool < 0 &&
				Math.abs(delta) < (i % 5 === 2 || i % 7 === 4 ? 6 : 3.4) &&
				Math.abs(drive.offset - lateral) < (i % 5 === 0 ? 1.05 : 1.67)
			) {
				drive.hits++;
				drive.v *= 0.18;
				a.cool = 4;
			}
		}
	}
}
