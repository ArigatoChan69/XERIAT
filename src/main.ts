import "./style.css";
import init, { Drive } from "./wasm/xeriat";
import cars from "./cars.json" with { type: "json" };
import { paint } from "./car";
import { clamp, Frame, Road, type Route } from "./route";
import { Weather } from "./weather";
import { Soundscape } from "./sound";
import * as gfx from "./render";
const el = (id: string) => document.getElementById(id)!;
const ui = el("ui"),
	hud = el("hud"),
	metrics = el("metrics");
const defaults = {
	car: 0,
	finish: 0,
	route: 0,
	checkpoint: 0,
	quality: 1,
	height: 720,
	assist: true,
	adaptive: false,
	fill: 10,
	weather: 0,
	hour: 17.5,
	mode: 0,
	volume: 45,
	price: 2.05,
	rate: 3,
	slot: 0,
	language: 0,
	fov: 59,
	deadzone: 0.14,
	scale: 0,
	bindings: {} as Record<string, string>,
};
const cfg = {
	...defaults,
	...JSON.parse(localStorage.getItem("xeriat-options") || "{}"),
} as typeof defaults;
const options = () =>
	localStorage.setItem("xeriat-options", JSON.stringify(cfg));
const clean = () => ({
	s: 0,
	elapsed: 0,
	meters: 0,
	hour: cfg.hour,
	fuel: cars[cfg.car].tank,
	used: 0,
	tolls: 0,
	stops: 0,
	top: 0,
	gear: "D",
	on: true,
	paid: [] as number[],
	arrived: false,
	cam: 0,
});
let state = clean(),
	routes: Route[],
	road: Road,
	d: Drive,
	sound: Soundscape | undefined;
let weather = new Weather(),
	screen = "loading",
	active = false,
	signal = 0,
	wipers = 0,
	lights = 0,
	nav = true,
	show = true,
	tele = false,
	perf = false,
	brake = false,
	park = false,
	inspect = false,
	failed = false;
let clock = 0,
	acc = 0,
	last = 0,
	saveAt = 0,
	previousTick = 0,
	stepMs = 0,
	physicsTime = 0,
	frameTimes: number[] = [],
	keys = new Set<string>(),
	message = 0,
	remap = "";
const tr = (a: string, b: string) => (cfg.language ? b : a);
const distance = (n: number) =>
	n < 1000 ? Math.round(n) + " m" : (n / 1000).toFixed(1) + " km";
const time = (h: number) =>
	[Math.floor(h) % 24, Math.floor((h % 1) * 60)]
		.map((v) => String(v).padStart(2, "0"))
		.join(":");
const scale = () => (cfg.scale ? 5 : 1);
const range = () => [315, 425, 525, 625, 785, 465][cfg.quality];
const slot = () => "xeriat-save-" + cfg.slot;
const vehicle = () => gfx.vehicle(cfg.car, cfg.finish);
let resolution = 1,
	adjustAt = 0;
const size = () =>
	gfx.resize(cfg.quality, cfg.height, cfg.adaptive ? resolution : 1);
function notify(msg: string) {
	el("notice").textContent = msg;
	clearTimeout(message);
	message = window.setTimeout(() => (el("notice").textContent = ""), 3200);
}
function save() {
	if (!active || failed) return;
	try {
		const old = localStorage.getItem(slot());
		if (old) localStorage.setItem(slot() + "-backup", old);
		localStorage.setItem(
			slot(),
			JSON.stringify({
				version: 1,
				cfg,
				state,
				motion: {
					v: d.v,
					offset: d.offset,
					heading: d.heading,
					rpm: d.rpm,
					hits: d.hits,
				},
			}),
		);
	} catch {
		notify("Storage unavailable · export your trip");
	}
}
function unlock() {
	sound ??= new Soundscape();
	void sound.ctx.resume();
}
async function start(resume = false, free = false) {
	if (active && !resume) save();
	let motion: Partial<Drive> = {};
	if (resume) {
		const a = JSON.parse(localStorage.getItem(slot()) || "null");
		if (!a) return;
		Object.assign(cfg, a.cfg);
		state = { ...clean(), ...a.state };
		motion = a.motion;
	} else {
		state = clean();
		state.s = routes[cfg.route].checkpoints[cfg.checkpoint][0];
		if (free) cfg.mode = 1;
		if (cfg.mode === 2) cfg.weather = 4;
		if (cfg.mode === 3) state.hour = 22;
	}
	frameTimes = [];
	active = true;
	screen = "loading";
	ui.innerHTML = '<div class="loader">X E R I A T</div>';
	road = new Road(routes[cfg.route]);
	weather = new Weather();
	weather.update(cfg.weather, 3, state.s, 0, road.route.map[0]);
	d.free();
	d = new Drive(cfg.car);
	Object.assign(d, motion);
	vehicle();
	size();
	options();
	signal = lights = wipers = 0;
	park = false;
	acc = 0;
	failed = false;
	show = nav = true;
	try {
		await road.load(state.s);
		rebuild(true);
		screen = "drive";
		ui.innerHTML = "";
		saveAt = clock + 12;
		save();
		last = performance.now();
	} catch {
		failed = true;
		notify("Route unavailable · check connection and retry");
		screen = "pause";
		menu();
	}
}
function rebuild(reset = false) {
	gfx.rebuild(
		new Frame(
			road,
			Math.floor(state.s / (5 * scale())) * 5 * scale(),
			scale(),
			range(),
		),
		cfg.quality,
		reset,
	);
}
const logo =
	'<svg class="logo" viewBox="0 0 427 50" fill="none" stroke="currentColor" stroke-width="8"><g transform="translate(11 4) skewX(-12)"><path d="M0 0L55 42M0 42L55 0M82 0H135M82 21H125M82 42H135M164 46V1H202Q222 1 217 15Q215 22 203 22H180L217 43M250 -3V45M277 45L310 0L342 45M365 1H420M392 1V46"/></g></svg>';
