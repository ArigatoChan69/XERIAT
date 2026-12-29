import type { Drive } from "./wasm/xeriat";
export class Soundscape {
	ctx = new AudioContext();
	master = this.ctx.createGain();
	filter = this.ctx.createBiquadFilter();
	tones: OscillatorNode[] = [];
	levels: GainNode[] = [];
	constructor() {
		const c = this.ctx,
			lim = c.createDynamicsCompressor();
		this.filter.connect(this.master).connect(lim).connect(c.destination);
		for (let i = 0; i < 8; i++) {
			const gain = c.createGain();
			gain.gain.value = 0;
			this.levels.push(gain);
			gain.connect(this.filter);
			if (i < 6) {
				const osc = c.createOscillator();
				osc.type = i === 1 ? "triangle" : "sine";
				osc.connect(gain);
				osc.start();
				this.tones.push(osc);
			} else {
				const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
					d = b.getChannelData(0);
				for (let j = 0; j < d.length; j++) d[j] = Math.random() * 2 - 1;
				const n = c.createBufferSource(),
					eq = c.createBiquadFilter();
				eq.type = "bandpass";
				eq.frequency.value = i === 6 ? 340 : 3200;
				n.buffer = b;
				n.loop = true;
				n.connect(eq).connect(gain);
				n.start();
			}
		}
	}
	beep(f = 700, len = 0.08) {
		const c = this.ctx,
			o = c.createOscillator(),
			g = c.createGain();
		o.frequency.value = f;
		g.gain.value = 0.16;
		g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + len);
		o.connect(g).connect(this.master);
		o.start();
		o.stop(c.currentTime + len);
	}
	update(d: Drive, id: number, wet: number, cabin: boolean, vol: number) {
		const t = this.ctx.currentTime,
			speed = Math.abs(d.v),
			rpm = d.rpm / 30,
			load = d.throttle;
		this.master.gain.setTargetAtTime(vol, t, 0.06);
		this.filter.frequency.setTargetAtTime(cabin ? 920 : 5400, t, 0.09);
		const levels = [
			0.106,
			0.044 + load * 0.045,
			id ? 0.033 : 0.019,
			load * 0.045,
			d.boost * 0.023,
			0.009,
			0.024 + speed * (0.004 + wet * 0.004),
			wet * 0.156 + speed * 0.0007,
		];
		this.tones.forEach((o, i) =>
			o.frequency.setTargetAtTime(
				[rpm, rpm / 2, rpm * 2, rpm * 3.03, rpm * 5 + 330, 220 + rpm * d.ratio][
					i
				],
				t,
				0.036,
			),
		);
		this.levels.forEach((l, i) =>
			l.gain.setTargetAtTime(
				levels[i] * (i < 6 ? Math.min(1, rpm / 20) : 1),
				t,
				0.045,
			),
		);
	}
}
