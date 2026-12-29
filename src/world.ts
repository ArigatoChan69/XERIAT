import * as T from "three";
const mat = (color: string, _r = 0, _m = 0) =>
	new T.MeshLambertMaterial({ color, side: T.DoubleSide });
import {
	mat as physical,
	lit,
	mesh,
	box,
	cyl,
	rod,
	surface,
	PI,
	batch,
	label,
} from "./mesh";
import { Frame } from "./route";
function rng(seed: number) {
	return () => {
		seed = (1664525 * seed + 1013904223) >>> 0;
		return seed / 4294967296;
	};
}
function palm() {
	const g = new T.Group(),
		wood = mat("#72563d"),
		leaf = mat("#44632d"),
		lime = mat("#759337");
	cyl(g, wood, 0.32, 3.6, 0, 0.109, 7.25, 0.226, 7).rotation.z = -0.09;
	for (let j = 0; j < 11; j++) {
		const a = j * 2.4,
			u = Math.cos(a),
			v = Math.sin(a),
			h = (j % 4) * 0.74,
			r = 3.77 - h * 0.53;
		const rows = [];
		for (let k = 0; k <= 6; k++) {
			const t = k / 6,
				b = Math.sin(PI * t) ** 0.61 * (k % 2 ? 0.41 : 0.55),
				x = 0.64 + u * t * r,
				z = v * t * r,
				y = 7.13 + (h - 1.88) * t + 1.11 * Math.sin(t * PI);
			rows.push([
				[x - b * v, y - b * 0.83, z + b * u],
				[x, y, z],
				[x + b * v, y - b * 0.8, z - b * u],
			]);
		}
		surface(g, j % 3 ? leaf : lime, rows);
	}
	return batch(g);
}
function canopy() {
	const g = new T.Group(),
		leaf = mat("#35532f"),
		bark = mat("#5c4934");
	cyl(g, bark, 0, 3.3, 0, 0.17, 6.6, 0.42, 6);
	for (let i = 0; i < 6; i++)
		mesh(
			g,
			new T.IcosahedronGeometry(2.54, 0),
			leaf,
			Math.sin(i * 2.4) * 2.1,
			5.4 + i * 0.66,
			Math.cos(i * 2.4) * 2.1,
		);
	return batch(g);
}
export function environment(f: Frame, quality: number) {
	const g = new T.Group(),
		props = new T.Group(),
		rand = rng(Math.round(f.origin) + 73),
		{ origin, range, scale, road } = f;
	const city =
			(origin > 85000 && origin < 113000) || origin > road.route.length - 9200,
		mountain =
			(origin > 115000 && origin < 165000) ||
			(origin > 236000 && origin < 445000);
	const cement = mat("#adaba0"),
		stone = mat("#696e6d"),
		line = mat("#eee6cf"),
		gold = mat("#efaf39"),
		iron = mat("#394043"),
		green = mat("#697840"),
		glass = mat("#39515c", 0.28, 0.36),
		roof = mat("#913831"),
		blue = mat("#24567c"),
		cream = mat("#e5d6b3"),
		asphalt = physical("#444448"),
		lamps = lit("#ffde93");
	const highway =
		/^E/.test(road.step(origin)[2]) || road.step(origin)[2] === "34";
	const edge = highway ? 12.8 : 6.25;
	function point(s: number, o: number, h: number) {
		const p = f.at(s, o, h);
		return [p.x, p.y, p.z];
	}
	function place(obj: T.Object3D, s: number, o: number, h = 0, angle = 0) {
		const p = f.at(s, o, h);
		obj.position.set(p.x, p.y, p.z);
		obj.rotation.y = angle - p.a;
		return obj;
	}
	function strip(
		a: number,
		b: number,
		h: number,
		m: T.Material,
		from = -200,
		to = range,
	) {
		const rows = [];
		for (let i = from; i <= to; i += 5) {
			const s = origin + i * scale;
			rows.push([point(s, a, h), point(s, b, h)]);
		}
		surface(g, m, rows);
	}
	strip(-3.25, edge, 0, asphalt);
	for (const o of [
		-2.17,
		edge - 0.98,
		highway ? 5.45 : 1.87,
		highway ? 5.72 : 2.13,
	])
		strip(o, o + 0.117, 0.016, line);
	for (const side of [-1, 1]) {
		const x = side < 0 ? -3.25 : edge;
		strip(x, x + side * 0.46, -0.01, cement);
		strip(
			x + side * 0.46,
			x + side * (city ? 14 : 21),
			-0.096,
			city ? stone : green,
		);
		strip(x + side * (city ? 14 : 21), x + side * 41, -2.7, green);
	}
	if (highway) {
		strip(5.49, 5.85, 0.67, cement);
		for (let i = -200; i < range; i += 10)
			for (const o of [1.8, 9.35])
				place(
					box(props, line, 0, 0, 0, 0.135, 0.014, 4),
					origin + i * scale,
					o,
					0.02,
				);
	}
	const templates = [palm(), canopy()],
		trees: T.Matrix4[][] = [[], []];
	const cube = (
		m: T.Material,
		s: number,
		o: number,
		h: number,
		w: number,
		y: number,
		d: number,
	) => place(box(props, m, 0, 0, 0, w, y, d), s, o, h);
	function sign(
		text: string,
		s: number,
		o: number,
		h: number,
		w: number,
		height: number,
		clr = "#126042",
		a = 0,
	) {
		const b = mesh(
			g,
			new T.PlaneGeometry(w, height),
			label(
				text,
				"#fffae8",
				clr,
				768,
				Math.max(64, Math.round((768 * height) / w)),
			),
		);
		place(b, s, o, h, a);
	}
	for (let i = -192; i < range; i += 8) {
		const s = origin + i * scale,
			r = rng(Math.round(s) + 321),
			campus = s < 135 && s > -130;
		for (const k of [-1, 1]) {
			const verge = k < 0 ? -3.6 : edge + 0.3,
				building =
					!campus && i % 24 === 0 && (city || (!mountain && r() < 0.32));
			if (building) {
				const floors = city
						? 2 + Math.floor(r() * (origin < 115000 ? 21 : 6))
						: 1 + Math.floor(r() * 2),
					w = 7 + r() * 4,
					o = verge + k * (11 + r() * 9);
				cube(
					r() < 0.5 ? cream : cement,
					s,
					o,
					floors * 1.62,
					w,
					floors * 3.24,
					12,
				);
				for (let j = 0; j < floors; j++) {
					cube(glass, s, o - (k * w) / 2, 2 + j * 3.24, 0.12, 1.34, 10.84);
					cube(glass, s, o, 2 + j * 3.24, w * 0.82, 1.34, 12.06);
				}
				if (!city) {
					for (const a of [-1, 1])
						cube(
							r() < 0.7 ? roof : blue,
							s,
							o + a * w * 0.271,
							floors * 3.24 + 0.68,
							w * 0.61,
							0.19,
							13,
						).rotateZ(-a * 0.34);
				}
			}
			for (
				let n = 0;
				n <
				(city
					? 1
					: mountain
						? 3 + Math.min(quality, 3)
						: 2 + Math.min(quality, 3));
				n++
			) {
				if (
					(city && i % 24 !== 8) ||
					(building && !n) ||
					(campus && s > -27 && s < 3 && n === 0)
				)
					continue;
				const off = verge + k * (2 + r() * 3 + n * 8),
					idx = city || campus || (!mountain && r() < 0.57) ? 0 : 1;
				const obj = place(
					new T.Object3D(),
					s + r() * 6,
					off,
					-0.21,
					r() * 6.28,
				);
				obj.scale.setScalar((0.72 + r() * 0.65) * (n && mountain ? 1.65 : 1));
				obj.updateMatrix();
				trees[idx].push(obj.matrix);
			}
			if (i % 40 === 0 && !(campus && Math.abs(s) < 30)) {
				const o = verge + k * 0.65;
				cube(iron, s, o, 4, 0.108, 8, 0.108);
				if (highway || city || campus) {
					const arm = cube(iron, s, o - k * 0.97, 8.07, 2.1, 0.083, 0.093);
					arm.rotateZ(-k * 0.14);
					cube(lamps, s, o - k * 1.95, 8.19, 0.85, 0.097, 0.285);
				} else if (k === -1) {
					cube(iron, s, o, 7.7, 1.6, 0.124, 0.091);
					for (const q of [-0.58, 0.58])
						for (let j = 0; j < 4; j++)
							rod(
								props,
								iron,
								point(
									s + j * 10 * scale,
									o + q,
									7.93 - Math.sin((j * PI) / 4) * 0.85,
								),
								point(
									s + (j + 1) * 10 * scale,
									o + q,
									7.93 - Math.sin(((j + 1) * PI) / 4) * 0.85,
								),
								0.024,
							);
				}
			}
			if (highway || mountain) {
				cube(stone, s, verge, 0.46, 0.12, 0.91, 0.14);
				cube(cement, s, verge, 0.69, 0.145, 0.18, 8.18);
			}
		}
	}
	for (const [j, t] of templates.entries())
		for (const part of t.children) {
			if (!(part instanceof T.Mesh)) continue;
			const inst = new T.InstancedMesh(
				part.geometry,
				part.material,
				trees[j].length,
			);
			trees[j].forEach((m, i) => {
				inst.setMatrixAt(i, m);
				inst.setColorAt(i, new T.Color().setScalar(0.67 + rand() * 0.62));
			});
			g.add(inst);
		}
	if (origin < 200 * scale) {
		// The outbound lane starts at zero. Negative chainage is a scenic apron.
		for (const s of [-42, -15, 19]) {
			cube(cream, s, -24, 5.32, 11, 10.64, 23);
			for (let j = 0; j < 3; j++) {
				cube(glass, s, -18.44, 2.3 + j * 3.39, 0.127, 1.54, 22.81);
				cube(cement, s, -17.72, 1.14 + j * 3.39, 1.7, 0.27, 23);
			}
			for (let a = -10; a <= 10; a += 4)
				cube(cream, s + a, -17, 5.25, 0.37, 10.5, 0.39);
			cube(roof, s, -24, 10.89, 13, 0.56, 24);
		}
		cube(cream, -13, -9, 1.43, 1.03, 2.86, 15);
		cube(blue, -13, -9, 2.96, 1.18, 0.22, 15.35);
		sign(
			"POLITEKNIK PORT DICKSON",
			-13,
			-8.47,
			1.74,
			13.74,
			1.53,
			"#184275",
			PI / 2,
		);
		for (const o of [-3.42, 6.55]) {
			cube(cement, 42, o, 2.46, 0.57, 4.92, 0.67);
			cube(gold, 42, o, 1.6, 0.61, 0.39, 0.73);
		}
		cube(blue, 42, 1.52, 5, 11.51, 0.87, 3.24);
		sign("SELAMAT JALAN", 40.36, 1.52, 5, 7, 0.86, "#1b4674");
	}
	for (
		let s = Math.ceil((origin - 120 * scale) / (250 * scale)) * 250 * scale;
		s < origin + range * scale;
		s += 250 * scale
	) {
		if (s < 75) continue;
		const title =
			road.route.checkpoints.find((c) => c[0] > s)?.[1] ?? "Kota Bharu";
		cube(iron, s, -3.66, 1.65, 0.102, 3.3, 0.09);
		sign(
			"↑  " + title,
			s,
			-3.66,
			3,
			4.48,
			0.94,
			highway ? "#096749" : "#175583",
		);
	}
	for (const [s, type] of road.route.events) {
		if (s < origin - 160 * scale || s > origin + range * scale) continue;
		if (type === "toll") {
			cube(blue, s, 3.2, 5, 15, 1, 5);
			for (const x of [-2, 2, 6, 10]) cube(cement, s, x, 2.46, 0.56, 4.92, 1);
			sign("TOL   •   ELEKTRONIK", s - 2.55 * scale, 3.2, 5, 8, 0.99);
		} else {
			cube(cement, s, -9, 0.01, 13, 0.06, 27);
			cube(cream, s, -11, 2, 5, 4, 12);
			cube(type === "fuel" ? gold : blue, s, -8, 4.31, 11, 0.41, 15);
			for (const d of [-4, 4])
				cube(blue, s + d * scale, -6.7, 0.87, 0.69, 1.74, 0.92);
			sign(
				type === "fuel" ? "PETROL" : "R&R  •  SURAU",
				s - 7.55 * scale,
				-8,
				4.21,
				6,
				1,
			);
		}
	}
	// Locations are recomputed in the frame's metric coordinates from WGS84.
	if (Math.abs(origin - 99000) < 7700) {
		const [lon, lat] = road.row(origin)!,
			p = f.at(origin);
		const x = (a: number) => p.x + (a - lon) * 111150,
			z = (a: number) => p.z - (a - lat) * 110800;
		for (const k of [-1, 1]) {
			const a = x(101.711205) + k * 32,
				b = z(3.157968) + k * 15;
			for (let j = 0; j < 9; j++) {
				cyl(
					props,
					cement,
					a,
					23 + j * 45,
					b,
					28 - j * 2.35,
					45,
					29 - j * 2.35,
					16,
				);
				for (let l = 0; l < 6; l++)
					cyl(
						props,
						glass,
						a,
						3 + j * 45 + l * 7.5,
						b,
						29.3 - j * 2.35,
						4,
						29.3 - j * 2.35,
						16,
					);
			}
			cyl(props, cement, a, 428, b, 0.15, 48, 7);
		}
		box(props, cement, x(101.711205), 171, z(3.157968), 69, 10, 12).rotation.y =
			-0.441;
		cyl(props, cement, x(101.70376), 145, z(3.152859), 7, 290, 15);
		cyl(props, glass, x(101.70376), 291, z(3.152859), 25, 45, 13);
		cyl(props, cement, x(101.70376), 367, z(3.152859), 0.5, 108, 6);
		cyl(props, glass, x(101.700686), 272, z(3.141621), 29, 544, 62, 6);
		cyl(props, cement, x(101.700686), 610, z(3.141621), 1, 137, 7);
	}
	for (let j = 0; j < 26; j++) {
		const a = j * 2.4,
			d = 560 + rand() * 380,
			high = (mountain ? 220 : 75) * (1 + rand()),
			p = f.at(origin);
		const peak = mesh(
			props,
			new T.IcosahedronGeometry(1, 1),
			stone,
			p.x + d * Math.sin(a),
			-64,
			p.z + d * Math.cos(a),
		);
		peak.scale.set(285, high, 285);
	}
	g.add(batch(props));
	return {
		g,
		asphalt,
		count: trees[0].length + trees[1].length,
		city,
		highway,
	};
}
