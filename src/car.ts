import * as T from "three";
import {
	mat,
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
import specs from "./cars.json" with { type: "json" };
export const paint = ["#c63222", "#e3e6e5", "#274c74", "#54555a", "#ccb48a"];
export function model(id: number, finish: number) {
	const data = specs[id],
		[length, width, h] = data.dimensions,
		L = length / 2,
		w = width / 2,
		b = data.wheelbase / 2,
		r = data.estimate.radius + 0.008;
	const root = new T.Group(),
		body = new T.Group(),
		inside = new T.Group(),
		wheels: T.Group[] = [];
	root.add(body, inside);
	const enamel = mat(paint[finish], 0.21, 0.45),
		glass = mat("#121e29", 0.245, 0.54),
		black = mat("#10151b", 0.45),
		rubber = mat("#121315", 0.94),
		chrome = mat("#bbc2cb", 0.23, 0.83),
		seat = mat("#252730"),
		rim = mat("#353942", 0.29, 0.68),
		head = lit("#f7ffff"),
		rear = lit("#d21c1c"),
		blink = [lit("#57220c"), lit("#57220c")],
		rev = lit("#888888");
	const front = -L + 0.1,
		back = L - 0.08;
	// Section loft. Lower sill follows the cut-outs over each tyre.
	const stations = [
		-L,
		front,
		-b - r - 0.05,
		-b,
		-b + r + 0.05,
		0.05,
		b - r - 0.05,
		b,
		b + r + 0.05,
		back,
		L,
	];
	for (const p of [-b, b])
		for (let j = 0; j <= 16; j++)
			stations.push(p + (r + 0.038) * Math.cos((j * PI) / 16));
	function belt(z: number) {
		return (
			(id ? 0.93 : 0.87) +
			z * 0.046 -
			0.16 * Math.pow(Math.max(0, (-z - b + 0.1) / (L - b + 0.1)), 2)
		);
	}
	surface(
		body,
		enamel,
		stations
			.sort((a, b) => a - b)
			.map((z) => {
				const u = w * (1 - 0.087 * Math.pow(z / L, 8)),
					d = Math.abs(Math.abs(z) - b),
					base =
						d < r + 0.041
							? r + Math.sqrt(Math.max(0, (r + 0.041) ** 2 - d * d))
							: 0.155,
					t = belt(z);
				const side = [
					[u * 0.94, base, z],
					[u, Math.max(0.34, base), z],
					[u * 0.993, t - 0.105, z],
					[u * 0.97, t - 0.035, z],
					[u * 0.88, t + 0.008, z],
				];
				return [
					...side,
					[0, t + 0.05, z],
					...side
						.slice()
						.reverse()
						.map(([x, y, z]) => [-x, y, z]),
				];
			}),
	);
	box(body, black, 0, 0.245, 0, width * 0.83, 0.16, length - 0.16);
	const cab = id ? [-1.16, -0.42, 0.96, 1.81] : [-1.3, -0.38, 0.6, 1.79];
	const sections = cab.map((z, i) => {
		const top = i === 1 || i === 2,
			y = top ? h - 0.035 : belt(z) + 0.025,
			x = top ? w * 0.74 : w * 0.9;
		return [
			[-x, y, z],
			[0, y + 0.035, z],
			[x, y, z],
		];
	});
	surface(body, glass, sections);
	surface(
		body,
		enamel,
		[sections[1], sections[2]].map((row) =>
			row.map(([x, y, z]) => [x, y + 0.009, z]),
		),
	);
	for (const k of [-1, 1]) {
		const row = sections.map((s) => s[k < 0 ? 0 : 2]);
		const bottom = (z: number) => [k * w * 0.924, belt(z) - 0.018, z];
		surface(body, glass, [row, row.map((p) => bottom(p[2]))]);
		for (let j = 1; j < 4; j++) {
			rod(body, enamel, row[j - 1], row[j], j === 3 ? 0.067 : 0.036);
			rod(body, chrome, bottom(cab[j - 1]), bottom(cab[j]), 0.018);
		}
		rod(body, black, bottom(0.25), [k * w * 0.749, h - 0.033, 0.25], 0.052);
		for (const z of [-b + 0.42, 0.24, b - 0.33]) {
			rod(
				body,
				black,
				[w * k * 0.996, 0.25, z],
				[w * k, belt(z) - 0.09, z],
				0.006,
			);
			if (z > 0)
				box(
					body,
					chrome,
					k * w,
					belt(z) - 0.15,
					z - 0.167,
					0.033,
					0.034,
					0.173,
				);
		}
		box(body, black, k * w * 0.978, 0.169, 0, 0.046, 0.06, 2 * b - 2 * r);
		box(body, black, k * w, 0.955, -0.79, 0.23, 0.043, 0.085);
		const mir = mesh(
			body,
			new T.SphereGeometry(1, 14, 8),
			enamel,
			k * (w + 0.094),
			0.99,
			-0.78,
		);
		mir.scale.set(0.129, 0.071, 0.102);
		box(body, chrome, k * (w + 0.097), 0.994, -0.71, 0.17, 0.085, 0.017);
		for (const end of [-1, 1]) {
			const pivot = new T.Group(),
				wheel = new T.Group();
			pivot.add(wheel);
			root.add(pivot);
			wheels.push(pivot);
			pivot.position.set((k * data.track[end > 0 ? 1 : 0]) / 2, r, b * end);
			const tw = id ? 0.185 : 0.235;
			const tyre = cyl(wheel, rubber, 0, 0, 0, r, tw, r, 32);
			tyre.rotation.z = PI / 2;
			for (const [size, m, x] of [
				[0.75, chrome, 0.502],
				[0.7, black, 0.51],
				[0.55, rim, 0.525],
				[0.18, chrome, 0.57],
			] as const)
				cyl(
					wheel,
					m,
					k * tw * x,
					0,
					0,
					r * size,
					0.012,
					r * size,
					32,
				).rotation.z = PI / 2;
			for (let j = 0; j < 10; j++) {
				let a = (j * PI) / 5;
				box(
					wheel,
					j % 2 ? rim : chrome,
					k * tw * 0.55,
					r * 0.414 * Math.cos(a),
					r * 0.414 * Math.sin(a),
					0.025,
					r * 0.6,
					0.029,
				).rotation.x = a + 0.18;
			}
			batch(wheel);
		}
		const lamp = k * w * 0.59;
		box(
			body,
			black,
			lamp,
			belt(-L) - 0.062,
			-L - 0.008,
			0.54,
			0.154,
			0.085,
		).rotation.z = k * 0.12;
		for (let i = 0; i < 4; i++)
			box(
				body,
				head,
				lamp + i * k * 0.075 - k * 0.095,
				belt(-L) - 0.057 + i * 0.009,
				-L - 0.06,
				0.062,
				0.051,
				0.014,
			);
		rod(
			body,
			head,
			[k * 0.295, 0.601, -L - 0.04],
			[k * 0.776, 0.65, -L - 0.066],
			0.012,
		);
		box(
			body,
			blink[k > 0 ? 1 : 0],
			k * 0.7,
			0.636,
			-L - 0.056,
			0.069,
			0.026,
			0.021,
		);
		box(body, black, k * 0.608, 0.315, -L + 0.002, 0.295, 0.183, 0.068);
		box(body, chrome, k * 0.608, 0.303, -L - 0.034, 0.23, 0.018, 0.012);
		const t = belt(L);
		const outline = id
			? [
					[0.37, t - 0.09],
					[0.7, t - 0.07],
					[0.725, t + 0.14],
					[0.69, t + 0.24],
				]
			: [
					[0.32, t - 0.135],
					[0.691, t - 0.135],
					[0.755, t + 0.022],
					[0.51, t + 0.044],
				];
		for (let i = 1; i < outline.length; i++)
			rod(
				body,
				rear,
				[k * outline[i - 1][0], outline[i - 1][1], L + 0.015],
				[k * outline[i][0], outline[i][1], L + 0.015],
				0.039,
			);
		box(
			body,
			blink[k > 0 ? 1 : 0],
			k * 0.6,
			t - 0.056,
			L + 0.017,
			0.167,
			0.04,
			0.021,
		);
		box(body, rev, k * 0.41, t - 0.056, L + 0.016, 0.111, 0.037, 0.023);
		box(body, black, k * 0.622, 0.355, L, 0.226, 0.157, 0.049);
		box(body, rear, k * 0.628, 0.385, L + 0.03, 0.16, 0.022, 0.018);
		cyl(body, chrome, k * 0.56, 0.18, L - 0.028, 0.05, 0.16).rotation.x =
			PI / 2;
		box(inside, seat, k * 0.379, 0.46, 0.28, 0.51, 0.18, 0.59);
		box(inside, seat, k * 0.379, 0.756, 0.547, 0.499, 0.663, 0.15).rotation.x =
			0.15;
		box(inside, seat, k * 0.379, 1.119, 0.61, 0.26, 0.228, 0.125);
	}
	for (const e of [-1, 1]) {
		let z = e * L;
		box(
			body,
			enamel,
			0,
			(belt(z) + 0.18) / 2,
			z - 0.05 * e,
			width * 0.88,
			belt(z) - 0.155,
			0.101,
		);
		box(body, black, 0, 0.211, z, width * 0.85, 0.105, 0.022);
		const plate = mesh(
			body,
			new T.PlaneGeometry(0.462, 0.109),
			label(id ? "KB  2215" : "PD  1705", "#fff", "#0b0c10", 300, 70),
			0,
			e > 0 ? 0.64 : 0.416,
			z + e * 0.081,
		);
		if (e < 0) plate.rotation.y = PI;
	}
	box(body, enamel, 0, 0.463, -L + 0.017, 1.57, 0.47, 0.105);
	box(body, black, 0, 0.52, -L - 0.018, 0.817, 0.343, 0.057);
	for (let j = 0; j < 7; j++)
		box(body, rim, 0, 0.365 + j * 0.047, -L - 0.05, 0.81, 0.011, 0.012);
	box(body, chrome, 0, 0.693, -L - 0.045, 0.925, 0.053, 0.04);
	box(body, black, 0, 0.285, -L - 0.013, 0.858, 0.118, 0.054);
	box(body, enamel, 0, belt(L) + 0.058, L - 0.033, 1.51, 0.05, 0.133);
	if (id) box(body, enamel, 0, h - 0.033, 1.02, 1.405, 0.064, 0.232);
	batch(body);
	box(inside, black, 0, 0.738, -0.696, 1.666, 0.346, 0.482);
	box(inside, chrome, 0, 0.77, -0.45, 1.58, 0.021, 0.023);
	box(inside, black, 0, 0.51, -0.065, 0.26, 0.39, 0.64);
	box(inside, rim, 0, 0.733, -0.12, 0.058, 0.15, 0.067);
	box(inside, glass, 0, 0.765, -0.417, 0.326, 0.187, 0.043);
	for (const k of [-1, 1]) {
		rod(
			inside,
			black,
			[k * 0.832, 0.822, -1.099],
			[k * 0.677, h, -0.305],
			0.043,
		);
		box(inside, black, k * 0.802, 0.66, 0.035, 0.098, 0.456, 1.569);
		for (let j = 0; j < 5; j++)
			box(
				inside,
				rim,
				k * 0.665,
				0.794 + j * 0.013,
				-0.446,
				0.162,
				0.007,
				0.025,
			);
	}
	batch(inside);
	const steering = new T.Group();
	inside.add(steering);
	steering.position.set(0.384, 0.813, -0.277);
	mesh(steering, new T.TorusGeometry(0.169, 0.017, 8, 40), black);
	box(steering, black, 0, 0, 0, 0.325, 0.058, 0.044);
	box(steering, rim, 0, -0.073, 0, 0.045, 0.159, 0.027);
	cyl(steering, black, 0, 0, 0.025, 0.068, 0.05).rotation.x = PI / 2;
	const shadow = mesh(
		root,
		new T.PlaneGeometry(width + 0.15, length + 0.09),
		new T.MeshBasicMaterial({
			transparent: true,
			opacity: 0.57,
			color: 0x080708,
		}),
		0,
		0.018,
		0,
	);
	shadow.rotation.x = -PI / 2;
	return { root, body, inside, wheels, steering, head, rear, rev, blink };
}
