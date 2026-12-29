export type EventPoint = [number, "rest" | "fuel" | "toll", string, string];
export type Route = {
	name: string;
	length: number;
	seconds: number;
	map: number[][];
	steps: [number, string, string, string, string][];
	checkpoints: [number, string][];
	events: EventPoint[];
};
export const clamp = (a: number, l = 0, h = 1) => Math.min(h, Math.max(l, a));
export class Road {
	cache = new Map<number, number[][]>();
	pending = new Map<number, Promise<void>>();
	constructor(public route: Route) {}
	async load(s: number) {
		const n = Math.floor(s / 10000);
		await Promise.all(
			[n, n + 1, n - 1]
				.filter((i) => i >= 0 && i * 10000 <= this.route.length)
				.map((i) => {
					if (this.cache.has(i)) return;
					if (!this.pending.has(i))
						this.pending.set(
							i,
							fetch("./routes/" + this.route.name + i + ".json")
								.then((r) => {
									if (!r.ok) throw Error("Route pack " + i);
									return r.json();
								})
								.then((a) => {
									this.cache.set(i, a);
								})
								.finally(() => this.pending.delete(i)),
						);
					return this.pending.get(i);
				}),
		);
		for (const k of this.cache.keys())
			if (Math.abs(k - n) > 2) this.cache.delete(k);
	}
	row(s: number) {
		s = clamp(s, 0, this.route.length);
		return this.cache.get(Math.floor(s / 10000))?.[Math.floor((s % 10000) / 5)];
	}
	step(s: number) {
		return this.route.steps.findLast((a) => a[0] <= s) ?? this.route.steps[0];
	}
	area(s: number) {
		return (
			this.route.checkpoints.findLast((a) => a[0] <= s)?.[1] ?? "Port Dickson"
		);
	}
}
export class Frame {
	path: { x: number; z: number; y: number; a: number }[] = [];
	start: number;
	constructor(
		public road: Road,
		public origin: number,
		public scale: number,
		public range: number,
	) {
		this.start = origin - 200 * scale;
		let x = 0,
			z = 0,
			a = road.row(this.start)![3],
			y = 0;
		for (let i = 0; i <= range + 220; i += 5) {
			const d = this.start + i * scale,
				p = road.row(d)!,
				next = road.row(d + 5 * scale)!;
			this.path.push({ x, z, y, a });
			const delta = clamp(next[3] - p[3], -0.4, 0.4);
			x += 5 * Math.sin(a + delta * 0.5);
			z -= 5 * Math.cos(a + delta * 0.5);
			a += delta;
			y += (next[2] - p[2]) / scale;
		}
	}
	at(s: number, offset = 0, height = 0) {
		const f = clamp(
				(s - this.start) / 5 / this.scale,
				0,
				this.path.length - 1.001,
			),
			i = Math.floor(f),
			t = f - i,
			p = this.path[i],
			q = this.path[i + 1],
			a = p.a + (q.a - p.a) * t;
		return {
			x: p.x + (q.x - p.x) * t + offset * Math.cos(a),
			y: p.y + (q.y - p.y) * t + height,
			z: p.z + (q.z - p.z) * t + offset * Math.sin(a),
			a,
			grade: (q.y - p.y) / 5,
			curve: (q.a - p.a) / 5,
		};
	}
}