const btn = (id: string, title: string, cls = "row") =>
	'<button data-do="' + id + '" class="' + cls + '">' + title + "</button>";
const footer = () =>
	'<div class="footer"><div><span class="kicker">NEGERI SEMBILAN &nbsp; / &nbsp; MY</span><br><span class="micro">Politeknik Port Dickson</span></div><div class="vehicle"><b>' +
	cars[cfg.car].name +
	"</b><small>" +
	cars[cfg.car].trim +
	"</small></div>" +
	btn("car", "‹", "arrow") +
	btn("car", "›", "arrow") +
	"</div>";
const nextEvent = (type: string) =>
	road.route.events.find((a) => a[1] === type && a[0] > state.s);
function stats() {
	return [
		["Distance", distance(state.meters)],
		[
			"Driving time",
			Math.floor(state.elapsed / 60) +
				" min " +
				Math.floor(state.elapsed % 60) +
				" s",
		],
		[
			"Average / top speed",
			((state.meters * 3.6) / Math.max(1, state.elapsed)).toFixed(1) +
				" / " +
				state.top.toFixed(1) +
				" km/h",
		],
		["Fuel used", state.used.toFixed(2) + " L"],
		["Estimated fuel cost", "RM " + (state.used * cfg.price).toFixed(2)],
		["Estimated tolls", "RM " + state.tolls.toFixed(2)],
		["Stops / contacts", state.stops + " / " + d.hits],
		[
			"Corridor progress",
			((state.s / road.route.length) * 100).toFixed(2) + "%",
		],
	]
		.map(([a, b]) => '<div class="row">' + a + "<b>" + b + "</b></div>")
		.join("");
}
function select(key: keyof typeof cfg, title: string, values: string[]) {
	return (
		"<label>" +
		title +
		'<select data-key="' +
		key +
		'">' +
		values
			.map(
				(v, i) =>
					'<option value="' +
					i +
					'" ' +
					(cfg[key] === i ? "selected" : "") +
					">" +
					v +
					"</option>",
			)
			.join("") +
		"</select></label>"
	);
}
function slider(
	key: keyof typeof cfg,
	title: string,
	min: number,
	max: number,
	step = 1,
) {
	return (
		"<label>" +
		title +
		" · " +
		cfg[key] +
		'<input type="range" data-key="' +
		key +
		'" min="' +
		min +
		'" max="' +
		max +
		'" step="' +
		step +
		'" value="' +
		cfg[key] +
		'"></label>'
	);
}
const quality = () =>
	select("quality", tr("Graphics", "Grafik"), [
		"Potato",
		"Low",
		"Medium",
		"High",
		"Ultra",
		"Custom",
	]);
const conditions = () =>
	select("weather", tr("Weather", "Cuaca"), [
		"Dynamic",
		"Live · Open-Meteo",
		"Clear",
		"Light rain",
		"Monsoon",
		"Mist",
	]);
