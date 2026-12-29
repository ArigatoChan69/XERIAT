export class Weather {
	wet = 0;
	source = "";
	next = 0;
	key = "";
	live = -1;
	async refresh(lon: number, lat: number) {
		const key = "meteo:" + lon.toFixed(1) + "," + lat.toFixed(1);
		if (key === this.key && Date.now() < this.next) return;
		this.key = key;
		this.next = Date.now() + 900000;
		this.live = -1;
		this.source = "Dynamic · requesting Open-Meteo";
		try {
			const cached = JSON.parse(localStorage.getItem(key) || "null");
			if (cached && Date.now() - cached.at < 900000) {
				this.live = cached.wet;
				this.source = "Open-Meteo · cache " + cached.time;
				return;
			}
			const res = await fetch(
				"https://api.open-meteo.com/v1/forecast?latitude=" +
					lat +
					"&longitude=" +
					lon +
					"&current=precipitation,cloud_cover&timezone=Asia%2FKuala_Lumpur",
				{ signal: AbortSignal.timeout(6500) },
			);
			const data = (await res.json()).current;
			if (!Number.isFinite(data.precipitation)) throw Error();
			if (key !== this.key) return;
			this.live = Math.min(1, Math.sqrt(data.precipitation * 0.55));
			this.source = "Open-Meteo · " + data.time + " MYT";
			localStorage.setItem(
				key,
				JSON.stringify({ at: Date.now(), time: data.time, wet: this.live }),
			);
		} catch {
			if (key === this.key) {
				this.live = -1;
				this.source = "Dynamic · offline fallback";
			}
		}
	}
	update(mode: number, dt: number, s: number, time: number, p: number[]) {
		if (mode === 1) void this.refresh(p[0], p[1]);
		else {
			this.key = "";
			this.source = ["Dynamic", "", "Clear", "Light rain", "Monsoon", "Mist"][
				mode
			];
		}
		const dynamic = Math.max(
			0,
			Math.sin(time * 0.023 + s / 8200) - 0.31 + (p[1] > 5 ? 0.2 : 0),
		);
		const target = [
			dynamic,
			this.live < 0 ? dynamic : this.live,
			0,
			0.34,
			0.92 + 0.08 * Math.cos(time * 0.12),
			0,
		][mode];
		this.wet += (target - this.wet) * Math.min(1, dt * 0.51);
	}
}
