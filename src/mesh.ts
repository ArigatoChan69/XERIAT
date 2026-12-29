import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const PI = Math.PI;
export type Mat = T.Material;
export const mat = (color: string, roughness = 0.75, metalness = 0) =>
	new T.MeshStandardMaterial({
		color,
		roughness,
		metalness,
		side: T.DoubleSide,
	});
export const lit = (color: string) =>
	new T.MeshBasicMaterial({ color, side: T.DoubleSide });
export function mesh(
	parent: T.Object3D,
	geometry: T.BufferGeometry,
	material: Mat,
	x = 0,
	y = 0,
	z = 0,
) {
	const a = new T.Mesh(geometry, material);
	a.position.set(x, y, z);
	parent.add(a);
	return a;
}
export function box(
	g: T.Object3D,
	m: Mat,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	d: number,
) {
	return mesh(g, new T.BoxGeometry(w, h, d), m, x, y, z);
}
export function cyl(
	g: T.Object3D,
	m: Mat,
	x: number,
	y: number,
	z: number,
	r: number,
	h: number,
	r2 = r,
	n = 12,
) {
	return mesh(g, new T.CylinderGeometry(r, r2, h, n), m, x, y, z);
}
export function surface(g: T.Object3D, m: Mat, rows: number[][][]) {
	const pos = rows.flat(2),
		ix: number[] = [],
		w = rows[0].length;
	for (let y = 1; y < rows.length; y++)
		for (let x = 1; x < w; x++) {
			let i = y * w + x;
			ix.push(i - w - 1, i - w, i, i - w - 1, i, i - 1);
		}
	const geo = new T.BufferGeometry();
	geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
	geo.setIndex(ix);
	geo.computeVertexNormals();
	return mesh(g, geo, m);
}
export function rod(
	g: T.Object3D,
	m: Mat,
	a: number[],
	b: number[],
	radius: number,
) {
	const v = new T.Vector3(...a),
		u = new T.Vector3(...b),
		mid = v.clone().lerp(u, 0.5);
	const obj = cyl(
		g,
		m,
		mid.x,
		mid.y,
		mid.z,
		radius,
		v.distanceTo(u),
		radius,
		7,
	);
	obj.quaternion.setFromUnitVectors(
		new T.Vector3(0, 1, 0),
		u.sub(v).normalize(),
	);
	return obj;
}
export function label(
	text: string,
	color: string,
	bg: string,
	w = 512,
	h = 96,
) {
	const c = document.createElement("canvas");
	c.width = w;
	c.height = h;
	const a = c.getContext("2d")!;
	a.fillStyle = bg;
	a.fillRect(0, 0, w, h);
	a.font = "bold " + Math.floor(h * 0.65) + "px Arial";
	a.textAlign = "center";
	a.textBaseline = "middle";
	a.fillStyle = color;
	a.fillText(text, w * 0.5, h * 0.53, w * 0.91);
	const map = new T.CanvasTexture(c);
	map.colorSpace = T.SRGBColorSpace;
	return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
}
export function batch(g: T.Group) {
	const groups = new Map<Mat, T.BufferGeometry[]>();
	for (const obj of [...g.children]) {
		if (!(obj instanceof T.Mesh)) continue;
		if (obj.material.map) continue;
		obj.updateMatrix();
		let geo: T.BufferGeometry = obj.geometry;
		geo.applyMatrix4(obj.matrix);
		if (!geo.index)
			geo.setIndex(
				Array.from({ length: geo.attributes.position.count }, (_, i) => i),
			);
		for (const attr in geo.attributes)
			if (!["position", "normal"].includes(attr)) geo.deleteAttribute(attr);
		if (obj.material.map) continue;
		const arr = groups.get(obj.material) ?? [];
		arr.push(geo);
		groups.set(obj.material, arr);
		g.remove(obj);
	}
	for (const [m, arr] of groups) {
		mesh(g, mergeGeometries(arr), m);
		for (const a of arr) a.dispose();
	}
	return g;
}
export function dispose(g: T.Object3D) {
	const materials = new Set<Mat>();
	g.traverse((a) => {
		if (a instanceof T.Mesh) {
			a.geometry.dispose();
			materials.add(a.material);
			if (a instanceof T.InstancedMesh) a.dispose();
		}
	});
	for (const m of materials) {
		if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
		m.dispose();
	}
	g.removeFromParent();
}
