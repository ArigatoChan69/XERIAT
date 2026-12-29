// Capture the game's WebGL and windscreen canvases with the actual Web Audio mix.
import { launch } from "./browser.mjs";
import { writeFileSync } from "node:fs";
const { browser, page, drive, click } = await launch(768, 432);
try {
	await page.evaluate(() => {
		const connect = AudioNode.prototype.connect;
		AudioNode.prototype.connect = function (...args) {
			if (this instanceof DynamicsCompressorNode) {
				window.mix = this.context.createMediaStreamDestination();
				connect.call(this, window.mix);
			}
			return connect.apply(this, args);
		};
	});
	for (const [index, car, place, mode, camera] of [
		[0, 0, 0, 0, 0],
		[1, 0, 2, 0, 1],
		[2, 1, 3, 0, 0],
		[3, 0, 5, 2, 1],
		[4, 1, 11, 3, 0],
		[5, 0, 12, 0, 0],
	]) {
		await drive(car, place, 2, mode);
		if (camera) await page.keyboard.press("c");
		await page.evaluate(() => {
			const canvas = document.createElement("canvas");
			canvas.width = 768;
			canvas.height = 432;
			const ctx = canvas.getContext("2d");
			const stream = canvas.captureStream(15);
			stream.addTrack(window.mix.stream.getAudioTracks()[0]);
			const rec = (window.rec = new MediaRecorder(stream, {
				mimeType: "video/webm;codecs=vp8,opus",
				videoBitsPerSecond: 2300000,
			}));
			const data = [];
			window.encoded = new Promise((resolve) => {
				rec.ondataavailable = (e) => data.push(e.data);
				rec.onstop = () => {
					const reader = new FileReader();
					reader.onload = () => resolve(reader.result.split(",")[1]);
					reader.readAsDataURL(new Blob(data));
				};
			});
			rec.start();
			function paint() {
				if (rec.state !== "recording") return;
				ctx.drawImage(document.querySelector("#view"), 0, 0, 768, 432);
				ctx.drawImage(document.querySelector("#glass"), 0, 0);
				ctx.font = "bold 11px sans-serif";
				ctx.fillStyle = "#fff";
				ctx.shadowColor = "#000";
				ctx.shadowBlur = 4;
				ctx.fillText("X E R I A T     /     THE ROAD HOME", 22, 26);
				ctx.font = "10px sans-serif";
				ctx.fillText("© OpenStreetMap contributors · ODbL", 566, 418);
				requestAnimationFrame(paint);
			}
			requestAnimationFrame(paint);
		});
		await page.keyboard.down("w");
		await page.waitForTimeout(5070);
		await page.keyboard.up("w");
		await page.waitForTimeout(650);
		const data = await page.evaluate(() => {
			window.rec.stop();
			return window.encoded;
		});
		writeFileSync(".cache/clip" + index + ".webm", Buffer.from(data, "base64"));
		console.log(index, data.length);
		await page.keyboard.press("p");
		await click("exit");
	}
} finally {
	await browser.close();
}