const slots = () => select("slot", "Save slot", ["01", "02", "03"]);
function routeMap(r: Route) {
	const pt = ([x, y]: number[]) => [
		190 + (x - 101.89) * 153,
		625 - (y - 2.44) * 150,
	];
	return (
		'<div class="map"><svg viewBox="0 0 510 720"><path d="M20 60H485M20 645H485" stroke="#ffffff33"/><text x="26" y="38">N ↑　　' +
		r.name.toUpperCase() +
		"　 /　 " +
		distance(r.length) +
		'</text><polyline fill="none" stroke="#f5b951" stroke-width="3" points="' +
		r.map.map((a) => pt(a).join(",")).join(" ") +
		'"/>' +
		r.events
			.map(([s, kind]) => {
				const [x, y] = pt(r.map[Math.floor(s / 500)]);
				return (
					'<circle cx="' +
					(x - 6) +
					'" cy="' +
					y +
					'" r="2.5" fill="' +
					(kind === "fuel"
						? "#68f2d8"
						: kind === "rest"
							? "white"
							: "#eb7649") +
					'"/>'
				);
			})
			.join("") +
		r.checkpoints
			.map(([s, name], i) => {
				const [x, y] = pt(r.map[Math.floor(s / 500)]),
					left = i % 2 === 0;
				return (
					'<g data-do="cp' +
					i +
					'"><circle fill="' +
					(cfg.checkpoint === i ? "#fbac33" : "white") +
					'" cx="' +
					x +
					'" cy="' +
					y +
					'" r="5"/><text x="' +
					(x + (left ? -12 : 12)) +
					'" y="' +
					(y + 4) +
					'" text-anchor="' +
					(left ? "end" : "start") +
					'">' +
					name +
					"</text></g>"
				);
			})
			.join("") +
		'<polyline fill="none" stroke="#8ad5c6" stroke-width="1.5" points="' +
		r.map
			.map((a, i) => 25 + (460 * i) / r.map.length + "," + (704 - a[2] * 0.065))
			.join(" ") +
		'"/></svg></div>'
	);
}
const actions = [
	"KeyW",
	"KeyS",
	"KeyA",
	"KeyD",
	"Space",
	"KeyE",
	"KeyQ",
	"KeyR",
	"KeyF",
	"KeyL",
	"KeyK",
	"KeyV",
	"KeyC",
	"KeyB",
	"KeyM",
	"KeyN",
	"KeyT",
	"KeyP",
	"KeyH",
	"KeyG",
	"KeyX",
	"KeyJ",
	"KeyZ",
	"F3",
];
const names = [
	"Accelerate",
	"Brake",
	"Left",
	"Right",
	"Parking brake",
	"Engine",
	"Left signal",
	"Right signal",
	"Hazards",
	"Headlights",
	"High beam",
	"Wipers",
	"Camera",
	"Horn",
	"Map",
	"Navigation",
	"Telemetry",
	"Pause",
	"Hide HUD",
	"Selector",
	"Service stop",
	"Lane assist",
	"Recover",
	"Performance",
];
function menu() {
	hud.innerHTML = "";
	metrics.innerHTML = "";
	keys.clear();
	const r = active ? road.route : routes[cfg.route],
		spec = cars[cfg.car];
	if (screen === "drive") {
		ui.innerHTML = "";
		return;
	}
	if (screen === "home") {
		const entries = [
			["continue", tr("Continue journey", "Sambung perjalanan")],
			["new", tr("New journey", "Perjalanan baharu")],
			["free", tr("Free drive", "Pemanduan bebas")],
			["garage", tr("Garage", "Garaj")],
			["map", tr("Route map", "Peta laluan")],
			["journal", tr("Journal", "Jurnal")],
			["settings", tr("Settings", "Tetapan")],
			["credits", tr("Credits", "Kredit")],
		];
		const has = !!localStorage.getItem(slot());
		ui.innerHTML =
			'<main class="screen">' +
			logo +
			'<div class="tag micro">THE ROAD HOME.</div><div class="phone">Desktop driving simulator · Keyboard or gamepad required</div><nav class="menu">' +
			entries
				.map(
					([id, title], i) =>
						'<button data-do="' +
						id +
						'" ' +
						(!i && !has ? "disabled" : "") +
						' class="' +
						(i === (has ? 0 : 1) ? "chosen" : "") +
						'">' +
						title +
						"</button>",
				)
				.join("") +
			"</nav>" +
			footer() +
			"</main>";
		return;
	}
	let title = "",
		content = "",
		extra = "";
	switch (screen) {
		case "new":
		case "free":
		case "map": {
			title =
				screen === "map"
					? tr("Route map", "Peta laluan")
					: screen === "free"
						? tr("Free drive", "Pemanduan bebas")
						: tr("New journey", "Perjalanan baharu");
			content =
				select("route", tr("Route", "Laluan"), [
					"Scenic · Kuala Lumpur",
					"Practical",
				]) +
				select(
					"checkpoint",
					"Start",
					r.checkpoints.map((c) => c[1]),
				) +
				"<p>" +
				distance(r.length) +
				" · " +
				Math.floor(r.seconds / 3600) +
				" h " +
				Math.round((r.seconds / 60) % 60) +
				" min via OSRM<br>Port Dickson → Istana Jahar, Kota Bharu</p>";
			if (screen === "map") {
				extra = routeMap(r);
				if (active)
					content =
						"<p>" +
						road.area(state.s) +
						" · " +
						distance(state.s) +
						" / " +
						distance(r.length) +
						"</p>";
				content +=
					"<p>Amber line · route<br>Teal · fuel &nbsp; White · rest &nbsp; Coral · toll<br>Below · terrain elevation</p>" +
					(active
						? btn("drive", "Resume drive", "cta")
						: btn("new", "Plan departure", "cta"));
				if (active)
					content +=
						"<p>Current position · " +
						road.area(state.s) +
						"<br>" +
						distance(state.s) +
						" along the route</p>";
			} else
				content +=
					(screen === "new"
						? select("mode", "Mode", [
								"Balik Kampung",
								"Free drive",
								"Monsoon",
								"Night express",
							])
						: "") +
					select("scale", "Distance", [
						"Real distance · 1:1",
						"Compressed · 1:5",
					]) +
					select(
						"car",
						tr("Vehicle", "Kereta"),
						cars.map((c) => c.name),
					) +
					conditions() +
					slider("hour", "Departure · MYT", 0, 23.5, 0.5) +
					slots() +
					btn("start", tr("Start engine  →", "Hidupkan enjin  →"), "cta") +
					'<p class="fine">Starts in D. W to accelerate, S to brake, A/D to steer. P to pause. Lane assist is ' +
					(cfg.assist ? "on" : "off") +
					". Starts replace the selected save.</p>";
			break;
		}
		case "garage":
			title = spec.name;
			content =
				"<p>" +
				spec.trim +
				"</p>" +
				btn("car", "‹ &nbsp; " + cars[1 - cfg.car].name + " &nbsp; ›") +
				'<div class="paint">' +
				paint
					.map(
						(p, i) =>
							'<button aria-label="Paint ' +
							i +
							'" data-do="color' +
							i +
							'" class="' +
							(i === cfg.finish ? "selected" : "") +
							'" style="background:' +
							p +
							'"></button>',
					)
					.join("") +
				"</div><p>" +
				spec.dimensions
					.map((v) => v * 1000)
					.map(Math.round)
					.join(" × ") +
				" mm<br>" +
				spec.mass +
				" kg　/　" +
				spec.kw +
				" kW　/　" +
				spec.nm +
				" Nm<br>" +
				spec.tyre +
				"　/　" +
				spec.tank +
				" L</p>" +
				btn("inspect", inspect ? "Exterior" : "Driver view") +
				btn("engine", state.on ? "Stop engine" : "Start engine") +
				btn("new", "Select vehicle", "cta") +
				'<p class="fine">Drag to rotate · Scroll to zoom</p>';
			break;
		case "settings":
			title = tr("Settings", "Tetapan");
			content =
				select("language", "Language", ["English", "Bahasa Melayu"]) +
				quality() +
				btn(
					"adaptive",
					"Adaptive resolution　" + (cfg.adaptive ? "ON" : "OFF"),
				) +
				(cfg.quality === 5
					? slider("height", "Resolution height", 400, 1440, 20)
					: "") +
				conditions() +
				slider("volume", "Volume", 0, 100) +
				slider("fov", "Field of view", 44, 90) +
				slider("fill", "Refill amount · L", 1, 47) +
				slider("price", "Manual fuel · RM/L", 1, 6, 0.05) +
				slider("rate", "Estimated toll · RM", 0, 20, 0.5) +
				slider("deadzone", "Stick dead zone", 0.02, 0.5, 0.01) +
				btn("assist", "Lane assist　" + (cfg.assist ? "ON" : "OFF")) +
				btn("bindings", "Controls & rebinding　→") +
				slots();
			break;
		case "bindings":
			title = "Controls";
			content =
				actions
					.map((k, i) =>
						btn(
							"bind" + i,
							names[i] +
								"<b>" +
								(remap === k ? "Press key" : cfg.bindings[k] || k) +
								"</b>",
						),
					)
					.join("") + btn("reset", "Restore defaults", "secondary");
			break;
		case "pause":
			title = tr("Paused", "Jeda");
			content =
				"<p>" +
				road.area(state.s) +
				" · " +
				distance(road.route.length - state.s) +
				" left</p>" +
				btn("drive", tr("Resume", "Sambung"), "cta") +
				btn("save", "Save journey") +
				btn("map", "Route map") +
				btn("journal", "Journal") +
				btn("settings", "Settings") +
				btn("exit", "Save & return to menu");
			break;
		case "journal":
			title = tr("Journal", "Jurnal");
			content =
				slots() +
				(active
					? stats()
					: localStorage.getItem(slot())
						? "<p>Saved journey · " +
							distance(JSON.parse(localStorage.getItem(slot())!).state.s) +
							"</p>"
						: "<p>No journey saved in this slot.</p>") +
				btn("export", "Export save") +
				btn("backup", "Restore previous save") +
				'<label>Import save<input type="file" id="import" accept=".json"></label>';
			break;
		case "arrival":
			title = tr("Welcome home.", "Selamat pulang.");
			content =
				"<h2>Kota Bharu, Kelantan</h2>" +
				stats() +
				btn("return", "Free drive from Kota Bharu", "cta") +
				btn("exit", "Main menu");
			break;
		case "credits":
			title = "The Road Home.";
			content =
				'<h2>Created by Marzuki</h2><p>Every kilometre tells a story.</p><p>Independent simulation. No affiliation with manufacturers, operators or government agencies. Approximate vehicle dynamics and scenery. Never use for navigation.</p><p><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · ODbL</a><br>Routing by OSRM · Terrain by Mapzen via AWS<br><a href="https://open-meteo.com/">Weather data by Open-Meteo.com · CC BY 4.0</a></p><a href="https://github.com/ArigatoChan69/XERIAT">Source, data and notices ↗</a>';
			break;
	}
	ui.innerHTML =
		'<section class="panel">' +
		btn("back", "‹　 XERIAT　/　0.1.0", "kicker") +
		"<h1>" +
		title +
		"</h1>" +
		content +
		"</section>" +
		extra;
}
function openPanel(next: string) {
	if (screen === "garage") {
		inspect = false;
		state.on = false;
	}
	if (next === "pause" && active) save();
	screen = next;
	menu();
}
function back() {
	openPanel(
		screen === "bindings"
			? "settings"
			: active
				? screen === "pause"
					? "drive"
					: "pause"
				: "home",
	);
}
ui.onclick = async (e) => {
	const action = (e.target as Element)
		.closest("[data-do]")
		?.getAttribute("data-do");
	if (!action || screen === "loading") return;
	unlock();
	switch (action) {
		case "drive":
			if (failed) {
				location.reload();
				return;
			}
			openPanel("drive");
			return;
		case "start":
			await start(false, screen === "free");
			return;
		case "continue":
			await start(true);
			return;
		case "return":
			cfg.checkpoint = routes[cfg.route].checkpoints.length - 2;
			await start(false, true);
			return;
		case "exit":
			save();
			failed = false;
			screen = "loading";
			ui.innerHTML = "";
			active = false;
			weather = new Weather();
			state = clean();
			state.on = false;
			d.free();
			d = new Drive(cfg.car);
			road = new Road(routes[cfg.route]);
			await road.load(0);
			rebuild(true);
			openPanel("home");
			return;
		case "back":
			back();
			return;
		case "car":
			cfg.car = 1 - cfg.car;
			vehicle();
			d.free();
			d = new Drive(cfg.car);
			break;
		case "engine":
			state.on = !state.on;
			break;
		case "inspect":
			inspect = !inspect;
			break;
		case "adaptive":
			cfg.adaptive = !cfg.adaptive;
			resolution = 1;
			size();
			break;
		case "assist":
			cfg.assist = !cfg.assist;
			break;
		case "save":
			save();
			notify("Journey saved");
			break;
		case "export": {
			save();
			const a = document.createElement("a");
			a.download = "xeriat.json";
			a.href = URL.createObjectURL(
				new Blob([localStorage.getItem(slot()) || "{}"]),
			);
			a.click();
			setTimeout(() => URL.revokeObjectURL(a.href), 1000);
			break;
		}
		case "backup": {
			const a = localStorage.getItem(slot() + "-backup");
			if (a) {
				localStorage.setItem(slot(), a);
				await start(true);
			} else notify("No backup available");
			return;
		}
		case "reset":
			cfg.bindings = {};
			break;
		default:
			if (action.startsWith("color")) {
				cfg.finish = +action.slice(5);
				vehicle();
			} else if (!active && action.startsWith("cp"))
				cfg.checkpoint = +action.slice(2);
			else if (action.startsWith("bind")) remap = actions[+action.slice(4)];
			else {
				if (action === "new" && active) {
					back();
					return;
				}
				openPanel(action);
				return;
			}
	}
	options();
	menu();
};
ui.onchange = async (e) => {
	const a = e.target as HTMLInputElement;
	if (a.id === "import") {
		try {
			const v = JSON.parse(await a.files![0].text());
			v.cfg = { ...defaults, ...v.cfg };
			if (
				v.version !== 1 ||
				!routes[v.cfg.route] ||
				!cars[v.cfg.car] ||
				!Number.isFinite(v.state.s) ||
				v.state.s < 0 ||
				v.state.s > routes[v.cfg.route].length ||
				!Array.isArray(v.state.paid) ||
				!["D", "S", "N", "R", "P"].includes(v.state.gear)
			)
				throw Error();
			for (const [k, defaultValue] of Object.entries(defaults))
				if (k !== "bindings" && typeof v.cfg[k] !== typeof defaultValue)
					throw Error();
			for (const k of Object.keys(clean()))
				if (
					typeof Reflect.get(clean(), k) === "number" &&
					!Number.isFinite(v.state[k])
				)
					throw Error();
			for (const key of ["v", "offset", "heading", "rpm", "hits"])
				if (!Number.isFinite(v.motion[key])) throw Error();
			for (const [key, length] of Object.entries({
				car: 2,
				route: 2,
				finish: paint.length,
				checkpoint: routes[v.cfg.route].checkpoints.length,
				scale: 2,
				quality: 6,
				weather: 6,
				mode: 4,
				language: 2,
			}))
				if (
					!Number.isInteger(v.cfg[key]) ||
					v.cfg[key] < 0 ||
					v.cfg[key] >= length
				)
					throw Error();
			if (
				v.cfg.height < 400 ||
				v.cfg.height > 1440 ||
				v.cfg.fov < 44 ||
				v.cfg.fov > 90 ||
				v.cfg.volume < 0 ||
				v.cfg.volume > 100 ||
				v.state.fuel < 0 ||
				v.state.fuel > cars[v.cfg.car].tank
			)
				throw Error();
			v.cfg.bindings = cfg.bindings;
			v.cfg.slot = cfg.slot;
			localStorage.setItem(slot(), JSON.stringify(v));
			await start(true);
		} catch {
			notify("Invalid save");
		}
		return;
	}
	const k = a.dataset.key!;
	if (active && k === "route") return;
	Reflect.set(cfg, k, +a.value);
	if (k === "route") cfg.checkpoint = 0;
	if (k === "car") vehicle();
	if (k === "quality" || k === "height") {
		size();
		rebuild(true);
	}
	options();
	menu();
};
let drag = false;
window.addEventListener("pointerdown", (e) => {
	drag = !(e.target as Element).closest(".panel,button");
});
window.addEventListener("pointerup", () => (drag = false));
window.addEventListener("pointermove", (e) => {
	if (drag) gfx.orbit(e.movementX * 0.008, 0);
});
window.addEventListener("wheel", (e) => {
	if (!(e.target as Element).closest(".panel")) gfx.orbit(0, e.deltaY * 0.0007);
});
function service() {
	const event = road.route.events.find(
		(a) => a[1] !== "toll" && Math.abs(a[0] - state.s) < 52 * scale(),
	);
	if (Math.abs(d.v) > 0.5 || state.on)
		return notify("Stop and switch off the engine first · E");
	if (!event && state.fuel > 0)
		return notify("Stop near a fuel station or rest area");
	if (event?.[1] === "rest") {
		state.hour = (state.hour + 0.5) % 24;
		state.stops++;
		notify("Rested for 30 minutes");
	} else {
		state.fuel = Math.min(
			cars[cfg.car].tank,
			state.fuel + (event ? cfg.fill : 3),
		);
		notify(
			event
				? "Fuel · " + state.fuel.toFixed(1) + " L in tank"
				: "Roadside assistance · 3 L",
		);
	}
	save();
}
window.onkeydown = (e) => {
	if (e.repeat) return;
	if (remap) {
		cfg.bindings[remap] = e.code;
		remap = "";
		options();
		menu();
		return;
	}
	const code =
		Object.keys(cfg.bindings).find((k) => cfg.bindings[k] === e.code) ??
		(cfg.bindings[e.code] ? "" : e.code);
	if (screen === "loading") return;
	if (code === "Escape" || (code === "KeyP" && active)) {
		if (screen === "drive") openPanel("pause");
		else back();
		return;
	}
	if (screen !== "drive") return;
	e.preventDefault();
	keys.add(code);
	switch (code) {
		case "KeyC":
			state.cam = (state.cam + 1) % gfx.cameras.length;
			notify(gfx.cameras[state.cam]);
			break;
		case "KeyE":
			if (state.fuel > 0) {
				state.on = !state.on;
				notify(state.on ? "Engine on" : "Engine off");
			}
			break;
		case "KeyQ":
		case "KeyR":
		case "KeyF": {
			const v = code === "KeyF" ? 2 : code === "KeyQ" ? -1 : 1;
			signal = signal === v ? 0 : v;
			break;
		}
		case "KeyL":
			lights = lights ? 0 : 1;
			notify(lights ? "Low beam" : "Automatic lights");
			break;
		case "KeyK":
			lights = lights === 2 ? 1 : 2;
			notify(lights === 2 ? "High beam" : "Low beam");
			break;
		case "KeyV":
			wipers = (wipers + 1) % 3;
			notify(["Auto wipers", "Wipers on", "Wipers off"][wipers]);
			break;
		case "KeyB":
			sound?.beep(382, 0.42);
			sound?.beep(489, 0.4);
			break;
		case "KeyM":
			openPanel("map");
			break;
		case "KeyN":
			nav = !nav;
			break;
		case "KeyT":
			tele = !tele;
			break;
		case "F3":
			perf = !perf;
			break;
		case "KeyH":
			show = !show;
			break;
		case "KeyG":
			if (Math.abs(d.v) < 0.5) {
				const gears = ["P", "R", "N", "D", "S"];
				state.gear = gears[(gears.indexOf(state.gear) + 1) % 5];
				notify("Selector · " + state.gear);
			} else notify("Stop before changing gear");
			break;
		case "KeyZ":
			d.reset();
			notify("Returned to lane");
			break;
		case "KeyJ":
			cfg.assist = !cfg.assist;
			options();
			notify("Lane assist · " + (cfg.assist ? "on" : "off"));
			break;
		case "KeyX":
			service();
			break;
	}
};
window.onkeyup = (e) =>
	keys.delete(
		Object.keys(cfg.bindings).find((k) => cfg.bindings[k] === e.code) ?? e.code,
	);
