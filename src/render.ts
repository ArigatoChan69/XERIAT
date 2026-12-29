import * as T from "three";
import { Frame, clamp } from "./route";
import { environment } from "./world";
import { dispose } from "./mesh";
import { atmosphere } from "./sky";
import { model } from "./car";
import { Traffic } from "./traffic";
import { Drive } from "./wasm/xeriat";
export const view = document.querySelector<HTMLCanvasElement>("#view")!,
	overlay = document.querySelector<HTMLCanvasElement>("#glass")!;
const ctx = overlay.getContext("2d")!;
function gpu() {
	const gl = document.createElement("canvas").getContext("webgl2");
	const ext = gl?.getExtension("WEBGL_debug_renderer_info");
	const name = ext ? String(gl?.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
	gl?.getExtension("WEBGL_lose_context")?.loseContext();
	return name;
}
export const renderer = new T.WebGLRenderer({
	canvas: view,
	antialias: !/SwiftShader|llvmpipe/i.test(gpu()),
	powerPreference: "high-performance",
});
const scene = new T.Scene(),
	camera = new T.PerspectiveCamera(57, 1, 0.042, 2700),
	sky = atmosphere(scene);
const beam = new T.SpotLight(0xffefd0, 0, 95, 0.45, 0.6, 1.42);
scene.add(beam, beam.target);
const ground = new T.Mesh(
	new T.PlaneGeometry(3200, 3200),
	new T.MeshStandardMaterial({ color: 0x56623d }),
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
let car: ReturnType<typeof model>,
	world: ReturnType<typeof environment>,
	traffic: Traffic;
export let frame: Frame;
export const cameras = [
	"Chase",
	"Driver",
	"Cockpit",
	"Bonnet",
	"Bumper",
	"Aerial",
	"Orbit",
	"Dashcam",
];
export let angle = 0.87,
	zoom = 1;
export function orbit(dx: number, dy: number) {
	angle += dx;
	zoom = clamp(zoom + dy, 0.68, 1.8);
}
export function resize(q: number, custom: number, factor = 1) {
	const h = Math.ceil(
		factor *
			Math.min(
				innerHeight * devicePixelRatio,
				[540, 720, 900, 1080, 1440, custom][q],
			),
	);
	renderer.setSize(Math.round((h * innerWidth) / innerHeight), h, false);
	overlay.height = innerHeight;
	overlay.width = innerWidth;
	camera.aspect = innerWidth / innerHeight;
}
export function vehicle(id: number, col: number) {
	if (car) dispose(car.root);
	car = model(id, col);
	car.root.traverse((o) => {
		if (o instanceof T.Mesh && o.material.opacity === 1) o.castShadow = true;
	});
	scene.add(car.root);
}
export function rebuild(next: Frame, q: number, reset = false) {
	if (world) dispose(world.g);
	renderer.shadowMap.enabled = q >= 2 && q <= 4;
	frame = next;
	world = environment(frame, q);
	world.g.traverse((o) => {
		if (o instanceof T.Mesh) {
			o.receiveShadow = true;
			o.castShadow = o instanceof T.InstancedMesh || o.parent !== world.g;
		}
	});
	scene.add(world.g);
	if (!traffic || reset) {
		traffic?.clear();
		traffic = new Traffic(
			scene,
			[8, 11, 14, 17, 20, 12][q] + (world.city ? 5 : 0),
			frame.origin,
			frame.scale,
		);
	}
}
export const counts = () => [traffic.cars.length, world.count];
type Draw = {
	drive: Drive;
	s: number;
	cam: number;
	menu: boolean;
	garage: boolean;
	wet: number;
	hour: number;
	dt: number;
	t: number;
	mode: number;
	signal: number;
	lights: number;
	brake: boolean;
	wipers: number;
	gear: string;
	fuel: number;
	fov: number;
	running: boolean;
};
const drops = Array.from({ length: 360 }, () => [
	Math.random(),
	Math.random(),
	Math.random(),
]);
function glass(a: Draw, cabin: boolean) {
	const w = innerWidth,
		h = innerHeight,
		c = ctx;
	c.clearRect(0, 0, w, h);
	const sweep = a.wipers === 1 || (a.wipers === 0 && a.wet > 0.15);
	const turn = sweep
		? (0.5 - 0.5 * Math.cos(a.t * (a.wet > 0.57 ? 6 : 3.2))) * 1.91
		: 0;
	if (a.wet > 0.02) {
		c.strokeStyle = "rgba(225,240,255,.44)";
		c.lineWidth = 1;
		c.beginPath();
		for (let i = 0; i < drops.length * a.wet; i++) {
			const [u, v, r] = drops[i],
				x = u * w,
				y = ((v + a.t * (0.65 + r)) % 1) * h;
			c.moveTo(x, y);
			c.lineTo(x - 2 - r * 4, y + 6 + r * 14);
		}
		c.stroke();
		if (cabin)
			for (let i = 0; i < drops.length * a.wet; i++) {
				const [u, v, r] = drops[i],
					x = u * w,
					y = ((v + a.t * 0.018 * r) % 1) * h;
				if (
					sweep &&
					y < h * 0.75 &&
					y > h * 0.11 &&
					turn > Math.min(1.7, u * 2)
				)
					continue;
				c.beginPath();
				c.ellipse(x, y, 1.4 + r * 2, 2.1 + r * 3, 0, 0, Math.PI * 1.5);
				c.stroke();
			}
	}
	if (cabin) {
		c.strokeStyle = "#161b21";
		c.lineWidth = 6;
		for (const d of [0.43, 0.88]) {
			c.save();
			c.translate(w * d, h * 0.737);
			c.rotate(turn * 0.91);
			c.beginPath();
			c.moveTo(0, 0);
			c.lineTo(-w * 0.14, -h * 0.031);
			c.lineTo(-w * 0.38, -h * 0.052);
			c.stroke();
			c.restore();
		}
		if (a.cam !== 7) {
			c.save();
			c.translate(w * 0.5, h * 0.754);
			const size = Math.min(w / 1350, h / 720);
			c.scale(size, size);
			c.fillStyle = "#10151b";
			c.beginPath();
			c.roundRect(-132, -49, 264, 98, 28);
			c.fill();
			c.strokeStyle = "#3b434b";
			c.lineWidth = 3;
			c.stroke();
			c.textAlign = "center";
			c.font = "600 48px Rajdhani";
			c.fillStyle = "#f7ffff";
			c.fillText(String(Math.round(Math.abs(a.drive.v) * 3.6)), 0, 12);
			c.font = "600 16px Rajdhani";
			c.fillText("km/h", 0, 32);
			c.fillText(a.gear, -98, 7);
			c.fillText(a.fuel.toFixed(1) + " L", 90, 7);
			c.fillStyle = "#7edce2";
			c.fillRect(-102, -32, 204 * clamp(a.drive.rpm / 6800), 4);
			if (a.signal && a.t % 0.8 < 0.41) {
				c.fillStyle = "#77ed8c";
				c.fillText(
					a.signal === 2 ? "◀       ▶" : a.signal < 0 ? "◀" : "▶",
					0,
					-15,
				);
			}
			c.restore();
		}
	}
}
export function draw(a: Draw) {
	const { s, drive: d, t, dt, wet, menu, garage, cam } = a,
		p = frame.at(s, d.offset);
	const cabin = !menu && [1, 2, 7].includes(cam);
	car.root.position.set(p.x, p.y + 0.022, p.z);
	car.root.rotation.set(p.grade, -p.a - d.heading, 0, "YXZ");
	car.body.visible = !cabin;
	car.inside.visible = cabin && cam !== 7;
	car.body.rotation.z = d.roll;
	car.body.rotation.x = d.ax * 0.003;
	car.steering.rotation.z = -d.steer * 9;
	car.wheels.forEach((w, i) => {
		w.children[0].rotation.x -= (dt * d.v) / 0.31;
		w.rotation.y = i % 2 === 0 ? -d.steer : 0;
	});
	car.head.color.set(a.lights ? 0xfffee1 : 0xe7eef1);
	car.rear.color.set(a.brake ? 0xff3115 : 0xb1211b);
	car.rev.color.set(a.gear === "R" ? 0xffffff : 0x67717b);
	car.blink.forEach((m, i) =>
		m.color.set(
			t % 0.8 < 0.4 && (a.signal === 2 || a.signal === i * 2 - 1)
				? 0xffac16
				: 0x733217,
		),
	);
	const local = (x: number, y: number, z: number) =>
		new T.Vector3(x, y, z)
			.applyQuaternion(car.root.quaternion)
			.add(car.root.position);
	const pos = (x: number, y: number, z: number) =>
		camera.position.copy(local(x, y, z));
	camera.clearViewOffset();
	camera.fov = a.fov;
	if (menu || cam === 6) {
		const theta = menu && !garage ? 0.712 + Math.sin(t * 0.12) * 0.051 : angle,
			dist =
				menu && !garage ? 8.25 * Math.max(1, 1.68 / camera.aspect) : 9.1 * zoom;
		pos(
			Math.sin(theta) * dist,
			1.59 + 0.11 * Math.sin(t * 0.21),
			-Math.cos(theta) * dist,
		);
		camera.lookAt(local(0, 0.746, 0));
		camera.fov = menu ? 36 : 49;
		if (menu)
			camera.setViewOffset(
				innerWidth,
				innerHeight,
				-innerWidth * (innerWidth < 780 ? 0.15 : 0.166),
				-innerHeight * 0.049,
				innerWidth,
				innerHeight,
			);
	} else if (cabin) {
		pos(0.383, cam === 1 ? 1.169 : 1.23, cam === 2 ? 0.349 : 0.197);
		camera.lookAt(local(0.38, cam === 7 ? 0.99 : -0.11, -8));
		camera.fov = cam === 2 ? 78 : Math.max(67, a.fov);
	} else if (cam === 3 || cam === 4) {
		pos(0, cam === 3 ? 1.07 : 0.48, cam === 3 ? -1.23 : -2.54);
		camera.lookAt(local(0, 0.58, -22));
	} else {
		const high = cam === 5;
		pos(
			high ? 5 : 0,
			high ? 13 : 2.92,
			high ? 11 : 7.2 + Math.abs(d.v) * 0.027,
		);
		camera.lookAt(local(0, high ? 0 : 1.02, high ? -7 : -4.41));
	}
	camera.updateProjectionMatrix();
	const coords = frame.road.row(s)!;
	const day = sky(
		a.hour,
		wet,
		a.mode === 5,
		t,
		camera.position,
		coords[0],
		coords[1],
	);
	beam.position.copy(local(0, 0.92, -2.49));
	beam.target.position.copy(local(0, 0, -19));
	beam.intensity = a.lights === 2 ? 560 : a.lights || day < 0.4 ? 225 : 0;
	ground.position.set(p.x, p.y - 4, p.z);
	world.asphalt.roughness = 0.86 - wet * 0.72;
	world.asphalt.metalness = 0.033 + wet * 0.29;
	traffic.update(frame, s, d, dt, wet, world.highway, a.running);
	renderer.render(scene, camera);
	glass(a, cabin);
}
