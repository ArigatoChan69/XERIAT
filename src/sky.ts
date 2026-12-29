import * as T from "three";
import { clamp } from "./route";
export function atmosphere(scene: T.Scene) {
	const hemi = new T.HemisphereLight(0xfff2e1, 0xa6a4a8, 1.55),
		sun = new T.DirectionalLight(0xffd294, 2.4);
	scene.add(hemi, sun, sun.target);
	sun.castShadow = true;
	sun.shadow.mapSize.set(1024, 1024);
	Object.assign(sun.shadow.camera, {
		left: -37,
		right: 37,
		bottom: -37,
		top: 37,
		near: 1,
		far: 180,
	});
	sun.shadow.camera.updateProjectionMatrix();
	sun.shadow.bias = -0.0004;
	sun.shadow.normalBias = 0.055;
	const fog = new T.FogExp2(0xffddb0, 0.0022);
	scene.fog = fog;
	const uniforms = {
		sunDir: { value: new T.Vector3() },
		horizon: { value: fog.color },
		zenith: { value: new T.Color() },
		phase: { value: 0 },
		day: { value: 1 },
		rain: { value: 0 },
	};
	const sky = new T.Mesh(
		new T.SphereGeometry(2000, 24, 15),
		new T.ShaderMaterial({
			side: T.BackSide,
			depthWrite: false,
			uniforms,
			vertexShader: `
 varying vec3 v;
 void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
			fragmentShader: `
 varying vec3 v;
 uniform vec3 sunDir,horizon,zenith;uniform float phase,day,rain;
 float hash(vec2 p){return fract(sin(dot(p,vec2(26.53,48.21)))*45927.82);}
 float noise(vec2 p){vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(v);float h=max(0.,d.y),s=max(dot(d,sunDir),0.);
 vec3 col=mix(horizon,zenith,smoothstep(0.,.72,pow(h,.71)));
 vec2 p=d.xz/(h+.055)*1.43+phase;
 float c=noise(p)*.55+noise(p*2.5)*.27+noise(p*6.)*.12+noise(p*15.)*.06;
 col=mix(col,mix(vec3(.95,.86,.76)*(.06+day),horizon*.48,rain),smoothstep(.5-rain*.32,.73,c)*smoothstep(.0,.16,h)*.77);
 col+=vec3(1.,.6,.26)*day*(pow(s,16.)*.44+pow(s,240.)*1.05+smoothstep(.99972,.9999,s)*4.)*(1.-rain);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
		}),
	);
	scene.add(sky);
	const c = document.createElement("canvas");
	c.width = 512;
	c.height = 256;
	const ctx = c.getContext("2d")!,
		gr = ctx.createLinearGradient(0, 0, 0, 256);
	for (const [y, col] of [
		[0, "#7ca9ce"],
		[0.32, "#cddddf"],
		[0.47, "#fff3d9"],
		[0.49, "#484740"],
		[0.56, "#232627"],
		[1, "#575453"],
	] as const)
		gr.addColorStop(y, col);
	ctx.fillStyle = gr;
	ctx.fillRect(0, 0, 512, 256);
	for (let i = 0; i < 22; i++) {
		ctx.fillStyle = "#283537";
		ctx.fillRect(i * 24, 112 - Math.sin(i * 4) * 9, 8 + (i % 9), 23);
	}
	const tex = new T.CanvasTexture(c);
	tex.mapping = T.EquirectangularReflectionMapping;
	tex.colorSpace = T.SRGBColorSpace;
	scene.environment = tex;
	return (
		time: number,
		wet: number,
		mist: boolean,
		t: number,
		pos: T.Vector3,
		lon: number,
		lat: number,
	) => {
		const a = ((time - 13 + (lon - 105) / 15) * Math.PI) / 12,
			decl = 0.409 * Math.sin(((new Date().getMonth() - 2.5) * Math.PI) / 6),
			phi = lat * 0.01745;
		const elev =
			Math.cos(a) * Math.cos(decl) * Math.cos(phi) +
			Math.sin(phi) * Math.sin(decl);
		const day = clamp((elev + 0.135) * 4.6),
			warm = clamp(1 - elev * 1.68);
		sky.position.copy(pos);
		uniforms.sunDir.value
			.set(
				-Math.sin(a) * Math.cos(decl),
				elev,
				Math.sin(phi) * Math.cos(decl) * Math.cos(a) -
					Math.cos(phi) * Math.sin(decl),
			)
			.normalize();
		uniforms.phase.value = t * 0.003;
		uniforms.day.value = day;
		uniforms.rain.value = wet;
		sun.target.position.copy(pos);
		sun.position.copy(uniforms.sunDir.value).multiplyScalar(88).add(pos);
		sun.intensity = day * (1 - wet * 0.94) * 2.53;
		sun.color.set(0xfff6e4).lerp(new T.Color(0xffb366), warm);
		hemi.intensity = 0.29 + day * 1.43;
		scene.environmentIntensity = 0.125 + day * 0.76;
		fog.color
			.set(0xdceaf1)
			.lerp(new T.Color(0xffc093), warm)
			.lerp(new T.Color(0x969fad), wet)
			.lerp(new T.Color(0x17253e), 1 - day);
		fog.density = mist ? 0.013 : 0.00139 + wet * 0.006;
		uniforms.zenith.value
			.set(0x558dbc)
			.lerp(new T.Color(0x4f5662), wet)
			.lerp(new T.Color(0x050d20), 1 - day);
		return day;
	};
}