window.onblur = () => {
	keys.clear();
	if (screen === "drive") openPanel("pause");
};
window.onpagehide = save;
window.onresize = size;
gfx.view.addEventListener("webglcontextlost", (e) => {
	e.preventDefault();
	save();
	notify("Graphics paused · restoring");
});
gfx.view.addEventListener("webglcontextrestored", () => location.reload());
function step() {
	const gamepad = navigator.getGamepads?.()[0],
		axis = gamepad?.axes[0] ?? 0;
	const pedal =
		keys.has("KeyW") || keys.has("ArrowUp")
			? 1
			: (gamepad?.buttons[7]?.value ?? 0);
	park = keys.has("Space") || state.gear === "P";
	const stop =
		park || keys.has("KeyS") || keys.has("ArrowDown")
			? 1
			: (gamepad?.buttons[6]?.value ?? 0);
	brake = !!stop;
	const wheel =
		Number(keys.has("KeyD") || keys.has("ArrowRight")) -
		Number(keys.has("KeyA") || keys.has("ArrowLeft")) +
		(Math.abs(axis) > cfg.deadzone ? axis : 0);
	const p = gfx.frame.at(state.s);
	const before = state.s;
	const ds = d.step(
		pedal,
		stop,
		clamp(wheel, -1, 1),
		state.gear === "R"
			? -1
			: state.gear === "D"
				? 1
				: state.gear === "S"
					? 2
					: 0,
		state.on,
		p.grade,
		p.curve,
		weather.wet,
		cfg.assist,
	);
	state.s = clamp(state.s + ds * scale(), 0, road.route.length);
	if (!state.s && d.v < 0) d.v = 0;
	state.elapsed += 1 / 60;
	state.meters += Math.abs(ds);
	state.hour = (state.hour + 1 / 216000) % 24;
	state.top = Math.max(state.top, d.v * 3.6);
	const used = d.fuel / 216000;
	state.fuel = Math.max(0, state.fuel - used);
	state.used += used;
	if (!state.fuel && state.on) {
		state.on = false;
		notify("Empty · X for roadside assistance");
	}
	if (cfg.mode !== 1) {
		for (const [s, type] of road.route.events) {
			if (
				type === "toll" &&
				before < s &&
				s <= state.s &&
				!state.paid.includes(s)
			) {
				state.paid.push(s);
				state.tolls += cfg.rate;
				sound?.beep(980);
				notify("Tol · RM " + cfg.rate.toFixed(2) + " estimated");
			}
		}
	}
	if (
		before < road.route.length - 100000 &&
		state.s >= road.route.length - 100000
	)
		notify("100 km lagi　·　Almost home");
	if (state.s >= road.route.length && !state.arrived) {
		state.arrived = true;
		state.on = false;
		d.v = 0;
		save();
		openPanel("arrival");
	} else if (state.s >= road.route.length) d.v = 0;
}
function display() {
	const speed = Math.round(Math.abs(d.v) * 3.6),
		s = state.s,
		p = road.row(s)!,
		r = road.route,
		next = r.steps.find((a) => a[0] > s),
		now = road.step(s);
	const station = nextEvent("fuel"),
		rest = nextEvent("rest");
	const nearby = r.events.find(
		(a) => a[1] !== "toll" && Math.abs(a[0] - s) < 52 * scale(),
	);
	const remaining = r.length - s;
	hud.innerHTML = show
		? (nav
				? '<div class="nav"><span class="kicker">' +
					(now[2] || road.area(s)) +
					"</span><b>" +
					(now[1] || "Kota Bharu") +
					"</b>" +
					(next
						? distance(next[0] - s) +
							" · " +
							(next[4] || next[3]) +
							"　" +
							(next[1] || next[2])
						: "Istana Jahar") +
					"<br><small>" +
					distance(remaining) +
					" left　·　ETA " +
					time(
						state.hour + (r.seconds * remaining) / r.length / 3600 / scale(),
					) +
					"</small><br><small>" +
					(station ? "Fuel " + distance(station[0] - s) : "") +
					(rest ? "　R&R " + distance(rest[0] - s) : "") +
					"</small></div>"
				: "") +
			'<div class="clock">' +
			time(state.hour) +
			" MYT　 /　" +
			weather.source +
			(state.cam === 7
				? "<br>● REC　" + p[1].toFixed(4) + " N　" + p[0].toFixed(4) + " E"
				: "") +
			"</div>" +
			([1, 2].includes(state.cam)
				? ""
				: '<div class="dash"><span class="gear">' +
					state.gear +
					'</span><span class="speed">' +
					speed +
					'</span> km/h<div class="bar"><i style="width:' +
					d.rpm / 68 +
					'%"></i></div>' +
					Math.round(d.rpm) +
					" rpm　 /　" +
					state.fuel.toFixed(1) +
					" L　" +
					(signal && clock % 0.8 < 0.4
						? signal === 2
							? "◀ ▶"
							: signal < 0
								? "◀"
								: "▶"
						: "") +
					"</div>") +
			'<div class="hint">' +
			(nearby
				? nearby[1].toUpperCase() + " · Stop, engine off [E]　 Service [X]"
				: !state.on
					? "[E] Start engine"
					: Math.abs(d.offset) > 3
						? "Lane departure · Z recover"
						: state.elapsed < 20
							? "WASD Drive　 C Camera　 P Pause　 J Assist　 H Hide HUD"
							: "") +
			"</div>"
		: "";
	const samples = frameTimes.slice().sort((a, b) => a - b),
		mean = samples.reduce((a, b) => a + b, 0) / samples.length;
	const info = gfx.renderer.info,
		[n, trees] = gfx.counts();
	metrics.textContent = !show
		? ""
		: (tele
				? [
						"VEHICLE  /  60 Hz",
						Math.round(d.rpm) +
							" rpm　" +
							d.torque.toFixed(1) +
							" Nm　" +
							((d.torque * d.rpm) / 9549).toFixed(1) +
							" kW",
						"CVT " +
							d.ratio.toFixed(2) +
							"　Throttle " +
							(d.throttle * 100).toFixed(0) +
							"%　Brake " +
							Number(brake),
						"aX " + d.ax.toFixed(2) + "　aY " + d.ay.toFixed(2) + " m/s²",
						"Grip " + d.grip.toFixed(2) + "　Slip " + d.slip.toFixed(2),
						"Drag " + d.drag.toFixed(0) + " N　Wet " + weather.wet.toFixed(2),
						"Grade " +
							(gfx.frame.at(s).grade * 100).toFixed(1) +
							"%　" +
							d.fuel.toFixed(2) +
							" L/h",
						"Range ~" +
							Math.round(
								(state.fuel * state.meters) /
									Math.max(0.001, state.used) /
									1000,
							) +
							" km　" +
							((state.used * 100000) / Math.max(state.meters, 1)).toFixed(1) +
							" L/100 km",
						"",
					].join("\n")
				: "") +
			(perf
				? [
						"PERFORMANCE",
						(1000 / mean).toFixed(1) +
							" FPS avg　" +
							(1000 / samples[Math.floor(samples.length * 0.99)]).toFixed(1) +
							" low",
						mean.toFixed(1) +
							" ms　CPU " +
							stepMs.toFixed(1) +
							"　Sim " +
							physicsTime.toFixed(2),
						info.render.calls + " calls　" + info.render.triangles + " tris",
						info.memory.textures + " textures　" + road.cache.size + " packs",
						n + " traffic　" + trees + " plants",
						gfx.view.width + " × " + gfx.view.height + "　" + road.area(s),
						p[1].toFixed(5) + " N　" + p[0].toFixed(5) + " E",
						"Origin " + gfx.frame.origin + " m",
					].join("\n")
				: "");
}
function tick(now: number) {
	const startTime = performance.now(),
		rawMs = now - last,
		dt = clamp(rawMs / 1000, 0, 0.25);
	clock += dt;
	last = now;
	if (screen === "loading" || failed) {
		requestAnimationFrame(tick);
		return;
	}
	const running = screen === "drive";
	if (running) {
		const f = gfx.frame;
		if (Math.abs(state.s - f.origin) >= 120 * f.scale) {
			if (
				!road.row(state.s + (range() + 32) * scale()) ||
				!road.row(state.s - 210 * scale())
			) {
				notify("Loading road…");
				road.load(state.s).catch(() => {
					notify("Road unavailable · retrying");
				});
				requestAnimationFrame(tick);
				return;
			}
			rebuild();
			void road
				.load(state.s)
				.catch(() => notify("Prefetch unavailable · retrying at boundary"));
		}
		frameTimes.push(rawMs);
		if (cfg.adaptive && clock > adjustAt && frameTimes.length >= 45) {
			const ms = frameTimes.slice(-45).reduce((a, b) => a + b, 0) / 45;
			const next = clamp(
				resolution + (ms > 38 ? -0.1 : ms < 24 ? 0.05 : 0),
				0.65,
				1,
			);
			if (next !== resolution) {
				resolution = next;
				size();
			}
			adjustAt = clock + 4;
		}
		if (frameTimes.length > 180) frameTimes.shift();
		weather.update(cfg.weather, dt, state.s, state.elapsed, road.row(state.s)!);
		acc += dt;
		while (acc >= 1 / 60 && screen === "drive") {
			step();
			acc -= 1 / 60;
		}
		if (clock > saveAt) {
			save();
			saveAt = clock + 12;
		}
		if (signal && Math.floor(clock / 0.4) !== previousTick)
			sound?.beep(940, 0.037);
		previousTick = Math.floor(clock / 0.4);
	} else if (screen === "garage") {
		d.step(0, 1, 0, 0, state.on, 0, 0, 0, false);
	}
	physicsTime = performance.now() - startTime;
	const menu = !active && !inspect;
	gfx.draw({
		drive: d,
		s: state.s,
		cam: inspect ? 2 : state.cam,
		menu,
		garage: screen === "garage",
		wet: weather.wet,
		hour: active ? state.hour : 17.5,
		dt: running || !active ? dt : 0,
		t: clock,
		mode: cfg.weather,
		signal,
		lights,
		brake,
		wipers,
		gear: state.gear,
		fuel: state.fuel,
		fov: cfg.fov,
		running,
	});
	sound?.update(
		d,
		cfg.car,
		weather.wet,
		[1, 2, 7].includes(state.cam) || inspect,
		(running || screen === "garage" ? cfg.volume : 0) / 100,
	);
	if (running && screen === "drive") display();
	stepMs = performance.now() - startTime;
	requestAnimationFrame(tick);
}
async function boot() {
	const wasm = await init();
	routes = await (await fetch("./routes/manifest.json")).json();
	road = new Road(routes[cfg.route]);
	await road.load(0);
	d = new Drive(cfg.car);
	state.on = false;
	size();
	vehicle();
	rebuild(true);
	openPanel(location.hash === "#map" ? "map" : "home");
	Object.assign(window, {
		xeriat: {
			get snapshot() {
				return {
					state,
					cfg,
					screen,
					speed: d.v,
					steering: d.steer,
					wet: weather.wet,
					audio: sound?.ctx.state,
					frames: frameTimes,
					wasm: wasm.memory.buffer.byteLength,
					render: gfx.renderer.info.render,
					packs: road.cache.size,
				};
			},
		},
	});
	last = performance.now();
	requestAnimationFrame(tick);
}
boot().catch((e) => {
	ui.textContent = "Unable to load XERIAT. Reload to retry.";
	console.error(e);
});
