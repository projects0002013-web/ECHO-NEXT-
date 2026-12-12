import { readFile, readdir } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const files = (await readdir("dist/assets")).filter(
  (name) => /^ort-wasm-simd-threaded\.jsep-.*\.mjs$/.test(name),
);
if (files.length !== 1) throw new Error("Expected exactly one local ONNX JavaScript loader");
const { default: instantiate } = await import("../dist/assets/" + files[0]);
const runtime = await instantiate({
  wasmBinary: gunzipSync(await readFile("dist/ort-runtime.wasm.gz")),
  numThreads: 1,
});
if (typeof runtime._OrtInit !== "function") throw new Error("ONNX runtime initialization failed");
console.log("Verified matching local ONNX loader and compressed WASM binary");
