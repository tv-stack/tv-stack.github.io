// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esmMin = (fn, res, err) => () => {
	if (err) throw err[0];
	try {
		return fn && (res = fn(fn = 0)), res;
	} catch (e) {
		throw err = [e], e;
	}
};
var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) {
		__defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	}
	if (!(flags & 1)) {
		__defProp(target, Symbol.toStringTag, { value: "Module" });
	}
	return flags & 2 ? target : Object.preventExtensions(target);
};
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") {
		for (let key of __getOwnPropNames(from)) {
			if (!__hasOwnProp.call(to, key) && key !== except) {
				desc = __getOwnPropDesc(from, key);
				__defProp(to, key, {
					get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
					enumerable: !desc || desc.enumerable
				});
			}
		}
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));

// .stack/packages/renderer/src/atlas.ts
/**
* A shelf packer: rows ("shelves") of rectangles of about the same height. A freed rectangle
* leaves a hole its shelf reuses; an empty shelf is reused for any height that fits, and empty
* shelves at the top give their height back. Good for many images of a few sizes (posters,
* thumbnails) and for text lines.
*/
var ShelfPacker = class {
	constructor(width, height) {
		this.width = width;
		this.height = height;
		this.shelves = [];
		this.live = 0;
	}
	/** A free rectangle of `w` x `h`, or `undefined` when the page has no room. */
	alloc(w, h) {
		if (w > this.width || h > this.height) return void 0;
		let best;
		for (const s of this.shelves) {
			if (s.h < h || s.h > h * 1.5 + 2) continue;
			for (let i = 0; i < s.holes.length; i += 2) {
				const hw = s.holes[i + 1];
				if (hw < w) continue;
				const x = s.holes[i];
				if (hw === w) s.holes.splice(i, 2);
				else {
					s.holes[i] = x + w;
					s.holes[i + 1] = hw - w;
				}
				s.live++;
				this.live++;
				return {
					x,
					y: s.y,
					w,
					h
				};
			}
		}
		for (const s of this.shelves) if (s.h >= h && s.h <= h * 1.5 + 2 && this.width - s.x >= w && (!best || s.h < best.h)) best = s;
		if (!best) {
			const top = this.shelves.length ? this.shelves[this.shelves.length - 1] : void 0;
			const y = top ? top.y + top.h : 0;
			if (y + h <= this.height) {
				best = {
					y,
					h,
					x: 0,
					live: 0,
					holes: []
				};
				this.shelves.push(best);
			} else {
				for (const s of this.shelves) if (s.live === 0 && s.h >= h) best = s;
				if (!best) return void 0;
				best.x = 0;
				best.holes = [];
			}
		}
		const r = {
			x: best.x,
			y: best.y,
			w,
			h
		};
		best.x += w;
		best.live++;
		this.live++;
		return r;
	}
	/** Frees a rectangle `alloc` gave. */
	free(r) {
		for (let i = 0; i < this.shelves.length; i++) {
			const s = this.shelves[i];
			if (r.y !== s.y) continue;
			s.live--;
			this.live--;
			if (r.x + r.w === s.x) {
				s.x = r.x;
				for (let j = 0; j < s.holes.length; j += 2) if (s.x === s.holes[j] + s.holes[j + 1]) {
					s.x = s.holes[j];
					s.holes.splice(j, 2);
					j = -2;
				}
			} else s.holes.push(r.x, r.w);
			if (s.live === 0) {
				s.x = 0;
				s.holes = [];
				while (this.shelves.length && this.shelves[this.shelves.length - 1].live === 0) this.shelves.pop();
			}
			return;
		}
	}
};
let pageIds = 0;
/**
* Textures for images or text: shelf-packed atlas pages, and pages of their own for big images,
* within a byte budget. When adding would go past the budget, entries not drawn in the last
* `keepFrames` frames are evicted, least recently used first; an empty page is deleted. When
* everything is recent, the budget is exceeded rather than evicting what is on the screen
* (`over` says so).
*/
var TextureCache = class {
	constructor(backend, options = {}) {
		this.pages = [];
		this.entries = /* @__PURE__ */ new Map();
		this.backend = backend;
		this.pageSize = options.pageSize || 2048;
		this.pageHeight = options.pageHeight || this.pageSize;
		this.bpp = options.bytesPerPixel || 4;
		this.budget = options.budget === void 0 ? 1e400 : options.budget;
		this.padding = options.padding === void 0 ? 1 : options.padding;
		this.ownPage = options.ownPage || this.pageSize / 2;
		this.keepFrames = options.keepFrames === void 0 ? 2 : options.keepFrames;
		this.bytes = 0;
		this.evictions = 0;
		this.over = false;
	}
	get(key) {
		return this.entries.get(key);
	}
	/**
	* Room for a `w` x `h` entry drawn at `frame`. Evicts as the budget asks. The caller uploads
	* the pixels to `entry.page.texture` at `entry.rect`. With `shortLived`, the entry goes where a
	* page has room, else on its own page, never on a new shared page (one entry that comes and
	* goes would make and delete a whole page each time).
	*/
	add(key, w, h, frame, shortLived = false) {
		const old = this.entries.get(key);
		if (old) this.evict(old);
		const pw = w + 2 * this.padding;
		const ph = h + 2 * this.padding;
		let own = w > this.ownPage || h > this.ownPage || ph > this.pageHeight;
		let place = own ? void 0 : this.tryPack(pw, ph);
		if (!place && shortLived) own = true;
		if (!place) {
			const bytes = own ? w * h * this.bpp : this.pageSize * this.pageHeight * this.bpp;
			while (this.bytes + bytes > this.budget) {
				if (!this.evictOne(frame, w, h)) break;
				if (!own) {
					place = this.tryPack(pw, ph);
					if (place) break;
				}
			}
			if (!place) {
				const page = own ? this.newPage(w, h, false) : this.newPage(this.pageSize, this.pageHeight, true);
				const rect = own ? {
					x: 0,
					y: 0,
					w,
					h
				} : page.packer.alloc(pw, ph);
				if (!rect) throw new Error(`An entry of ${w}x${h} does not fit a page of ${this.pageSize}.`);
				place = {
					page,
					rect
				};
			}
		}
		this.over = this.bytes > this.budget;
		const pad = place.page.packer ? this.padding : 0;
		const entry = {
			key,
			page: place.page,
			rect: {
				x: place.rect.x + pad,
				y: place.rect.y + pad,
				w,
				h
			},
			used: frame,
			inList: false,
			onEvict: void 0,
			opaque: false
		};
		place.page.entries++;
		this.entries.set(key, entry);
		return entry;
	}
	/** Evicts entries not drawn lately until the cache is within its budget. */
	trim(frame) {
		while (this.bytes > this.budget && this.evictOne(frame));
		this.over = this.bytes > this.budget;
	}
	/** Removes an entry; deletes its page when it was the last one there. */
	evict(entry) {
		if (this.entries.get(entry.key) !== entry) return;
		this.entries.delete(entry.key);
		const page = entry.page;
		page.entries--;
		if (page.packer) {
			const p = this.padding;
			page.packer.free({
				x: entry.rect.x - p,
				y: entry.rect.y - p,
				w: entry.rect.w + 2 * p,
				h: entry.rect.h + 2 * p
			});
		}
		if (page.entries === 0) this.deletePage(page);
		this.evictions++;
		if (entry.onEvict) entry.onEvict();
	}
	/** Deletes every page and entry (context loss; a page goes with its last entry). The `onEvict` callbacks run. */
	reset() {
		this.entries.forEach((e) => this.evict(e));
	}
	tryPack(w, h) {
		for (const page of this.pages) {
			if (!page.packer) continue;
			const rect = page.packer.alloc(w, h);
			if (rect) return {
				page,
				rect
			};
		}
	}
	evictOne(frame, w, h) {
		let lru;
		let best = 0;
		this.entries.forEach((e) => {
			if (e.inList || e.used > frame - this.keepFrames) return;
			const score = e.used - (e.rect.h === h && e.rect.w >= w ? 1e9 : 0);
			if (!lru || score < best) {
				lru = e;
				best = score;
			}
		});
		if (!lru) return false;
		this.evict(lru);
		return true;
	}
	newPage(w, h, atlas) {
		const page = {
			id: ++pageIds,
			texture: this.backend.create(w, h),
			width: w,
			height: h,
			packer: atlas ? new ShelfPacker(w, h) : void 0,
			bytes: w * h * this.bpp,
			entries: 0
		};
		this.pages.push(page);
		this.bytes += page.bytes;
		return page;
	}
	deletePage(page) {
		const i = this.pages.indexOf(page);
		if (i < 0) return;
		this.pages.splice(i, 1);
		this.bytes -= page.bytes;
		this.backend.delete(page.texture);
	}
};

// .stack/packages/renderer/src/color.ts
/** A color as `0xRRGGBBAA`. Unknown strings are transparent. */
function toRgba(color) {
	if (color === void 0 || color === null) return 0;
	if (typeof color === "number") return color >>> 0;
	const hex = color.charAt(0) === "#" ? color.slice(1) : color;
	if (hex.length === 6) return (parseInt(hex, 16) << 8 | 255) >>> 0;
	if (hex.length === 8) return parseInt(hex, 16) >>> 0;
	return 0;
}
/**
* `0xRRGGBBAA` with its alpha multiplied by `alpha`, as the vertex buffer stores it: bytes R, G, B, A
* in memory order, read as one little-endian uint32 (`0xAABBGGRR`).
*/
function packColor(rgba, alpha) {
	return (Math.round((rgba & 255) * alpha) << 24 | (rgba >>> 8 & 255) << 16 | (rgba >>> 16 & 255) << 8 | rgba >>> 24) >>> 0;
}

// .stack/packages/renderer/src/gl.ts
/** Bytes per vertex. */
const VERTEX_BYTES = 56;
/** Floats per quad (4 vertices). */
const QUAD_FLOATS = 56;
/** Programs that sample a texture. */
const TEXTURED = [
	false,
	true,
	true,
	false,
	true,
	false
];
/**
* Translate layers: offsets the vertex shader adds to the quads of a layer (its index in
* `params.w`), so moving a layer moves everything in it with one uniform. Layer 0 is the screen
* (offset 0). 64 offsets fit the 128 vertex uniform vectors every WebGL1 GPU has.
*/
const MAX_LAYERS = 64;
const VERTEX = `
attribute vec2 a_pos;
attribute vec2 a_local;
attribute vec2 a_size;
attribute vec2 a_uv;
attribute vec4 a_params;
attribute vec4 a_color;
attribute vec4 a_border;
uniform vec2 u_res;
uniform vec2 u_offset[${64}];
varying vec2 v_p;
varying vec2 v_hs;
varying vec2 v_uv;
varying vec3 v_params;
varying vec4 v_color;
varying vec4 v_border;
void main() {
  vec2 pos = a_pos + u_offset[int(a_params.w + 0.5)];
  gl_Position = vec4(pos.x / u_res.x * 2.0 - 1.0, 1.0 - pos.y / u_res.y * 2.0, 0.0, 1.0);
  v_hs = a_size * 0.5;
  v_p = a_local - v_hs;
  v_uv = a_uv;
  v_params = a_params.xyz;
  v_color = vec4(a_color.rgb * a_color.a, a_color.a);
  v_border = vec4(a_border.rgb * a_border.a, a_border.a);
}`;
const HEAD = `precision mediump float;
#ifdef GL_FRAGMENT_PRECISION_HIGH
varying highp vec2 v_uv;
#else
varying vec2 v_uv;
#endif
uniform sampler2D u_t;
varying vec2 v_p;
varying vec2 v_hs;
varying vec3 v_params;
varying vec4 v_color;
varying vec4 v_border;
float edge() {
  float r = min(v_params.x, min(v_hs.x, v_hs.y));
  vec2 q = abs(v_p) - v_hs + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}
`;
const SHAPE = (c) => `void main(){vec4 c=${c};vec2 e=abs(v_p)-v_hs+max(v_params.x,v_params.y)+1.0;if(max(e.x,e.y)<0.0){gl_FragColor=c;}else{float d=edge();if(v_params.y>0.0)c=mix(c,v_border,clamp(d+v_params.y+0.5,0.0,1.0));gl_FragColor=c*clamp(0.5-d,0.0,1.0);}}`;
const FRAGMENTS = [
	"void main(){gl_FragColor=v_color;}",
	"void main(){gl_FragColor=v_color*texture2D(u_t,v_uv);}",
	"void main(){gl_FragColor=v_color*texture2D(u_t,v_uv).a;}",
	SHAPE("v_color"),
	SHAPE("v_color*texture2D(u_t,v_uv)"),
	"void main(){float b=max(v_params.z,0.5);gl_FragColor=v_color*(1.0-smoothstep(-b,b,edge()));}"
];
/** The WebGL resources and calls. */
var GLBackend = class {
	constructor(canvas, attributes, webgl2) {
		this.canvas = canvas;
		let gl = null;
		if (webgl2) gl = canvas.getContext("webgl2", attributes);
		this.webgl2 = !!gl;
		if (!gl) gl = canvas.getContext("webgl", attributes) || canvas.getContext("experimental-webgl", attributes);
		if (!gl) throw new Error("WebGL is not available.");
		this.gl = gl;
		this.programs = [];
		this.uniforms = [];
		this.seen = [];
		this.version = 1;
		this.offsets = /* @__PURE__ */ new Float32Array(128);
		this.current = -1;
		this.size = [0, 0];
		this.vbo = null;
		this.ibo = null;
		this.vboBytes = 0;
		this.iboBytes = 0;
		this.uintIndices = false;
		this.bound = null;
		this.drawCalls = 0;
		this.uploadBytes = 0;
		this.init();
	}
	/** Makes every GL resource: at start and after a context loss. */
	init() {
		const gl = this.gl;
		this.uintIndices = this.webgl2 || !!gl.getExtension("OES_element_index_uint");
		const shader = (type, src) => {
			const s = gl.createShader(type);
			gl.shaderSource(s, src);
			gl.compileShader(s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error("Shader: " + gl.getShaderInfoLog(s));
			return s;
		};
		const vertex = shader(gl.VERTEX_SHADER, VERTEX);
		const names = [
			"a_pos",
			"a_local",
			"a_size",
			"a_uv",
			"a_params",
			"a_color",
			"a_border"
		];
		this.programs = [];
		this.uniforms = [];
		this.seen = [];
		for (const f of FRAGMENTS) {
			const p = gl.createProgram();
			gl.attachShader(p, vertex);
			gl.attachShader(p, shader(gl.FRAGMENT_SHADER, HEAD + f));
			names.forEach((n, i) => gl.bindAttribLocation(p, i, n));
			gl.linkProgram(p);
			if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("Program: " + gl.getProgramInfoLog(p));
			gl.useProgram(p);
			gl.uniform1i(gl.getUniformLocation(p, "u_t"), 0);
			this.programs.push(p);
			this.uniforms.push([gl.getUniformLocation(p, "u_res"), gl.getUniformLocation(p, "u_offset")]);
			this.seen.push(0);
		}
		this.current = -1;
		this.version++;
		this.vbo = gl.createBuffer();
		this.ibo = gl.createBuffer();
		this.vboBytes = 0;
		this.iboBytes = 0;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
		[
			[
				2,
				gl.FLOAT,
				0,
				false
			],
			[
				2,
				gl.FLOAT,
				8,
				false
			],
			[
				2,
				gl.FLOAT,
				16,
				false
			],
			[
				2,
				gl.FLOAT,
				24,
				false
			],
			[
				4,
				gl.FLOAT,
				32,
				false
			],
			[
				4,
				gl.UNSIGNED_BYTE,
				48,
				true
			],
			[
				4,
				gl.UNSIGNED_BYTE,
				52,
				true
			]
		].forEach(([size, type, offset, norm], i) => {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, size, type, norm, 56, offset);
		});
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.disable(gl.DEPTH_TEST);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl.activeTexture(gl.TEXTURE0);
		this.bound = null;
	}
	/** A texture of `w` x `h`: RGBA, or one alpha byte per texel (text). Not filled. */
	createTexture(w, h, alpha) {
		const gl = this.gl;
		const t = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, t);
		this.bound = t;
		const format = alpha ? gl.ALPHA : gl.RGBA;
		gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, format, gl.UNSIGNED_BYTE, null);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return t;
	}
	deleteTexture(t) {
		this.gl.deleteTexture(t);
		if (this.bound === t) this.bound = null;
	}
	/** Copies an image, bitmap or canvas into a texture at `x`, `y`. */
	upload(t, x, y, source, alpha, bytes) {
		const gl = this.gl;
		gl.bindTexture(gl.TEXTURE_2D, t);
		this.bound = t;
		const format = alpha ? gl.ALPHA : gl.RGBA;
		gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, format, gl.UNSIGNED_BYTE, source);
		this.uploadBytes += bytes;
	}
	/** Uploads quads `from` to `to` (exclusive) of `data`, growing the buffer to `capacity` quads. */
	uploadVertices(data, capacity, ranges) {
		const gl = this.gl;
		const bytes = capacity * 56 * 4;
		gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
		if (bytes !== this.vboBytes) {
			gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
			this.vboBytes = bytes;
			this.uploadBytes += bytes;
			return;
		}
		for (let i = 0; i < ranges.length; i += 2) {
			const a = ranges[i] * 56;
			const b = ranges[i + 1] * 56;
			gl.bufferSubData(gl.ARRAY_BUFFER, a * 4, data.subarray(a, b));
			this.uploadBytes += (b - a) * 4;
		}
	}
	uploadIndices(indices, count) {
		const gl = this.gl;
		const view = indices.subarray(0, count);
		const bytes = indices.byteLength;
		if (bytes !== this.iboBytes) {
			gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.DYNAMIC_DRAW);
			this.iboBytes = bytes;
		} else gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, view);
		this.uploadBytes += view.byteLength;
	}
	/** Sets the layers' offsets (x, y pairs in canvas pixels, layer 0 first). */
	setOffsets(offsets) {
		const o = this.offsets;
		for (let i = 0; i < o.length; i++) if (o[i] !== offsets[i]) {
			o.set(offsets);
			this.version++;
			return;
		}
	}
	/** Clears and draws the batches (not those wholly off the screen); with `damage`, only inside it. */
	draw(batches, count, clear, uint, damage) {
		const gl = this.gl;
		const w = this.canvas.width;
		const h = this.canvas.height;
		gl.viewport(0, 0, w, h);
		if (w !== this.size[0] || h !== this.size[1]) {
			this.size = [w, h];
			this.version++;
		}
		if (damage) {
			gl.enable(gl.SCISSOR_TEST);
			gl.scissor(damage.x, h - damage.y - damage.h, damage.w, damage.h);
		} else gl.disable(gl.SCISSOR_TEST);
		gl.clearColor(clear[0], clear[1], clear[2], clear[3]);
		gl.clear(gl.COLOR_BUFFER_BIT);
		let scissorOn = !!damage;
		const type = uint ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
		const size = uint ? 4 : 2;
		for (let i = 0; i < count; i++) {
			const b = batches[i];
			const box = b.box;
			const ox = this.offsets[b.layer * 2];
			const oy = this.offsets[b.layer * 2 + 1];
			if (box[0] + ox >= w || box[2] + ox <= 0 || box[1] + oy >= h || box[3] + oy <= 0) continue;
			if (b.program !== this.current) {
				this.current = b.program;
				gl.useProgram(this.programs[b.program]);
			}
			if (this.seen[b.program] !== this.version) {
				this.seen[b.program] = this.version;
				const u = this.uniforms[b.program];
				gl.uniform2f(u[0], w, h);
				gl.uniform2fv(u[1], this.offsets);
			}
			if (b.texture && this.bound !== b.texture) {
				gl.bindTexture(gl.TEXTURE_2D, b.texture);
				this.bound = b.texture;
			}
			let s = b.scissor;
			if (damage) s = s ? intersect(s, damage) : damage;
			if (s) {
				if (s.w <= 0 || s.h <= 0) continue;
				if (!scissorOn) gl.enable(gl.SCISSOR_TEST);
				scissorOn = true;
				gl.scissor(s.x, h - s.y - s.h, s.w, s.h);
			} else if (scissorOn) {
				gl.disable(gl.SCISSOR_TEST);
				scissorOn = false;
			}
			gl.drawElements(gl.TRIANGLES, b.count, type, b.start * size);
			this.drawCalls++;
		}
	}
};
/** The overlap of two rects (zero size when they do not overlap). */
function intersect(a, b) {
	const x = Math.max(a.x, b.x);
	const y = Math.max(a.y, b.y);
	const r = Math.min(a.x + a.w, b.x + b.w);
	const bt = Math.min(a.y + a.h, b.y + b.h);
	return {
		x,
		y,
		w: Math.max(0, r - x),
		h: Math.max(0, bt - y)
	};
}

// .stack/packages/renderer/src/images.ts
function fromBitmap(r) {
	const b = r.bitmap;
	return {
		source: b,
		width: b.width,
		height: b.height,
		nw: r.nw,
		nh: r.nh,
		opaque: r.opaque,
		close: () => b.close()
	};
}
/**
* The width and height of a PNG, JPEG, GIF or WebP file from its bytes ([0, 0] for another
* format). It is passed to the worker as an argument, so it uses nothing from outside.
*/
function imageSize(b) {
	const be = (o) => b[o] << 8 | b[o + 1];
	const le = (o) => b[o] | b[o + 1] << 8 | b[o + 2] << 16;
	if (b[0] === 137 && b[1] === 80) return [be(18), be(22)];
	if (b[0] === 71 && b[1] === 73) return [le(6) & 65535, le(8) & 65535];
	if (b[0] === 255 && b[1] === 216) for (let o = 2; o + 9 < b.length;) {
		const m = b[o + 1];
		if (b[o] !== 255) break;
		if (m === 255) o++;
		else if (m >= 192 && m <= 207 && m !== 196 && m !== 200 && m !== 204) return [be(o + 7), be(o + 5)];
		else o += 2 + be(o + 2);
	}
	if (b[0] === 82 && b[8] === 87) {
		const c = b[15];
		if (c === 32) return [le(26) & 16383, le(28) & 16383];
		if (c === 76) {
			const v = le(21) | b[24] << 24;
			return [(v & 16383) + 1, (v >> 14 & 16383) + 1];
		}
		if (c === 88) return [le(24) + 1, le(27) + 1];
	}
	return [0, 0];
}
/**
* Whether an image file has no transparent pixels, from its first bytes: a JPEG, or a PNG of a
* color type without alpha and no tRNS chunk before its pixels. Anything else counts as
* transparent. It is passed to the worker as an argument, so it uses nothing from outside.
*/
function opaqueFile$1(b) {
	if (b[0] === 255 && b[1] === 216) return true;
	if (b[0] !== 137 || b[1] !== 80 || b[25] === 4 || b[25] === 6) return false;
	for (let o = 8; o + 8 <= b.length;) {
		const type = String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]);
		if (type === "tRNS") return false;
		if (type === "IDAT") return true;
		o += 12 + (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]);
	}
	return false;
}
/**
* Decodes the bytes of an image file at `w` x `h` (0: its own size; `fit` as in
* {@link ImageDecoder.decode}, for the formats {@link imageSize} reads) with `createImageBitmap`. Where the resize options are refused or
* ignored (Chromium 69 on Tizen 5.5 takes them and ignores them: the size of the bitmap is
* checked, not only whether the call worked), it is scaled on an `OffscreenCanvas` when there is
* one. Runs in the worker as its text, and on the main thread: it uses nothing from outside, and
* gets the file checks as arguments.
*/
function decodeFile(buffer, w, h, fit, opaqueFile, imageSize) {
	const bytes = new Uint8Array(buffer);
	const opaque = opaqueFile(bytes.subarray(0, 4096));
	let [nw, nh] = imageSize(bytes);
	const src = new Blob([buffer]);
	const base = {
		premultiplyAlpha: "premultiply",
		colorSpaceConversion: "none"
	};
	return Promise.resolve().then(() => {
		if (!(w > 0 && h > 0)) return createImageBitmap(src, base);
		let crop = null;
		if (!nw) fit = 0;
		if (fit === 1) {
			const k = Math.min(w / nw, h / nh);
			w = Math.max(1, Math.round(nw * k));
			h = Math.max(1, Math.round(nh * k));
		} else if (fit === 2) {
			const k = Math.max(w / nw, h / nh);
			const cw = Math.round(w / k);
			const ch = Math.round(h / k);
			crop = [
				nw - cw >> 1,
				nh - ch >> 1,
				cw,
				ch
			];
		}
		const make = (o) => crop ? createImageBitmap(src, crop[0], crop[1], crop[2], crop[3], o) : createImageBitmap(src, o);
		const sized = (full) => {
			const Offscreen = self.OffscreenCanvas;
			if (!Offscreen || full.width === w && full.height === h) return full;
			const canvas = new Offscreen(w, h);
			const ctx = canvas.getContext("2d");
			if (!ctx) return full;
			ctx.drawImage(full, 0, 0, w, h);
			full.close();
			return canvas.transferToImageBitmap();
		};
		return make({
			premultiplyAlpha: "premultiply",
			colorSpaceConversion: "none",
			resizeWidth: w,
			resizeHeight: h,
			resizeQuality: "medium"
		}).then(sized, () => make(base).then(sized));
	}).then((bitmap) => {
		if (!nw) {
			nw = bitmap.width;
			nh = bitmap.height;
		}
		return {
			bitmap,
			opaque,
			nw,
			nh
		};
	});
}
/**
* The worker's code. It runs in the worker (as the text of this function), so it uses nothing
* from outside it. For each `{ id, url, w, h, fit }` it fetches the image, decodes it with
* `decode` and sends the bitmap back (transferred, so no copy) with whether the file is opaque and
* its own size. `{ id, error }` on failure; `{ ready, ok }` first, which says whether the worker
* can decode at all.
*/
function workerMain(decode, opaqueFile, imageSize) {
	const scope = self;
	const ok = typeof createImageBitmap === "function" && typeof XMLHttpRequest === "function";
	const load = (url) => new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open("GET", url);
		xhr.responseType = "arraybuffer";
		xhr.onload = () => (xhr.status === 0 || xhr.status >= 200 && xhr.status < 300) && xhr.response ? resolve(xhr.response) : reject(/* @__PURE__ */ new Error("HTTP " + xhr.status));
		xhr.onerror = () => reject(/* @__PURE__ */ new Error("network error"));
		xhr.send();
	});
	scope.postMessage({
		ready: true,
		ok
	});
	scope.onmessage = (e) => {
		const d = e.data;
		load(d.url).then((buffer) => decode(buffer, d.w, d.h, d.fit, opaqueFile, imageSize)).then((r) => scope.postMessage({
			id: d.id,
			bitmap: r.bitmap,
			opaque: r.opaque,
			nw: r.nw,
			nh: r.nh
		}, [r.bitmap]), (err) => scope.postMessage({
			id: d.id,
			error: String(err && err.message || err)
		}));
	};
}
/** The file at `url` (XMLHttpRequest: it also reads the file: URLs of a packaged TV app). */
function loadFile(url) {
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open("GET", url);
		xhr.responseType = "arraybuffer";
		xhr.onload = () => (xhr.status === 0 || xhr.status >= 200 && xhr.status < 300) && xhr.response ? resolve(xhr.response) : reject(/* @__PURE__ */ new Error(`Image ${url}: HTTP ${xhr.status}`));
		xhr.onerror = () => reject(/* @__PURE__ */ new Error(`Image ${url} did not load.`));
		xhr.send();
	});
}
/**
* Decodes on the main thread's event loop: the file and `createImageBitmap`, else an `<img>` at its
* own size (the renderer then fits it with texture coordinates).
*/
function decodeHere(url, w, h, fit) {
	if (typeof createImageBitmap === "function") return loadFile(url).then((buffer) => decodeFile(buffer, w, h, fit, opaqueFile$1, imageSize)).then(fromBitmap);
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.crossOrigin = "anonymous";
		img.onload = () => {
			const nw = img.naturalWidth;
			const nh = img.naturalHeight;
			const done = () => resolve({
				source: img,
				width: nw,
				height: nh,
				nw,
				nh,
				opaque: false,
				close: () => {}
			});
			if (typeof img.decode === "function") img.decode().then(done, done);
			else done();
		};
		img.onerror = () => reject(/* @__PURE__ */ new Error(`Image ${url} did not load.`));
		img.src = url;
	});
}
/**
* Makes the renderer's image decoder. With `worker` (and where the engine allows a worker made
* from a `blob:` URL that has `XMLHttpRequest` and `createImageBitmap`), the load, the decode and the
* resize run in a Web Worker: the main thread only receives the bitmap. Otherwise, or when the
* worker cannot start (a Content-Security-Policy without `worker-src blob:`), on the main thread.
*/
function createImageDecoder(worker) {
	let w = null;
	let ok = null;
	let ids = 0;
	const waiting = /* @__PURE__ */ new Map();
	const queue = [];
	const fallBack = () => {
		ok = false;
		if (w) w.terminate();
		w = null;
		waiting.forEach((p, id) => {
			waiting.delete(id);
			decodeHere(p.url, p.w, p.h, p.fit).then(p.resolve, p.reject);
		});
		queue.length = 0;
	};
	const send = (id) => {
		const p = waiting.get(id);
		if (p && w) w.postMessage({
			id,
			url: p.url,
			w: p.w,
			h: p.h,
			fit: p.fit
		});
	};
	if (worker && typeof Worker === "function" && typeof Blob === "function" && typeof URL !== "undefined") try {
		const src = URL.createObjectURL(new Blob(["(" + workerMain + ")(" + decodeFile + "," + opaqueFile$1 + "," + imageSize + ")"], { type: "text/javascript" }));
		w = new Worker(src);
		URL.revokeObjectURL(src);
		w.onmessage = (e) => {
			const d = e.data;
			if (d.ready) {
				if (!d.ok) return fallBack();
				ok = true;
				for (const id of queue) send(id);
				queue.length = 0;
				return;
			}
			const p = waiting.get(d.id);
			if (!p) {
				if (d.bitmap) d.bitmap.close();
				return;
			}
			waiting.delete(d.id);
			if (d.bitmap) p.resolve(fromBitmap(d));
			else p.reject(/* @__PURE__ */ new Error(`Image ${p.url}: ${d.error}`));
		};
		w.onerror = (e) => {
			e.preventDefault();
			fallBack();
		};
	} catch {
		w = null;
		ok = false;
	}
	else ok = false;
	return {
		get worker() {
			return ok !== false && w !== null;
		},
		decode(url, width, height, fit = 0) {
			if (ok === false || !w) return decodeHere(url, width, height, fit);
			const abs = new URL(url, location.href).href;
			return new Promise((resolve, reject) => {
				const id = ++ids;
				waiting.set(id, {
					url: abs,
					w: width,
					h: height,
					fit,
					resolve,
					reject
				});
				if (ok) send(id);
				else queue.push(id);
			});
		},
		destroy() {
			if (w) w.terminate();
			w = null;
			ok = false;
			waiting.clear();
		}
	};
}

// .stack/packages/renderer/src/node.ts
/** The node changed place or scale: its world transform and everything under it. */
const DIRTY_TRANSFORM = 1;
/** Its alpha changed: its quads and everything under it. */
const DIRTY_ALPHA = 2;
/** Color, radius, border, shadow or image: its own quads. */
const DIRTY_VISUAL = 4;
/** Its text or text style: the lines are laid out again. */
const DIRTY_TEXT = 8;
/** Its width or height. */
const DIRTY_SIZE = 16;
/** Its children must be laid out again (a row or column). */
const DIRTY_LAYOUT = 32;
/** Something under it is dirty: the update walks into it. */
const DIRTY_CHILD = 64;
let nextId = 1;
/**
* A node of the scene: a box with a fill, border, shadow, image or text, and children. Setting a
* property only records a dirty flag and asks the owner for a frame; the work is done once per
* frame for the dirty nodes.
*/
var Node = class {
	constructor(props) {
		const self = this;
		self.id = nextId++;
		self.children = [];
		this.owner = void 0;
		this.parent = null;
		this.flags = 5;
		this.tag = void 0;
		this._x = 0;
		this._y = 0;
		this._lx = 0;
		this._ly = 0;
		this._w = 0;
		this._h = 0;
		this._scale = 1;
		this._pivotX = .5;
		this._pivotY = .5;
		this._alpha = 1;
		this._clip = false;
		this._layer = false;
		this.layerIndex = 0;
		this.ox = 0;
		this.oy = 0;
		this._hidden = false;
		this._color = 0;
		this._colorEnd = 0;
		this._gradient = 0;
		this._radius = 0;
		this._borderWidth = 0;
		this._borderColor = 0;
		this._shadow = null;
		this._shadowColor = 0;
		this._src = null;
		this._fit = "fill";
		this._text = null;
		this._fontSize = 24;
		this._fontFamily = "sans-serif";
		this._fontWeight = "normal";
		this._lineHeight = 0;
		this._maxLines = 0;
		this._textAlign = "left";
		this._userW = false;
		this._userH = false;
		this._layout = 0;
		this._gap = 0;
		this._padding = [
			0,
			0,
			0,
			0
		];
		this._justify = "start";
		this._align = "start";
		this._grow = 0;
		this._absolute = false;
		this._itemSize = 0;
		this.wx = 0;
		this.wy = 0;
		this.ws = 1;
		this.wa = 1;
		this.textLayout = void 0;
		this.draw = void 0;
		if (props) this.set(props);
	}
	/** Sets many properties at once. */
	set(props) {
		const any = this;
		for (const key in props) any[key] = props[key];
		return this;
	}
	/** Marks the node dirty and asks for a frame. */
	mark(flag) {
		this.flags |= flag;
		for (let p = this.parent; p && !(p.flags & 64); p = p.parent) p.flags |= 64;
		if (flag & 16) {
			const p = this.parent;
			if (p && p._layout && !this._absolute) p.markLayout();
		}
		if (this.owner) this.owner.requestFrame();
	}
	/** The children must be laid out again; a container sized by its children tells its own parent. */
	markLayout() {
		if (this._layout) this.mark(32);
	}
	/** Adds a child at the end, or before `before`. A node in another parent is moved. */
	insert(child, before) {
		if (child.parent) child.parent.remove(child);
		const i = before ? this.children.indexOf(before) : -1;
		if (i < 0) this.children.push(child);
		else this.children.splice(i, 0, child);
		child.parent = this;
		child._lx = child._ly = 0;
		child.flags |= 7;
		child.mark(1);
		this.markLayout();
		if (this.owner) {
			attachTree(child, this.owner);
			this.owner.requestFrame();
		}
		return child;
	}
	/** Removes a child. */
	remove(child) {
		const i = this.children.indexOf(child);
		if (i < 0) return;
		this.children.splice(i, 1);
		child.parent = null;
		this.markLayout();
		if (this.owner) {
			detachTree(child, this.owner);
			this.owner.invalidateDisplay();
			this.owner.requestFrame();
		}
	}
	/** Removes all children. */
	clear() {
		while (this.children.length) this.remove(this.children[this.children.length - 1]);
	}
	get x() {
		return this._x;
	}
	set x(v) {
		if (v !== this._x) {
			this._x = v;
			this.mark(1);
		}
	}
	get y() {
		return this._y;
	}
	set y(v) {
		if (v !== this._y) {
			this._y = v;
			this.mark(1);
		}
	}
	get w() {
		return this._w;
	}
	set w(v) {
		this._userW = true;
		this.setSize(v, this._h);
	}
	get h() {
		return this._h;
	}
	set h(v) {
		this._userH = true;
		this.setSize(this._w, v);
	}
	/** Alias of `w`. */
	get width() {
		return this._w;
	}
	set width(v) {
		this.w = v;
	}
	/** Alias of `h`. */
	get height() {
		return this._h;
	}
	set height(v) {
		this.h = v;
	}
	/** Sets the size without marking it as the user's (layout and text use it). */
	setSize(w, h) {
		if (w === this._w && h === this._h) return;
		this._w = w;
		this._h = h;
		this.mark(20 | (this._scale !== 1 ? 1 : 0));
		if (this._layout) this.mark(32);
		if (this._text !== null && this._userW) this.mark(8);
	}
	/** Sets where a row or column puts the node (its own `x` and `y` are added). */
	place(x, y) {
		if (x !== this._lx || y !== this._ly) {
			this._lx = x;
			this._ly = y;
			this.mark(1);
		}
	}
	get scale() {
		return this._scale;
	}
	set scale(v) {
		if (v !== this._scale) {
			this._scale = v;
			this.mark(1);
		}
	}
	get pivotX() {
		return this._pivotX;
	}
	set pivotX(v) {
		this._pivotX = v;
		this.mark(1);
	}
	get pivotY() {
		return this._pivotY;
	}
	set pivotY(v) {
		this._pivotY = v;
		this.mark(1);
	}
	get alpha() {
		return this._alpha;
	}
	set alpha(v) {
		if (v !== this._alpha) {
			if ((v <= 0 || this._alpha <= 0) && this.owner) this.owner.invalidateDisplay();
			this._alpha = v;
			this.mark(2);
		}
	}
	get clip() {
		return this._clip;
	}
	set clip(v) {
		if (v !== this._clip) {
			this._clip = v;
			if (this.owner) this.owner.invalidateDisplay();
			this.mark(1);
		}
	}
	get layer() {
		return this._layer;
	}
	set layer(v) {
		if (v !== this._layer) {
			this._layer = v;
			if (this.owner) this.owner.invalidateDisplay();
			this.mark(1);
		}
	}
	get hidden() {
		return this._hidden;
	}
	set hidden(v) {
		if (v !== this._hidden) {
			this._hidden = v;
			if (this.owner) this.owner.invalidateDisplay();
			this.mark(1);
		}
	}
	get color() {
		return this._color;
	}
	set color(v) {
		const c = toRgba(v);
		if (c !== this._color) {
			this._color = c;
			this.mark(4);
		}
	}
	get colorEnd() {
		return this._colorEnd;
	}
	set colorEnd(v) {
		this._colorEnd = toRgba(v);
		if (!this._gradient) this._gradient = 1;
		if (this.owner) this.owner.invalidateDisplay();
		this.mark(4);
	}
	get gradient() {
		return this._gradient === 2 ? "horizontal" : "vertical";
	}
	set gradient(v) {
		this._gradient = v === "horizontal" ? 2 : 1;
		this.mark(4);
	}
	get radius() {
		return this._radius;
	}
	set radius(v) {
		if (v !== this._radius) {
			this._radius = v;
			this.mark(4);
		}
	}
	get border() {
		return this._borderWidth ? {
			width: this._borderWidth,
			color: this._borderColor
		} : null;
	}
	set border(v) {
		const w = v ? v.width : 0;
		const c = v ? toRgba(v.color) : 0;
		if (w === this._borderWidth && c === this._borderColor) return;
		this._borderWidth = w;
		this._borderColor = c;
		this.mark(4);
	}
	get shadow() {
		return this._shadow;
	}
	set shadow(v) {
		this._shadow = v;
		this._shadowColor = v ? toRgba(v.color) : 0;
		this.mark(4);
	}
	get src() {
		return this._src;
	}
	set src(v) {
		if (v === void 0) v = null;
		if (v !== this._src) {
			this._src = v;
			if (this.owner) this.owner.invalidateDisplay();
			this.mark(4);
		}
	}
	get fit() {
		return this._fit;
	}
	set fit(v) {
		this._fit = v;
		this.mark(4);
	}
	get text() {
		return this._text;
	}
	set text(v) {
		if (v === void 0) v = null;
		if (v !== this._text) {
			this._text = v;
			this.textChanged();
		}
	}
	get fontSize() {
		return this._fontSize;
	}
	set fontSize(v) {
		if (v !== this._fontSize) {
			this._fontSize = v;
			this.textChanged();
		}
	}
	get fontFamily() {
		return this._fontFamily;
	}
	set fontFamily(v) {
		if (v !== this._fontFamily) {
			this._fontFamily = v;
			this.textChanged();
		}
	}
	get fontWeight() {
		return this._fontWeight;
	}
	set fontWeight(v) {
		const s = String(v);
		if (s !== this._fontWeight) {
			this._fontWeight = s;
			this.textChanged();
		}
	}
	get lineHeight() {
		return this._lineHeight;
	}
	set lineHeight(v) {
		if (v !== this._lineHeight) {
			this._lineHeight = v;
			this.textChanged();
		}
	}
	get maxLines() {
		return this._maxLines;
	}
	set maxLines(v) {
		if (v !== this._maxLines) {
			this._maxLines = v;
			this.textChanged();
		}
	}
	get textAlign() {
		return this._textAlign;
	}
	set textAlign(v) {
		if (v !== this._textAlign) {
			this._textAlign = v;
			this.textChanged();
		}
	}
	/** Lays the text out now (sync), so its size is known before the parent's layout runs. */
	textChanged() {
		if (this.owner) this.owner.invalidateDisplay();
		this.mark(8);
		this.measure();
	}
	/** Measures the text and takes its size, unless `w`/`h` were set. */
	measure() {
		if (this._text === null || !this.owner) return;
		const t = this.owner.measureText(this);
		this.textLayout = t;
		if (!t) return;
		const w = this._userW ? this._w : t.width;
		const h = this._userH ? this._h : t.height;
		this.setSize(w, h);
	}
	get layout() {
		return this._layout === 1 ? "row" : this._layout === 2 ? "column" : null;
	}
	set layout(v) {
		this._layout = v === "row" ? 1 : v === "column" ? 2 : 0;
		if (!this._layout) for (const c of this.children) c.place(0, 0);
		this.mark(32);
	}
	get gap() {
		return this._gap;
	}
	set gap(v) {
		this._gap = v;
		this.markLayout();
	}
	get padding() {
		return this._padding;
	}
	set padding(v) {
		this._padding = typeof v === "number" ? [
			v,
			v,
			v,
			v
		] : v;
		this.markLayout();
	}
	get justify() {
		return this._justify;
	}
	set justify(v) {
		this._justify = v;
		this.markLayout();
	}
	get align() {
		return this._align;
	}
	set align(v) {
		this._align = v;
		this.markLayout();
	}
	get grow() {
		return this._grow;
	}
	set grow(v) {
		this._grow = v;
		if (this.parent) this.parent.markLayout();
	}
	get absolute() {
		return this._absolute;
	}
	set absolute(v) {
		this._absolute = v;
		if (v) this.place(0, 0);
		if (this.parent) this.parent.markLayout();
	}
	get itemSize() {
		return this._itemSize;
	}
	set itemSize(v) {
		this._itemSize = v;
		this.markLayout();
	}
	/** The node's box on the screen (stage pixels), from the last frame's world transform. */
	screenRect() {
		let ox = 0;
		let oy = 0;
		for (let p = this.parent; p; p = p.parent) if (p.layerIndex > 0) {
			ox = p.ox;
			oy = p.oy;
			break;
		}
		return {
			x: this.wx + ox,
			y: this.wy + oy,
			w: this._w * this.ws,
			h: this._h * this.ws
		};
	}
};
function attachTree(node, owner) {
	node.owner = owner;
	owner.attach(node);
	if (node._text !== null) node.measure();
	for (const c of node.children) attachTree(c, owner);
}
function detachTree(node, owner) {
	owner.detach(node);
	node.owner = void 0;
	node.flags |= 4;
	if (node.children.length) node.flags |= 64;
	for (const c of node.children) detachTree(c, owner);
}
/** Puts a node into an owner's tree as its root. */
function attachRoot(node, owner) {
	attachTree(node, owner);
	owner.invalidateDisplay();
	node.mark(1);
}

// .stack/packages/renderer/src/layout.ts
/**
* Lays out the children of a row or column: `gap`, `padding`, `justify`, `align` and the
* children's `grow`. Where the line puts a child is its `_lx`/`_ly` (`place`); the child's own
* `x`/`y` are added to it, so an offset moves only that child. A size the user did not set (`w` for a row, `h` for a column, and the cross
* size) is taken from the children. With `itemSize`, child `i` is placed at
* `padding + i * (itemSize + gap)` without measuring the others (the fast path for long rails).
*/
function layoutChildren(n) {
	const row = n._layout === 1;
	const pad = n._padding;
	const mainPad0 = row ? pad[3] : pad[0];
	const mainPad1 = row ? pad[1] : pad[2];
	const crossPad0 = row ? pad[0] : pad[3];
	const crossPad1 = row ? pad[2] : pad[1];
	const autoMain = !(row ? n._userW : n._userH);
	const autoCross = !(row ? n._userH : n._userW);
	const gap = n._gap;
	const kids = [];
	for (const c of n.children) if (!c._absolute && !c._hidden) kids.push(c);
	const mainOf = (c) => row ? c._w : c._h;
	const crossOf = (c) => row ? c._h : c._w;
	let crossMax = 0;
	for (const c of kids) crossMax = Math.max(crossMax, crossOf(c));
	const cross = autoCross ? crossMax + crossPad0 + crossPad1 : row ? n._h : n._w;
	const inner = cross - crossPad0 - crossPad1;
	const place = (c, main) => {
		let at = crossPad0;
		const size = crossOf(c);
		if (n._align === "center") at += (inner - size) / 2;
		else if (n._align === "end") at += inner - size;
		else if (n._align === "stretch" && size !== inner) {
			if (row) c.setSize(c._w, inner);
			else c.setSize(inner, c._h);
		}
		if (row) c.place(main, at);
		else c.place(at, main);
	};
	let main;
	if (n._itemSize > 0) {
		const step = n._itemSize + gap;
		for (let i = 0; i < kids.length; i++) place(kids[i], mainPad0 + i * step);
		main = kids.length ? mainPad0 + kids.length * step - gap + mainPad1 : mainPad0 + mainPad1;
	} else {
		let total = 0;
		let grow = 0;
		for (const c of kids) {
			total += mainOf(c);
			grow += c._grow;
		}
		total += gap * Math.max(0, kids.length - 1);
		main = autoMain ? total + mainPad0 + mainPad1 : row ? n._w : n._h;
		let free = main - mainPad0 - mainPad1 - total;
		if (free > 0 && grow > 0) {
			for (const c of kids) {
				if (!c._grow) continue;
				const add = free * c._grow / grow;
				if (row) c.setSize(c._w + add, c._h);
				else c.setSize(c._w, c._h + add);
			}
			free = 0;
		}
		let at = mainPad0;
		let between = gap;
		const k = kids.length;
		const j = n._justify;
		if (free > 0 && k > 0) {
			if (j === "center") at += free / 2;
			else if (j === "end") at += free;
			else if (j === "space-between" && k > 1) between += free / (k - 1);
			else if (j === "space-around") {
				between += free / k;
				at += free / k / 2;
			} else if (j === "space-evenly") {
				between += free / (k + 1);
				at += free / (k + 1);
			}
		}
		for (const c of kids) {
			place(c, at);
			at += mainOf(c) + between;
		}
	}
	if (autoMain || autoCross) {
		const w = row ? autoMain ? main : n._w : autoCross ? cross : n._w;
		const h = row ? autoCross ? cross : n._h : autoMain ? main : n._h;
		n.setSize(w, h);
	}
	n.flags &= ~32;
}
/**
* Lays out every row and column marked dirty under `root`, deepest first (a container sized by
* its children needs their sizes), and again while a pass makes new ones dirty (a parent that
* stretched a child). Only dirty containers are visited: the walk follows `DIRTY_CHILD`.
* Returns how many containers were laid out.
*/
function runLayout(root, maxPasses = 4) {
	let count = 0;
	for (let pass = 0; pass < maxPasses; pass++) {
		const dirty = [];
		collect(root, 0, dirty);
		if (!dirty.length) break;
		dirty.sort((a, b) => b[0] - a[0]);
		for (const [, n] of dirty) {
			if (!(n.flags & 32)) continue;
			n.flags &= ~32;
			layoutChildren(n);
			count++;
		}
	}
	return count;
}
function collect(n, depth, out) {
	if (n.flags & 32) {
		if (n._layout) out.push([depth, n]);
		else n.flags &= ~32;
	}
	if (!(n.flags & 64)) return;
	for (const c of n.children) collect(c, depth + 1, out);
}

// .stack/packages/renderer/src/text.ts
const capFallback = (_font, fontSize) => fontSize * .7;
/** The CSS font string of a style. */
function cssFont(style) {
	return `${style.fontWeight} ${style.fontSize}px ${style.fontFamily}`;
}
const ELLIPSIS = "…";
/**
* Splits text into lines: on new lines, and at spaces to fit `maxWidth`; at most `maxLines`, the
* last cut one ending with an ellipsis. Sync: the measure function is Canvas2D's `measureText`
* (cached) in the browser. Each line's baseline puts the font's cap height (`capHeight`, else
* 0.7 of the size) in the middle of the line.
*/
function layoutText(text, style, measure, capHeight = capFallback) {
	const font = cssFont(style);
	const lineHeight = style.lineHeight || Math.round(style.fontSize * 1.2);
	const max = style.maxWidth > 0 ? style.maxWidth : 1e400;
	const maxLines = style.maxLines > 0 ? style.maxLines : 1e400;
	const out = [];
	let cut = false;
	const paragraphs = text.split("\n");
	outer: for (let p = 0; p < paragraphs.length; p++) {
		const words = paragraphs[p].split(" ");
		let line = "";
		for (let i = 0; i < words.length; i++) {
			const word = words[i];
			const next = line ? line + " " + word : word;
			if (line && measure(next, font) > max) {
				out.push(line);
				if (out.length >= maxLines) {
					cut = true;
					break outer;
				}
				line = word;
			} else line = next;
		}
		out.push(line);
		if (out.length >= maxLines && p < paragraphs.length - 1) {
			cut = true;
			break;
		}
	}
	if (cut || out.length && measure(out[out.length - 1], font) > max) {
		let last = out[out.length - 1];
		while (last && measure(last + ELLIPSIS, font) > max) last = last.slice(0, -1);
		out[out.length - 1] = last.replace(/\s+$/, "") + ELLIPSIS;
	}
	let width = 0;
	const widths = out.map((l) => {
		const w = measure(l, font);
		width = Math.max(width, w);
		return w;
	});
	const box = style.maxWidth > 0 ? style.maxWidth : width;
	const lines = out.map((l, i) => ({
		text: l,
		width: widths[i],
		x: style.align === "center" ? (box - widths[i]) / 2 : style.align === "right" ? box - widths[i] : 0,
		y: i * lineHeight
	}));
	const cap = capHeight(font, style.fontSize);
	return {
		lines,
		width: Math.ceil(width),
		height: lines.length * lineHeight,
		lineHeight,
		baseline: (lineHeight + cap) / 2,
		capHeight: cap,
		font
	};
}
/**
* Canvas2D text: a cached `measureText`, and lines drawn white on a canvas whose alpha becomes an
* alpha atlas entry.
*/
var CanvasText = class {
	constructor() {
		this.canvas = void 0;
		this.ctx = void 0;
		this.widths = /* @__PURE__ */ new Map();
		this.measure = (text, font) => {
			const key = font + "" + text;
			let w = this.widths.get(key);
			if (w === void 0) {
				const ctx = this.context();
				if (!ctx) return text.length * 10;
				if (ctx.font !== font) ctx.font = font;
				w = ctx.measureText(text).width;
				if (this.widths.size > 2e4) this.widths.clear();
				this.widths.set(key, w);
			}
			return w;
		};
		this.capHeight = (font, fontSize) => {
			const key = font + "";
			let c = this.widths.get(key);
			if (c === void 0) {
				const ctx = this.context();
				if (!ctx) return capFallback(font, fontSize);
				if (ctx.font !== font) ctx.font = font;
				c = ctx.measureText("H").actualBoundingBoxAscent || capFallback(font, fontSize);
				this.widths.set(key, c);
			}
			return c;
		};
	}
	context() {
		if (!this.ctx && typeof document !== "undefined") {
			this.canvas = document.createElement("canvas");
			this.canvas.width = 2;
			this.canvas.height = 2;
			this.ctx = this.canvas.getContext("2d") || void 0;
		}
		return this.ctx;
	}
	/**
	* Draws one line at `ratio` (canvas pixels per stage pixel) on a canvas of exactly its size, its
	* alphabetic baseline `baseline` stage pixels from the top (the layout's, which centers the caps).
	*/
	raster(text, font, fontSize, lineHeight, baseline, ratio) {
		const ctx = this.context();
		const canvas = this.canvas;
		const w = Math.max(1, Math.ceil(this.measure(text, font) * ratio) + 2);
		const h = Math.max(1, Math.ceil(lineHeight * ratio));
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		} else ctx.clearRect(0, 0, w, h);
		ctx.font = `${font.replace(/\s\d+(\.\d+)?px\s/, ` ${fontSize * ratio}px `)}`;
		ctx.fillStyle = "#fff";
		ctx.fillText(text, 1, baseline * ratio);
		return {
			canvas,
			w,
			h
		};
	}
};

// .stack/packages/renderer/src/renderer.ts
/** Milliseconds without animation before a preload is uploaded. */
const PRELOAD_QUIET = 200;
const REST_MS = 50;
function cover(box, x0, y0, x1, y1) {
	if (x0 < box[0]) box[0] = x0;
	if (y0 < box[1]) box[1] = y0;
	if (x1 > box[2]) box[2] = x1;
	if (y1 > box[3]) box[3] = y1;
}
const now = () => typeof performance !== "undefined" ? performance.now() : Date.now();
const raf = typeof requestAnimationFrame === "function" ? (cb) => requestAnimationFrame(cb) : (cb) => setTimeout(() => cb(now()), 16);
/**
* Creates a renderer on a canvas. Nothing is drawn until something changes; then one frame does
* the layout of the dirty rows and columns, rewrites the quads of the dirty nodes (only their
* ranges of the vertex buffer are uploaded), rebuilds the draw order only when the tree or a
* node's kinds of quads changed, and draws with as few draw calls as textures and clips allow.
*/
function createRenderer(options = {}) {
	const width = options.width || 1920;
	const height = options.height || 1080;
	const ratio = options.ratio || 1;
	const canvas = options.canvas || document.createElement("canvas");
	canvas.width = Math.round(width * ratio);
	canvas.height = Math.round(height * ratio);
	if (!options.canvas) (options.target || document.body).appendChild(canvas);
	const damageOn = !!options.damage;
	const attributes = {
		alpha: false,
		antialias: false,
		depth: false,
		stencil: false,
		premultipliedAlpha: true,
		preserveDrawingBuffer: damageOn,
		powerPreference: "high-performance"
	};
	if (options.contextAttributes) for (const k in options.contextAttributes) attributes[k] = options.contextAttributes[k];
	const gl = new GLBackend(canvas, attributes, !!options.webgl2);
	const maxTexture = gl.gl.getParameter(gl.gl.MAX_TEXTURE_SIZE);
	const pageSize = Math.min(options.atlasSize || 2048, maxTexture);
	const uploadBudget = options.uploadBudget === void 0 ? 4 : options.uploadBudget;
	const resizeImages = options.resizeImages !== false;
	const decoder = options.imageDecoder || createImageDecoder(options.imageWorker !== false);
	const preload = (options.preloadMargin === void 0 ? 540 : options.preloadMargin) * ratio;
	const clearRgba = toRgba(options.clearColor === void 0 ? 255 : options.clearColor);
	const clear = [
		(clearRgba >>> 24) / 255,
		(clearRgba >>> 16 & 255) / 255,
		(clearRgba >>> 8 & 255) / 255,
		(clearRgba & 255) / 255
	];
	const backend = (alpha) => ({
		create: (w, h) => gl.createTexture(w, h, alpha),
		delete: (t) => gl.deleteTexture(t)
	});
	const images = new TextureCache(backend(false), {
		pageSize,
		budget: options.imageBudget === void 0 ? 0x8000000 : options.imageBudget
	});
	const texts = new TextureCache(backend(true), {
		pageSize,
		pageHeight: pageSize / 4,
		bytesPerPixel: 1,
		budget: options.textBudget === void 0 ? 16777216 : options.textBudget
	});
	const canvasText = new CanvasText();
	let cap = 1024;
	let data = new Float32Array(cap * 56);
	let u32 = new Uint32Array(data.buffer);
	let slotPage = [];
	const slotProgram = [];
	const slotLayer = [];
	let slotEntry = [];
	let bounds = new Float32Array(cap * 4);
	let orderBounds = new Float32Array(cap * 4);
	let ordered = new Uint8Array(cap);
	let orderIndex = new Int32Array(cap);
	let slotBatch = new Int32Array(cap);
	let shown = true;
	let shownHash = 0;
	const drawnOffsets = new Float32Array(64 * 2);
	let used = 0;
	const freeSlots = [];
	let dirtySlots = [];
	let indices = new Uint16Array(cap * 6);
	let indexCount = 0;
	let batches = [];
	let batchCount = 0;
	let displayDirty = true;
	const offsets = new Float32Array(64 * 2);
	const layerNodes = [];
	for (let i = 0; i < 64; i++) layerNodes.push(null);
	let layersMoved = false;
	let clipInLayer = false;
	let quadLayer = 0;
	const needy = /* @__PURE__ */ new Set();
	function assignLayer(node) {
		for (let i = 1; i < 64; i++) if (!layerNodes[i]) {
			layerNodes[i] = node;
			node.layerIndex = i;
			return;
		}
	}
	function releaseLayer(node) {
		if (node.layerIndex > 0) {
			layerNodes[node.layerIndex] = null;
			offsets[node.layerIndex * 2] = 0;
			offsets[node.layerIndex * 2 + 1] = 0;
		}
		node.layerIndex = 0;
	}
	function layerOrigin(node, stamp) {
		const st = node.draw;
		const outer = st ? st.layer : null;
		let ox = 0;
		let oy = 0;
		if (outer && outer.layerIndex > 0) {
			if (layerStamp[outer.layerIndex] !== stamp) layerOrigin(outer, stamp);
			ox = outer.ox;
			oy = outer.oy;
		}
		const still = node.ox === ox + node.wx && node.oy === oy + node.wy;
		node.ox = ox + node.wx;
		node.oy = oy + node.wy;
		const i = node.layerIndex;
		layerStamp[i] = stamp;
		const x = node.ox * ratio;
		const y = node.oy * ratio;
		offsets[i * 2] = still ? Math.round(x) : x;
		offsets[i * 2 + 1] = still ? Math.round(y) : y;
		if (!still && (x % 1 || y % 1)) unrounded = true;
	}
	const layerStamp = [];
	for (let i = 0; i < 64; i++) layerStamp.push(0);
	let unrounded = false;
	let damage = null;
	let listEntries = [];
	function grow() {
		const next = cap * 2;
		const d = new Float32Array(next * 56);
		d.set(data);
		data = d;
		u32 = new Uint32Array(data.buffer);
		const b = new Float32Array(next * 4);
		b.set(bounds);
		bounds = b;
		const ob = new Float32Array(next * 4);
		ob.set(orderBounds);
		orderBounds = ob;
		const od = new Uint8Array(next);
		od.set(ordered);
		ordered = od;
		const oi = new Int32Array(next);
		oi.set(orderIndex);
		orderIndex = oi;
		const sb = new Int32Array(next);
		sb.set(slotBatch);
		slotBatch = sb;
		cap = next;
	}
	function alloc() {
		if (freeSlots.length) return freeSlots.pop();
		if (used === cap) grow();
		slotPage[used] = null;
		slotEntry[used] = null;
		slotProgram[used] = 0;
		slotLayer[used] = 0;
		ordered[used] = 0;
		return used++;
	}
	function addDamage(x, y, w, h) {
		if (!damageOn || w <= 0 || h <= 0) return;
		if (!damage) damage = {
			x,
			y,
			w,
			h
		};
		else {
			const x0 = Math.min(damage.x, x);
			const y0 = Math.min(damage.y, y);
			damage = {
				x: x0,
				y: y0,
				w: Math.max(damage.x + damage.w, x + w) - x0,
				h: Math.max(damage.y + damage.h, y + h) - y0
			};
		}
	}
	function release(slot) {
		if (slot < 0) return;
		const b = slot * 4;
		addDamage(bounds[b], bounds[b + 1], bounds[b + 2], bounds[b + 3]);
		if (ordered[slot]) see(slot, slotLayer[slot]);
		slotPage[slot] = null;
		slotEntry[slot] = null;
		freeSlots.push(slot);
	}
	function writeQuad(slot, program, x, y, w, h, pad, u0, v0, u1, v1, radius, border, blur, c0, c1, horizontal, borderColor) {
		let o = slot * 56;
		const x0 = x - pad;
		const y0 = y - pad;
		const x1 = x + w + pad;
		const y1 = y + h + pad;
		const params = quadLayer;
		if (program >= 0 && slotProgram[slot] !== program) {
			slotProgram[slot] = program;
			displayDirty = true;
		}
		slotLayer[slot] = quadLayer;
		for (let v = 0; v < 4; v++) {
			const right = v === 1 || v === 3;
			const bottom = v >= 2;
			data[o] = right ? x1 : x0;
			data[o + 1] = bottom ? y1 : y0;
			data[o + 2] = right ? w + pad : -pad;
			data[o + 3] = bottom ? h + pad : -pad;
			data[o + 4] = w;
			data[o + 5] = h;
			data[o + 6] = right ? u1 : u0;
			data[o + 7] = bottom ? v1 : v0;
			data[o + 8] = radius;
			data[o + 9] = border;
			data[o + 10] = blur;
			data[o + 11] = params;
			u32[o + 12] = (horizontal ? right : bottom) ? c1 : c0;
			u32[o + 13] = borderColor;
			o += 14;
		}
		const b = slot * 4;
		if (ordered[slot]) see(slot, slotLayer[slot]);
		if (damageOn) {
			addDamage(bounds[b], bounds[b + 1], bounds[b + 2], bounds[b + 3]);
			addDamage(x0, y0, x1 - x0, y1 - y0);
		}
		bounds[b] = x0;
		bounds[b + 1] = y0;
		bounds[b + 2] = x1 - x0;
		bounds[b + 3] = y1 - y0;
		see(slot, quadLayer);
		outgrown(slot);
		dirtySlots.push(slot);
	}
	function see(slot, layer) {
		if (shown) return;
		const b = slot * 4;
		const w = bounds[b + 2];
		const h = bounds[b + 3];
		const x = bounds[b] + offsets[layer * 2];
		const y = bounds[b + 1] + offsets[layer * 2 + 1];
		if (w > 0 && h > 0 && x < canvas.width && y < canvas.height && x + w > 0 && y + h > 0) shown = true;
	}
	function outgrown(slot) {
		const b = slot * 4;
		const x0 = bounds[b];
		const y0 = bounds[b + 1];
		const w = bounds[b + 2];
		const h = bounds[b + 3];
		if (displayDirty || !ordered[slot] || w <= 0 || h <= 0 || x0 >= orderBounds[b] && y0 >= orderBounds[b + 1] && x0 + w <= orderBounds[b] + orderBounds[b + 2] && y0 + h <= orderBounds[b + 1] + orderBounds[b + 3]) return;
		const own = slotBatch[slot];
		const at = orderIndex[slot];
		const layer = slotLayer[slot];
		if (own < 0) {
			displayDirty = true;
			return;
		}
		for (let k = 0; k < batchCount; k++) {
			const bt = batches[k];
			if (k === own || bt.layer !== layer) continue;
			for (const t of bt.slots) {
				const i = orderIndex[t];
				if (k > own ? i > at : i < at) continue;
				const o = t * 4;
				if (x0 + w > bounds[o] && x0 < bounds[o] + bounds[o + 2] && y0 + h > bounds[o + 1] && y0 < bounds[o + 1] + bounds[o + 3]) {
					displayDirty = true;
					return;
				}
			}
		}
		orderBounds[b] = x0;
		orderBounds[b + 1] = y0;
		orderBounds[b + 2] = w;
		orderBounds[b + 3] = h;
		cover(batches[own].box, x0, y0, x0 + w, y0 + h);
	}
	const imageUsers = /* @__PURE__ */ new Map();
	const variantUsers = /* @__PURE__ */ new Map();
	const settling = /* @__PURE__ */ new Set();
	let pass = 0;
	const textUsers = /* @__PURE__ */ new Map();
	const pending = /* @__PURE__ */ new Map();
	const ready = [];
	let frame = 0;
	let budgetEnd = 0;
	let written = 0;
	const writeLater = /* @__PURE__ */ new Set();
	const laidOut = [];
	const events = [];
	function state(node) {
		let st = node.draw;
		if (!st) {
			st = {
				shadow: -1,
				fill: -1,
				image: -1,
				text: [],
				imageKey: null,
				imageEntry: null,
				textKeys: [],
				keysFor: void 0,
				textEntries: [],
				inView: false,
				layer: null,
				clip: null,
				variantKey: null,
				wantKey: null,
				wantSrc: "",
				wantW: 0,
				wantH: 0,
				writtenPass: 0,
				waited: false,
				event: null,
				box: ""
			};
			node.draw = st;
		}
		return st;
	}
	function use(map, key, node) {
		let set = map.get(key);
		if (!set) map.set(key, set = /* @__PURE__ */ new Set());
		set.add(node);
	}
	function unuse(map, key, node) {
		if (key === null) return;
		const set = map.get(key);
		if (set) {
			set.delete(node);
			if (!set.size) map.delete(key);
		}
	}
	function touchUsers(map, key) {
		const set = map.get(key);
		if (set) set.forEach((n) => n.mark(4));
		displayDirty = true;
	}
	function requestImage(key, url, w, h, fit, variant = false, preload = false) {
		const had = pending.get(key);
		if (had) {
			if (!preload) had.forNode = true;
			return;
		}
		const p = {
			key,
			users: /* @__PURE__ */ new Set(),
			decoded: null,
			failed: null,
			variant,
			forNode: !preload,
			holders: 0
		};
		pending.set(key, p);
		if (preload) preloading++;
		else nodeDecodes++;
		decoder.decode(url, w, h, fit).then((d) => {
			if (preload) preloading--;
			else nodeDecodes--;
			if (pending.get(key) !== p) return d.close();
			p.decoded = d;
			if (p.forNode) ready.push(p);
			else if (p.holders > 0) readyPreloads.push(p);
			else {
				pending.delete(key);
				d.close();
			}
			pumpPreloads();
			requestFrame();
		}, (e) => {
			if (preload) preloading--;
			else nodeDecodes--;
			p.failed = e;
			if (imageUsers.has(key)) touchUsers(imageUsers, key);
			pumpPreloads();
		});
	}
	const preloadQueue = /* @__PURE__ */ new Map();
	const readyPreloads = [];
	let lastAnimated = 0;
	let fromRest = false;
	let preloading = 0;
	let nodeDecodes = 0;
	const fitOf = (f) => f === "contain" ? 1 : f === "cover" ? 2 : 0;
	function imageKeyFor(src, w, h, fit, k = ratio) {
		const dw = resizeImages ? Math.round(w * k) : 0;
		const dh = resizeImages ? Math.round(h * k) : 0;
		return [
			resizeImages ? src + "|" + dw + "x" + dh + (fit ? "|" + fit : "") : src,
			dw,
			dh
		];
	}
	function pumpPreloads() {
		if (lost || destroyed || frame < 1) return;
		while (preloading < 2 && nodeDecodes === 0 && preloadQueue.size) {
			let next;
			preloadQueue.forEach((q) => {
				if (!next) next = q;
			});
			const q = next;
			preloadQueue.delete(q.key);
			if (images.get(q.key) || pending.has(q.key)) {
				const had = pending.get(q.key);
				if (had) had.holders += q.holders;
				continue;
			}
			requestImage(q.key, q.src, q.w, q.h, q.fit, false, true);
			pending.get(q.key).holders = q.holders;
		}
	}
	function preloadImage(src, w, h, fitName) {
		const fit = fitOf(fitName);
		const [key, dw, dh] = imageKeyFor(src, w, h, fit);
		if (images.get(key)) return () => {};
		let done = false;
		const p = pending.get(key);
		if (p) p.holders++;
		else {
			const q = preloadQueue.get(key);
			if (q) q.holders++;
			else preloadQueue.set(key, {
				key,
				src,
				w: dw,
				h: dh,
				fit,
				holders: 1
			});
			pumpPreloads();
		}
		return () => {
			if (done) return;
			done = true;
			const q = preloadQueue.get(key);
			if (q) {
				if (--q.holders <= 0) preloadQueue.delete(key);
				return;
			}
			const pp = pending.get(key);
			if (pp && pp.holders > 0) pp.holders--;
		};
	}
	function addEntry(p) {
		const d = p.decoded;
		const entry = images.add(p.key, d.width, d.height, frame, p.variant);
		entry.opaque = d.opaque;
		entry.nw = d.nw;
		entry.nh = d.nh;
		entry.onEvict = () => {
			touchUsers(imageUsers, p.key);
			touchUsers(variantUsers, p.key);
		};
		gl.upload(entry.page.texture, entry.rect.x, entry.rect.y, d.source, false, d.width * d.height * 4);
		d.close();
		if (imageUsers.has(p.key) || variantUsers.has(p.key)) {
			touchUsers(imageUsers, p.key);
			touchUsers(variantUsers, p.key);
		}
	}
	function uploadReady(force, quiet) {
		while (ready.length && (force || now() < budgetEnd)) {
			const p = ready.shift();
			pending.delete(p.key);
			if (p.variant && !variantUsers.has(p.key) && !imageUsers.has(p.key)) {
				p.decoded.close();
				continue;
			}
			addEntry(p);
			force = false;
		}
		while (readyPreloads.length) {
			const p = readyPreloads[0];
			if (p.forNode) {
				readyPreloads.shift();
				ready.push(p);
				continue;
			}
			if (p.holders <= 0) {
				readyPreloads.shift();
				pending.delete(p.key);
				p.decoded.close();
				continue;
			}
			if (!quiet || ready.length || now() >= budgetEnd) break;
			readyPreloads.shift();
			pending.delete(p.key);
			addEntry(p);
			break;
		}
	}
	function textEntry(node, key, line, t) {
		let e = texts.get(key) || null;
		if (e) return e;
		if (frame > 1 && now() > budgetEnd) {
			writeLater.add(node);
			return null;
		}
		const r = canvasText.raster(line, t.font, node._fontSize, t.lineHeight, t.baseline, ratio);
		e = texts.add(key, r.w, r.h, frame);
		e.onEvict = () => touchUsers(textUsers, key);
		gl.upload(e.page.texture, e.rect.x, e.rect.y, r.canvas, true, r.w * r.h);
		return e;
	}
	function kinds(st) {
		let k = (st.shadow >= 0 ? 1 : 0) + (st.fill >= 0 ? 2 : 0) + (st.image >= 0 ? 4 : 0);
		for (const t of st.text) k = k * 2 + (t >= 0 ? 1 : 0);
		return k + st.text.length * 1e6;
	}
	function writeNode(node) {
		const st = state(node);
		written++;
		const r = ratio;
		const s = node.ws * r;
		const x = node.wx * r;
		const y = node.wy * r;
		const w = node._w * s;
		const h = node._h * s;
		const a = node.wa;
		const before = kinds(st);
		const pageBefore = st.image >= 0 ? slotPage[st.image] : null;
		const L = st.layer ? st.layer.layerIndex : 0;
		quadLayer = L;
		const ax = x + offsets[L * 2];
		const ay = y + offsets[L * 2 + 1];
		const clip = L > 0 ? screen : st.clip || screen;
		let ext = 0;
		const sh = node._shadow;
		if (sh) ext = ((sh.blur === void 0 ? 16 : sh.blur) + (sh.spread || 0) + Math.max(Math.abs(sh.x || 0), Math.abs(sh.y || 0))) * s;
		if (L > 0 && fromRest && frame > 1 && !st.waited && st.shadow < 0 && st.fill < 0 && st.image < 0 && !st.text.length && !(ax + w + ext > 0 && ax - ext < canvas.width && ay + h + ext > 0 && ay - ext < canvas.height)) {
			st.waited = true;
			writeLater.add(node);
			written--;
			return;
		}
		const inView = ax + w + ext > clip.x && ax - ext < clip.x + clip.w && ay + h + ext > clip.y && ay - ext < clip.y + clip.h;
		const drawn = L > 0 || inView;
		if (drawn !== st.inView) {
			st.inView = drawn;
			displayDirty = true;
		}
		const near = ax + w + preload > 0 && ax - preload < canvas.width && ay + h + preload > 0 && ay - preload < canvas.height;
		let waits = false;
		if (sh && node._shadowColor & 255) {
			if (st.shadow < 0) st.shadow = alloc();
			const blur = (sh.blur === void 0 ? 16 : sh.blur) * s;
			const spread = (sh.spread || 0) * s;
			const c = packColor(node._shadowColor, a);
			writeQuad(st.shadow, 5, x + (sh.x || 0) * s - spread, y + (sh.y || 0) * s - spread, w + 2 * spread, h + 2 * spread, blur, 0, 0, 0, 0, node._radius * s + spread, 0, blur, c, c, false, 0);
		} else if (st.shadow >= 0) writeQuad(st.shadow, -1, x, y, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, false, 0);
		let entry = null;
		let variant = false;
		const fit = fitOf(node._fit);
		if (node._src !== null && w > 0 && h > 0) {
			const [key, dw, dh] = imageKeyFor(node._src, node._w, node._h, fit);
			if (key !== st.imageKey) {
				unuse(imageUsers, st.imageKey, node);
				st.imageKey = key;
				st.imageEntry = null;
				use(imageUsers, key, node);
			}
			entry = images.get(key) || null;
			st.imageEntry = entry;
			if (!entry && near) requestImage(key, node._src, dw, dh, fit);
			if (st.event !== node._src) {
				const p = entry ? void 0 : pending.get(key);
				const failed = p ? p.failed : null;
				if (entry || failed) {
					st.event = node._src;
					if (entry ? node.onLoad : node.onError) events.push(node, entry || failed);
				}
			}
			if (!entry && !near) waits = true;
			const vw = Math.round(w);
			const vh = Math.round(h);
			const want = resizeImages && inView && (vw > dw || vh > dh) ? imageKeyFor(node._src, vw, vh, fit, 1)[0] : null;
			if (want !== st.variantKey) dropVariant(st, node);
			st.wantKey = want;
			if (want !== null) {
				st.wantSrc = node._src;
				st.wantW = vw;
				st.wantH = vh;
				const v = images.get(want);
				if (v && st.variantKey === null) {
					st.variantKey = want;
					use(variantUsers, want, node);
				}
				if (v) {
					entry = v;
					variant = true;
				} else if (st.variantKey === null) {
					st.writtenPass = pass;
					settling.add(node);
				}
			}
		} else if (st.imageKey !== null) {
			unuse(imageUsers, st.imageKey, node);
			st.imageKey = null;
			st.imageEntry = null;
			dropVariant(st, node);
			st.wantKey = null;
		}
		if (node._src === null) st.event = null;
		const isText = node._text !== null;
		const borderOnImage = entry !== null && fit !== 1;
		const fillAlpha = borderOnImage && entry.opaque && a >= 1 ? 0 : node._color & 255 || (node._gradient ? node._colorEnd & 255 : 0);
		if (!isText && (fillAlpha || node._borderWidth && !borderOnImage)) {
			if (st.fill < 0) st.fill = alloc();
			const c0 = packColor(node._color, a);
			const c1 = node._gradient ? packColor(node._colorEnd, a) : c0;
			const bw = borderOnImage ? 0 : node._borderWidth * s;
			writeQuad(st.fill, node._radius || bw ? 3 : 0, x, y, w, h, 0, 0, 0, 0, 0, node._radius * s, bw, 0, c0, c1, node._gradient === 2, packColor(node._borderColor, a));
		} else if (st.fill >= 0) writeQuad(st.fill, -1, x, y, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, false, 0);
		if (entry) {
			if (st.image < 0) st.image = alloc();
			const p = entry.page;
			const rc = entry.rect;
			const tint = packColor(0xffffffff, a);
			let iw = w;
			let ih = h;
			let gw = rc.w;
			let gh = rc.h;
			if (variant) {
				iw = gw;
				ih = gh;
			} else if (fit === 1) {
				const k = Math.min(w / gw, h / gh);
				iw = gw * k;
				ih = gh * k;
			} else if (fit === 2) {
				const k = Math.max(w / gw, h / gh);
				gw = w / k;
				gh = h / k;
			}
			let ix = x + (w - iw) / 2;
			let iy = y + (h - ih) / 2;
			if (variant) {
				ix = Math.round(ix);
				iy = Math.round(iy);
			}
			const kx = iw > 1 ? (gw - 1) / (iw - 1) : 0;
			const ky = ih > 1 ? (gh - 1) / (ih - 1) : 0;
			const u0 = rc.x + (rc.w - gw) / 2 + .5 - .5 * kx;
			const v0 = rc.y + (rc.h - gh) / 2 + .5 - .5 * ky;
			const ib = borderOnImage ? node._borderWidth : 0;
			writeQuad(st.image, node._radius || ib ? 4 : 1, ix, iy, iw, ih, 0, u0 / p.width, v0 / p.height, (u0 + iw * kx) / p.width, (v0 + ih * ky) / p.height, node._radius * s, ib * s, 0, tint, tint, false, packColor(node._borderColor, a));
			slotPage[st.image] = p;
			slotEntry[st.image] = entry;
		} else if (st.image >= 0) {
			release(st.image);
			st.image = -1;
		}
		const t = isText ? node.textLayout : void 0;
		const lines = t ? t.lines : [];
		let keys = st.textKeys;
		if (t !== st.keysFor) {
			keys = [];
			for (let i = 0; i < lines.length; i++) keys.push(t.font + "|" + node._fontSize * r + "|" + t.lineHeight + "|" + lines[i].text);
			for (const k of st.textKeys) if (keys.indexOf(k) < 0) unuse(textUsers, k, node);
			for (const k of keys) use(textUsers, k, node);
			st.textKeys = keys;
			st.keysFor = t;
		}
		while (st.text.length > lines.length) release(st.text.pop());
		while (st.text.length < lines.length) st.text.push(-1);
		const color = node._color & 255 ? node._color : 0xffffffff;
		const tc = packColor(color, a);
		st.textEntries.length = lines.length;
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];
			const e = inView || near ? textEntry(node, keys[i], line.text, t) : texts.get(keys[i]) || null;
			st.textEntries[i] = e;
			if (!e && !(inView || near)) waits = true;
			if (!e) {
				if (st.text[i] >= 0) {
					release(st.text[i]);
					st.text[i] = -1;
				}
				continue;
			}
			if (st.text[i] < 0) st.text[i] = alloc();
			const p = e.page;
			const rc = e.rect;
			const k = node.ws;
			let lx = x + line.x * s - k;
			let ly = y + line.y * s;
			if (k === 1) {
				lx = Math.round(lx);
				ly = Math.round(ly);
			}
			writeQuad(st.text[i], 2, lx, ly, rc.w * k, rc.h * k, 0, rc.x / p.width, rc.y / p.height, (rc.x + rc.w) / p.width, (rc.y + rc.h) / p.height, 0, 0, 0, tc, tc, false, 0);
			slotPage[st.text[i]] = p;
			slotEntry[st.text[i]] = e;
		}
		if (kinds(st) !== before || st.image >= 0 && slotPage[st.image] !== pageBefore) displayDirty = true;
		if (L > 0 && waits) needy.add(node);
		else needy.delete(node);
	}
	function shiftSlot(slot, dx, dy) {
		if (dx === 0 && dy === 0) return;
		const b = slot * 4;
		if (damageOn) addDamage(bounds[b], bounds[b + 1], bounds[b + 2], bounds[b + 3]);
		if (ordered[slot]) see(slot, slotLayer[slot]);
		let o = slot * 56;
		for (let v = 0; v < 4; v++, o += 14) {
			data[o] = data[o] + dx;
			data[o + 1] = data[o + 1] + dy;
		}
		bounds[b] = bounds[b] + dx;
		bounds[b + 1] = bounds[b + 1] + dy;
		see(slot, slotLayer[slot]);
		outgrown(slot);
		if (damageOn) addDamage(bounds[b], bounds[b + 1], bounds[b + 2], bounds[b + 3]);
		dirtySlots.push(slot);
	}
	function shiftNode(node, dx, dy) {
		const st = node.draw;
		if (!st) return false;
		if (dx === 0 && dy === 0) return true;
		const r = ratio;
		const s = node.ws * r;
		const x = node.wx * r;
		const y = node.wy * r;
		const w = node._w * s;
		const h = node._h * s;
		const L = st.layer ? st.layer.layerIndex : 0;
		quadLayer = L;
		const ax = x + offsets[L * 2];
		const ay = y + offsets[L * 2 + 1];
		const near = ax + w + preload > 0 && ax - preload < canvas.width && ay + h + preload > 0 && ay - preload < canvas.height;
		if (near && st.imageKey !== null && !st.imageEntry) return false;
		const t = node._text !== null ? node.textLayout : void 0;
		const lines = t ? t.lines : null;
		if (lines && near) {
			for (let i = 0; i < lines.length; i++) if (!st.textEntries[i]) return false;
		}
		written++;
		if (L === 0) {
			const clip = st.clip || screen;
			let ext = 0;
			const sh = node._shadow;
			if (sh) ext = ((sh.blur === void 0 ? 16 : sh.blur) + (sh.spread || 0) + Math.max(Math.abs(sh.x || 0), Math.abs(sh.y || 0))) * s;
			const inView = x + w + ext > clip.x && x - ext < clip.x + clip.w && y + h + ext > clip.y && y - ext < clip.y + clip.h;
			if (inView !== st.inView) {
				st.inView = inView;
				displayDirty = true;
			}
		}
		if (st.shadow >= 0) shiftSlot(st.shadow, dx, dy);
		if (st.fill >= 0) shiftSlot(st.fill, dx, dy);
		if (st.image >= 0) shiftSlot(st.image, dx, dy);
		if (lines) {
			const k = node.ws;
			for (let i = 0; i < st.text.length; i++) {
				const slot = st.text[i];
				if (slot < 0) continue;
				const line = lines[i];
				let lx = x + line.x * s - k;
				let ly = y + line.y * s;
				if (k === 1) {
					lx = Math.round(lx);
					ly = Math.round(ly);
				}
				shiftSlot(slot, lx - bounds[slot * 4], ly - bounds[slot * 4 + 1]);
			}
		}
		return true;
	}
	function nearNow(node) {
		const st = node.draw;
		const L = st.layer ? st.layer.layerIndex : 0;
		const x = node.wx * ratio + offsets[L * 2];
		const y = node.wy * ratio + offsets[L * 2 + 1];
		const w = node._w * node.ws * ratio;
		const h = node._h * node.ws * ratio;
		if (x + w + preload > 0 && x - preload < canvas.width && y + h + preload > 0 && y - preload < canvas.height) writeNode(node);
	}
	function dropVariant(st, node) {
		const key = st.variantKey;
		if (key === null) return;
		st.variantKey = null;
		unuse(variantUsers, key, node);
		if (variantUsers.has(key) || imageUsers.has(key)) return;
		const e = images.get(key);
		if (e) images.evict(e);
	}
	function settle() {
		settling.forEach((n) => {
			const st = n.draw;
			if (st && st.writtenPass === pass) return;
			settling.delete(n);
			if (!st || st.wantKey === null || st.variantKey !== null) return;
			st.variantKey = st.wantKey;
			use(variantUsers, st.wantKey, n);
			requestImage(st.wantKey, st.wantSrc, st.wantW, st.wantH, fitOf(n._fit), true);
		});
	}
	function freeNode(node) {
		const st = node.draw;
		if (!st) return;
		dropVariant(st, node);
		settling.delete(node);
		release(st.shadow);
		release(st.fill);
		release(st.image);
		for (const s of st.text) release(s);
		unuse(imageUsers, st.imageKey, node);
		for (const k of st.textKeys) unuse(textUsers, k, node);
		writeLater.delete(node);
		needy.delete(node);
		if (node.layerIndex > 0) releaseLayer(node);
		node.draw = void 0;
	}
	function update(node, parent, force, layer, full) {
		const f = node.flags;
		node.flags = 0;
		const st = state(node);
		if (st.layer !== layer) {
			st.layer = layer;
			force = true;
		}
		let relayer = false;
		if (node._layer !== node.layerIndex > 0) {
			if (node._layer) assignLayer(node);
			else releaseLayer(node);
			relayer = node._layer === node.layerIndex > 0;
			if (relayer) displayDirty = true;
		}
		const moved = force || full || (f & (1 | 2)) !== 0;
		const ows = node.ws;
		const owa = node.wa;
		const owx = node.wx;
		const owy = node.wy;
		if (moved) {
			if (parent) {
				const ps = parent.ws;
				const sc = node._scale;
				const inner = parent.layerIndex > 0;
				node.ws = ps * sc;
				node.wx = (inner ? 0 : parent.wx) + ps * (node._x + node._lx + node._w * (1 - sc) * node._pivotX);
				node.wy = (inner ? 0 : parent.wy) + ps * (node._y + node._ly + node._h * (1 - sc) * node._pivotY);
				node.wa = parent.wa * node._alpha;
			} else {
				node.ws = node._scale;
				node.wx = node._x;
				node.wy = node._y;
				node.wa = node._alpha;
			}
			if (node._clip) displayDirty = true;
		}
		const isLayer = node.layerIndex > 0;
		if (isLayer && (moved || relayer)) {
			layerOrigin(node, frame);
			layersMoved = true;
		}
		if (f & 8) node.measure();
		if (node.onLayout && f & (1 | 16)) laidOut.push(node);
		if (f & (4 | 8)) writeNode(node);
		else if (moved) {
			if (node.ws !== ows || node.wa !== owa || !shiftNode(node, (node.wx - owx) * ratio, (node.wy - owy) * ratio)) writeNode(node);
		}
		const childForce = isLayer ? relayer || moved && (node.ws !== ows || node.wa !== owa) : moved || relayer;
		if (childForce || full || f & 64) {
			const inner = isLayer ? node : layer;
			for (const c of node.children) update(c, node, childForce, inner, full);
		}
	}
	const screen = {
		x: 0,
		y: 0,
		w: canvas.width,
		h: canvas.height
	};
	let order = [];
	let orderClip = [];
	function collect(node, clip) {
		if (node._hidden || node._alpha <= 0) return;
		const st = node.draw;
		const inLayer = !!st && !!st.layer && st.layer.layerIndex > 0;
		if (st) {
			if (st.clip !== clip) {
				st.clip = clip;
				if (!inLayer) {
					const c = clip || screen;
					st.inView = slotIn(st.shadow, c) || slotIn(st.fill, c) || slotIn(st.image, c);
					for (let i = 0; !st.inView && i < st.text.length; i++) st.inView = slotIn(st.text[i], c);
				}
			}
			if (st.inView) {
				if (st.shadow >= 0) push(st.shadow, clip);
				if (st.fill >= 0) push(st.fill, clip);
				if (st.image >= 0) push(st.image, clip);
				for (const s of st.text) if (s >= 0) push(s, clip);
			}
		}
		if (node._clip) {
			const r = ratio * node.ws;
			let ox = 0;
			let oy = 0;
			if (inLayer) {
				clipInLayer = true;
				ox = st.layer.ox * ratio;
				oy = st.layer.oy * ratio;
			}
			const box = {
				x: Math.floor(node.wx * ratio + ox),
				y: Math.floor(node.wy * ratio + oy),
				w: Math.ceil(node._w * r),
				h: Math.ceil(node._h * r)
			};
			clip = clip ? intersect(clip, box) : box;
		}
		for (const c of node.children) collect(c, clip);
	}
	function slotIn(slot, c) {
		if (slot < 0) return false;
		const o = slot * 4;
		return bounds[o] + bounds[o + 2] > c.x && bounds[o] < c.x + c.w && bounds[o + 1] + bounds[o + 3] > c.y && bounds[o + 1] < c.y + c.h;
	}
	function push(slot, clip) {
		order.push(slot);
		orderClip.push(clip);
	}
	const LOOKBACK = 32;
	const sameClip = (a, b) => a === b || !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
	function overlaps(b, layer, x0, y0, x1, y1) {
		if (b.layer !== layer) return true;
		const box = b.box;
		if (x1 <= box[0] || x0 >= box[2] || y1 <= box[1] || y0 >= box[3]) return false;
		for (const s of b.slots) {
			const o = s * 4;
			if (x1 > bounds[o] && x0 < bounds[o] + bounds[o + 2] && y1 > bounds[o + 1] && y0 < bounds[o + 1] + bounds[o + 3]) return true;
		}
		return false;
	}
	function rebuild() {
		order = [];
		orderClip = [];
		clipInLayer = false;
		collect(root, null);
		const n = order.length;
		const need = n * 6;
		const uint = used * 4 > 65535;
		if (uint && !gl.uintIndices) throw new Error("More than 16383 quads needs OES_element_index_uint.");
		if (indices.length < need || uint && !(indices instanceof Uint32Array)) {
			const size = Math.max(need, indices.length * 2);
			indices = uint ? new Uint32Array(size) : new Uint16Array(size);
		}
		for (const e of listEntries) {
			e.inList = false;
			e.used = frame;
		}
		listEntries = [];
		batchCount = 0;
		ordered.fill(0);
		for (let i = 0; i < n; i++) {
			const slot = order[i];
			const page = slotPage[slot];
			const clip = orderClip[i];
			const e = slotEntry[slot];
			if (e) {
				e.inList = true;
				e.used = frame;
				listEntries.push(e);
			}
			const program = slotProgram[slot];
			const tex = TEXTURED[program] && page ? page.texture : null;
			const layer = slotLayer[slot];
			const o = slot * 4;
			const x0 = bounds[o];
			const y0 = bounds[o + 1];
			const x1 = x0 + bounds[o + 2];
			const y1 = y0 + bounds[o + 3];
			ordered[slot] = 1;
			orderIndex[slot] = i;
			slotBatch[slot] = -1;
			orderBounds[o] = x0;
			orderBounds[o + 1] = y0;
			orderBounds[o + 2] = x1 - x0;
			orderBounds[o + 3] = y1 - y0;
			if (x1 <= x0 || y1 <= y0) continue;
			let target;
			for (let k = batchCount - 1; k >= 0 && k >= batchCount - LOOKBACK; k--) {
				const b = batches[k];
				if (b.program === program && b.texture === tex && sameClip(b.scissor, clip) && b.layer === layer) {
					target = b;
					break;
				}
				if (overlaps(b, layer, x0, y0, x1, y1)) break;
			}
			if (!target) {
				if (batchCount === batches.length) batches.push({
					start: 0,
					count: 0,
					program: 0,
					texture: null,
					scissor: null,
					layer: 0,
					slots: [],
					box: [
						0,
						0,
						0,
						0
					]
				});
				target = batches[batchCount++];
				target.program = program;
				target.texture = tex;
				target.scissor = clip;
				target.layer = layer;
				target.slots.length = 0;
				target.box[0] = x0;
				target.box[1] = y0;
				target.box[2] = x1;
				target.box[3] = y1;
			}
			target.slots.push(slot);
			cover(target.box, x0, y0, x1, y1);
		}
		let at = 0;
		let hash = batchCount;
		for (let k = 0; k < batchCount; k++) {
			const b = batches[k];
			b.start = at;
			const c = b.scissor;
			if (c) hash = hash * 31 + c.x * 7 + c.y * 5 + c.w * 3 + c.h | 0;
			for (const slot of b.slots) {
				slotBatch[slot] = k;
				const q = slot * 4;
				const x = bounds[q] + offsets[b.layer * 2];
				const y = bounds[q + 1] + offsets[b.layer * 2 + 1];
				if (x < canvas.width && y < canvas.height && x + bounds[q + 2] > 0 && y + bounds[q + 3] > 0) hash = hash * 31 + slot * 8 + k | 0;
				const v = slot * 4;
				indices[at] = v;
				indices[at + 1] = v + 1;
				indices[at + 2] = v + 2;
				indices[at + 3] = v + 1;
				indices[at + 4] = v + 3;
				indices[at + 5] = v + 2;
				at += 6;
			}
			b.count = at - b.start;
		}
		indexCount = at;
		if (hash !== shownHash) {
			shownHash = hash;
			shown = true;
		}
		gl.uploadIndices(indices, indexCount);
		displayDirty = false;
		stats.rebuilt = true;
		if (damageOn) addDamage(0, 0, canvas.width, canvas.height);
	}
	function flushVertices() {
		if (!dirtySlots.length) return;
		const ranges = [];
		{
			dirtySlots.sort((p, q) => p - q);
			let a = dirtySlots[0];
			let b = a + 1;
			for (let i = 1; i < dirtySlots.length; i++) {
				const s = dirtySlots[i];
				if (s <= b + 16) b = Math.max(b, s + 1);
				else {
					ranges.push(a, b);
					a = s;
					b = s + 1;
				}
			}
			ranges.push(a, b);
		}
		gl.uploadVertices(data, cap, ranges);
		dirtySlots = [];
	}
	let scheduled = false;
	let lost = false;
	let destroyed = false;
	const tickers = [];
	const listeners = [];
	const stats = {
		frames: 0,
		idle: 0,
		drawCalls: 0,
		quads: 0,
		uploadBytes: 0,
		textureBytes: 0,
		imageBytes: 0,
		textBytes: 0,
		pendingUploads: 0,
		preloads: 0,
		frameMs: 0,
		layoutMs: 0,
		updateMs: 0,
		uploadMs: 0,
		drawMs: 0,
		written: 0,
		rebuilt: false,
		contextLosses: 0,
		imageWorker: false
	};
	function requestFrame() {
		if (scheduled || lost || destroyed) return;
		scheduled = true;
		raf(run);
	}
	function run(t) {
		scheduled = false;
		renderFrame(t);
	}
	let first = true;
	function renderFrame(t) {
		if (lost || destroyed) return;
		const t0 = now();
		budgetEnd = t0 + uploadBudget;
		let again = false;
		for (let i = 0; i < tickers.length; i++) if (!tickers[i](t)) tickers.splice(i--, 1);
		else again = true;
		if (settling.size) settle();
		pass++;
		fromRest = t0 - lastAnimated >= REST_MS;
		if (again) lastAnimated = t0;
		const quiet = t0 - lastAnimated >= PRELOAD_QUIET;
		const preloadNow = readyPreloads.length > 0 && quiet;
		if (!root.flags && !displayDirty && !ready.length && !writeLater.size && !preloadNow && !unrounded) {
			stats.idle++;
			if (again || settling.size || readyPreloads.length) requestFrame();
			return;
		}
		frame++;
		gl.uploadBytes = 0;
		gl.drawCalls = 0;
		written = 0;
		stats.rebuilt = false;
		uploadReady(true, quiet);
		const t1 = now();
		runLayout(root);
		const t2 = now();
		if (writeLater.size) {
			writeLater.forEach((n) => n.mark(4));
			writeLater.clear();
		}
		layersMoved = false;
		const settleLayers = unrounded;
		unrounded = false;
		update(root, null, false, null, first);
		first = false;
		if (settleLayers) layersMoved = true;
		if (layersMoved) {
			for (let i = 1; i < 64; i++) {
				const l = layerNodes[i];
				if (l && layerStamp[i] !== frame) layerOrigin(l, frame);
			}
			if (needy.size && (frame % 4 === 0 || !again)) needy.forEach(nearNow);
			if (clipInLayer) displayDirty = true;
			if (damageOn) addDamage(0, 0, canvas.width, canvas.height);
		}
		images.trim(frame);
		texts.trim(frame);
		const t3 = now();
		if (displayDirty) rebuild();
		flushVertices();
		for (let i = 0; !shown && i < offsets.length; i++) if (offsets[i] !== drawnOffsets[i]) shown = true;
		if (shown && (damage || !damageOn || stats.rebuilt)) {
			const d = damageOn && damage ? clampToScreen(damage) : null;
			drawnOffsets.set(offsets);
			gl.setOffsets(offsets);
			gl.draw(batches, batchCount, clear, indices instanceof Uint32Array, d);
		}
		shown = false;
		damage = null;
		const t4 = now();
		stats.frames++;
		stats.drawCalls = gl.drawCalls;
		stats.quads = indexCount / 6;
		stats.uploadBytes = gl.uploadBytes;
		stats.imageBytes = images.bytes;
		stats.textBytes = texts.bytes;
		stats.textureBytes = images.bytes + texts.bytes;
		stats.pendingUploads = ready.length + pending.size;
		if (preloadQueue.size) pumpPreloads();
		stats.preloads = preloadQueue.size + readyPreloads.length + preloading;
		stats.frameMs = t4 - t0;
		stats.uploadMs = t1 - t0;
		stats.layoutMs = t2 - t1;
		stats.updateMs = t3 - t2;
		stats.drawMs = t4 - t3;
		stats.written = written;
		stats.imageWorker = decoder.worker;
		sendEvents();
		for (const l of listeners) l(stats);
		if (again || ready.length || readyPreloads.length || writeLater.size || root.flags || settling.size || unrounded) requestFrame();
	}
	function sendEvents() {
		for (const n of laidOut) {
			const box = {
				x: n._x + n._lx,
				y: n._y + n._ly,
				w: n._w,
				h: n._h
			};
			const st = n.draw;
			if (!st) continue;
			const key = box.x + " " + box.y + " " + box.w + " " + box.h;
			if (st.box !== key && n.onLayout) n.onLayout(n, box);
			st.box = key;
		}
		laidOut.length = 0;
		for (let i = 0; i < events.length; i += 2) {
			const n = events[i];
			const e = events[i + 1];
			if (e.nw === void 0) {
				if (n.onError) n.onError(n, e);
			} else if (n.onLoad) n.onLoad(n, {
				width: e.nw,
				height: e.nh
			});
		}
		events.length = 0;
	}
	function clampToScreen(d) {
		const x = Math.max(0, Math.floor(d.x));
		const y = Math.max(0, Math.floor(d.y));
		return intersect({
			x,
			y,
			w: Math.ceil(d.x + d.w) - x + 1,
			h: Math.ceil(d.y + d.h) - y + 1
		}, screen);
	}
	const onLost = (e) => {
		e.preventDefault();
		lost = true;
	};
	const onRestored = () => {
		lost = false;
		stats.contextLosses++;
		gl.init();
		pending.clear();
		ready.length = 0;
		for (const p of readyPreloads) p.decoded.close();
		readyPreloads.length = 0;
		preloadQueue.clear();
		images.reset();
		texts.reset();
		const all = (n) => {
			n.mark(4 | 1);
			for (const c of n.children) all(c);
		};
		all(root);
		gl.vboBytes = 0;
		gl.iboBytes = 0;
		displayDirty = true;
		first = true;
		shown = true;
		requestFrame();
	};
	canvas.addEventListener("webglcontextlost", onLost, false);
	canvas.addEventListener("webglcontextrestored", onRestored, false);
	const owner = {
		requestFrame,
		invalidateDisplay: () => {
			displayDirty = true;
			requestFrame();
		},
		attach: () => {},
		detach: freeNode,
		measureText: (node) => node._text === null ? void 0 : layoutText(node._text, {
			fontSize: node._fontSize,
			fontFamily: node._fontFamily,
			fontWeight: node._fontWeight,
			lineHeight: node._lineHeight,
			maxLines: node._maxLines,
			maxWidth: node._userW ? node._w : 0,
			align: node._textAlign
		}, canvasText.measure, canvasText.capHeight)
	};
	const root = new Node({
		w: width,
		h: height
	});
	attachRoot(root, owner);
	return {
		root,
		canvas,
		width,
		height,
		ratio,
		stats,
		createNode: (props) => new Node(props),
		requestFrame,
		addTicker(tick) {
			tickers.push(tick);
			requestFrame();
			return () => {
				const i = tickers.indexOf(tick);
				if (i >= 0) tickers.splice(i, 1);
			};
		},
		onFrame(listener) {
			listeners.push(listener);
			return () => {
				const i = listeners.indexOf(listener);
				if (i >= 0) listeners.splice(i, 1);
			};
		},
		flush: () => renderFrame(now()),
		preload: preloadImage,
		measureText: (text, style = {}) => layoutText(text, {
			fontSize: style.fontSize || 24,
			fontFamily: style.fontFamily || "sans-serif",
			fontWeight: String(style.fontWeight || "normal"),
			lineHeight: style.lineHeight || 0,
			maxLines: style.maxLines || 0,
			maxWidth: style.maxWidth || 0,
			align: "left"
		}, canvasText.measure, canvasText.capHeight),
		destroy() {
			destroyed = true;
			decoder.destroy();
			canvas.removeEventListener("webglcontextlost", onLost, false);
			canvas.removeEventListener("webglcontextrestored", onRestored, false);
			images.reset();
			texts.reset();
		}
	};
}

// packages/reel/src/core/sequence.ts
/**
* A run of frames on the timeline: `sequence({ from: 30, durationInFrames: 60 })` is frames 30 to
* 89, whose `local(frame)` counts from 0. Pure: it only does the arithmetic.
*/
function sequence({ from = 0, durationInFrames = 1e400 } = {}) {
	if (!Number.isInteger(from)) throw new Error(`sequence: from must be an integer (got ${from})`);
	if (!(durationInFrames > 0) || Number.isFinite(durationInFrames) && !Number.isInteger(durationInFrames)) throw new Error(`sequence: durationInFrames must be a positive integer (got ${durationInFrames})`);
	const end = from + durationInFrames;
	const last = Math.max(1, durationInFrames - 1);
	return {
		from,
		durationInFrames,
		end,
		contains: (frame) => frame >= from && frame < end,
		local: (frame) => frame - from,
		progress: (frame) => Math.min(1, Math.max(0, (frame - from) / last))
	};
}
var init_sequence = __esmMin((() => {}));

// packages/reel/src/draw/stage.ts
/* @__PURE__ */ init_sequence();
/** An error with a stable code (the CLI prints the code; see `reel check` and the error codes). */
function codedError(code, message, extra = {}) {
	return Object.assign(new Error(message), {
		code,
		...extra
	});
}
/** Human-readable label for a scene node, shared between `reel check` and the Studio inspector. */
function nodeLabel(n, meta) {
	if (meta?.name) return meta.name;
	if (meta?.kind === "sequence" && meta.run) return `sequence ${meta.run.from}-${meta.run.end - 1}`;
	if (meta?.kind === "cover") return "cover";
	if (n.text != null) return `text ${JSON.stringify(n.text.length > 40 ? n.text.slice(0, 40) + "…" : n.text)}`;
	if (n.src) return n.src.startsWith("blob:") ? "image (blurred)" : `image ${n.src}`;
	return `node#${n.id}`;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/**
* Runs a scope's pose, then shows, hides and poses its sequences. The `onFrame` callbacks of the
* scopes shown are queued in `after` with their frame: they run once every pose has run (a
* callback may read a size or scale a later pose set).
*/
function run(scope, frame, after) {
	scope.pose?.(frame);
	if (after) for (const h of scope.hooks) after.push({
		fn: () => h.fn(frame),
		late: h.late
	});
	for (const c of scope.children) {
		const on = c.timing.contains(frame);
		c.group.hidden = !on;
		if (on) run(c.scope, c.timing.local(frame), after);
	}
}
/** Builds the stage of `composition` on `canvas` and runs its `setup`. */
async function mountStage(composition, canvas, options) {
	const studio = options?.studio === true;
	const { width, height, background } = composition;
	const renderer = createRenderer({
		canvas,
		width,
		height,
		clearColor: background ?? 255,
		uploadBudget: 1e6,
		resizeImages: false,
		preloadMargin: 1e5,
		imageBudget: 536870912,
		contextAttributes: { preserveDrawingBuffer: true },
		imageDecoder: orderedDecoder((url) => {
			for (const [prefix, load] of sources) if (url.startsWith(prefix)) return load;
			return null;
		})
	});
	const sources = /* @__PURE__ */ new Map();
	const extraAudio = [];
	const pending = [];
	const warnings = [];
	const reported = /* @__PURE__ */ new Set();
	const failures = [];
	const nodes = [];
	const metas = /* @__PURE__ */ new WeakMap();
	const pendingMetas = /* @__PURE__ */ new WeakMap();
	const wraps = { get: (n) => metas.get(n)?.wrap };
	const seen = /* @__PURE__ */ new WeakMap();
	const covers = [];
	let lastLoad = Promise.resolve();
	const inOrder = (work) => {
		const done = lastLoad.then(() => work);
		lastLoad = done.catch(() => {});
		return done;
	};
	function warn(key, message) {
		if (reported.has(key)) return;
		reported.add(key);
		if (composition.textOverflow === "error") failures.push({
			code: "text-overflow",
			message
		});
		else warnings.push(message);
	}
	const measure = (text, style = {}) => renderer.measureText(text, style);
	function fit(node) {
		const text = node.text ?? "";
		const layout = node.textLayout ?? renderer.measureText(text, styleOf(node, node.w));
		const lines = layout.lines.map((l) => l.text);
		const truncated = (lines[lines.length - 1] ?? "").endsWith("…") && !text.endsWith("…");
		const overflowsHeight = node.h > 0 && wraps.get(node) === true && layout.height > node.h + .5;
		return {
			lines,
			width: layout.width,
			height: layout.height,
			naturalWidth: Math.ceil(renderer.measureText(text, styleOf(node, 0)).width),
			truncated,
			overflowsHeight,
			fits: !truncated && !overflowsHeight
		};
	}
	/** Reports the text nodes whose layout changed and that no longer fit. */
	function checkText() {
		for (const n of nodes) {
			if (n.text === null) continue;
			const layout = n.textLayout;
			if (seen.get(n) === layout) continue;
			seen.set(n, layout);
			if (!layout) continue;
			const f = fit(n);
			const quoted = JSON.stringify(n.text.length > 40 ? n.text.slice(0, 40) + "…" : n.text);
			if (f.truncated) warn(`cut:${n.id}:${n.text}`, wraps.get(n) ? `text ${quoted} needs more than ${n.maxLines} line(s) at w ${n.w}: it was cut with an ellipsis (raise maxLines or h, or lower fontSize)` : `text ${quoted} is ${f.naturalWidth} px wide on one line, its box ${n.w} px: it was cut with an ellipsis (set wrap: true, a wider w or a smaller fontSize)`);
			if (f.overflowsHeight) warn(`tall:${n.id}:${n.text}`, `text ${quoted} takes ${f.lines.length} lines (${f.height} px) in a box ${n.h} px high (lower fontSize or lineHeight, or raise h)`);
		}
	}
	function makeStage(root, scope) {
		const stage = {
			config: composition,
			renderer,
			root,
			node(props = {}, parent = root) {
				const { wrap, name, allowOverlap, ...rest } = props;
				if (rest.text != null && rest.w && !wrap && rest.maxLines === void 0) rest.maxLines = 1;
				const at = (/* @__PURE__ */ new Error()).stack;
				const userError = rest.onError;
				rest.onError = (node, error) => {
					failures.push({
						code: "asset-failed",
						kind: "image",
						src: node.src ?? void 0,
						at,
						message: `image ${JSON.stringify(node.src)} did not load: ${error.message}`
					});
					userError?.(node, error);
				};
				const n = renderer.createNode(rest);
				metas.set(n, {
					kind: "node",
					name,
					wrap: wrap === true,
					...allowOverlap ? { allowOverlap: true } : {},
					at
				});
				nodes.push(n);
				parent.insert(n);
				return n;
			},
			sequence(timing, build) {
				const t = sequence(timing);
				const group = stage.node({
					w: width,
					h: height,
					hidden: true
				});
				metas.set(group, {
					...metas.get(group),
					kind: "sequence",
					run: {
						from: t.from,
						end: t.end
					}
				});
				const child = {
					pose: null,
					children: [],
					hooks: [],
					offset: scope.offset + t.from,
					length: Math.max(0, Math.min(t.durationInFrames, scope.length - t.from))
				};
				scope.children.push({
					timing: t,
					group,
					scope: child
				});
				stage.ready(Promise.resolve(build(makeStage(group, child), t)).then((pose) => {
					child.pose = pose ?? null;
				}));
				return group;
			},
			cover(color) {
				const n = stage.node({
					w: width,
					h: height,
					color: color ?? background ?? "#000000",
					alpha: 0
				}, renderer.root);
				metas.get(n).kind = "cover";
				covers.push(n);
				return n;
			},
			measure,
			fit,
			offset: scope.offset,
			durationInFrames: scope.length,
			source(prefix, load) {
				if (!prefix || sources.has(prefix)) throw new Error(`reel: an image source for ${JSON.stringify(prefix)} is already registered (or the prefix is empty)`);
				sources.set(prefix, load);
			},
			onFrame(fn, late = false) {
				scope.hooks.push({
					fn,
					late
				});
			},
			audio(track) {
				extraAudio.push({
					...track,
					from: (track.from ?? 0) + scope.offset
				});
			},
			fail(failure) {
				failures.push(failure);
			},
			annotate(node, extra) {
				const known = metas.get(node);
				if (known) Object.assign(known, extra);
				else pendingMetas.set(node, {
					...pendingMetas.get(node),
					...extra
				});
			},
			adopt(top) {
				const visit = (n) => {
					if (!metas.has(n)) {
						const extra = n;
						const queued = pendingMetas.get(n);
						if (queued) pendingMetas.delete(n);
						const loc = typeof extra["data-loc"] === "string" ? extra["data-loc"] : void 0;
						const at = queued?.at ?? loc ?? (studio ? (/* @__PURE__ */ new Error()).stack : void 0);
						metas.set(n, {
							kind: "node",
							wrap: extra.wrap === true,
							name: typeof extra.name === "string" ? extra.name : void 0,
							...extra.allowOverlap === true ? { allowOverlap: true } : {},
							...queued,
							...at ? { at } : {}
						});
						nodes.push(n);
					}
					for (const c of n.children) visit(c);
				};
				visit(top);
			},
			ready(work) {
				pending.push(work);
				return work;
			},
			font(family, src, descriptors) {
				const at = (/* @__PURE__ */ new Error()).stack;
				return stage.ready((async () => {
					try {
						const face = new FontFace(family, `url(${JSON.stringify(src)})`, descriptors);
						await face.load();
						document.fonts.add(face);
					} catch (e) {
						const why = e instanceof Error ? e.message : String(e);
						failures.push({
							code: "asset-failed",
							kind: "font",
							src,
							at,
							message: `font ${JSON.stringify(src)} (${family}) did not load: ${why}`
						});
					}
				})());
			},
			image(src) {
				const at = (/* @__PURE__ */ new Error()).stack;
				return stage.ready(inOrder((async () => {
					try {
						const bitmap = await createImageBitmap(await fetchOk(src));
						const size = {
							width: bitmap.width,
							height: bitmap.height
						};
						bitmap.close();
						return size;
					} catch (e) {
						failures.push({
							code: "asset-failed",
							kind: "image",
							src,
							at,
							message: `image ${JSON.stringify(src)} did not load: ${e.message}`
						});
						return {
							width: 0,
							height: 0
						};
					}
				})()));
			},
			blur(src, radius) {
				const at = (/* @__PURE__ */ new Error()).stack;
				return stage.ready(inOrder(blurImage(src, radius).catch((e) => {
					failures.push({
						code: "asset-failed",
						kind: "image",
						src,
						at,
						message: `image ${JSON.stringify(src)} did not load: ${e.message}`
					});
					return "";
				})));
			},
			async variableBlur(src, maxRadius, props = {}, parent = root) {
				if (!(maxRadius > 0)) throw new Error(`reel: variableBlur needs a maxRadius > 0 (got ${maxRadius})`);
				const levels = [0];
				for (let r = maxRadius; r >= 2 && levels.length < 7; r /= 2) levels.splice(1, 0, r);
				const urls = await Promise.all(levels.map((r) => r ? stage.blur(src, r) : Promise.resolve(src)));
				const { fit: fitMode, radius: corner, ...box } = props;
				const group = stage.node(box, parent);
				const copies = urls.map((u) => stage.node({
					w: group.w,
					h: group.h,
					src: u,
					fit: fitMode,
					radius: corner,
					hidden: true
				}, group));
				let current = 0;
				const show = (r) => {
					const v = Math.max(0, Math.min(maxRadius, r));
					let k = 0;
					while (k < levels.length - 2 && levels[k + 1] <= v) k++;
					const t = Math.min(1, (v - levels[k]) / (levels[k + 1] - levels[k]));
					copies.forEach((c, i) => {
						c.w = group.w;
						c.h = group.h;
						c.hidden = !(i === k || i === k + 1 && t > 0);
						c.alpha = i === k + 1 ? t : 1;
					});
					current = v;
				};
				show(0);
				return {
					node: group,
					maxRadius,
					levels,
					get radius() {
						return current;
					},
					set radius(r) {
						show(r);
					}
				};
			}
		};
		return stage;
	}
	const t0 = performance.now();
	const top = {
		pose: null,
		children: [],
		hooks: [],
		offset: 0,
		length: composition.durationInFrames
	};
	const stage = makeStage(renderer.root, top);
	try {
		top.pose = await composition.setup(stage) ?? null;
	} catch (e) {
		if (e && typeof e === "object" && !("code" in e)) Object.assign(e, { code: "setup-failed" });
		throw e;
	}
	for (let done = 0; done < pending.length;) {
		const batch = pending.slice(done);
		done = pending.length;
		await Promise.all(batch);
	}
	for (const c of covers) renderer.root.insert(c);
	const t1 = performance.now();
	/** Draws until no image or text is waiting: a frame never shows a half-loaded scene. */
	const c = canvas;
	const gl = c.getContext("webgl") ?? c.getContext("webgl2");
	const lost = () => gl?.isContextLost() === true;
	c.addEventListener?.("webglcontextlost", () => console.warn("reel: WebGL context lost"));
	c.addEventListener?.("webglcontextrestored", () => console.warn("reel: WebGL context restored"));
	/** Draws until no image is waiting; `all`: also after a failure, so every failure is known. */
	async function settle(all = false) {
		renderer.flush();
		let last = -1;
		let still = 0;
		for (let i = 0; lost() || renderer.stats.pendingUploads > 0; i++) {
			if (failures.length) {
				still = renderer.stats.pendingUploads === last ? still + 1 : 0;
				last = renderer.stats.pendingUploads;
				if (still > 250) break;
			}
			if (i > 5e3) {
				if (lost()) throw codedError("browser-failed", "the WebGL context was lost and not restored");
				failures.push({
					code: "asset-failed",
					message: "images did not load within 10 s"
				});
				break;
			}
			if (failures.length && !all) break;
			await sleep(2);
			renderer.requestFrame();
			renderer.flush();
		}
	}
	function throwFailures() {
		if (!failures.length) return;
		const code = failures.some((f) => f.code === "asset-failed") ? "asset-failed" : "text-overflow";
		const first = failures.find((f) => f.code === code);
		throw codedError(code, failures.map((f) => f.message).join("\n"), {
			at: first.at,
			src: first.src
		});
	}
	const step = Math.max(1, Math.floor(composition.fps / 2));
	for (let f = 0; f < composition.durationInFrames; f += step) {
		poseFrame(f, false);
		renderer.flush();
	}
	await settle(true);
	const timings = {
		setup: Math.round(t1 - t0),
		load: Math.round(performance.now() - t1)
	};
	function poseFrame(frame, hooks = true) {
		try {
			const after = hooks ? [] : null;
			run(top, frame, after);
			if (after) {
				for (const h of after) if (!h.late) h.fn();
				for (const h of after) if (h.late) h.fn();
			}
		} catch (e) {
			if (e && typeof e === "object" && !("code" in e)) Object.assign(e, {
				code: "pose-failed",
				frame
			});
			throw e;
		}
	}
	return {
		...stage,
		timings,
		audioTracks: [...composition.audio ?? [], ...extraAudio],
		debug: {
			nodes,
			meta: (n) => metas.get(n),
			failures: () => failures,
			async redraw() {
				renderer.requestFrame();
				await settle();
			},
			gl
		},
		async draw(frame, o = {}) {
			poseFrame(frame);
			await settle();
			checkText();
			if (!o.lenient) throwFailures();
		},
		takeWarnings() {
			return warnings.splice(0);
		}
	};
}
function styleOf(node, maxWidth) {
	return {
		fontSize: node.fontSize,
		fontFamily: node.fontFamily,
		fontWeight: node.fontWeight,
		lineHeight: node.lineHeight,
		maxLines: maxWidth ? node.maxLines : 0,
		maxWidth
	};
}
/**
* An image decoder whose images come out in the order they were asked for. The renderer packs
* each image into its atlas when its decode resolves; decodes that finish in a different order
* put images at other places in the atlas, and a texture coordinate at another place rounds a
* little differently, so the same frame could differ by a bit between two browser processes.
* The decodes still run at the same time; only their results wait for the ones asked before.
*/
function orderedDecoder(custom) {
	let previous = Promise.resolve();
	return {
		worker: false,
		decode(url) {
			const load = custom(url);
			const work = load ? load(url).then(({ source, opaque }) => {
				const bitmap = source;
				return {
					source,
					width: source.width,
					height: source.height,
					nw: source.width,
					nh: source.height,
					opaque: opaque === true,
					close: () => typeof bitmap.close === "function" ? bitmap.close() : void 0
				};
			}) : fetchOk(url).then(async (blob) => {
				const head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer());
				const bitmap = await createImageBitmap(blob, {
					premultiplyAlpha: "premultiply",
					colorSpaceConversion: "none"
				});
				return {
					source: bitmap,
					width: bitmap.width,
					height: bitmap.height,
					nw: bitmap.width,
					nh: bitmap.height,
					opaque: opaqueFile(head),
					close: () => bitmap.close()
				};
			});
			const inOrder = previous.then(() => work, () => work);
			previous = inOrder.catch(() => {});
			return inOrder;
		},
		destroy() {}
	};
}
/** Whether an image file has no transparent pixels, from its first bytes (a JPEG, or a PNG without alpha or tRNS). */
function opaqueFile(b) {
	if (b[0] === 255 && b[1] === 216) return true;
	if (b[0] !== 137 || b[1] !== 80 || b[25] === 4 || b[25] === 6) return false;
	for (let o = 8; o + 8 <= b.length;) {
		const type = String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]);
		if (type === "tRNS") return false;
		if (type === "IDAT") return true;
		o += 12 + (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]);
	}
	return false;
}
/** The body of `src`, or an error with its HTTP status. */
async function fetchOk(src) {
	const res = await fetch(src);
	if (!res.ok) throw new Error(`could not load ${src} (${res.status})`);
	return res.blob();
}
/**
* A blur made once for every page of the CLI's server: the first page to ask makes it and sends it
* back, the others (and the studio's reloads) get its bytes. The blur gives the same bytes in
* every page, so which page made it does not matter. Off outside the CLI's pages, which have no
* such server.
*/
async function blurImage(src, radius) {
	const shared = globalThis.__reelBlurCache === true && src.startsWith("/");
	const key = `/__reel/blur?src=${encodeURIComponent(src)}&r=${radius}`;
	if (shared) {
		const res = await fetch(key).catch(() => null);
		if (res?.ok) return URL.createObjectURL(await res.blob());
	}
	const blob = await makeBlur(src, radius);
	if (shared) await fetch(key, {
		method: "PUT",
		body: blob
	}).catch(() => null);
	return URL.createObjectURL(blob);
}
async function makeBlur(src, radius) {
	const bitmap = await createImageBitmap(await fetchOk(src), {
		premultiplyAlpha: "none",
		colorSpaceConversion: "none"
	});
	const factor = Math.max(1, Math.min(4, Math.floor(radius / 6)));
	const full = new OffscreenCanvas(bitmap.width, bitmap.height);
	const fctx = full.getContext("2d", { willReadFrequently: true });
	fctx.drawImage(bitmap, 0, 0);
	const pixels = fctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
	bitmap.close();
	const small = shrink(pixels, full.width, full.height, factor);
	gaussianBlur(small.data, small.width, small.height, radius / factor);
	const canvas = new OffscreenCanvas(small.width, small.height);
	canvas.getContext("2d").putImageData(new ImageData(small.data, small.width, small.height), 0, 0);
	return canvas.convertToBlob({
		type: "image/jpeg",
		quality: .92
	});
}
/** RGBA pixels made `factor` times smaller, each pixel the mean of a `factor` x `factor` block. */
function shrink(src, w, h, factor) {
	const width = Math.max(1, Math.floor(w / factor));
	const height = Math.max(1, Math.floor(h / factor));
	const data = new Uint8ClampedArray(width * height * 4);
	if (factor === 1) {
		data.set(src.subarray(0, data.length));
		return {
			data,
			width,
			height
		};
	}
	const n = factor * factor;
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
		let r = 0;
		let g = 0;
		let b = 0;
		let a = 0;
		for (let dy = 0; dy < factor; dy++) {
			let i = ((y * factor + dy) * w + x * factor) * 4;
			for (let dx = 0; dx < factor; dx++, i += 4) {
				r += src[i];
				g += src[i + 1];
				b += src[i + 2];
				a += src[i + 3];
			}
		}
		const o = (y * width + x) * 4;
		data[o] = Math.round(r / n);
		data[o + 1] = Math.round(g / n);
		data[o + 2] = Math.round(b / n);
		data[o + 3] = Math.round(a / n);
	}
	return {
		data,
		width,
		height
	};
}
/**
* A Gaussian blur of standard deviation `sigma` (what CSS `blur()` takes), in place, as three box
* blurs across and three down (their sizes chosen so the result matches the Gaussian). Pixels past
* the edges repeat the edge, so the borders do not fade.
*/
function gaussianBlur(data, w, h, sigma) {
	if (!(sigma > 0)) return;
	const tmp = new Uint8ClampedArray(data.length);
	for (const r of boxRadii(sigma, 3)) {
		if (r < 1) continue;
		boxPass(data, tmp, w, h, r, true);
		boxPass(tmp, data, w, h, r, false);
	}
}
/** The radii of `n` box blurs whose sum approximates a Gaussian of `sigma`. */
function boxRadii(sigma, n) {
	const ideal = Math.sqrt(12 * sigma * sigma / n + 1);
	let lower = Math.floor(ideal);
	if (lower % 2 === 0) lower--;
	const upper = lower + 2;
	const m = Math.round((12 * sigma * sigma - n * lower * lower - 4 * n * lower - 3 * n) / (-4 * lower - 4));
	return Array.from({ length: n }, (_, i) => ((i < m ? lower : upper) - 1) / 2);
}
/** One box blur of radius `r` along rows (`across`) or columns, from `src` into `dst`. */
function boxPass(src, dst, w, h, r, across) {
	const lines = across ? h : w;
	const len = across ? w : h;
	const step = across ? 4 : w * 4;
	const size = 2 * r + 1;
	for (let line = 0; line < lines; line++) {
		const base = across ? line * w * 4 : line * 4;
		for (let c = 0; c < 4; c++) {
			const at = (k) => src[base + Math.min(len - 1, Math.max(0, k)) * step + c];
			let sum = 0;
			for (let k = -r; k <= r; k++) sum += at(k);
			for (let k = 0; k < len; k++) {
				dst[base + k * step + c] = Math.round(sum / size);
				sum += at(k + r + 1) - at(k - r);
			}
		}
	}
}

// packages/reel/src/browser/runtime.ts
/** A thrown value as a `PageError`; errors without a code get `fallback`. */
function pageError(e, fallback) {
	const o = e && typeof e === "object" ? e : {};
	return {
		code: typeof o.code === "string" ? o.code : fallback,
		message: e instanceof Error ? e.message : String(e),
		...o.stack ? { stack: o.stack } : {},
		...o.at ? { at: o.at } : {},
		...o.frame !== void 0 ? { frame: o.frame } : {}
	};
}

// packages/reel/src/studio/frame.ts
const post = (m, transfer = []) => parent.postMessage({ reel: m }, "*", transfer);
function propsOf(n) {
	const pad = n.padding;
	const padding = Array.isArray(pad) ? [
		pad[0],
		pad[1],
		pad[2],
		pad[3]
	] : [
		pad,
		pad,
		pad,
		pad
	];
	const border = n.border ? {
		width: n.border.width,
		color: Number(n.border.color) >>> 0
	} : null;
	const shadow = n.shadow ? {
		color: typeof n.shadow.color === "number" ? n.shadow.color >>> 0 : String(n.shadow.color),
		...n.shadow.blur !== void 0 ? { blur: n.shadow.blur } : {},
		...n.shadow.spread !== void 0 ? { spread: n.shadow.spread } : {},
		...n.shadow.x !== void 0 ? { x: n.shadow.x } : {},
		...n.shadow.y !== void 0 ? { y: n.shadow.y } : {}
	} : null;
	return {
		x: n.x,
		y: n.y,
		w: n.w,
		h: n.h,
		scale: n.scale,
		pivotX: n.pivotX,
		pivotY: n.pivotY,
		alpha: n.alpha,
		hidden: n.hidden,
		clip: n.clip,
		color: Number(n.color) >>> 0,
		colorEnd: Number(n.colorEnd) >>> 0,
		gradient: n.gradient,
		radius: n.radius,
		border,
		shadow,
		src: n.src,
		fit: n.fit,
		text: n.text,
		fontSize: n.fontSize,
		fontFamily: n.fontFamily,
		fontWeight: n.fontWeight,
		lineHeight: n.lineHeight,
		maxLines: n.maxLines,
		textAlign: n.textAlign,
		layout: n.layout,
		gap: n.gap,
		padding,
		justify: n.justify,
		align: n.align
	};
}
function snapshotTree(stage, frame, config) {
	const { meta } = stage.debug;
	const visit = (n, parentId, ancestors, parentVisible) => {
		const m = meta(n) ?? {
			kind: "node",
			wrap: false
		};
		const label = nodeLabel(n, m);
		const parts = [...ancestors, label];
		const r = n.screenRect();
		const visible = parentVisible && !n.hidden && n.wa > 0;
		return {
			id: n.id,
			parentId,
			label,
			path: parts.join(" > "),
			screenRect: {
				x: r.x,
				y: r.y,
				w: r.w,
				h: r.h
			},
			worldAlpha: n.wa,
			worldScale: n.ws,
			visible,
			props: propsOf(n),
			meta: { ...m },
			...n.text != null ? { textFit: stage.fit(n) } : {},
			children: n.children.map((c) => visit(c, n.id, parts, visible))
		};
	};
	const audioTracks = stage.audioTracks.map((t) => ({
		src: t.src,
		from: t.from ?? 0,
		...t.trimStart !== void 0 ? { trimStart: t.trimStart } : {},
		...t.duration !== void 0 ? { duration: t.duration } : {},
		...t.volume !== void 0 ? { volume: t.volume } : {},
		...t.fadeIn !== void 0 ? { fadeIn: t.fadeIn } : {},
		...t.fadeOut !== void 0 ? { fadeOut: t.fadeOut } : {},
		...t.playbackRate !== void 0 ? { playbackRate: t.playbackRate } : {},
		...t.loop !== void 0 ? { loop: t.loop } : {},
		...t.loopLength !== void 0 ? { loopLength: t.loopLength } : {}
	}));
	return {
		frame,
		config,
		nodes: stage.renderer.root.children.map((c) => visit(c, null, [], true)),
		audioTracks
	};
}
function findNode(root, id) {
	if (root.id === id) return root;
	for (const c of root.children) {
		const found = findNode(c, id);
		if (found) return found;
	}
	return null;
}
/**
* Mounts a composition on `canvas` (HTMLCanvasElement or OffscreenCanvas) and returns a live
* player handle supporting frame drawing, scene inspection, transient prop overrides, and surface
* capture (for dynamic WebGL texture upload or direct host embedding).
*/
async function mountPlayer(composition, canvas) {
	const stage = await mountStage(composition, canvas, { studio: true });
	const { width, height, fps, durationInFrames, background } = stage.config;
	const config = {
		width,
		height,
		fps,
		durationInFrames,
		...background !== void 0 ? { background } : {}
	};
	let currentFrame = 0;
	let hasDrawn = false;
	const overrides = /* @__PURE__ */ new Map();
	const originals = /* @__PURE__ */ new Map();
	let queue = Promise.resolve();
	const enqueue = (fn) => {
		const run = queue.then(fn, fn);
		queue = run.then(() => {}, () => {});
		return run;
	};
	function restoreOriginals() {
		let restored = false;
		for (const [id, saved] of originals) {
			const node = findNode(stage.renderer.root, id);
			if (!node) continue;
			const target = node;
			for (const [k, v] of Object.entries(saved)) {
				target[k] = v;
				restored = true;
			}
		}
		originals.clear();
		return restored;
	}
	async function applyOverrides(forceRedraw = false) {
		let changed = forceRedraw;
		for (const [id, patch] of overrides) {
			const node = findNode(stage.renderer.root, id);
			if (!node) continue;
			const target = node;
			const saved = {};
			for (const [k, v] of Object.entries(patch)) {
				saved[k] = target[k];
				target[k] = v;
				changed = true;
			}
			originals.set(id, saved);
		}
		if (changed) await stage.debug.redraw();
	}
	const clampFrame = (f) => Math.max(0, Math.min(durationInFrames - 1, Math.round(f)));
	async function drawNow(frame) {
		const clamped = clampFrame(frame);
		const d0 = performance.now();
		restoreOriginals();
		await stage.draw(clamped, { lenient: true });
		await applyOverrides(false);
		currentFrame = clamped;
		hasDrawn = true;
		return {
			frame: clamped,
			warnings: stage.takeWarnings(),
			ms: Math.round(performance.now() - d0)
		};
	}
	/** Re-applies transient overrides on the already-posed frame with a single WebGL redraw (no re-pose). */
	async function redrawOverridesNow() {
		if (!hasDrawn) return drawNow(currentFrame);
		const d0 = performance.now();
		await applyOverrides(restoreOriginals());
		return {
			frame: currentFrame,
			warnings: stage.takeWarnings(),
			ms: Math.round(performance.now() - d0)
		};
	}
	function mergeOverrides(list) {
		for (const item of list) if (item.props === null) overrides.delete(item.nodeId);
		else {
			const next = {
				...overrides.get(item.nodeId),
				...item.props
			};
			for (const [k, v] of Object.entries(next)) if (v === void 0) delete next[k];
			if (Object.keys(next).length) overrides.set(item.nodeId, next);
			else overrides.delete(item.nodeId);
		}
	}
	async function captureNow(format = "bitmap", mimeType = "image/png", quality = .92) {
		if (!hasDrawn) await drawNow(currentFrame);
		if (format === "bitmap") {
			const bitmap = await createImageBitmap(canvas);
			return {
				frame: currentFrame,
				width,
				height,
				bitmap
			};
		}
		if (format === "rgba") {
			const gl = stage.debug.gl;
			if (!gl) throw new Error("reel: WebGL context is not available for RGBA capture");
			const raw = new Uint8Array(width * height * 4);
			gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, raw);
			const stride = width * 4;
			const tmp = new Uint8Array(stride);
			const half = height >> 1;
			for (let y = 0; y < half; y++) {
				const top = y * stride;
				const bot = (height - 1 - y) * stride;
				tmp.set(raw.subarray(top, top + stride));
				raw.copyWithin(top, bot, bot + stride);
				raw.set(tmp, bot);
			}
			return {
				frame: currentFrame,
				width,
				height,
				rgba: raw.buffer
			};
		}
		const blob = "convertToBlob" in canvas ? await canvas.convertToBlob({
			type: mimeType,
			quality
		}) : await new Promise((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(/* @__PURE__ */ new Error("toBlob failed")), mimeType, quality));
		return {
			frame: currentFrame,
			width,
			height,
			blob
		};
	}
	return {
		canvas,
		config,
		get frame() {
			return currentFrame;
		},
		draw: (frame) => enqueue(() => drawNow(frame)),
		inspect: (frame) => enqueue(async () => {
			if (frame !== void 0 && (!hasDrawn || clampFrame(frame) !== currentFrame)) await drawNow(frame);
			else if (!hasDrawn) await drawNow(currentFrame);
			return snapshotTree(stage, currentFrame, config);
		}),
		override: (nodeId, props) => enqueue(async () => {
			mergeOverrides([{
				nodeId,
				props
			}]);
			return redrawOverridesNow();
		}),
		setOverrides: (list) => enqueue(async () => {
			mergeOverrides(list);
			return redrawOverridesNow();
		}),
		clearOverrides: (nodeIds) => enqueue(async () => {
			if (nodeIds?.length) for (const id of nodeIds) overrides.delete(id);
			else overrides.clear();
			return redrawOverridesNow();
		}),
		capture: (format, mimeType, quality) => enqueue(() => captureNow(format, mimeType, quality))
	};
}
/** Loads the composition (`load` imports it), mounts it and serves studio commands over postMessage. */
async function play(load) {
	const t0 = performance.now();
	document.documentElement.style.cssText = "color-scheme:dark;background:transparent";
	document.body.style.cssText = "margin:0;background:transparent;overflow:hidden;display:grid;place-items:center;height:100vh";
	const canvas = document.createElement("canvas");
	canvas.style.cssText = "max-width:100vw;max-height:100vh;width:auto;height:auto;display:block";
	document.body.append(canvas);
	let player;
	try {
		player = await mountPlayer((await load()).default, canvas);
		window.__reelPlayer = player;
	} catch (e) {
		const error = pageError(e, "setup-failed");
		if (error.message.startsWith("composition: ")) error.code = "composition-invalid";
		window.__reelError = error;
		post({
			type: "error",
			error
		});
		return;
	}
	post({
		type: "ready",
		config: player.config,
		ms: Math.round(performance.now() - t0)
	});
	let wantedFrame = null;
	let pendingOverrides = null;
	let clearAll = false;
	let clearIds = null;
	let busy = false;
	const pump = async () => {
		if (busy) return;
		busy = true;
		while (wantedFrame !== null || pendingOverrides !== null || clearAll || clearIds !== null) {
			const f = wantedFrame;
			const ovs = pendingOverrides;
			const doClearAll = clearAll;
			const doClearIds = clearIds;
			wantedFrame = null;
			pendingOverrides = null;
			clearAll = false;
			clearIds = null;
			try {
				let drawn = null;
				if (doClearAll) drawn = await player.clearOverrides();
				else if (doClearIds) drawn = await player.clearOverrides(doClearIds);
				if (ovs) drawn = await player.setOverrides(ovs);
				if (f !== null) drawn = await player.draw(f);
				if (drawn) post({
					type: "drawn",
					frame: drawn.frame,
					warnings: drawn.warnings,
					ms: drawn.ms
				});
			} catch (e) {
				post({
					type: "error",
					error: pageError(e, "pose-failed")
				});
			}
		}
		busy = false;
	};
	addEventListener("message", (e) => {
		const m = e.data?.reel;
		if (!m || typeof m.type !== "string") return;
		if (m.type === "draw") {
			wantedFrame = m.frame;
			pump();
			return;
		}
		if (m.type === "override") {
			const batch = [];
			if (m.overrides?.length) batch.push(...m.overrides);
			if (m.nodeId !== void 0 && m.props !== void 0) batch.push({
				nodeId: m.nodeId,
				props: m.props
			});
			if (!batch.length) return;
			pendingOverrides = pendingOverrides ? [...pendingOverrides, ...batch] : batch;
			pump();
			return;
		}
		if (m.type === "clear-overrides") {
			if (m.nodeIds?.length) {
				const drop = new Set(m.nodeIds);
				if (pendingOverrides) {
					pendingOverrides = pendingOverrides.filter((o) => !drop.has(o.nodeId));
					if (!pendingOverrides.length) pendingOverrides = null;
				}
				if (!clearAll) clearIds = clearIds ? [...clearIds, ...m.nodeIds] : [...m.nodeIds];
			} else {
				pendingOverrides = null;
				clearIds = null;
				clearAll = true;
			}
			pump();
			return;
		}
		if (m.type === "inspect") {
			const i0 = performance.now();
			player.inspect(m.frame).then((snapshot) => post({
				type: "inspected",
				requestId: m.requestId,
				snapshot,
				ms: Math.round(performance.now() - i0)
			})).catch((err) => post({
				type: "error",
				error: pageError(err, "pose-failed")
			}));
			return;
		}
		if (m.type === "capture") player.capture(m.format ?? "bitmap", m.mimeType, m.quality).then((cap) => {
			const transfer = [];
			if (cap.bitmap) transfer.push(cap.bitmap);
			if (cap.rgba) transfer.push(cap.rgba);
			post({
				type: "captured",
				requestId: m.requestId,
				frame: cap.frame,
				width: cap.width,
				height: cap.height,
				...cap.bitmap ? { bitmap: cap.bitmap } : {},
				...cap.rgba ? { rgba: cap.rgba } : {},
				...cap.blob ? { blob: cap.blob } : {}
			}, transfer);
		}).catch((err) => post({
			type: "error",
			error: pageError(err, "render-failed")
		}));
	});
}

// packages/reel/src/core/interpolate.ts
/**
* Maps `input` from `inputRange` to `outputRange` piece by piece: `interpolate(frame, [0, 30],
* [0, 1])` fades in over the first second at 30 fps. The input range must increase; both ranges
* have the same length (2 or more).
*/
function interpolate(input, inputRange, outputRange, options = {}) {
	const n = inputRange.length;
	if (n < 2 || n !== outputRange.length) throw new Error(`interpolate: ranges need the same length, 2 or more (got ${n} and ${outputRange.length})`);
	for (let i = 1; i < n; i++) if (!(inputRange[i] > inputRange[i - 1])) throw new Error(`interpolate: inputRange must increase (${inputRange.join(", ")})`);
	const left = options.extrapolateLeft ?? "clamp";
	const right = options.extrapolateRight ?? "clamp";
	if (input < inputRange[0]) {
		if (left === "clamp") return outputRange[0];
		if (left === "identity") return input;
	}
	if (input > inputRange[n - 1]) {
		if (right === "clamp") return outputRange[n - 1];
		if (right === "identity") return input;
	}
	let i = 1;
	while (i < n - 1 && input > inputRange[i]) i++;
	const x0 = inputRange[i - 1];
	const x1 = inputRange[i];
	const y0 = outputRange[i - 1];
	const y1 = outputRange[i];
	let t = (input - x0) / (x1 - x0);
	if (options.easing && t >= 0 && t <= 1) t = options.easing(t);
	return y0 + (y1 - y0) * t;
}
var init_interpolate = __esmMin((() => {}));

// packages/reel/src/core/spring.ts
/**
* The value of a damped spring released from `from` toward `to` with no velocity, at `frame`.
* Closed form (no stepping), so any frame costs the same and gives the same value.
*/
function spring({ frame, fps, config = {}, from = 0, to = 1, delay = 0 }) {
	const m = config.mass ?? 1;
	const k = config.stiffness ?? 100;
	const c = config.damping ?? 10;
	if (!(m > 0) || !(k > 0) || !(c >= 0)) throw new Error("spring: mass and stiffness must be > 0, damping >= 0");
	const t = Math.max(0, frame - delay) / fps;
	const w0 = Math.sqrt(k / m);
	const zeta = c / (2 * Math.sqrt(k * m));
	let x;
	if (zeta < 1) {
		const wd = w0 * Math.sqrt(1 - zeta * zeta);
		x = Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + zeta * w0 / wd * Math.sin(wd * t));
	} else if (zeta === 1) x = Math.exp(-w0 * t) * (1 + w0 * t);
	else {
		const s = w0 * Math.sqrt(zeta * zeta - 1);
		const r1 = -zeta * w0 + s;
		const r2 = -zeta * w0 - s;
		x = (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
	}
	return to + (from - to) * x;
}
var init_spring = __esmMin((() => {}));

// packages/reel/src/index.ts
var init_src = __esmMin((() => {
	/* @__PURE__ */ init_interpolate();
	/* @__PURE__ */ init_spring();
	/* @__PURE__ */ init_sequence();
}));

// node_modules/.pnpm/react@19.3.1/node_modules/react/cjs/react.production.js
/**
* @license React
* react.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_PORTAL_TYPE = Symbol.for("react.portal");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
	var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
	var REACT_CONSUMER_TYPE = Symbol.for("react.consumer");
	var REACT_CONTEXT_TYPE = Symbol.for("react.context");
	var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
	var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
	var REACT_MEMO_TYPE = Symbol.for("react.memo");
	var REACT_LAZY_TYPE = Symbol.for("react.lazy");
	var REACT_ACTIVITY_TYPE = Symbol.for("react.activity");
	var REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition");
	var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
	function getIteratorFn(maybeIterable) {
		if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
		maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
		return "function" === typeof maybeIterable ? maybeIterable : null;
	}
	var ReactNoopUpdateQueue = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	};
	var assign = Object.assign;
	var emptyObject = {};
	function Component(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	Component.prototype.isReactComponent = {};
	Component.prototype.setState = function(partialState, callback) {
		if ("object" !== typeof partialState && "function" !== typeof partialState && null != partialState) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, partialState, callback, "setState");
	};
	Component.prototype.forceUpdate = function(callback) {
		this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
	};
	function ComponentDummy() {}
	ComponentDummy.prototype = Component.prototype;
	function PureComponent(props, context, updater) {
		this.props = props;
		this.context = context;
		this.refs = emptyObject;
		this.updater = updater || ReactNoopUpdateQueue;
	}
	var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
	pureComponentPrototype.constructor = PureComponent;
	assign(pureComponentPrototype, Component.prototype);
	pureComponentPrototype.isPureReactComponent = !0;
	var isArrayImpl = Array.isArray;
	function noop() {}
	var ReactSharedInternals = {
		H: null,
		A: null,
		T: null,
		S: null
	};
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	function ReactElement(type, key, props) {
		var refProp = props.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== refProp ? refProp : null,
			props
		};
	}
	function cloneAndReplaceKey(oldElement, newKey) {
		return ReactElement(oldElement.type, newKey, oldElement.props);
	}
	function isValidElement(object) {
		return "object" === typeof object && null !== object && object.$$typeof === REACT_ELEMENT_TYPE;
	}
	function escape(key) {
		var escaperLookup = {
			"=": "=0",
			":": "=2"
		};
		return "$" + key.replace(/[=:]/g, function(match) {
			return escaperLookup[match];
		});
	}
	var userProvidedKeyEscapeRegex = /\/+/g;
	function getElementKey(element, index) {
		return "object" === typeof element && null !== element && null != element.key ? escape("" + element.key) : index.toString(36);
	}
	function resolveThenable(thenable) {
		switch (thenable.status) {
			case "fulfilled": return thenable.value;
			case "rejected": throw thenable.reason;
			default: switch ("string" === typeof thenable.status ? thenable.then(noop, noop) : (thenable.status = "pending", thenable.then(function(fulfilledValue) {
				"pending" === thenable.status && (thenable.status = "fulfilled", thenable.value = fulfilledValue);
			}, function(error) {
				"pending" === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			})), thenable.status) {
				case "fulfilled": return thenable.value;
				case "rejected": throw thenable.reason;
			}
		}
		throw thenable;
	}
	function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
		var type = typeof children;
		if ("undefined" === type || "boolean" === type) children = null;
		var invokeCallback = !1;
		if (null === children) invokeCallback = !0;
		else switch (type) {
			case "bigint":
			case "string":
			case "number":
				invokeCallback = !0;
				break;
			case "object": switch (children.$$typeof) {
				case REACT_ELEMENT_TYPE:
				case REACT_PORTAL_TYPE:
					invokeCallback = !0;
					break;
				case REACT_LAZY_TYPE: return invokeCallback = children._init, mapIntoArray(invokeCallback(children._payload), array, escapedPrefix, nameSoFar, callback);
			}
		}
		if (invokeCallback) return callback = callback(children), invokeCallback = "" === nameSoFar ? "." + getElementKey(children, 0) : nameSoFar, isArrayImpl(callback) ? (escapedPrefix = "", null != invokeCallback && (escapedPrefix = invokeCallback.replace(userProvidedKeyEscapeRegex, "$&/") + "/"), mapIntoArray(callback, array, escapedPrefix, "", function(c) {
			return c;
		})) : null != callback && (isValidElement(callback) && (callback = cloneAndReplaceKey(callback, escapedPrefix + (null == callback.key || children && children.key === callback.key ? "" : ("" + callback.key).replace(userProvidedKeyEscapeRegex, "$&/") + "/") + invokeCallback)), array.push(callback)), 1;
		invokeCallback = 0;
		var nextNamePrefix = "" === nameSoFar ? "." : nameSoFar + ":";
		if (isArrayImpl(children)) for (var i = 0; i < children.length; i++) nameSoFar = children[i], type = nextNamePrefix + getElementKey(nameSoFar, i), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if (i = getIteratorFn(children), "function" === typeof i) for (children = i.call(children), i = 0; !(nameSoFar = children.next()).done;) nameSoFar = nameSoFar.value, type = nextNamePrefix + getElementKey(nameSoFar, i++), invokeCallback += mapIntoArray(nameSoFar, array, escapedPrefix, type, callback);
		else if ("object" === type) {
			if ("function" === typeof children.then) return mapIntoArray(resolveThenable(children), array, escapedPrefix, nameSoFar, callback);
			array = String(children);
			throw Error("Objects are not valid as a React child (found: " + ("[object Object]" === array ? "object with keys {" + Object.keys(children).join(", ") + "}" : array) + "). If you meant to render a collection of children, use an array instead.");
		}
		return invokeCallback;
	}
	function mapChildren(children, func, context) {
		if (null == children) return children;
		var result = [], count = 0;
		mapIntoArray(children, result, "", "", function(child) {
			return func.call(context, child, count++);
		});
		return result;
	}
	function lazyInitializer(payload) {
		if (-1 === payload._status) {
			var thenable = (0, payload._result)();
			thenable.then(function(moduleObject) {
				if (0 === payload._status || -1 === payload._status) payload._status = 1, payload._result = moduleObject, void 0 === thenable.status && (thenable.status = "fulfilled", thenable.value = moduleObject);
			}, function(error) {
				if (0 === payload._status || -1 === payload._status) payload._status = 2, payload._result = error, void 0 === thenable.status && (thenable.status = "rejected", thenable.reason = error);
			});
			-1 === payload._status && (payload._status = 0, payload._result = thenable);
		}
		if (1 === payload._status) return payload._result.default;
		throw payload._result;
	}
	var reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
		if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
			var event = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
				error
			});
			if (!window.dispatchEvent(event)) return;
		} else if ("object" === typeof process && "function" === typeof process.emit) {
			process.emit("uncaughtException", error);
			return;
		}
		console.error(error);
	};
	function startTransition(scope) {
		var prevTransition = ReactSharedInternals.T, currentTransition = {};
		currentTransition.types = null !== prevTransition ? prevTransition.types : null;
		ReactSharedInternals.T = currentTransition;
		try {
			var returnValue = scope(), onStartTransitionFinish = ReactSharedInternals.S;
			null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
			"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && returnValue.then(noop, reportGlobalError);
		} catch (error) {
			reportGlobalError(error);
		} finally {
			null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
		}
	}
	function addTransitionType(type) {
		var transition = ReactSharedInternals.T;
		if (null !== transition) {
			var transitionTypes = transition.types;
			null === transitionTypes ? transition.types = [type] : -1 === transitionTypes.indexOf(type) && transitionTypes.push(type);
		} else startTransition(addTransitionType.bind(null, type));
	}
	var Children = {
		map: mapChildren,
		forEach: function(children, forEachFunc, forEachContext) {
			mapChildren(children, function() {
				forEachFunc.apply(this, arguments);
			}, forEachContext);
		},
		count: function(children) {
			var n = 0;
			mapChildren(children, function() {
				n++;
			});
			return n;
		},
		toArray: function(children) {
			return mapChildren(children, function(child) {
				return child;
			}) || [];
		},
		only: function(children) {
			if (!isValidElement(children)) throw Error("React.Children.only expected to receive a single React element child.");
			return children;
		}
	};
	exports.Activity = REACT_ACTIVITY_TYPE;
	exports.Children = Children;
	exports.Component = Component;
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.Profiler = REACT_PROFILER_TYPE;
	exports.PureComponent = PureComponent;
	exports.StrictMode = REACT_STRICT_MODE_TYPE;
	exports.Suspense = REACT_SUSPENSE_TYPE;
	exports.ViewTransition = REACT_VIEW_TRANSITION_TYPE;
	exports.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = ReactSharedInternals;
	exports.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(size) {
			return ReactSharedInternals.H.useMemoCache(size);
		}
	};
	exports.addTransitionType = addTransitionType;
	exports.cache = function(fn) {
		return function() {
			return fn.apply(null, arguments);
		};
	};
	exports.cacheSignal = function() {
		return null;
	};
	exports.cloneElement = function(element, config, children) {
		if (null === element || void 0 === element) throw Error("The argument must be a React element, but you passed " + element + ".");
		var props = assign({}, element.props), key = element.key;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) !hasOwnProperty.call(config, propName) || "key" === propName || "__self" === propName || "__source" === propName || "ref" === propName && void 0 === config.ref || (props[propName] = config[propName]);
		var propName = arguments.length - 2;
		if (1 === propName) props.children = children;
		else if (1 < propName) {
			for (var childArray = Array(propName), i = 0; i < propName; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		return ReactElement(element.type, key, props);
	};
	exports.createContext = function(defaultValue) {
		defaultValue = {
			$$typeof: REACT_CONTEXT_TYPE,
			_currentValue: defaultValue,
			_currentValue2: defaultValue,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		};
		defaultValue.Provider = defaultValue;
		defaultValue.Consumer = {
			$$typeof: REACT_CONSUMER_TYPE,
			_context: defaultValue
		};
		return defaultValue;
	};
	exports.createElement = function(type, config, children) {
		var propName, props = {}, key = null;
		if (null != config) for (propName in void 0 !== config.key && (key = "" + config.key), config) hasOwnProperty.call(config, propName) && "key" !== propName && "__self" !== propName && "__source" !== propName && (props[propName] = config[propName]);
		var childrenLength = arguments.length - 2;
		if (1 === childrenLength) props.children = children;
		else if (1 < childrenLength) {
			for (var childArray = Array(childrenLength), i = 0; i < childrenLength; i++) childArray[i] = arguments[i + 2];
			props.children = childArray;
		}
		if (type && type.defaultProps) for (propName in childrenLength = type.defaultProps, childrenLength) void 0 === props[propName] && (props[propName] = childrenLength[propName]);
		return ReactElement(type, key, props);
	};
	exports.createRef = function() {
		return { current: null };
	};
	exports.forwardRef = function(render) {
		return {
			$$typeof: REACT_FORWARD_REF_TYPE,
			render
		};
	};
	exports.isValidElement = isValidElement;
	exports.lazy = function(ctor) {
		return {
			$$typeof: REACT_LAZY_TYPE,
			_payload: {
				_status: -1,
				_result: ctor
			},
			_init: lazyInitializer
		};
	};
	exports.memo = function(type, compare) {
		return {
			$$typeof: REACT_MEMO_TYPE,
			type,
			compare: void 0 === compare ? null : compare
		};
	};
	exports.startTransition = startTransition;
	exports.unstable_useCacheRefresh = function() {
		return ReactSharedInternals.H.useCacheRefresh();
	};
	exports.use = function(usable) {
		return ReactSharedInternals.H.use(usable);
	};
	exports.useActionState = function(action, initialState, permalink) {
		return ReactSharedInternals.H.useActionState(action, initialState, permalink);
	};
	exports.useCallback = function(callback, deps) {
		return ReactSharedInternals.H.useCallback(callback, deps);
	};
	exports.useContext = function(Context) {
		return ReactSharedInternals.H.useContext(Context);
	};
	exports.useDebugValue = function() {};
	exports.useDeferredValue = function(value, initialValue) {
		return ReactSharedInternals.H.useDeferredValue(value, initialValue);
	};
	exports.useEffect = function(create, deps) {
		return ReactSharedInternals.H.useEffect(create, deps);
	};
	exports.useEffectEvent = function(callback) {
		return ReactSharedInternals.H.useEffectEvent(callback);
	};
	exports.useId = function() {
		return ReactSharedInternals.H.useId();
	};
	exports.useImperativeHandle = function(ref, create, deps) {
		return ReactSharedInternals.H.useImperativeHandle(ref, create, deps);
	};
	exports.useInsertionEffect = function(create, deps) {
		return ReactSharedInternals.H.useInsertionEffect(create, deps);
	};
	exports.useLayoutEffect = function(create, deps) {
		return ReactSharedInternals.H.useLayoutEffect(create, deps);
	};
	exports.useMemo = function(create, deps) {
		return ReactSharedInternals.H.useMemo(create, deps);
	};
	exports.useOptimistic = function(passthrough, reducer) {
		return ReactSharedInternals.H.useOptimistic(passthrough, reducer);
	};
	exports.useReducer = function(reducer, initialArg, init) {
		return ReactSharedInternals.H.useReducer(reducer, initialArg, init);
	};
	exports.useRef = function(initialValue) {
		return ReactSharedInternals.H.useRef(initialValue);
	};
	exports.useState = function(initialState) {
		return ReactSharedInternals.H.useState(initialState);
	};
	exports.useSyncExternalStore = function(subscribe, getSnapshot, getServerSnapshot) {
		return ReactSharedInternals.H.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
	};
	exports.useTransition = function() {
		return ReactSharedInternals.H.useTransition();
	};
	exports.version = "19.3.1";
}));

// node_modules/.pnpm/react@19.3.1/node_modules/react/index.js
var require_react = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_production();
}));

// node_modules/.pnpm/scheduler@0.28.0/node_modules/scheduler/cjs/scheduler.production.js
/**
* @license React
* scheduler.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_scheduler_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	function push(heap, node) {
		var index = heap.length;
		heap.push(node);
		a: for (; 0 < index;) {
			var parentIndex = index - 1 >>> 1, parent = heap[parentIndex];
			if (0 < compare(parent, node)) heap[parentIndex] = node, heap[index] = parent, index = parentIndex;
			else break a;
		}
	}
	function peek(heap) {
		return 0 === heap.length ? null : heap[0];
	}
	function pop(heap) {
		if (0 === heap.length) return null;
		var first = heap[0], last = heap.pop();
		if (last !== first) {
			heap[0] = last;
			a: for (var index = 0, length = heap.length, halfLength = length >>> 1; index < halfLength;) {
				var leftIndex = 2 * (index + 1) - 1, left = heap[leftIndex], rightIndex = leftIndex + 1, right = heap[rightIndex];
				if (0 > compare(left, last)) rightIndex < length && 0 > compare(right, left) ? (heap[index] = right, heap[rightIndex] = last, index = rightIndex) : (heap[index] = left, heap[leftIndex] = last, index = leftIndex);
				else if (rightIndex < length && 0 > compare(right, last)) heap[index] = right, heap[rightIndex] = last, index = rightIndex;
				else break a;
			}
		}
		return first;
	}
	function compare(a, b) {
		var diff = a.sortIndex - b.sortIndex;
		return 0 !== diff ? diff : a.id - b.id;
	}
	exports.unstable_now = void 0;
	if ("object" === typeof performance && "function" === typeof performance.now) {
		var localPerformance = performance;
		exports.unstable_now = function() {
			return localPerformance.now();
		};
	} else {
		var localDate = Date, initialTime = localDate.now();
		exports.unstable_now = function() {
			return localDate.now() - initialTime;
		};
	}
	var taskQueue = [];
	var timerQueue = [];
	var taskIdCounter = 1;
	var currentTask = null;
	var currentPriorityLevel = 3;
	var isPerformingWork = !1;
	var isHostCallbackScheduled = !1;
	var isHostTimeoutScheduled = !1;
	var needsPaint = !1;
	var localSetTimeout = "function" === typeof setTimeout ? setTimeout : null;
	var localClearTimeout = "function" === typeof clearTimeout ? clearTimeout : null;
	var localSetImmediate = "undefined" !== typeof setImmediate ? setImmediate : null;
	function advanceTimers(currentTime) {
		for (var timer = peek(timerQueue); null !== timer;) {
			if (null === timer.callback) pop(timerQueue);
			else if (timer.startTime <= currentTime) pop(timerQueue), timer.sortIndex = timer.expirationTime, push(taskQueue, timer);
			else break;
			timer = peek(timerQueue);
		}
	}
	function handleTimeout(currentTime) {
		isHostTimeoutScheduled = !1;
		advanceTimers(currentTime);
		if (!isHostCallbackScheduled) if (null !== peek(taskQueue)) isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline());
		else {
			var firstTimer = peek(timerQueue);
			null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
		}
	}
	var isMessageLoopRunning = !1;
	var taskTimeoutID = -1;
	var frameInterval = 5;
	var startTime = -1;
	function shouldYieldToHost() {
		return needsPaint ? !0 : exports.unstable_now() - startTime < frameInterval ? !1 : !0;
	}
	function performWorkUntilDeadline() {
		needsPaint = !1;
		if (isMessageLoopRunning) {
			var currentTime = exports.unstable_now();
			startTime = currentTime;
			var hasMoreWork = !0;
			try {
				a: {
					isHostCallbackScheduled = !1;
					isHostTimeoutScheduled && (isHostTimeoutScheduled = !1, localClearTimeout(taskTimeoutID), taskTimeoutID = -1);
					isPerformingWork = !0;
					var previousPriorityLevel = currentPriorityLevel;
					try {
						b: {
							advanceTimers(currentTime);
							for (currentTask = peek(taskQueue); null !== currentTask && !(currentTask.expirationTime > currentTime && shouldYieldToHost());) {
								var callback = currentTask.callback;
								if ("function" === typeof callback) {
									currentTask.callback = null;
									currentPriorityLevel = currentTask.priorityLevel;
									var continuationCallback = callback(currentTask.expirationTime <= currentTime);
									currentTime = exports.unstable_now();
									if ("function" === typeof continuationCallback) {
										currentTask.callback = continuationCallback;
										advanceTimers(currentTime);
										hasMoreWork = !0;
										break b;
									}
									currentTask === peek(taskQueue) && pop(taskQueue);
									advanceTimers(currentTime);
								} else pop(taskQueue);
								currentTask = peek(taskQueue);
							}
							if (null !== currentTask) hasMoreWork = !0;
							else {
								var firstTimer = peek(timerQueue);
								null !== firstTimer && requestHostTimeout(handleTimeout, firstTimer.startTime - currentTime);
								hasMoreWork = !1;
							}
						}
						break a;
					} finally {
						currentTask = null, currentPriorityLevel = previousPriorityLevel, isPerformingWork = !1;
					}
					hasMoreWork = void 0;
				}
			} finally {
				hasMoreWork ? schedulePerformWorkUntilDeadline() : isMessageLoopRunning = !1;
			}
		}
	}
	var schedulePerformWorkUntilDeadline;
	if ("function" === typeof localSetImmediate) schedulePerformWorkUntilDeadline = function() {
		localSetImmediate(performWorkUntilDeadline);
	};
	else if ("undefined" !== typeof MessageChannel) {
		var channel = new MessageChannel(), port = channel.port2;
		channel.port1.onmessage = performWorkUntilDeadline;
		schedulePerformWorkUntilDeadline = function() {
			port.postMessage(null);
		};
	} else schedulePerformWorkUntilDeadline = function() {
		localSetTimeout(performWorkUntilDeadline, 0);
	};
	function requestHostTimeout(callback, ms) {
		taskTimeoutID = localSetTimeout(function() {
			callback(exports.unstable_now());
		}, ms);
	}
	exports.unstable_IdlePriority = 5;
	exports.unstable_ImmediatePriority = 1;
	exports.unstable_LowPriority = 4;
	exports.unstable_NormalPriority = 3;
	exports.unstable_Profiling = null;
	exports.unstable_UserBlockingPriority = 2;
	exports.unstable_cancelCallback = function(task) {
		task.callback = null;
	};
	exports.unstable_forceFrameRate = function(fps) {
		0 > fps || 125 < fps ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : frameInterval = 0 < fps ? Math.floor(1e3 / fps) : 5;
	};
	exports.unstable_getCurrentPriorityLevel = function() {
		return currentPriorityLevel;
	};
	exports.unstable_next = function(eventHandler) {
		switch (currentPriorityLevel) {
			case 1:
			case 2:
			case 3:
				var priorityLevel = 3;
				break;
			default: priorityLevel = currentPriorityLevel;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_requestPaint = function() {
		needsPaint = !0;
	};
	exports.unstable_runWithPriority = function(priorityLevel, eventHandler) {
		switch (priorityLevel) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: priorityLevel = 3;
		}
		var previousPriorityLevel = currentPriorityLevel;
		currentPriorityLevel = priorityLevel;
		try {
			return eventHandler();
		} finally {
			currentPriorityLevel = previousPriorityLevel;
		}
	};
	exports.unstable_scheduleCallback = function(priorityLevel, callback, options) {
		var currentTime = exports.unstable_now();
		"object" === typeof options && null !== options ? (options = options.delay, options = "number" === typeof options && 0 < options ? currentTime + options : currentTime) : options = currentTime;
		switch (priorityLevel) {
			case 1:
				var timeout = -1;
				break;
			case 2:
				timeout = 250;
				break;
			case 5:
				timeout = 0x3fffffff;
				break;
			case 4:
				timeout = 1e4;
				break;
			default: timeout = 5e3;
		}
		timeout = options + timeout;
		priorityLevel = {
			id: taskIdCounter++,
			callback,
			priorityLevel,
			startTime: options,
			expirationTime: timeout,
			sortIndex: -1
		};
		options > currentTime ? (priorityLevel.sortIndex = options, push(timerQueue, priorityLevel), null === peek(taskQueue) && priorityLevel === peek(timerQueue) && (isHostTimeoutScheduled ? (localClearTimeout(taskTimeoutID), taskTimeoutID = -1) : isHostTimeoutScheduled = !0, requestHostTimeout(handleTimeout, options - currentTime))) : (priorityLevel.sortIndex = timeout, push(taskQueue, priorityLevel), isHostCallbackScheduled || isPerformingWork || (isHostCallbackScheduled = !0, isMessageLoopRunning || (isMessageLoopRunning = !0, schedulePerformWorkUntilDeadline())));
		return priorityLevel;
	};
	exports.unstable_shouldYield = shouldYieldToHost;
	exports.unstable_wrapCallback = function(callback) {
		var parentPriorityLevel = currentPriorityLevel;
		return function() {
			var previousPriorityLevel = currentPriorityLevel;
			currentPriorityLevel = parentPriorityLevel;
			try {
				return callback.apply(this, arguments);
			} finally {
				currentPriorityLevel = previousPriorityLevel;
			}
		};
	};
}));

// node_modules/.pnpm/scheduler@0.28.0/node_modules/scheduler/index.js
var require_scheduler = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_scheduler_production();
}));

// node_modules/.pnpm/react-reconciler@0.34.0_react@19.3.1/node_modules/react-reconciler/cjs/react-reconciler.production.js
/**
* @license React
* react-reconciler.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_reconciler_production = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = function($$$config) {
		function createFiber(tag, pendingProps, key, mode) {
			return new FiberNode(tag, pendingProps, key, mode);
		}
		function noop() {}
		function formatProdErrorMessage(code) {
			var url = "https://react.dev/errors/" + code;
			if (1 < arguments.length) {
				url += "?args[]=" + encodeURIComponent(arguments[1]);
				for (var i = 2; i < arguments.length; i++) url += "&args[]=" + encodeURIComponent(arguments[i]);
			}
			return "Minified React error #" + code + "; visit " + url + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
		}
		function getNearestMountedFiber(fiber) {
			for (var node = fiber, nextNode = node; nextNode && !nextNode.alternate;) node = nextNode, 0 !== (node.flags & 4098) && (fiber = node.return), nextNode = node.return;
			for (; node.return;) node = node.return;
			return 3 === node.tag ? fiber : null;
		}
		function assertIsMounted(fiber) {
			if (getNearestMountedFiber(fiber) !== fiber) throw Error(formatProdErrorMessage(188));
		}
		function findCurrentFiberUsingSlowPath(fiber) {
			var alternate = fiber.alternate;
			if (!alternate) {
				alternate = getNearestMountedFiber(fiber);
				if (null === alternate) throw Error(formatProdErrorMessage(188));
				return alternate !== fiber ? null : fiber;
			}
			for (var a = fiber, b = alternate;;) {
				var parentA = a.return;
				if (null === parentA) break;
				var parentB = parentA.alternate;
				if (null === parentB) {
					b = parentA.return;
					if (null !== b) {
						a = b;
						continue;
					}
					break;
				}
				if (parentA.child === parentB.child) {
					for (parentB = parentA.child; parentB;) {
						if (parentB === a) return assertIsMounted(parentA), fiber;
						if (parentB === b) return assertIsMounted(parentA), alternate;
						parentB = parentB.sibling;
					}
					throw Error(formatProdErrorMessage(188));
				}
				if (a.return !== b.return) a = parentA, b = parentB;
				else {
					for (var didFindChild = !1, child$0 = parentA.child; child$0;) {
						if (child$0 === a) {
							didFindChild = !0;
							a = parentA;
							b = parentB;
							break;
						}
						if (child$0 === b) {
							didFindChild = !0;
							b = parentA;
							a = parentB;
							break;
						}
						child$0 = child$0.sibling;
					}
					if (!didFindChild) {
						for (child$0 = parentB.child; child$0;) {
							if (child$0 === a) {
								didFindChild = !0;
								a = parentB;
								b = parentA;
								break;
							}
							if (child$0 === b) {
								didFindChild = !0;
								b = parentB;
								a = parentA;
								break;
							}
							child$0 = child$0.sibling;
						}
						if (!didFindChild) throw Error(formatProdErrorMessage(189));
					}
				}
				if (a.alternate !== b) throw Error(formatProdErrorMessage(190));
			}
			if (3 !== a.tag) throw Error(formatProdErrorMessage(188));
			return a.stateNode.current === a ? fiber : alternate;
		}
		function findCurrentHostFiberImpl(node) {
			var tag = node.tag;
			if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return node;
			for (node = node.child; null !== node;) {
				tag = findCurrentHostFiberImpl(node);
				if (null !== tag) return tag;
				node = node.sibling;
			}
			return null;
		}
		function findCurrentHostFiberWithNoPortalsImpl(node) {
			var tag = node.tag;
			if (5 === tag || 26 === tag || 27 === tag || 6 === tag) return node;
			for (node = node.child; null !== node;) {
				if (4 !== node.tag && (tag = findCurrentHostFiberWithNoPortalsImpl(node), null !== tag)) return tag;
				node = node.sibling;
			}
			return null;
		}
		function getIteratorFn(maybeIterable) {
			if (null === maybeIterable || "object" !== typeof maybeIterable) return null;
			maybeIterable = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable["@@iterator"];
			return "function" === typeof maybeIterable ? maybeIterable : null;
		}
		function getComponentNameFromType(type) {
			if (null == type) return null;
			if ("function" === typeof type) return type.$$typeof === REACT_CLIENT_REFERENCE ? null : type.displayName || type.name || null;
			if ("string" === typeof type) return type;
			switch (type) {
				case REACT_FRAGMENT_TYPE: return "Fragment";
				case REACT_PROFILER_TYPE: return "Profiler";
				case REACT_STRICT_MODE_TYPE: return "StrictMode";
				case REACT_SUSPENSE_TYPE: return "Suspense";
				case REACT_SUSPENSE_LIST_TYPE: return "SuspenseList";
				case REACT_ACTIVITY_TYPE: return "Activity";
				case REACT_VIEW_TRANSITION_TYPE: return "ViewTransition";
			}
			if ("object" === typeof type) switch (type.$$typeof) {
				case REACT_PORTAL_TYPE: return "Portal";
				case REACT_CONTEXT_TYPE: return type.displayName || "Context";
				case REACT_CONSUMER_TYPE: return (type._context.displayName || "Context") + ".Consumer";
				case REACT_FORWARD_REF_TYPE:
					var innerType = type.render;
					type = type.displayName;
					type || (type = innerType.displayName || innerType.name || "", type = "" !== type ? "ForwardRef(" + type + ")" : "ForwardRef");
					return type;
				case REACT_MEMO_TYPE: return innerType = type.displayName || null, null !== innerType ? innerType : getComponentNameFromType(type.type) || "Memo";
				case REACT_LAZY_TYPE:
					innerType = type._payload;
					type = type._init;
					try {
						return getComponentNameFromType(type(innerType));
					} catch (x) {}
			}
			return null;
		}
		function createCursor(defaultValue) {
			return { current: defaultValue };
		}
		function pop(cursor) {
			0 > index$jscomp$0 || (cursor.current = valueStack[index$jscomp$0], valueStack[index$jscomp$0] = null, index$jscomp$0--);
		}
		function push(cursor, value) {
			index$jscomp$0++;
			valueStack[index$jscomp$0] = cursor.current;
			cursor.current = value;
		}
		function clz32Fallback(x) {
			x >>>= 0;
			return 0 === x ? 32 : 31 - (log$1(x) / LN2 | 0) | 0;
		}
		function getHighestPriorityLanes(lanes) {
			var pendingSyncLanes = lanes & 42;
			if (0 !== pendingSyncLanes) return pendingSyncLanes;
			switch (lanes & -lanes) {
				case 1: return 1;
				case 2: return 2;
				case 4: return 4;
				case 8: return 8;
				case 16: return 16;
				case 32: return 32;
				case 64: return 64;
				case 128: return 128;
				case 256:
				case 512:
				case 1024:
				case 2048:
				case 4096:
				case 8192:
				case 16384:
				case 32768:
				case 65536:
				case 131072: return lanes & -lanes;
				case 262144:
				case 524288:
				case 1048576:
				case 2097152: return lanes & 3932160;
				case 4194304:
				case 8388608:
				case 16777216:
				case 33554432: return lanes & 62914560;
				case 67108864: return 67108864;
				case 0x8000000: return 0x8000000;
				case 268435456: return 268435456;
				case 536870912: return 536870912;
				case 0x40000000: return 0;
				default: return lanes;
			}
		}
		function getNextLanes(root, wipLanes, rootHasPendingCommit) {
			var pendingLanes = root.pendingLanes;
			if (0 === pendingLanes) return 0;
			var nextLanes = 0, suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes;
			root = root.warmLanes;
			var nonIdlePendingLanes = pendingLanes & 0x7ffffff;
			0 !== nonIdlePendingLanes ? (pendingLanes = nonIdlePendingLanes & ~suspendedLanes, 0 !== pendingLanes ? nextLanes = getHighestPriorityLanes(pendingLanes) : (pingedLanes &= nonIdlePendingLanes, 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = nonIdlePendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))))) : (nonIdlePendingLanes = pendingLanes & ~suspendedLanes, 0 !== nonIdlePendingLanes ? nextLanes = getHighestPriorityLanes(nonIdlePendingLanes) : 0 !== pingedLanes ? nextLanes = getHighestPriorityLanes(pingedLanes) : rootHasPendingCommit || (rootHasPendingCommit = pendingLanes & ~root, 0 !== rootHasPendingCommit && (nextLanes = getHighestPriorityLanes(rootHasPendingCommit))));
			return 0 === nextLanes ? 0 : 0 !== wipLanes && wipLanes !== nextLanes && 0 === (wipLanes & suspendedLanes) && (suspendedLanes = nextLanes & -nextLanes, rootHasPendingCommit = wipLanes & -wipLanes, suspendedLanes >= rootHasPendingCommit || 32 === suspendedLanes && 0 !== (rootHasPendingCommit & 4194048)) ? wipLanes : nextLanes;
		}
		function checkIfRootIsPrerendering(root, renderLanes) {
			return 0 === (root.pendingLanes & ~(root.suspendedLanes & ~root.pingedLanes) & renderLanes);
		}
		function getEntangledLanes(root, renderLanes) {
			0 !== (renderLanes & 8) && (renderLanes |= renderLanes & 32);
			var allEntangledLanes = root.entangledLanes;
			if (0 !== allEntangledLanes) for (root = root.entanglements, allEntangledLanes &= renderLanes; 0 < allEntangledLanes;) {
				var index$2 = 31 - clz32(allEntangledLanes), lane = 1 << index$2;
				renderLanes |= root[index$2];
				allEntangledLanes &= ~lane;
			}
			return renderLanes;
		}
		function computeExpirationTime(lane, currentTime) {
			switch (lane) {
				case 1:
				case 2:
				case 4:
				case 8:
				case 64: return currentTime + 250;
				case 16:
				case 32:
				case 128:
				case 256:
				case 512:
				case 1024:
				case 2048:
				case 4096:
				case 8192:
				case 16384:
				case 32768:
				case 65536:
				case 131072:
				case 262144:
				case 524288:
				case 1048576:
				case 2097152: return currentTime + 5e3;
				case 4194304:
				case 8388608:
				case 16777216:
				case 33554432: return -1;
				case 67108864:
				case 0x8000000:
				case 268435456:
				case 536870912:
				case 0x40000000: return -1;
				default: return -1;
			}
		}
		function claimNextRetryLane() {
			var lane = nextRetryLane;
			nextRetryLane <<= 1;
			0 === (nextRetryLane & 62914560) && (nextRetryLane = 4194304);
			return lane;
		}
		function createLaneMap(initial) {
			for (var laneMap = [], i = 0; 31 > i; i++) laneMap.push(initial);
			return laneMap;
		}
		function markRootUpdated$1(root, updateLane) {
			root.pendingLanes |= updateLane;
			268435456 !== updateLane && (root.suspendedLanes = 0, root.pingedLanes = 0, root.warmLanes = 0);
		}
		function markRootFinished(root, finishedLanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes) {
			var previouslyPendingLanes = root.pendingLanes;
			root.pendingLanes = remainingLanes;
			root.suspendedLanes = 0;
			root.pingedLanes = 0;
			root.warmLanes = 0;
			root.expiredLanes &= remainingLanes;
			root.entangledLanes &= remainingLanes;
			root.errorRecoveryDisabledLanes &= remainingLanes;
			root.shellSuspendCounter = 0;
			var entanglements = root.entanglements, expirationTimes = root.expirationTimes, hiddenUpdates = root.hiddenUpdates;
			for (remainingLanes = previouslyPendingLanes & ~remainingLanes; 0 < remainingLanes;) {
				var index$5 = 31 - clz32(remainingLanes), lane = 1 << index$5;
				entanglements[index$5] = 0;
				expirationTimes[index$5] = -1;
				var hiddenUpdatesForLane = hiddenUpdates[index$5];
				if (null !== hiddenUpdatesForLane) for (hiddenUpdates[index$5] = null, index$5 = 0; index$5 < hiddenUpdatesForLane.length; index$5++) {
					var update = hiddenUpdatesForLane[index$5];
					null !== update && (update.lane &= -536870913);
				}
				remainingLanes &= ~lane;
			}
			0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, 0);
			0 !== suspendedRetryLanes && 0 === updatedLanes && 0 !== root.tag && (root.suspendedLanes |= suspendedRetryLanes & ~(previouslyPendingLanes & ~finishedLanes));
		}
		function markSpawnedDeferredLane(root, spawnedLane, entangledLanes) {
			root.pendingLanes |= spawnedLane;
			root.suspendedLanes &= ~spawnedLane;
			var spawnedLaneIndex = 31 - clz32(spawnedLane);
			root.entangledLanes |= spawnedLane;
			root.entanglements[spawnedLaneIndex] = root.entanglements[spawnedLaneIndex] | 0x40000000 | entangledLanes & 261930;
		}
		function markRootEntangled(root, entangledLanes) {
			var rootEntangledLanes = root.entangledLanes |= entangledLanes;
			for (root = root.entanglements; rootEntangledLanes;) {
				var index$6 = 31 - clz32(rootEntangledLanes), lane = 1 << index$6;
				lane & entangledLanes | root[index$6] & entangledLanes && (root[index$6] |= entangledLanes);
				rootEntangledLanes &= ~lane;
			}
		}
		function getBumpedLaneForHydration(root, renderLanes) {
			var renderLane = renderLanes & -renderLanes;
			renderLane = 0 !== (renderLane & 42) ? 1 : getBumpedLaneForHydrationByLane(renderLane);
			return 0 !== (renderLane & (root.suspendedLanes | renderLanes)) ? 0 : renderLane;
		}
		function getBumpedLaneForHydrationByLane(lane) {
			switch (lane) {
				case 2:
					lane = 1;
					break;
				case 8:
					lane = 4;
					break;
				case 32:
					lane = 16;
					break;
				case 256:
				case 512:
				case 1024:
				case 2048:
				case 4096:
				case 8192:
				case 16384:
				case 32768:
				case 65536:
				case 131072:
				case 262144:
				case 524288:
				case 1048576:
				case 2097152:
				case 4194304:
				case 8388608:
				case 16777216:
				case 33554432:
					lane = 128;
					break;
				case 268435456:
					lane = 0x8000000;
					break;
				default: lane = 0;
			}
			return lane;
		}
		function lanesToEventPriority(lanes) {
			lanes &= -lanes;
			return 2 < lanes ? 8 < lanes ? 0 !== (lanes & 0x7ffffff) ? 32 : 268435456 : 8 : 2;
		}
		function setIsStrictModeForDevtools(newIsStrictMode) {
			"function" === typeof log && unstable_setDisableYieldValue(newIsStrictMode);
			if (injectedHook && "function" === typeof injectedHook.setStrictMode) try {
				injectedHook.setStrictMode(rendererID, newIsStrictMode);
			} catch (err) {}
		}
		function getViewTransitionName(props, instance) {
			if (null != props.name && "auto" !== props.name) return props.name;
			if (null !== instance.autoName) return instance.autoName;
			props = pendingEffectsRoot.identifierPrefix;
			var globalClientId = globalClientIdCounter$1++;
			props = "_" + props + "t_" + globalClientId.toString(32) + "_";
			return instance.autoName = props;
		}
		function getClassNameByType(classByType) {
			if (null == classByType || "string" === typeof classByType) return classByType;
			var className = null, activeTypes = pendingTransitionTypes;
			if (null !== activeTypes) for (var i = 0; i < activeTypes.length; i++) {
				var match = classByType[activeTypes[i]];
				if (null != match) {
					if ("none" === match) return "none";
					className = null == className ? match : className + (" " + match);
				}
			}
			return null == className ? classByType.default : className;
		}
		function getViewTransitionClassName(defaultClass, eventClass) {
			defaultClass = getClassNameByType(defaultClass);
			eventClass = getClassNameByType(eventClass);
			return null == eventClass ? "auto" === defaultClass ? null : defaultClass : "auto" === eventClass ? null : eventClass;
		}
		function is(x, y) {
			return x === y && (0 !== x || 1 / x === 1 / y) || x !== x && y !== y;
		}
		function describeBuiltInComponentFrame(name) {
			if (void 0 === prefix) try {
				throw Error();
			} catch (x) {
				var match = x.stack.trim().match(/\n( *(at )?)/);
				prefix = match && match[1] || "";
				suffix = -1 < x.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < x.stack.indexOf("@") ? "@unknown:0:0" : "";
			}
			return "\n" + prefix + name + suffix;
		}
		function describeNativeComponentFrame(fn, construct) {
			if (!fn || reentry) return "";
			reentry = !0;
			var previousPrepareStackTrace = Error.prepareStackTrace;
			Error.prepareStackTrace = void 0;
			try {
				var RunInRootFrame = { DetermineComponentFrameRoot: function() {
					try {
						if (construct) {
							var Fake = function() {
								throw Error();
							};
							Object.defineProperty(Fake.prototype, "props", { set: function() {
								throw Error();
							} });
							if ("object" === typeof Reflect && Reflect.construct) {
								try {
									Reflect.construct(Fake, []);
								} catch (x) {
									var control = x;
								}
								Reflect.construct(fn, [], Fake);
							} else {
								try {
									Fake.call();
								} catch (x$8) {
									control = x$8;
								}
								Fake = !1;
								try {
									var prevProps = Object.getOwnPropertyDescriptor(fn.prototype, "props");
									Object.defineProperty(fn.prototype, "props", {
										configurable: !0,
										set: function() {
											throw Error();
										}
									});
									Fake = !0;
									new fn();
								} finally {
									Fake && (void 0 !== prevProps ? Object.defineProperty(fn.prototype, "props", prevProps) : delete fn.prototype.props);
								}
							}
						} else {
							try {
								throw Error();
							} catch (x$9) {
								control = x$9;
							}
							(Fake = fn()) && "function" === typeof Fake.catch && Fake.catch(function() {});
						}
					} catch (sample) {
						if (sample && control && "string" === typeof sample.stack) return [sample.stack, control.stack];
					}
					return [null, null];
				} };
				RunInRootFrame.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
				var namePropDescriptor = Object.getOwnPropertyDescriptor(RunInRootFrame.DetermineComponentFrameRoot, "name");
				namePropDescriptor && namePropDescriptor.configurable && Object.defineProperty(RunInRootFrame.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
				var _RunInRootFrame$Deter = RunInRootFrame.DetermineComponentFrameRoot(), sampleStack = _RunInRootFrame$Deter[0], controlStack = _RunInRootFrame$Deter[1];
				if (sampleStack && controlStack) {
					var sampleLines = sampleStack.split("\n"), controlLines = controlStack.split("\n");
					for (namePropDescriptor = RunInRootFrame = 0; RunInRootFrame < sampleLines.length && !sampleLines[RunInRootFrame].includes("DetermineComponentFrameRoot");) RunInRootFrame++;
					for (; namePropDescriptor < controlLines.length && !controlLines[namePropDescriptor].includes("DetermineComponentFrameRoot");) namePropDescriptor++;
					if (RunInRootFrame === sampleLines.length || namePropDescriptor === controlLines.length) for (RunInRootFrame = sampleLines.length - 1, namePropDescriptor = controlLines.length - 1; 1 <= RunInRootFrame && 0 <= namePropDescriptor && sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor];) namePropDescriptor--;
					for (; 1 <= RunInRootFrame && 0 <= namePropDescriptor; RunInRootFrame--, namePropDescriptor--) if (sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
						if (1 !== RunInRootFrame || 1 !== namePropDescriptor) do
							if (RunInRootFrame--, namePropDescriptor--, 0 > namePropDescriptor || sampleLines[RunInRootFrame] !== controlLines[namePropDescriptor]) {
								var frame = "\n" + sampleLines[RunInRootFrame].replace(" at new ", " at ");
								fn.displayName && frame.includes("<anonymous>") && (frame = frame.replace("<anonymous>", fn.displayName));
								return frame;
							}
						while (1 <= RunInRootFrame && 0 <= namePropDescriptor);
						break;
					}
				}
			} finally {
				reentry = !1, Error.prepareStackTrace = previousPrepareStackTrace;
			}
			return (previousPrepareStackTrace = fn ? fn.displayName || fn.name : "") ? describeBuiltInComponentFrame(previousPrepareStackTrace) : "";
		}
		function describeFiber(fiber, childFiber) {
			switch (fiber.tag) {
				case 26:
				case 27:
				case 5: return describeBuiltInComponentFrame(fiber.type);
				case 16: return describeBuiltInComponentFrame("Lazy");
				case 13: return fiber.child !== childFiber && null !== childFiber ? describeBuiltInComponentFrame("Suspense Fallback") : describeBuiltInComponentFrame("Suspense");
				case 19: return describeBuiltInComponentFrame("SuspenseList");
				case 0:
				case 15: return describeNativeComponentFrame(fiber.type, !1);
				case 11: return describeNativeComponentFrame(fiber.type.render, !1);
				case 1: return describeNativeComponentFrame(fiber.type, !0);
				case 31: return describeBuiltInComponentFrame("Activity");
				case 30: return describeBuiltInComponentFrame("ViewTransition");
				default: return "";
			}
		}
		function getStackByFiberInDevAndProd(workInProgress) {
			try {
				var info = "", previous = null;
				do
					info += describeFiber(workInProgress, previous), previous = workInProgress, workInProgress = workInProgress.return;
				while (workInProgress);
				return info;
			} catch (x) {
				return "\nError generating stack: " + x.message + "\n" + x.stack;
			}
		}
		function createCapturedValueAtFiber(value, source) {
			if ("object" === typeof value && null !== value) {
				var existing = CapturedStacks.get(value);
				if (void 0 !== existing) return existing;
				source = {
					value,
					source,
					stack: getStackByFiberInDevAndProd(source)
				};
				CapturedStacks.set(value, source);
				return source;
			}
			return {
				value,
				source,
				stack: getStackByFiberInDevAndProd(source)
			};
		}
		function pushTreeFork(workInProgress, totalChildren) {
			forkStack[forkStackIndex++] = treeForkCount;
			forkStack[forkStackIndex++] = treeForkProvider;
			treeForkProvider = workInProgress;
			treeForkCount = totalChildren;
		}
		function pushTreeId(workInProgress, totalChildren, index) {
			idStack[idStackIndex++] = treeContextId;
			idStack[idStackIndex++] = treeContextOverflow;
			idStack[idStackIndex++] = treeContextProvider;
			treeContextProvider = workInProgress;
			var baseIdWithLeadingBit = treeContextId;
			workInProgress = treeContextOverflow;
			var baseLength = 32 - clz32(baseIdWithLeadingBit) - 1;
			baseIdWithLeadingBit &= ~(1 << baseLength);
			index += 1;
			var length = 32 - clz32(totalChildren) + baseLength;
			if (30 < length) {
				var numberOfOverflowBits = baseLength - baseLength % 5;
				length = (baseIdWithLeadingBit & (1 << numberOfOverflowBits) - 1).toString(32);
				baseIdWithLeadingBit >>= numberOfOverflowBits;
				baseLength -= numberOfOverflowBits;
				treeContextId = 1 << 32 - clz32(totalChildren) + baseLength | index << baseLength | baseIdWithLeadingBit;
				treeContextOverflow = length + workInProgress;
			} else treeContextId = 1 << length | index << baseLength | baseIdWithLeadingBit, treeContextOverflow = workInProgress;
		}
		function pushMaterializedTreeId(workInProgress) {
			null !== workInProgress.return && (pushTreeFork(workInProgress, 1), pushTreeId(workInProgress, 1, 0));
		}
		function popTreeContext(workInProgress) {
			for (; workInProgress === treeForkProvider;) treeForkProvider = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null, treeForkCount = forkStack[--forkStackIndex], forkStack[forkStackIndex] = null;
			for (; workInProgress === treeContextProvider;) treeContextProvider = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextOverflow = idStack[--idStackIndex], idStack[idStackIndex] = null, treeContextId = idStack[--idStackIndex], idStack[idStackIndex] = null;
		}
		function restoreSuspendedTreeContext(workInProgress, suspendedContext) {
			idStack[idStackIndex++] = treeContextId;
			idStack[idStackIndex++] = treeContextOverflow;
			idStack[idStackIndex++] = treeContextProvider;
			treeContextId = suspendedContext.id;
			treeContextOverflow = suspendedContext.overflow;
			treeContextProvider = workInProgress;
		}
		function pushHostContainer(fiber, nextRootInstance) {
			push(rootInstanceStackCursor, nextRootInstance);
			push(contextFiberStackCursor, fiber);
			push(contextStackCursor, null);
			fiber = getRootHostContext(nextRootInstance);
			pop(contextStackCursor);
			push(contextStackCursor, fiber);
		}
		function popHostContainer() {
			pop(contextStackCursor);
			pop(contextFiberStackCursor);
			pop(rootInstanceStackCursor);
		}
		function pushHostContext(fiber) {
			var stateHook = fiber.memoizedState;
			null !== stateHook && (stateHook = stateHook.memoizedState, isPrimaryRenderer ? HostTransitionContext._currentValue = stateHook : HostTransitionContext._currentValue2 = stateHook, push(hostTransitionProviderCursor, fiber));
			stateHook = contextStackCursor.current;
			var nextContext = getChildHostContext(stateHook, fiber.type);
			stateHook !== nextContext && (push(contextFiberStackCursor, fiber), push(contextStackCursor, nextContext));
		}
		function popHostContext(fiber) {
			contextFiberStackCursor.current === fiber && (pop(contextStackCursor), pop(contextFiberStackCursor));
			hostTransitionProviderCursor.current === fiber && (pop(hostTransitionProviderCursor), isPrimaryRenderer ? HostTransitionContext._currentValue = NotPendingTransition : HostTransitionContext._currentValue2 = NotPendingTransition);
		}
		function throwOnHydrationMismatch(fiber) {
			queueHydrationError(createCapturedValueAtFiber(Error(formatProdErrorMessage(418, 1 < arguments.length && void 0 !== arguments[1] && arguments[1] ? "text" : "HTML", "")), fiber));
			throw HydrationMismatchException;
		}
		function prepareToHydrateHostInstance(fiber, hostContext) {
			if (!supportsHydration) throw Error(formatProdErrorMessage(175));
			hydrateInstance(fiber.stateNode, fiber.type, fiber.memoizedProps, hostContext, fiber) || throwOnHydrationMismatch(fiber, !0);
		}
		function popToNextHostParent(fiber) {
			for (hydrationParentFiber = fiber.return; hydrationParentFiber;) switch (hydrationParentFiber.tag) {
				case 5:
				case 31:
				case 13:
					rootOrSingletonContext = !1;
					return;
				case 27:
				case 3:
					rootOrSingletonContext = !0;
					return;
				default: hydrationParentFiber = hydrationParentFiber.return;
			}
		}
		function popHydrationState(fiber) {
			if (!supportsHydration || fiber !== hydrationParentFiber) return !1;
			if (!isHydrating) return popToNextHostParent(fiber), isHydrating = !0, !1;
			var tag = fiber.tag;
			supportsSingletons ? 3 !== tag && 27 !== tag && (5 !== tag || shouldDeleteUnhydratedTailInstances(fiber.type) && !shouldSetTextContent(fiber.type, fiber.memoizedProps)) && nextHydratableInstance && throwOnHydrationMismatch(fiber) : 3 !== tag && (5 !== tag || shouldDeleteUnhydratedTailInstances(fiber.type) && !shouldSetTextContent(fiber.type, fiber.memoizedProps)) && nextHydratableInstance && throwOnHydrationMismatch(fiber);
			popToNextHostParent(fiber);
			if (13 === tag) {
				if (!supportsHydration) throw Error(formatProdErrorMessage(316));
				fiber = fiber.memoizedState;
				fiber = null !== fiber ? fiber.dehydrated : null;
				if (!fiber) throw Error(formatProdErrorMessage(317));
				nextHydratableInstance = getNextHydratableInstanceAfterSuspenseInstance(fiber);
			} else if (31 === tag) {
				fiber = fiber.memoizedState;
				fiber = null !== fiber ? fiber.dehydrated : null;
				if (!fiber) throw Error(formatProdErrorMessage(317));
				nextHydratableInstance = getNextHydratableInstanceAfterActivityInstance(fiber);
			} else nextHydratableInstance = supportsSingletons && 27 === tag ? getNextHydratableSiblingAfterSingleton(fiber.type, nextHydratableInstance) : hydrationParentFiber ? getNextHydratableSibling(fiber.stateNode) : null;
			return !0;
		}
		function resetHydrationState() {
			supportsHydration && (nextHydratableInstance = hydrationParentFiber = null, isHydrating = !1);
		}
		function upgradeHydrationErrorsToRecoverable() {
			var queuedErrors = hydrationErrors;
			null !== queuedErrors && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = queuedErrors : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, queuedErrors), hydrationErrors = null);
			return queuedErrors;
		}
		function queueHydrationError(error) {
			null === hydrationErrors ? hydrationErrors = [error] : hydrationErrors.push(error);
		}
		function pushProvider(providerFiber, context, nextValue) {
			isPrimaryRenderer ? (push(valueCursor, context._currentValue), context._currentValue = nextValue) : (push(valueCursor, context._currentValue2), context._currentValue2 = nextValue);
		}
		function popProvider(context) {
			var currentValue = valueCursor.current;
			isPrimaryRenderer ? context._currentValue = currentValue : context._currentValue2 = currentValue;
			pop(valueCursor);
		}
		function scheduleContextWorkOnParentPath(parent, renderLanes, propagationRoot) {
			for (; null !== parent;) {
				var alternate = parent.alternate;
				(parent.childLanes & renderLanes) !== renderLanes ? (parent.childLanes |= renderLanes, null !== alternate && (alternate.childLanes |= renderLanes)) : null !== alternate && (alternate.childLanes & renderLanes) !== renderLanes && (alternate.childLanes |= renderLanes);
				if (parent === propagationRoot) break;
				parent = parent.return;
			}
		}
		function propagateContextChanges(workInProgress, contexts, renderLanes, forcePropagateEntireTree) {
			var fiber = workInProgress.child;
			null !== fiber && (fiber.return = workInProgress);
			for (; null !== fiber;) {
				var list = fiber.dependencies;
				if (null !== list) {
					var nextFiber = fiber.child;
					list = list.firstContext;
					a: for (; null !== list;) {
						var dependency = list;
						list = fiber;
						for (var i = 0; i < contexts.length; i++) if (dependency.context === contexts[i]) {
							list.lanes |= renderLanes;
							dependency = list.alternate;
							null !== dependency && (dependency.lanes |= renderLanes);
							scheduleContextWorkOnParentPath(list.return, renderLanes, workInProgress);
							forcePropagateEntireTree || (nextFiber = null);
							break a;
						}
						list = dependency.next;
					}
				} else if (18 === fiber.tag) {
					nextFiber = fiber.return;
					if (null === nextFiber) throw Error(formatProdErrorMessage(341));
					nextFiber.lanes |= renderLanes;
					list = nextFiber.alternate;
					null !== list && (list.lanes |= renderLanes);
					scheduleContextWorkOnParentPath(nextFiber, renderLanes, workInProgress);
					nextFiber = null;
				} else 13 === fiber.tag && null !== fiber.memoizedState && null === fiber.memoizedState.dehydrated ? (fiber.lanes |= renderLanes, nextFiber = fiber.alternate, null !== nextFiber && (nextFiber.lanes |= renderLanes), scheduleContextWorkOnParentPath(fiber.return, renderLanes, workInProgress), nextFiber = fiber.child, nextFiber = null !== nextFiber ? nextFiber.sibling : null) : nextFiber = fiber.child;
				if (null !== nextFiber) nextFiber.return = fiber;
				else for (nextFiber = fiber; null !== nextFiber;) {
					if (nextFiber === workInProgress) {
						nextFiber = null;
						break;
					}
					fiber = nextFiber.sibling;
					if (null !== fiber) {
						fiber.return = nextFiber.return;
						nextFiber = fiber;
						break;
					}
					nextFiber = nextFiber.return;
				}
				fiber = nextFiber;
			}
		}
		function propagateParentContextChanges(current, workInProgress, renderLanes, forcePropagateEntireTree) {
			current = null;
			for (var parent = workInProgress, isInsidePropagationBailout = !1; null !== parent;) {
				if (!isInsidePropagationBailout) {
					if (0 !== (parent.flags & 524288)) isInsidePropagationBailout = !0;
					else if (0 !== (parent.flags & 262144)) break;
				}
				if (10 === parent.tag) {
					var currentParent = parent.alternate;
					if (null === currentParent) throw Error(formatProdErrorMessage(387));
					currentParent = currentParent.memoizedProps;
					if (null !== currentParent) {
						var context = parent.type;
						objectIs(parent.pendingProps.value, currentParent.value) || (null !== current ? current.push(context) : current = [context]);
					}
				} else if (parent === hostTransitionProviderCursor.current) {
					currentParent = parent.alternate;
					if (null === currentParent) throw Error(formatProdErrorMessage(387));
					currentParent.memoizedState.memoizedState !== parent.memoizedState.memoizedState && (null !== current ? current.push(HostTransitionContext) : current = [HostTransitionContext]);
				}
				parent = parent.return;
			}
			null !== current && propagateContextChanges(workInProgress, current, renderLanes, forcePropagateEntireTree);
			workInProgress.flags |= 262144;
			return null !== current;
		}
		function checkIfContextChanged(currentDependencies) {
			for (currentDependencies = currentDependencies.firstContext; null !== currentDependencies;) {
				var context = currentDependencies.context;
				if (!objectIs(isPrimaryRenderer ? context._currentValue : context._currentValue2, currentDependencies.memoizedValue)) return !0;
				currentDependencies = currentDependencies.next;
			}
			return !1;
		}
		function prepareToReadContext(workInProgress) {
			currentlyRenderingFiber$1 = workInProgress;
			lastContextDependency = null;
			workInProgress = workInProgress.dependencies;
			null !== workInProgress && (workInProgress.firstContext = null);
		}
		function readContext(context) {
			return readContextForConsumer(currentlyRenderingFiber$1, context);
		}
		function readContextDuringReconciliation(consumer, context) {
			null === currentlyRenderingFiber$1 && prepareToReadContext(consumer);
			return readContextForConsumer(consumer, context);
		}
		function readContextForConsumer(consumer, context) {
			var value = isPrimaryRenderer ? context._currentValue : context._currentValue2;
			context = {
				context,
				memoizedValue: value,
				next: null
			};
			if (null === lastContextDependency) {
				if (null === consumer) throw Error(formatProdErrorMessage(308));
				lastContextDependency = context;
				consumer.dependencies = {
					lanes: 0,
					firstContext: context
				};
				consumer.flags |= 524288;
			} else lastContextDependency = lastContextDependency.next = context;
			return value;
		}
		function createCache() {
			return {
				controller: new AbortControllerLocal(),
				data: /* @__PURE__ */ new Map(),
				refCount: 0
			};
		}
		function releaseCache(cache) {
			cache.refCount--;
			0 === cache.refCount && scheduleCallback$2(NormalPriority, function() {
				cache.controller.abort();
			});
		}
		function queueTransitionTypes(root, transitionTypes) {
			if (0 !== (root.pendingLanes & 4194048)) {
				var queued = root.transitionTypes;
				null === queued && (queued = root.transitionTypes = []);
				for (root = 0; root < transitionTypes.length; root++) {
					var transitionType = transitionTypes[root];
					-1 === queued.indexOf(transitionType) && queued.push(transitionType);
				}
			}
		}
		function claimQueuedTransitionTypes(root) {
			var claimed = root.transitionTypes;
			root.transitionTypes = null;
			return claimed;
		}
		function noop$1() {}
		function ensureRootIsScheduled(root) {
			root !== lastScheduledRoot && null === root.next && (null === lastScheduledRoot ? firstScheduledRoot = lastScheduledRoot = root : lastScheduledRoot = lastScheduledRoot.next = root);
			mightHavePendingSyncWork = !0;
			didScheduleMicrotask || (didScheduleMicrotask = !0, scheduleImmediateRootScheduleTask());
		}
		function flushSyncWorkAcrossRoots_impl(syncTransitionLanes, onlyLegacy) {
			if (!isFlushingWork && mightHavePendingSyncWork) {
				isFlushingWork = !0;
				do {
					var didPerformSomeWork = !1;
					for (var root = firstScheduledRoot; null !== root;) {
						if (!onlyLegacy) if (0 !== syncTransitionLanes) {
							var pendingLanes = root.pendingLanes;
							if (0 === pendingLanes) var JSCompiler_inline_result = 0;
							else {
								var suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes;
								JSCompiler_inline_result = (1 << 31 - clz32(42 | syncTransitionLanes) + 1) - 1;
								JSCompiler_inline_result &= pendingLanes & ~(suspendedLanes & ~pingedLanes);
								JSCompiler_inline_result = JSCompiler_inline_result & 0xc000095 ? JSCompiler_inline_result & 0xc000095 | 1 : JSCompiler_inline_result ? JSCompiler_inline_result | 2 : 0;
							}
							0 !== JSCompiler_inline_result && (didPerformSomeWork = !0, performSyncWorkOnRoot(root, JSCompiler_inline_result));
						} else JSCompiler_inline_result = workInProgressRootRenderLanes, JSCompiler_inline_result = getNextLanes(root, root === workInProgressRoot ? JSCompiler_inline_result : 0, null !== root.cancelPendingCommit || root.timeoutHandle !== noTimeout), 0 === (JSCompiler_inline_result & 3) || checkIfRootIsPrerendering(root, JSCompiler_inline_result) || (didPerformSomeWork = !0, performSyncWorkOnRoot(root, JSCompiler_inline_result));
						root = root.next;
					}
				} while (didPerformSomeWork);
				isFlushingWork = !1;
			}
		}
		function processRootScheduleInImmediateTask() {
			processRootScheduleInMicrotask();
		}
		function processRootScheduleInMicrotask() {
			mightHavePendingSyncWork = didScheduleMicrotask = !1;
			var syncTransitionLanes = 0;
			0 !== currentEventTransitionLane && shouldAttemptEagerTransition() && (syncTransitionLanes = currentEventTransitionLane);
			for (var currentTime = now(), prev = null, root = firstScheduledRoot; null !== root;) {
				var next = root.next, nextLanes = scheduleTaskForRootDuringMicrotask(root, currentTime);
				if (0 === nextLanes) root.next = null, null === prev ? firstScheduledRoot = next : prev.next = next, null === next && (lastScheduledRoot = prev);
				else if (prev = root, 0 !== syncTransitionLanes || 0 !== (nextLanes & 3)) mightHavePendingSyncWork = !0;
				root = next;
			}
			0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus || flushSyncWorkAcrossRoots_impl(syncTransitionLanes, !1);
			0 !== currentEventTransitionLane && (currentEventTransitionLane = 0);
		}
		function scheduleTaskForRootDuringMicrotask(root, currentTime) {
			for (var suspendedLanes = root.suspendedLanes, pingedLanes = root.pingedLanes, expirationTimes = root.expirationTimes, lanes = root.pendingLanes & -62914561; 0 < lanes;) {
				var index$3 = 31 - clz32(lanes), lane = 1 << index$3, expirationTime = expirationTimes[index$3];
				if (-1 === expirationTime) {
					if (0 === (lane & suspendedLanes) || 0 !== (lane & pingedLanes)) expirationTimes[index$3] = computeExpirationTime(lane, currentTime);
				} else expirationTime <= currentTime && (root.expiredLanes |= lane);
				lanes &= ~lane;
			}
			currentTime = workInProgressRoot;
			suspendedLanes = workInProgressRootRenderLanes;
			suspendedLanes = getNextLanes(root, root === currentTime ? suspendedLanes : 0, null !== root.cancelPendingCommit || root.timeoutHandle !== noTimeout);
			pingedLanes = root.callbackNode;
			if (0 === suspendedLanes || root === currentTime && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) return null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes), root.callbackNode = null, root.callbackPriority = 0;
			if (0 === (suspendedLanes & 3) || checkIfRootIsPrerendering(root, suspendedLanes)) {
				currentTime = suspendedLanes & -suspendedLanes;
				if (currentTime === root.callbackPriority) return currentTime;
				null !== pingedLanes && cancelCallback$1(pingedLanes);
				switch (lanesToEventPriority(suspendedLanes)) {
					case 2:
					case 8:
						suspendedLanes = UserBlockingPriority;
						break;
					case 32:
						suspendedLanes = NormalPriority$1;
						break;
					case 268435456:
						suspendedLanes = IdlePriority;
						break;
					default: suspendedLanes = NormalPriority$1;
				}
				pingedLanes = performWorkOnRootViaSchedulerTask.bind(null, root);
				suspendedLanes = scheduleCallback$3(suspendedLanes, pingedLanes);
				root.callbackPriority = currentTime;
				root.callbackNode = suspendedLanes;
				return currentTime;
			}
			null !== pingedLanes && null !== pingedLanes && cancelCallback$1(pingedLanes);
			root.callbackPriority = 2;
			root.callbackNode = null;
			return 2;
		}
		function performWorkOnRootViaSchedulerTask(root, didTimeout) {
			if (0 !== pendingEffectsStatus && 5 !== pendingEffectsStatus) return root.callbackNode = null, root.callbackPriority = 0, null;
			var originalCallbackNode = root.callbackNode;
			if (flushPendingEffects() && root.callbackNode !== originalCallbackNode) return null;
			var workInProgressRootRenderLanes$jscomp$0 = workInProgressRootRenderLanes;
			workInProgressRootRenderLanes$jscomp$0 = getNextLanes(root, root === workInProgressRoot ? workInProgressRootRenderLanes$jscomp$0 : 0, null !== root.cancelPendingCommit || root.timeoutHandle !== noTimeout);
			if (0 === workInProgressRootRenderLanes$jscomp$0) return null;
			performWorkOnRoot(root, workInProgressRootRenderLanes$jscomp$0, didTimeout);
			scheduleTaskForRootDuringMicrotask(root, now());
			return null != root.callbackNode && root.callbackNode === originalCallbackNode ? performWorkOnRootViaSchedulerTask.bind(null, root) : null;
		}
		function performSyncWorkOnRoot(root, lanes) {
			if (flushPendingEffects()) return null;
			performWorkOnRoot(root, lanes, !0);
		}
		function scheduleImmediateRootScheduleTask() {
			supportsMicrotasks ? scheduleMicrotask(function() {
				0 !== (executionContext & 6) ? scheduleCallback$3(ImmediatePriority, processRootScheduleInImmediateTask) : processRootScheduleInMicrotask();
			}) : scheduleCallback$3(ImmediatePriority, processRootScheduleInImmediateTask);
		}
		function requestTransitionLane() {
			if (0 === currentEventTransitionLane) {
				var actionScopeLane = currentEntangledLane;
				0 === actionScopeLane && (actionScopeLane = nextTransitionUpdateLane, nextTransitionUpdateLane <<= 1, 0 === (nextTransitionUpdateLane & 261888) && (nextTransitionUpdateLane = 256));
				currentEventTransitionLane = actionScopeLane;
			}
			return currentEventTransitionLane;
		}
		function entangleAsyncAction(transition, thenable) {
			if (null === currentEntangledListeners) {
				var entangledListeners = currentEntangledListeners = [];
				currentEntangledPendingCount = 0;
				currentEntangledLane = requestTransitionLane();
				currentEntangledActionThenable = {
					status: "pending",
					value: void 0,
					then: function(resolve) {
						entangledListeners.push(resolve);
					}
				};
			}
			currentEntangledPendingCount++;
			thenable.then(pingEngtangledActionScope, pingEngtangledActionScope);
			return thenable;
		}
		function pingEngtangledActionScope() {
			if (0 === --currentEntangledPendingCount && (entangledTransitionTypes = null, null !== currentEntangledListeners)) {
				null !== currentEntangledActionThenable && (currentEntangledActionThenable.status = "fulfilled");
				var listeners = currentEntangledListeners;
				currentEntangledListeners = null;
				currentEntangledLane = 0;
				currentEntangledActionThenable = null;
				for (var i = 0; i < listeners.length; i++) (0, listeners[i])();
			}
		}
		function chainThenableValue(thenable, result) {
			var listeners = [], thenableWithOverride = {
				status: "pending",
				value: null,
				reason: null,
				then: function(resolve) {
					listeners.push(resolve);
				}
			};
			thenable.then(function() {
				thenableWithOverride.status = "fulfilled";
				thenableWithOverride.value = result;
				for (var i = 0; i < listeners.length; i++) (0, listeners[i])(result);
			}, function(error) {
				thenableWithOverride.status = "rejected";
				thenableWithOverride.reason = error;
				for (error = 0; error < listeners.length; error++) (0, listeners[error])(void 0);
			});
			return thenableWithOverride;
		}
		function peekCacheFromPool() {
			var cacheResumedFromPreviousRender = resumedCache.current;
			return null !== cacheResumedFromPreviousRender ? cacheResumedFromPreviousRender : workInProgressRoot.pooledCache;
		}
		function pushTransition(offscreenWorkInProgress, prevCachePool) {
			null === prevCachePool ? push(resumedCache, resumedCache.current) : push(resumedCache, prevCachePool.pool);
		}
		function getSuspendedCache() {
			var cacheFromPool = peekCacheFromPool();
			return null === cacheFromPool ? null : {
				parent: isPrimaryRenderer ? CacheContext._currentValue : CacheContext._currentValue2,
				pool: cacheFromPool
			};
		}
		function shallowEqual(objA, objB) {
			if (objectIs(objA, objB)) return !0;
			if ("object" !== typeof objA || null === objA || "object" !== typeof objB || null === objB) return !1;
			var keysA = Object.keys(objA), keysB = Object.keys(objB);
			if (keysA.length !== keysB.length) return !1;
			for (keysB = 0; keysB < keysA.length; keysB++) {
				var currentKey = keysA[keysB];
				if (!hasOwnProperty.call(objB, currentKey) || !objectIs(objA[currentKey], objB[currentKey])) return !1;
			}
			return !0;
		}
		function isThenableResolved(thenable) {
			thenable = thenable.status;
			return "fulfilled" === thenable || "rejected" === thenable;
		}
		function trackUsedThenable(thenableState, thenable, index) {
			index = thenableState[index];
			void 0 === index ? thenableState.push(thenable) : index !== thenable && (thenable.then(noop$1, noop$1), thenable = index);
			switch (thenable.status) {
				case "fulfilled": return thenable.value;
				case "rejected":
					thenableState = thenable.reason;
					checkIfUseWrappedInAsyncCatch(thenableState);
					if (void 0 === thenableState && !("reason" in thenable)) throw Error(formatProdErrorMessage(600));
					throw thenableState;
				default:
					if ("string" === typeof thenable.status) thenable.then(noop$1, noop$1);
					else {
						thenableState = workInProgressRoot;
						if (null !== thenableState && 100 < thenableState.shellSuspendCounter) throw Error(formatProdErrorMessage(482));
						thenableState = thenable;
						thenableState.status = "pending";
						thenableState.then(function(fulfilledValue) {
							if ("pending" === thenable.status) {
								var fulfilledThenable = thenable;
								fulfilledThenable.status = "fulfilled";
								fulfilledThenable.value = fulfilledValue;
							}
						}, function(error) {
							if ("pending" === thenable.status) {
								var rejectedThenable = thenable;
								rejectedThenable.status = "rejected";
								rejectedThenable.reason = error;
							}
						});
					}
					switch (thenable.status) {
						case "fulfilled": return thenable.value;
						case "rejected": throw thenableState = thenable.reason, checkIfUseWrappedInAsyncCatch(thenableState), thenableState;
					}
					suspendedThenable = thenable;
					throw SuspenseException;
			}
		}
		function resolveLazy(lazyType) {
			try {
				return (0, lazyType._init)(lazyType._payload);
			} catch (x) {
				if (null !== x && "object" === typeof x && "function" === typeof x.then) throw suspendedThenable = x, SuspenseException;
				throw x;
			}
		}
		function getSuspendedThenable() {
			if (null === suspendedThenable) throw Error(formatProdErrorMessage(459));
			var thenable = suspendedThenable;
			suspendedThenable = null;
			return thenable;
		}
		function checkIfUseWrappedInAsyncCatch(rejectedReason) {
			if (rejectedReason === SuspenseException || rejectedReason === SuspenseActionException) throw Error(formatProdErrorMessage(483));
		}
		function unwrapThenable(thenable) {
			var index = thenableIndexCounter$1;
			thenableIndexCounter$1 += 1;
			null === thenableState$1 && (thenableState$1 = []);
			return trackUsedThenable(thenableState$1, thenable, index);
		}
		function coerceRef(workInProgress, element) {
			element = element.props.ref;
			workInProgress.ref = void 0 !== element ? element : null;
		}
		function throwOnInvalidObjectTypeImpl(returnFiber, newChild) {
			if (newChild.$$typeof === REACT_LEGACY_ELEMENT_TYPE) throw Error(formatProdErrorMessage(525));
			returnFiber = Object.prototype.toString.call(newChild);
			throw Error(formatProdErrorMessage(31, "[object Object]" === returnFiber ? "object with keys {" + Object.keys(newChild).join(", ") + "}" : returnFiber));
		}
		function createChildReconciler(shouldTrackSideEffects) {
			function deleteChild(returnFiber, childToDelete) {
				if (shouldTrackSideEffects) {
					var deletions = returnFiber.deletions;
					null === deletions ? (returnFiber.deletions = [childToDelete], returnFiber.flags |= 16) : deletions.push(childToDelete);
				}
			}
			function deleteRemainingChildren(returnFiber, currentFirstChild) {
				if (!shouldTrackSideEffects) return null;
				for (; null !== currentFirstChild;) deleteChild(returnFiber, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
				return null;
			}
			function mapRemainingChildren(currentFirstChild) {
				for (var existingChildren = /* @__PURE__ */ new Map(); null !== currentFirstChild;) null === currentFirstChild.key ? existingChildren.set(currentFirstChild.index, currentFirstChild) : existingChildren.set(currentFirstChild.key, currentFirstChild), currentFirstChild = currentFirstChild.sibling;
				return existingChildren;
			}
			function useFiber(fiber, pendingProps) {
				fiber = createWorkInProgress(fiber, pendingProps);
				fiber.index = 0;
				fiber.sibling = null;
				return fiber;
			}
			function placeChild(newFiber, lastPlacedIndex, newIndex) {
				newFiber.index = newIndex;
				if (!shouldTrackSideEffects) return newFiber.flags |= 1048576, lastPlacedIndex;
				newIndex = newFiber.alternate;
				if (null !== newIndex) return newIndex = newIndex.index, newIndex < lastPlacedIndex ? (newFiber.flags |= 2, lastPlacedIndex) : newIndex;
				newFiber.flags |= 0x8000002;
				return lastPlacedIndex;
			}
			function placeSingleChild(newFiber) {
				shouldTrackSideEffects && null === newFiber.alternate && (newFiber.flags |= 0x8000002);
				return newFiber;
			}
			function updateTextNode(returnFiber, current, textContent, lanes) {
				if (null === current || 6 !== current.tag) return current = createFiberFromText(textContent, returnFiber.mode, lanes), current.return = returnFiber, current;
				current = useFiber(current, textContent);
				current.return = returnFiber;
				return current;
			}
			function updateElement(returnFiber, current, element, lanes) {
				var elementType = element.type;
				if (elementType === REACT_FRAGMENT_TYPE) return returnFiber = updateFragment(returnFiber, current, element.props.children, lanes, element.key), coerceRef(returnFiber, element), returnFiber;
				if (null !== current && (current.elementType === elementType || "object" === typeof elementType && null !== elementType && elementType.$$typeof === REACT_LAZY_TYPE && resolveLazy(elementType) === current.type)) return current = useFiber(current, element.props), coerceRef(current, element), current.return = returnFiber, current;
				current = createFiberFromTypeAndProps(element.type, element.key, element.props, null, returnFiber.mode, lanes);
				coerceRef(current, element);
				current.return = returnFiber;
				return current;
			}
			function updatePortal(returnFiber, current, portal, lanes) {
				if (null === current || 4 !== current.tag || current.stateNode.containerInfo !== portal.containerInfo || current.stateNode.implementation !== portal.implementation) return current = createFiberFromPortal(portal, returnFiber.mode, lanes), current.return = returnFiber, current;
				current = useFiber(current, portal.children || []);
				current.return = returnFiber;
				return current;
			}
			function updateFragment(returnFiber, current, fragment, lanes, key) {
				if (null === current || 7 !== current.tag) return current = createFiberFromFragment(fragment, returnFiber.mode, lanes, key), current.return = returnFiber, current;
				current = useFiber(current, fragment);
				current.return = returnFiber;
				return current;
			}
			function createChild(returnFiber, newChild, lanes) {
				if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return newChild = createFiberFromText("" + newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
				if ("object" === typeof newChild && null !== newChild) {
					switch (newChild.$$typeof) {
						case REACT_ELEMENT_TYPE: return lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, lanes;
						case REACT_PORTAL_TYPE: return newChild = createFiberFromPortal(newChild, returnFiber.mode, lanes), newChild.return = returnFiber, newChild;
						case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), createChild(returnFiber, newChild, lanes);
					}
					if (isArrayImpl(newChild) || getIteratorFn(newChild)) return newChild = createFiberFromFragment(newChild, returnFiber.mode, lanes, null), newChild.return = returnFiber, newChild;
					if ("function" === typeof newChild.then) return createChild(returnFiber, unwrapThenable(newChild), lanes);
					if (newChild.$$typeof === REACT_CONTEXT_TYPE) return createChild(returnFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
					throwOnInvalidObjectTypeImpl(returnFiber, newChild);
				}
				return null;
			}
			function updateSlot(returnFiber, oldFiber, newChild, lanes) {
				var key = null !== oldFiber ? oldFiber.key : null;
				if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return null !== key ? null : updateTextNode(returnFiber, oldFiber, "" + newChild, lanes);
				if ("object" === typeof newChild && null !== newChild) {
					switch (newChild.$$typeof) {
						case REACT_ELEMENT_TYPE: return newChild.key === key ? updateElement(returnFiber, oldFiber, newChild, lanes) : null;
						case REACT_PORTAL_TYPE: return newChild.key === key ? updatePortal(returnFiber, oldFiber, newChild, lanes) : null;
						case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateSlot(returnFiber, oldFiber, newChild, lanes);
					}
					if (isArrayImpl(newChild) || getIteratorFn(newChild)) return null !== key ? null : updateFragment(returnFiber, oldFiber, newChild, lanes, null);
					if ("function" === typeof newChild.then) return updateSlot(returnFiber, oldFiber, unwrapThenable(newChild), lanes);
					if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateSlot(returnFiber, oldFiber, readContextDuringReconciliation(returnFiber, newChild), lanes);
					throwOnInvalidObjectTypeImpl(returnFiber, newChild);
				}
				return null;
			}
			function updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes) {
				if ("string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild) return existingChildren = existingChildren.get(newIdx) || null, updateTextNode(returnFiber, existingChildren, "" + newChild, lanes);
				if ("object" === typeof newChild && null !== newChild) {
					switch (newChild.$$typeof) {
						case REACT_ELEMENT_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updateElement(returnFiber, existingChildren, newChild, lanes);
						case REACT_PORTAL_TYPE: return existingChildren = existingChildren.get(null === newChild.key ? newIdx : newChild.key) || null, updatePortal(returnFiber, existingChildren, newChild, lanes);
						case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), updateFromMap(existingChildren, returnFiber, newIdx, newChild, lanes);
					}
					if (isArrayImpl(newChild) || getIteratorFn(newChild)) return existingChildren = existingChildren.get(newIdx) || null, updateFragment(returnFiber, existingChildren, newChild, lanes, null);
					if ("function" === typeof newChild.then) return updateFromMap(existingChildren, returnFiber, newIdx, unwrapThenable(newChild), lanes);
					if (newChild.$$typeof === REACT_CONTEXT_TYPE) return updateFromMap(existingChildren, returnFiber, newIdx, readContextDuringReconciliation(returnFiber, newChild), lanes);
					throwOnInvalidObjectTypeImpl(returnFiber, newChild);
				}
				return null;
			}
			function reconcileChildrenArray(returnFiber, currentFirstChild, newChildren, lanes) {
				for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null; null !== oldFiber && newIdx < newChildren.length; newIdx++) {
					oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
					var newFiber = updateSlot(returnFiber, oldFiber, newChildren[newIdx], lanes);
					if (null === newFiber) {
						null === oldFiber && (oldFiber = nextOldFiber);
						break;
					}
					shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
					currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
					null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
					previousNewFiber = newFiber;
					oldFiber = nextOldFiber;
				}
				if (newIdx === newChildren.length) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
				if (null === oldFiber) {
					for (; newIdx < newChildren.length; newIdx++) oldFiber = createChild(returnFiber, newChildren[newIdx], lanes), null !== oldFiber && (currentFirstChild = placeChild(oldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = oldFiber : previousNewFiber.sibling = oldFiber, previousNewFiber = oldFiber);
					isHydrating && pushTreeFork(returnFiber, newIdx);
					return resultingFirstChild;
				}
				for (oldFiber = mapRemainingChildren(oldFiber); newIdx < newChildren.length; newIdx++) nextOldFiber = updateFromMap(oldFiber, returnFiber, newIdx, newChildren[newIdx], lanes), null !== nextOldFiber && (shouldTrackSideEffects && (newFiber = nextOldFiber.alternate, null !== newFiber && oldFiber.delete(null === newFiber.key ? newIdx : newFiber.key)), currentFirstChild = placeChild(nextOldFiber, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = nextOldFiber : previousNewFiber.sibling = nextOldFiber, previousNewFiber = nextOldFiber);
				shouldTrackSideEffects && oldFiber.forEach(function(child) {
					return deleteChild(returnFiber, child);
				});
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			function reconcileChildrenIterator(returnFiber, currentFirstChild, newChildren, lanes) {
				if (null == newChildren) throw Error(formatProdErrorMessage(151));
				for (var resultingFirstChild = null, previousNewFiber = null, oldFiber = currentFirstChild, newIdx = currentFirstChild = 0, nextOldFiber = null, step = newChildren.next(); null !== oldFiber && !step.done; newIdx++, step = newChildren.next()) {
					oldFiber.index > newIdx ? (nextOldFiber = oldFiber, oldFiber = null) : nextOldFiber = oldFiber.sibling;
					var newFiber = updateSlot(returnFiber, oldFiber, step.value, lanes);
					if (null === newFiber) {
						null === oldFiber && (oldFiber = nextOldFiber);
						break;
					}
					shouldTrackSideEffects && oldFiber && null === newFiber.alternate && deleteChild(returnFiber, oldFiber);
					currentFirstChild = placeChild(newFiber, currentFirstChild, newIdx);
					null === previousNewFiber ? resultingFirstChild = newFiber : previousNewFiber.sibling = newFiber;
					previousNewFiber = newFiber;
					oldFiber = nextOldFiber;
				}
				if (step.done) return deleteRemainingChildren(returnFiber, oldFiber), isHydrating && pushTreeFork(returnFiber, newIdx), resultingFirstChild;
				if (null === oldFiber) {
					for (; !step.done; newIdx++, step = newChildren.next()) step = createChild(returnFiber, step.value, lanes), null !== step && (currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
					isHydrating && pushTreeFork(returnFiber, newIdx);
					return resultingFirstChild;
				}
				for (oldFiber = mapRemainingChildren(oldFiber); !step.done; newIdx++, step = newChildren.next()) step = updateFromMap(oldFiber, returnFiber, newIdx, step.value, lanes), null !== step && (shouldTrackSideEffects && (nextOldFiber = step.alternate, null !== nextOldFiber && oldFiber.delete(null === nextOldFiber.key ? newIdx : nextOldFiber.key)), currentFirstChild = placeChild(step, currentFirstChild, newIdx), null === previousNewFiber ? resultingFirstChild = step : previousNewFiber.sibling = step, previousNewFiber = step);
				shouldTrackSideEffects && oldFiber.forEach(function(child) {
					return deleteChild(returnFiber, child);
				});
				isHydrating && pushTreeFork(returnFiber, newIdx);
				return resultingFirstChild;
			}
			function reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes) {
				"object" === typeof newChild && null !== newChild && newChild.type === REACT_FRAGMENT_TYPE && null === newChild.key && void 0 === newChild.props.ref && (newChild = newChild.props.children);
				if ("object" === typeof newChild && null !== newChild) {
					switch (newChild.$$typeof) {
						case REACT_ELEMENT_TYPE:
							a: {
								for (var key = newChild.key; null !== currentFirstChild;) {
									if (currentFirstChild.key === key) {
										key = newChild.type;
										if (key === REACT_FRAGMENT_TYPE) {
											if (7 === currentFirstChild.tag) {
												deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
												lanes = useFiber(currentFirstChild, newChild.props.children);
												coerceRef(lanes, newChild);
												lanes.return = returnFiber;
												returnFiber = lanes;
												break a;
											}
										} else if (currentFirstChild.elementType === key || "object" === typeof key && null !== key && key.$$typeof === REACT_LAZY_TYPE && resolveLazy(key) === currentFirstChild.type) {
											deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
											lanes = useFiber(currentFirstChild, newChild.props);
											coerceRef(lanes, newChild);
											lanes.return = returnFiber;
											returnFiber = lanes;
											break a;
										}
										deleteRemainingChildren(returnFiber, currentFirstChild);
										break;
									} else deleteChild(returnFiber, currentFirstChild);
									currentFirstChild = currentFirstChild.sibling;
								}
								newChild.type === REACT_FRAGMENT_TYPE ? (lanes = createFiberFromFragment(newChild.props.children, returnFiber.mode, lanes, newChild.key), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes) : (lanes = createFiberFromTypeAndProps(newChild.type, newChild.key, newChild.props, null, returnFiber.mode, lanes), coerceRef(lanes, newChild), lanes.return = returnFiber, returnFiber = lanes);
							}
							return placeSingleChild(returnFiber);
						case REACT_PORTAL_TYPE:
							a: {
								for (key = newChild.key; null !== currentFirstChild;) {
									if (currentFirstChild.key === key) if (4 === currentFirstChild.tag && currentFirstChild.stateNode.containerInfo === newChild.containerInfo && currentFirstChild.stateNode.implementation === newChild.implementation) {
										deleteRemainingChildren(returnFiber, currentFirstChild.sibling);
										lanes = useFiber(currentFirstChild, newChild.children || []);
										lanes.return = returnFiber;
										returnFiber = lanes;
										break a;
									} else {
										deleteRemainingChildren(returnFiber, currentFirstChild);
										break;
									}
									else deleteChild(returnFiber, currentFirstChild);
									currentFirstChild = currentFirstChild.sibling;
								}
								lanes = createFiberFromPortal(newChild, returnFiber.mode, lanes);
								lanes.return = returnFiber;
								returnFiber = lanes;
							}
							return placeSingleChild(returnFiber);
						case REACT_LAZY_TYPE: return newChild = resolveLazy(newChild), reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
					}
					if (isArrayImpl(newChild)) return reconcileChildrenArray(returnFiber, currentFirstChild, newChild, lanes);
					if (getIteratorFn(newChild)) {
						key = getIteratorFn(newChild);
						if ("function" !== typeof key) throw Error(formatProdErrorMessage(150));
						newChild = key.call(newChild);
						return reconcileChildrenIterator(returnFiber, currentFirstChild, newChild, lanes);
					}
					if ("function" === typeof newChild.then) return reconcileChildFibersImpl(returnFiber, currentFirstChild, unwrapThenable(newChild), lanes);
					if (newChild.$$typeof === REACT_CONTEXT_TYPE) return reconcileChildFibersImpl(returnFiber, currentFirstChild, readContextDuringReconciliation(returnFiber, newChild), lanes);
					throwOnInvalidObjectTypeImpl(returnFiber, newChild);
				}
				return "string" === typeof newChild && "" !== newChild || "number" === typeof newChild || "bigint" === typeof newChild ? (newChild = "" + newChild, null !== currentFirstChild && 6 === currentFirstChild.tag ? (deleteRemainingChildren(returnFiber, currentFirstChild.sibling), lanes = useFiber(currentFirstChild, newChild), lanes.return = returnFiber, returnFiber = lanes) : (deleteRemainingChildren(returnFiber, currentFirstChild), lanes = createFiberFromText(newChild, returnFiber.mode, lanes), lanes.return = returnFiber, returnFiber = lanes), placeSingleChild(returnFiber)) : deleteRemainingChildren(returnFiber, currentFirstChild);
			}
			return function(returnFiber, currentFirstChild, newChild, lanes) {
				try {
					thenableIndexCounter$1 = 0;
					var firstChildFiber = reconcileChildFibersImpl(returnFiber, currentFirstChild, newChild, lanes);
					thenableState$1 = null;
					return firstChildFiber;
				} catch (x) {
					if (x === SuspenseException || x === SuspenseActionException) throw x;
					var fiber = createFiber(29, x, null, returnFiber.mode);
					fiber.lanes = lanes;
					fiber.return = returnFiber;
					return fiber;
				}
			};
		}
		function finishQueueingConcurrentUpdates() {
			for (var endIndex = concurrentQueuesIndex, i = concurrentlyUpdatedLanes = concurrentQueuesIndex = 0; i < endIndex;) {
				var fiber = concurrentQueues[i];
				concurrentQueues[i++] = null;
				var queue = concurrentQueues[i];
				concurrentQueues[i++] = null;
				var update = concurrentQueues[i];
				concurrentQueues[i++] = null;
				var lane = concurrentQueues[i];
				concurrentQueues[i++] = null;
				if (null !== queue && null !== update) {
					var pending = queue.pending;
					null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
					queue.pending = update;
				}
				0 !== lane && markUpdateLaneFromFiberToRoot(fiber, update, lane);
			}
		}
		function enqueueUpdate$1(fiber, queue, update, lane) {
			concurrentQueues[concurrentQueuesIndex++] = fiber;
			concurrentQueues[concurrentQueuesIndex++] = queue;
			concurrentQueues[concurrentQueuesIndex++] = update;
			concurrentQueues[concurrentQueuesIndex++] = lane;
			concurrentlyUpdatedLanes |= lane;
			fiber.lanes |= lane;
			fiber = fiber.alternate;
			null !== fiber && (fiber.lanes |= lane);
		}
		function enqueueConcurrentHookUpdate(fiber, queue, update, lane) {
			enqueueUpdate$1(fiber, queue, update, lane);
			return getRootForUpdatedFiber(fiber);
		}
		function enqueueConcurrentRenderForLane(fiber, lane) {
			enqueueUpdate$1(fiber, null, null, lane);
			return getRootForUpdatedFiber(fiber);
		}
		function markUpdateLaneFromFiberToRoot(sourceFiber, update, lane) {
			sourceFiber.lanes |= lane;
			var alternate = sourceFiber.alternate;
			null !== alternate && (alternate.lanes |= lane);
			for (var isHidden = !1, parent = sourceFiber.return; null !== parent;) parent.childLanes |= lane, alternate = parent.alternate, null !== alternate && (alternate.childLanes |= lane), 22 === parent.tag && (sourceFiber = parent.stateNode, null === sourceFiber || sourceFiber._visibility & 1 || (isHidden = !0)), sourceFiber = parent, parent = parent.return;
			return 3 === sourceFiber.tag ? (parent = sourceFiber.stateNode, isHidden && null !== update && (isHidden = 31 - clz32(lane), sourceFiber = parent.hiddenUpdates, alternate = sourceFiber[isHidden], null === alternate ? sourceFiber[isHidden] = [update] : alternate.push(update), update.lane = lane | 536870912), parent) : null;
		}
		function getRootForUpdatedFiber(sourceFiber) {
			if (50 < nestedUpdateCount) throw nestedUpdateCount = 0, rootWithNestedUpdates = null, Error(formatProdErrorMessage(185));
			for (var parent = sourceFiber.return; null !== parent;) sourceFiber = parent, parent = sourceFiber.return;
			return 3 === sourceFiber.tag ? sourceFiber.stateNode : null;
		}
		function initializeUpdateQueue(fiber) {
			fiber.updateQueue = {
				baseState: fiber.memoizedState,
				firstBaseUpdate: null,
				lastBaseUpdate: null,
				shared: {
					pending: null,
					lanes: 0,
					hiddenCallbacks: null
				},
				callbacks: null
			};
		}
		function cloneUpdateQueue(current, workInProgress) {
			current = current.updateQueue;
			workInProgress.updateQueue === current && (workInProgress.updateQueue = {
				baseState: current.baseState,
				firstBaseUpdate: current.firstBaseUpdate,
				lastBaseUpdate: current.lastBaseUpdate,
				shared: current.shared,
				callbacks: null
			});
		}
		function createUpdate(lane) {
			return {
				lane,
				tag: 0,
				payload: null,
				callback: null,
				next: null
			};
		}
		function enqueueUpdate(fiber, update, lane) {
			var updateQueue = fiber.updateQueue;
			if (null === updateQueue) return null;
			updateQueue = updateQueue.shared;
			if (0 !== (executionContext & 2)) {
				var pending = updateQueue.pending;
				null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
				updateQueue.pending = update;
				update = getRootForUpdatedFiber(fiber);
				markUpdateLaneFromFiberToRoot(fiber, null, lane);
				return update;
			}
			enqueueUpdate$1(fiber, updateQueue, update, lane);
			return getRootForUpdatedFiber(fiber);
		}
		function entangleTransitions(root, fiber, lane) {
			fiber = fiber.updateQueue;
			if (null !== fiber && (fiber = fiber.shared, 0 !== (lane & 4194048))) {
				var queueLanes = fiber.lanes;
				queueLanes &= root.pendingLanes;
				lane |= queueLanes;
				fiber.lanes = lane;
				markRootEntangled(root, lane);
			}
		}
		function enqueueCapturedUpdate(workInProgress, capturedUpdate) {
			var queue = workInProgress.updateQueue, current = workInProgress.alternate;
			if (null !== current && (current = current.updateQueue, queue === current)) {
				var newFirst = null, newLast = null;
				queue = queue.firstBaseUpdate;
				if (null !== queue) {
					do {
						var clone = {
							lane: queue.lane,
							tag: queue.tag,
							payload: queue.payload,
							callback: null,
							next: null
						};
						null === newLast ? newFirst = newLast = clone : newLast = newLast.next = clone;
						queue = queue.next;
					} while (null !== queue);
					null === newLast ? newFirst = newLast = capturedUpdate : newLast = newLast.next = capturedUpdate;
				} else newFirst = newLast = capturedUpdate;
				queue = {
					baseState: current.baseState,
					firstBaseUpdate: newFirst,
					lastBaseUpdate: newLast,
					shared: current.shared,
					callbacks: current.callbacks
				};
				workInProgress.updateQueue = queue;
				return;
			}
			workInProgress = queue.lastBaseUpdate;
			null === workInProgress ? queue.firstBaseUpdate = capturedUpdate : workInProgress.next = capturedUpdate;
			queue.lastBaseUpdate = capturedUpdate;
		}
		function suspendIfUpdateReadFromEntangledAsyncAction() {
			if (didReadFromEntangledAsyncAction) {
				var entangledActionThenable = currentEntangledActionThenable;
				if (null !== entangledActionThenable) throw entangledActionThenable;
			}
		}
		function processUpdateQueue(workInProgress$jscomp$0, props, instance$jscomp$0, renderLanes) {
			didReadFromEntangledAsyncAction = !1;
			var queue = workInProgress$jscomp$0.updateQueue;
			hasForceUpdate = !1;
			var firstBaseUpdate = queue.firstBaseUpdate, lastBaseUpdate = queue.lastBaseUpdate, pendingQueue = queue.shared.pending;
			if (null !== pendingQueue) {
				queue.shared.pending = null;
				var lastPendingUpdate = pendingQueue, firstPendingUpdate = lastPendingUpdate.next;
				lastPendingUpdate.next = null;
				null === lastBaseUpdate ? firstBaseUpdate = firstPendingUpdate : lastBaseUpdate.next = firstPendingUpdate;
				lastBaseUpdate = lastPendingUpdate;
				var current = workInProgress$jscomp$0.alternate;
				null !== current && (current = current.updateQueue, pendingQueue = current.lastBaseUpdate, pendingQueue !== lastBaseUpdate && (null === pendingQueue ? current.firstBaseUpdate = firstPendingUpdate : pendingQueue.next = firstPendingUpdate, current.lastBaseUpdate = lastPendingUpdate));
			}
			if (null !== firstBaseUpdate) {
				var newState = queue.baseState;
				lastBaseUpdate = 0;
				current = firstPendingUpdate = lastPendingUpdate = null;
				pendingQueue = firstBaseUpdate;
				do {
					var updateLane = pendingQueue.lane & -536870913, isHiddenUpdate = updateLane !== pendingQueue.lane;
					if (isHiddenUpdate ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
						0 !== updateLane && updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction = !0);
						null !== current && (current = current.next = {
							lane: 0,
							tag: pendingQueue.tag,
							payload: pendingQueue.payload,
							callback: null,
							next: null
						});
						a: {
							var workInProgress = workInProgress$jscomp$0, update = pendingQueue;
							updateLane = props;
							var instance = instance$jscomp$0;
							switch (update.tag) {
								case 1:
									workInProgress = update.payload;
									if ("function" === typeof workInProgress) {
										newState = workInProgress.call(instance, newState, updateLane);
										break a;
									}
									newState = workInProgress;
									break a;
								case 3: workInProgress.flags = workInProgress.flags & -65537 | 128;
								case 0:
									workInProgress = update.payload;
									updateLane = "function" === typeof workInProgress ? workInProgress.call(instance, newState, updateLane) : workInProgress;
									if (null === updateLane || void 0 === updateLane) break a;
									newState = assign({}, newState, updateLane);
									break a;
								case 2: hasForceUpdate = !0;
							}
						}
						updateLane = pendingQueue.callback;
						null !== updateLane && (workInProgress$jscomp$0.flags |= 64, isHiddenUpdate && (workInProgress$jscomp$0.flags |= 8192), isHiddenUpdate = queue.callbacks, null === isHiddenUpdate ? queue.callbacks = [updateLane] : isHiddenUpdate.push(updateLane));
					} else isHiddenUpdate = {
						lane: updateLane,
						tag: pendingQueue.tag,
						payload: pendingQueue.payload,
						callback: pendingQueue.callback,
						next: null
					}, null === current ? (firstPendingUpdate = current = isHiddenUpdate, lastPendingUpdate = newState) : current = current.next = isHiddenUpdate, lastBaseUpdate |= updateLane;
					pendingQueue = pendingQueue.next;
					if (null === pendingQueue) if (pendingQueue = queue.shared.pending, null === pendingQueue) break;
					else isHiddenUpdate = pendingQueue, pendingQueue = isHiddenUpdate.next, isHiddenUpdate.next = null, queue.lastBaseUpdate = isHiddenUpdate, queue.shared.pending = null;
				} while (1);
				null === current && (lastPendingUpdate = newState);
				queue.baseState = lastPendingUpdate;
				queue.firstBaseUpdate = firstPendingUpdate;
				queue.lastBaseUpdate = current;
				null === firstBaseUpdate && (queue.shared.lanes = 0);
				workInProgressRootSkippedLanes |= lastBaseUpdate;
				workInProgress$jscomp$0.lanes = lastBaseUpdate;
				workInProgress$jscomp$0.memoizedState = newState;
			}
		}
		function callCallback(callback, context) {
			if ("function" !== typeof callback) throw Error(formatProdErrorMessage(191, callback));
			callback.call(context);
		}
		function commitCallbacks(updateQueue, context) {
			var callbacks = updateQueue.callbacks;
			if (null !== callbacks) for (updateQueue.callbacks = null, updateQueue = 0; updateQueue < callbacks.length; updateQueue++) callCallback(callbacks[updateQueue], context);
		}
		function pushHiddenContext(fiber, context) {
			fiber = entangledRenderLanes;
			push(prevEntangledRenderLanesCursor, fiber);
			push(currentTreeHiddenStackCursor, context);
			entangledRenderLanes = fiber | context.baseLanes;
		}
		function reuseHiddenContextOnStack() {
			push(prevEntangledRenderLanesCursor, entangledRenderLanes);
			push(currentTreeHiddenStackCursor, currentTreeHiddenStackCursor.current);
		}
		function popHiddenContext() {
			entangledRenderLanes = prevEntangledRenderLanesCursor.current;
			pop(currentTreeHiddenStackCursor);
			pop(prevEntangledRenderLanesCursor);
		}
		function pushPrimaryTreeSuspenseHandler(handler) {
			var current = handler.alternate;
			push(suspenseStackCursor, suspenseStackCursor.current & 1);
			push(suspenseHandlerStackCursor, handler);
			null === shellBoundary && (null === current || null !== currentTreeHiddenStackCursor.current ? shellBoundary = handler : null !== current.memoizedState && (shellBoundary = handler));
		}
		function pushDehydratedActivitySuspenseHandler(fiber) {
			push(suspenseStackCursor, suspenseStackCursor.current);
			push(suspenseHandlerStackCursor, fiber);
			null === shellBoundary && (shellBoundary = fiber);
		}
		function pushOffscreenSuspenseHandler(fiber) {
			22 === fiber.tag ? (push(suspenseStackCursor, suspenseStackCursor.current), push(suspenseHandlerStackCursor, fiber), null === shellBoundary && (shellBoundary = fiber)) : reuseSuspenseHandlerOnStack();
		}
		function reuseSuspenseHandlerOnStack() {
			push(suspenseStackCursor, suspenseStackCursor.current);
			push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
		}
		function popSuspenseHandler(fiber) {
			pop(suspenseHandlerStackCursor);
			shellBoundary === fiber && (shellBoundary = null);
			pop(suspenseStackCursor);
		}
		function pushSuspenseListContext(fiber, newContext) {
			push(suspenseHandlerStackCursor, suspenseHandlerStackCursor.current);
			push(suspenseStackCursor, newContext);
		}
		function popSuspenseListContext(fiber) {
			pop(suspenseStackCursor);
			pop(suspenseHandlerStackCursor);
			shellBoundary === fiber && (shellBoundary = null);
		}
		function findFirstSuspended(row) {
			for (var node = row; null !== node;) {
				if (13 === node.tag) {
					var state = node.memoizedState;
					if (null !== state && (state = state.dehydrated, null === state || isSuspenseInstancePending(state) || isSuspenseInstanceFallback(state))) return node;
				} else if (19 === node.tag && "independent" !== node.memoizedProps.revealOrder) {
					if (0 !== (node.flags & 128)) return node;
				} else if (null !== node.child) {
					node.child.return = node;
					node = node.child;
					continue;
				}
				if (node === row) break;
				for (; null === node.sibling;) {
					if (null === node.return || node.return === row) return null;
					node = node.return;
				}
				node.sibling.return = node.return;
				node = node.sibling;
			}
			return null;
		}
		function throwInvalidHookError() {
			throw Error(formatProdErrorMessage(321));
		}
		function areHookInputsEqual(nextDeps, prevDeps) {
			if (null === prevDeps) return !1;
			for (var i = 0; i < prevDeps.length && i < nextDeps.length; i++) if (!objectIs(nextDeps[i], prevDeps[i])) return !1;
			return !0;
		}
		function renderWithHooks(current, workInProgress, Component, props, secondArg, nextRenderLanes) {
			renderLanes = nextRenderLanes;
			currentlyRenderingFiber = workInProgress;
			workInProgress.memoizedState = null;
			workInProgress.updateQueue = null;
			workInProgress.lanes = 0;
			ReactSharedInternals.H = null === current || null === current.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate;
			shouldDoubleInvokeUserFnsInHooksDEV = !1;
			nextRenderLanes = Component(props, secondArg);
			shouldDoubleInvokeUserFnsInHooksDEV = !1;
			didScheduleRenderPhaseUpdateDuringThisPass && (nextRenderLanes = renderWithHooksAgain(workInProgress, Component, props, secondArg));
			finishRenderingHooks(current);
			return nextRenderLanes;
		}
		function finishRenderingHooks(current) {
			ReactSharedInternals.H = ContextOnlyDispatcher;
			var didRenderTooFewHooks = null !== currentHook && null !== currentHook.next;
			renderLanes = 0;
			workInProgressHook = currentHook = currentlyRenderingFiber = null;
			didScheduleRenderPhaseUpdate = !1;
			thenableIndexCounter = 0;
			thenableState = null;
			if (didRenderTooFewHooks) throw Error(formatProdErrorMessage(300));
			null === current || didReceiveUpdate || (current = current.dependencies, null !== current && checkIfContextChanged(current) && (didReceiveUpdate = !0));
		}
		function renderWithHooksAgain(workInProgress, Component, props, secondArg) {
			currentlyRenderingFiber = workInProgress;
			var numberOfReRenders = 0;
			do {
				didScheduleRenderPhaseUpdateDuringThisPass && (thenableState = null);
				thenableIndexCounter = 0;
				didScheduleRenderPhaseUpdateDuringThisPass = !1;
				if (25 <= numberOfReRenders) throw Error(formatProdErrorMessage(301));
				numberOfReRenders += 1;
				workInProgressHook = currentHook = null;
				if (null != workInProgress.updateQueue) {
					var children = workInProgress.updateQueue;
					children.lastEffect = null;
					children.events = null;
					children.stores = null;
					null != children.memoCache && (children.memoCache.index = 0);
				}
				ReactSharedInternals.H = HooksDispatcherOnRerender;
				children = Component(props, secondArg);
			} while (didScheduleRenderPhaseUpdateDuringThisPass);
			return children;
		}
		function TransitionAwareHostComponent() {
			var dispatcher = ReactSharedInternals.H, maybeThenable = dispatcher.useState()[0];
			maybeThenable = "function" === typeof maybeThenable.then ? useThenable(maybeThenable) : maybeThenable;
			dispatcher = dispatcher.useState()[0];
			(null !== currentHook ? currentHook.memoizedState : null) !== dispatcher && (currentlyRenderingFiber.flags |= 1024);
			return maybeThenable;
		}
		function checkDidRenderIdHook() {
			var didRenderIdHook = 0 !== localIdCounter;
			localIdCounter = 0;
			return didRenderIdHook;
		}
		function bailoutHooks(current, workInProgress, lanes) {
			workInProgress.updateQueue = current.updateQueue;
			workInProgress.flags &= -2053;
			current.lanes &= ~lanes;
		}
		function resetHooksOnUnwind(workInProgress) {
			if (didScheduleRenderPhaseUpdate) {
				for (workInProgress = workInProgress.memoizedState; null !== workInProgress;) {
					var queue = workInProgress.queue;
					null !== queue && (queue.pending = null);
					workInProgress = workInProgress.next;
				}
				didScheduleRenderPhaseUpdate = !1;
			}
			renderLanes = 0;
			workInProgressHook = currentHook = currentlyRenderingFiber = null;
			didScheduleRenderPhaseUpdateDuringThisPass = !1;
			thenableIndexCounter = localIdCounter = 0;
			thenableState = null;
		}
		function mountWorkInProgressHook() {
			var hook = {
				memoizedState: null,
				baseState: null,
				baseQueue: null,
				queue: null,
				next: null
			};
			null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = hook : workInProgressHook = workInProgressHook.next = hook;
			return workInProgressHook;
		}
		function updateWorkInProgressHook() {
			if (null === currentHook) {
				var nextCurrentHook = currentlyRenderingFiber.alternate;
				nextCurrentHook = null !== nextCurrentHook ? nextCurrentHook.memoizedState : null;
			} else nextCurrentHook = currentHook.next;
			var nextWorkInProgressHook = null === workInProgressHook ? currentlyRenderingFiber.memoizedState : workInProgressHook.next;
			if (null !== nextWorkInProgressHook) workInProgressHook = nextWorkInProgressHook, currentHook = nextCurrentHook;
			else {
				if (null === nextCurrentHook) {
					if (null === currentlyRenderingFiber.alternate) throw Error(formatProdErrorMessage(467));
					throw Error(formatProdErrorMessage(310));
				}
				currentHook = nextCurrentHook;
				nextCurrentHook = {
					memoizedState: currentHook.memoizedState,
					baseState: currentHook.baseState,
					baseQueue: currentHook.baseQueue,
					queue: currentHook.queue,
					next: null
				};
				null === workInProgressHook ? currentlyRenderingFiber.memoizedState = workInProgressHook = nextCurrentHook : workInProgressHook = workInProgressHook.next = nextCurrentHook;
			}
			return workInProgressHook;
		}
		function createFunctionComponentUpdateQueue() {
			return {
				lastEffect: null,
				events: null,
				stores: null,
				memoCache: null
			};
		}
		function useThenable(thenable) {
			var index = thenableIndexCounter;
			thenableIndexCounter += 1;
			null === thenableState && (thenableState = []);
			thenable = trackUsedThenable(thenableState, thenable, index);
			index = currentlyRenderingFiber;
			null === (null === workInProgressHook ? index.memoizedState : workInProgressHook.next) && (index = index.alternate, ReactSharedInternals.H = null === index || null === index.memoizedState ? HooksDispatcherOnMount : HooksDispatcherOnUpdate);
			return thenable;
		}
		function use(usable) {
			if (null !== usable && "object" === typeof usable) {
				if ("function" === typeof usable.then) return useThenable(usable);
				if (usable.$$typeof === REACT_RECOVERABLE_TYPE) return;
				if (usable.$$typeof === REACT_CONTEXT_TYPE) return readContext(usable);
			}
			throw Error(formatProdErrorMessage(438, String(usable)));
		}
		function useMemoCache(size) {
			var memoCache = null, updateQueue = currentlyRenderingFiber.updateQueue;
			null !== updateQueue && (memoCache = updateQueue.memoCache);
			if (null == memoCache) {
				var current = currentlyRenderingFiber.alternate;
				null !== current && (current = current.updateQueue, null !== current && (current = current.memoCache, null != current && (memoCache = {
					data: current.data.map(function(array) {
						return array.slice();
					}),
					index: 0
				})));
			}
			memoCache ??= {
				data: [],
				index: 0
			};
			null === updateQueue && (updateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = updateQueue);
			updateQueue.memoCache = memoCache;
			updateQueue = memoCache.data[memoCache.index];
			if (void 0 === updateQueue) for (updateQueue = memoCache.data[memoCache.index] = Array(size), current = 0; current < size; current++) updateQueue[current] = REACT_MEMO_CACHE_SENTINEL;
			memoCache.index++;
			return updateQueue;
		}
		function basicStateReducer(state, action) {
			return "function" === typeof action ? action(state) : action;
		}
		function updateReducer(reducer) {
			return updateReducerImpl(updateWorkInProgressHook(), currentHook, reducer);
		}
		function updateReducerImpl(hook, current, reducer) {
			var queue = hook.queue;
			if (null === queue) throw Error(formatProdErrorMessage(311));
			queue.lastRenderedReducer = reducer;
			var baseQueue = hook.baseQueue, pendingQueue = queue.pending;
			if (null !== pendingQueue) {
				if (null !== baseQueue) {
					var baseFirst = baseQueue.next;
					baseQueue.next = pendingQueue.next;
					pendingQueue.next = baseFirst;
				}
				current.baseQueue = baseQueue = pendingQueue;
				queue.pending = null;
			}
			pendingQueue = hook.baseState;
			if (null === baseQueue) hook.memoizedState = pendingQueue;
			else {
				current = baseQueue.next;
				var newBaseQueueFirst = baseFirst = null, newBaseQueueLast = null, update = current, didReadFromEntangledAsyncAction$53 = !1;
				do {
					var updateLane = update.lane & -536870913;
					if (updateLane !== update.lane ? (workInProgressRootRenderLanes & updateLane) === updateLane : (renderLanes & updateLane) === updateLane) {
						var revertLane = update.revertLane;
						if (0 === revertLane) null !== newBaseQueueLast && (newBaseQueueLast = newBaseQueueLast.next = {
							lane: 0,
							revertLane: 0,
							gesture: null,
							action: update.action,
							hasEagerState: update.hasEagerState,
							eagerState: update.eagerState,
							next: null
						}), updateLane === currentEntangledLane && (didReadFromEntangledAsyncAction$53 = !0);
						else if ((renderLanes & revertLane) === revertLane) {
							update = update.next;
							revertLane === currentEntangledLane && (didReadFromEntangledAsyncAction$53 = !0);
							continue;
						} else updateLane = {
							lane: 0,
							revertLane: update.revertLane,
							gesture: null,
							action: update.action,
							hasEagerState: update.hasEagerState,
							eagerState: update.eagerState,
							next: null
						}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = updateLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = updateLane, currentlyRenderingFiber.lanes |= revertLane, workInProgressRootSkippedLanes |= revertLane;
						updateLane = update.action;
						shouldDoubleInvokeUserFnsInHooksDEV && reducer(pendingQueue, updateLane);
						pendingQueue = update.hasEagerState ? update.eagerState : reducer(pendingQueue, updateLane);
					} else revertLane = {
						lane: updateLane,
						revertLane: update.revertLane,
						gesture: update.gesture,
						action: update.action,
						hasEagerState: update.hasEagerState,
						eagerState: update.eagerState,
						next: null
					}, null === newBaseQueueLast ? (newBaseQueueFirst = newBaseQueueLast = revertLane, baseFirst = pendingQueue) : newBaseQueueLast = newBaseQueueLast.next = revertLane, currentlyRenderingFiber.lanes |= updateLane, workInProgressRootSkippedLanes |= updateLane;
					update = update.next;
				} while (null !== update && update !== current);
				null === newBaseQueueLast ? baseFirst = pendingQueue : newBaseQueueLast.next = newBaseQueueFirst;
				if (!objectIs(pendingQueue, hook.memoizedState) && (didReceiveUpdate = !0, didReadFromEntangledAsyncAction$53 && (reducer = currentEntangledActionThenable, null !== reducer))) throw reducer;
				hook.memoizedState = pendingQueue;
				hook.baseState = baseFirst;
				hook.baseQueue = newBaseQueueLast;
				queue.lastRenderedState = pendingQueue;
			}
			null === baseQueue && (queue.lanes = 0);
			return [hook.memoizedState, queue.dispatch];
		}
		function rerenderReducer(reducer) {
			var hook = updateWorkInProgressHook(), queue = hook.queue;
			if (null === queue) throw Error(formatProdErrorMessage(311));
			queue.lastRenderedReducer = reducer;
			var dispatch = queue.dispatch, lastRenderPhaseUpdate = queue.pending, newState = hook.memoizedState;
			if (null !== lastRenderPhaseUpdate) {
				queue.pending = null;
				var update = lastRenderPhaseUpdate = lastRenderPhaseUpdate.next;
				do
					newState = reducer(newState, update.action), update = update.next;
				while (update !== lastRenderPhaseUpdate);
				objectIs(newState, hook.memoizedState) || (didReceiveUpdate = !0);
				hook.memoizedState = newState;
				null === hook.baseQueue && (hook.baseState = newState);
				queue.lastRenderedState = newState;
			}
			return [newState, dispatch];
		}
		function updateSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
			var fiber = currentlyRenderingFiber, hook = updateWorkInProgressHook(), isHydrating$jscomp$0 = isHydrating;
			if (isHydrating$jscomp$0) {
				if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
				getServerSnapshot = getServerSnapshot();
			} else getServerSnapshot = getSnapshot();
			var snapshotChanged = !objectIs((currentHook || hook).memoizedState, getServerSnapshot);
			snapshotChanged && (hook.memoizedState = getServerSnapshot, didReceiveUpdate = !0);
			hook = hook.queue;
			updateEffect(subscribeToStore.bind(null, fiber, hook, subscribe), [subscribe]);
			subscribe = hook.getSnapshot !== getSnapshot || snapshotChanged || null !== workInProgressHook && 0 !== (workInProgressHook.memoizedState.tag & 1);
			pushSimpleEffect(subscribe ? 9 : 8, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, hook, getServerSnapshot, getSnapshot), null);
			if (subscribe) {
				fiber.flags |= 2048;
				if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
				isHydrating$jscomp$0 || 0 !== (renderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
			}
			return getServerSnapshot;
		}
		function pushStoreConsistencyCheck(fiber, getSnapshot, renderedSnapshot) {
			fiber.flags |= 16384;
			fiber = {
				getSnapshot,
				value: renderedSnapshot
			};
			getSnapshot = currentlyRenderingFiber.updateQueue;
			null === getSnapshot ? (getSnapshot = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = getSnapshot, getSnapshot.stores = [fiber]) : (renderedSnapshot = getSnapshot.stores, null === renderedSnapshot ? getSnapshot.stores = [fiber] : renderedSnapshot.push(fiber));
		}
		function updateStoreInstance(fiber, inst, nextSnapshot, getSnapshot) {
			inst.value = nextSnapshot;
			inst.getSnapshot = getSnapshot;
			checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
		}
		function subscribeToStore(fiber, inst, subscribe) {
			return subscribe(function() {
				checkIfSnapshotChanged(inst) && forceStoreRerender(fiber);
			});
		}
		function checkIfSnapshotChanged(inst) {
			var latestGetSnapshot = inst.getSnapshot;
			inst = inst.value;
			try {
				var nextValue = latestGetSnapshot();
				return !objectIs(inst, nextValue);
			} catch (error) {
				return !0;
			}
		}
		function forceStoreRerender(fiber) {
			var root = enqueueConcurrentRenderForLane(fiber, 2);
			null !== root && scheduleUpdateOnFiber(root, fiber, 2);
		}
		function mountStateImpl(initialState) {
			var hook = mountWorkInProgressHook();
			if ("function" === typeof initialState) {
				var initialStateInitializer = initialState;
				initialState = initialStateInitializer();
				if (shouldDoubleInvokeUserFnsInHooksDEV) {
					setIsStrictModeForDevtools(!0);
					try {
						initialStateInitializer();
					} finally {
						setIsStrictModeForDevtools(!1);
					}
				}
			}
			hook.memoizedState = hook.baseState = initialState;
			hook.queue = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: basicStateReducer,
				lastRenderedState: initialState
			};
			return hook;
		}
		function updateOptimisticImpl(hook, current, passthrough, reducer) {
			hook.baseState = passthrough;
			return updateReducerImpl(hook, currentHook, "function" === typeof reducer ? reducer : basicStateReducer);
		}
		function dispatchActionState(fiber, actionQueue, setPendingState, setState, payload) {
			if (isRenderPhaseUpdate(fiber)) throw Error(formatProdErrorMessage(485));
			fiber = actionQueue.action;
			if (null !== fiber) {
				var actionNode = {
					payload,
					action: fiber,
					next: null,
					isTransition: !0,
					status: "pending",
					value: null,
					reason: null,
					listeners: [],
					then: function(listener) {
						actionNode.listeners.push(listener);
					}
				};
				null !== ReactSharedInternals.T ? setPendingState(!0) : actionNode.isTransition = !1;
				setState(actionNode);
				setPendingState = actionQueue.pending;
				null === setPendingState ? (actionNode.next = actionQueue.pending = actionNode, runActionStateAction(actionQueue, actionNode)) : (actionNode.next = setPendingState.next, actionQueue.pending = setPendingState.next = actionNode);
			}
		}
		function runActionStateAction(actionQueue, node) {
			var action = node.action, payload = node.payload, prevState = actionQueue.state;
			if (node.isTransition) {
				var prevTransition = ReactSharedInternals.T, currentTransition = {};
				currentTransition.types = null !== prevTransition ? prevTransition.types : null;
				ReactSharedInternals.T = currentTransition;
				try {
					var returnValue = action(prevState, payload), onStartTransitionFinish = ReactSharedInternals.S;
					null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
					handleActionReturnValue(actionQueue, node, returnValue);
				} catch (error) {
					onActionError(actionQueue, node, error);
				} finally {
					null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
				}
			} else try {
				prevTransition = action(prevState, payload), handleActionReturnValue(actionQueue, node, prevTransition);
			} catch (error$57) {
				onActionError(actionQueue, node, error$57);
			}
		}
		function handleActionReturnValue(actionQueue, node, returnValue) {
			null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then ? returnValue.then(function(nextState) {
				onActionSuccess(actionQueue, node, nextState);
			}, function(error) {
				return onActionError(actionQueue, node, error);
			}) : onActionSuccess(actionQueue, node, returnValue);
		}
		function onActionSuccess(actionQueue, actionNode, nextState) {
			actionNode.status = "fulfilled";
			actionNode.value = nextState;
			notifyActionListeners(actionNode);
			actionQueue.state = nextState;
			actionNode = actionQueue.pending;
			null !== actionNode && (nextState = actionNode.next, nextState === actionNode ? actionQueue.pending = null : (nextState = nextState.next, actionNode.next = nextState, runActionStateAction(actionQueue, nextState)));
		}
		function onActionError(actionQueue, actionNode, error) {
			var last = actionQueue.pending;
			actionQueue.pending = null;
			if (null !== last) {
				last = last.next;
				do
					actionNode.status = "rejected", actionNode.reason = error, notifyActionListeners(actionNode), actionNode = actionNode.next;
				while (actionNode !== last);
			}
			actionQueue.action = null;
		}
		function notifyActionListeners(actionNode) {
			actionNode = actionNode.listeners;
			for (var i = 0; i < actionNode.length; i++) (0, actionNode[i])();
		}
		function actionStateReducer(oldState, newState) {
			return newState;
		}
		function mountActionState(action, initialStateProp) {
			if (isHydrating) {
				var ssrFormState = workInProgressRoot.formState;
				if (null !== ssrFormState) {
					a: {
						var JSCompiler_inline_result = currentlyRenderingFiber;
						if (isHydrating) {
							if (nextHydratableInstance) {
								var markerInstance = canHydrateFormStateMarker(nextHydratableInstance, rootOrSingletonContext);
								if (markerInstance) {
									nextHydratableInstance = getNextHydratableSibling(markerInstance);
									JSCompiler_inline_result = isFormStateMarkerMatching(markerInstance);
									break a;
								}
							}
							throwOnHydrationMismatch(JSCompiler_inline_result);
						}
						JSCompiler_inline_result = !1;
					}
					JSCompiler_inline_result && (initialStateProp = ssrFormState[0]);
				}
			}
			ssrFormState = mountWorkInProgressHook();
			ssrFormState.memoizedState = ssrFormState.baseState = initialStateProp;
			JSCompiler_inline_result = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: actionStateReducer,
				lastRenderedState: initialStateProp
			};
			ssrFormState.queue = JSCompiler_inline_result;
			ssrFormState = dispatchSetState.bind(null, currentlyRenderingFiber, JSCompiler_inline_result);
			JSCompiler_inline_result.dispatch = ssrFormState;
			JSCompiler_inline_result = mountStateImpl(!1);
			var setPendingState = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !1, JSCompiler_inline_result.queue);
			JSCompiler_inline_result = mountWorkInProgressHook();
			markerInstance = {
				state: initialStateProp,
				dispatch: null,
				action,
				pending: null
			};
			JSCompiler_inline_result.queue = markerInstance;
			ssrFormState = dispatchActionState.bind(null, currentlyRenderingFiber, markerInstance, setPendingState, ssrFormState);
			markerInstance.dispatch = ssrFormState;
			JSCompiler_inline_result.memoizedState = action;
			return [
				initialStateProp,
				ssrFormState,
				!1
			];
		}
		function updateActionState(action) {
			return updateActionStateImpl(updateWorkInProgressHook(), currentHook, action);
		}
		function updateActionStateImpl(stateHook, currentStateHook, action) {
			currentStateHook = updateReducerImpl(stateHook, currentStateHook, actionStateReducer)[0];
			stateHook = updateReducer(basicStateReducer)[0];
			if ("object" === typeof currentStateHook && null !== currentStateHook && "function" === typeof currentStateHook.then) try {
				var state = useThenable(currentStateHook);
			} catch (x) {
				if (x === SuspenseException) throw SuspenseActionException;
				throw x;
			}
			else state = currentStateHook;
			currentStateHook = updateWorkInProgressHook();
			var actionQueue = currentStateHook.queue, dispatch = actionQueue.dispatch;
			action !== currentStateHook.memoizedState && (currentlyRenderingFiber.flags |= 2048, pushSimpleEffect(9, { destroy: void 0 }, actionStateActionEffect.bind(null, actionQueue, action), null));
			return [
				state,
				dispatch,
				stateHook
			];
		}
		function actionStateActionEffect(actionQueue, action) {
			actionQueue.action = action;
		}
		function rerenderActionState(action) {
			var stateHook = updateWorkInProgressHook(), currentStateHook = currentHook;
			if (null !== currentStateHook) return updateActionStateImpl(stateHook, currentStateHook, action);
			updateWorkInProgressHook();
			stateHook = stateHook.memoizedState;
			currentStateHook = updateWorkInProgressHook();
			var dispatch = currentStateHook.queue.dispatch;
			currentStateHook.memoizedState = action;
			return [
				stateHook,
				dispatch,
				!1
			];
		}
		function pushSimpleEffect(tag, inst, create, deps) {
			tag = {
				tag,
				create,
				deps,
				inst,
				next: null
			};
			inst = currentlyRenderingFiber.updateQueue;
			null === inst && (inst = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = inst);
			create = inst.lastEffect;
			null === create ? inst.lastEffect = tag.next = tag : (deps = create.next, create.next = tag, tag.next = deps, inst.lastEffect = tag);
			return tag;
		}
		function updateRef() {
			return updateWorkInProgressHook().memoizedState;
		}
		function mountEffectImpl(fiberFlags, hookFlags, create, deps) {
			var hook = mountWorkInProgressHook();
			currentlyRenderingFiber.flags |= fiberFlags;
			hook.memoizedState = pushSimpleEffect(1 | hookFlags, { destroy: void 0 }, create, void 0 === deps ? null : deps);
		}
		function updateEffectImpl(fiberFlags, hookFlags, create, deps) {
			var hook = updateWorkInProgressHook();
			deps = void 0 === deps ? null : deps;
			var inst = hook.memoizedState.inst;
			null !== currentHook && null !== deps && areHookInputsEqual(deps, currentHook.memoizedState.deps) ? hook.memoizedState = pushSimpleEffect(hookFlags, inst, create, deps) : (currentlyRenderingFiber.flags |= fiberFlags, hook.memoizedState = pushSimpleEffect(1 | hookFlags, inst, create, deps));
		}
		function mountEffect(create, deps) {
			mountEffectImpl(8390656, 8, create, deps);
		}
		function updateEffect(create, deps) {
			updateEffectImpl(2048, 8, create, deps);
		}
		function useEffectEventImpl(payload) {
			currentlyRenderingFiber.flags |= 4;
			var componentUpdateQueue = currentlyRenderingFiber.updateQueue;
			if (null === componentUpdateQueue) componentUpdateQueue = createFunctionComponentUpdateQueue(), currentlyRenderingFiber.updateQueue = componentUpdateQueue, componentUpdateQueue.events = [payload];
			else {
				var events = componentUpdateQueue.events;
				null === events ? componentUpdateQueue.events = [payload] : events.push(payload);
			}
		}
		function updateEvent(callback) {
			var ref = updateWorkInProgressHook().memoizedState;
			useEffectEventImpl({
				ref,
				nextImpl: callback
			});
			return function() {
				if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
				return ref.impl.apply(void 0, arguments);
			};
		}
		function updateInsertionEffect(create, deps) {
			return updateEffectImpl(4, 2, create, deps);
		}
		function updateLayoutEffect(create, deps) {
			return updateEffectImpl(4, 4, create, deps);
		}
		function imperativeHandleEffect(create, ref) {
			if ("function" === typeof ref) {
				create = create();
				var refCleanup = ref(create);
				return function() {
					"function" === typeof refCleanup ? refCleanup() : ref(null);
				};
			}
			if (null !== ref && void 0 !== ref) return create = create(), ref.current = create, function() {
				ref.current = null;
			};
		}
		function updateImperativeHandle(ref, create, deps) {
			deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
			updateEffectImpl(4, 4, imperativeHandleEffect.bind(null, create, ref), deps);
		}
		function mountDebugValue() {}
		function updateCallback(callback, deps) {
			var hook = updateWorkInProgressHook();
			deps = void 0 === deps ? null : deps;
			var prevState = hook.memoizedState;
			if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
			hook.memoizedState = [callback, deps];
			return callback;
		}
		function updateMemo(nextCreate, deps) {
			var hook = updateWorkInProgressHook();
			deps = void 0 === deps ? null : deps;
			var prevState = hook.memoizedState;
			if (null !== deps && areHookInputsEqual(deps, prevState[1])) return prevState[0];
			prevState = nextCreate();
			if (shouldDoubleInvokeUserFnsInHooksDEV) {
				setIsStrictModeForDevtools(!0);
				try {
					nextCreate();
				} finally {
					setIsStrictModeForDevtools(!1);
				}
			}
			hook.memoizedState = [prevState, deps];
			return prevState;
		}
		function mountDeferredValueImpl(hook, value, initialValue) {
			if (void 0 === initialValue || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return hook.memoizedState = value;
			hook.memoizedState = initialValue;
			hook = requestDeferredLane();
			currentlyRenderingFiber.lanes |= hook;
			workInProgressRootSkippedLanes |= hook;
			return initialValue;
		}
		function updateDeferredValueImpl(hook, prevValue, value, initialValue) {
			if (objectIs(value, prevValue)) return value;
			if (null !== currentTreeHiddenStackCursor.current) return hook = mountDeferredValueImpl(hook, value, initialValue), objectIs(hook, prevValue) || (didReceiveUpdate = !0), hook;
			if (0 === (renderLanes & 106) || 0 !== (renderLanes & 0x40000000) && 0 === (workInProgressRootRenderLanes & 261930)) return didReceiveUpdate = !0, hook.memoizedState = value;
			hook = requestDeferredLane();
			currentlyRenderingFiber.lanes |= hook;
			workInProgressRootSkippedLanes |= hook;
			return prevValue;
		}
		function startTransition(fiber, queue, pendingState, finishedState, callback) {
			var previousPriority = getCurrentUpdatePriority();
			setCurrentUpdatePriority(0 !== previousPriority && 8 > previousPriority ? previousPriority : 8);
			var prevTransition = ReactSharedInternals.T, currentTransition = {};
			currentTransition.types = null !== prevTransition ? prevTransition.types : null;
			ReactSharedInternals.T = currentTransition;
			dispatchOptimisticSetState(fiber, !1, queue, pendingState);
			try {
				var returnValue = callback(), onStartTransitionFinish = ReactSharedInternals.S;
				null !== onStartTransitionFinish && onStartTransitionFinish(currentTransition, returnValue);
				if (null !== returnValue && "object" === typeof returnValue && "function" === typeof returnValue.then) dispatchSetStateInternal(fiber, queue, chainThenableValue(returnValue, finishedState), requestUpdateLane(fiber));
				else dispatchSetStateInternal(fiber, queue, finishedState, requestUpdateLane(fiber));
			} catch (error) {
				dispatchSetStateInternal(fiber, queue, {
					then: function() {},
					status: "rejected",
					reason: error
				}, requestUpdateLane());
			} finally {
				setCurrentUpdatePriority(previousPriority), null !== prevTransition && null !== currentTransition.types && (prevTransition.types = currentTransition.types), ReactSharedInternals.T = prevTransition;
			}
		}
		function ensureFormComponentIsStateful(formFiber) {
			var existingStateHook = formFiber.memoizedState;
			if (null !== existingStateHook) return existingStateHook;
			existingStateHook = {
				memoizedState: NotPendingTransition,
				baseState: NotPendingTransition,
				baseQueue: null,
				queue: {
					pending: null,
					lanes: 0,
					dispatch: null,
					lastRenderedReducer: basicStateReducer,
					lastRenderedState: NotPendingTransition
				},
				next: null
			};
			var initialResetState = {};
			existingStateHook.next = {
				memoizedState: initialResetState,
				baseState: initialResetState,
				baseQueue: null,
				queue: {
					pending: null,
					lanes: 0,
					dispatch: null,
					lastRenderedReducer: basicStateReducer,
					lastRenderedState: initialResetState
				},
				next: null
			};
			formFiber.memoizedState = existingStateHook;
			formFiber = formFiber.alternate;
			null !== formFiber && (formFiber.memoizedState = existingStateHook);
			return existingStateHook;
		}
		function useHostTransitionStatus() {
			return readContext(HostTransitionContext);
		}
		function updateId() {
			return updateWorkInProgressHook().memoizedState;
		}
		function updateRefresh() {
			return updateWorkInProgressHook().memoizedState;
		}
		function refreshCache(fiber) {
			for (var provider = fiber.return; null !== provider;) {
				switch (provider.tag) {
					case 24:
					case 3:
						var lane = requestUpdateLane();
						fiber = createUpdate(lane);
						var root = enqueueUpdate(provider, fiber, lane);
						null !== root && (scheduleUpdateOnFiber(root, provider, lane), entangleTransitions(root, provider, lane));
						provider = { cache: createCache() };
						fiber.payload = provider;
						return;
				}
				provider = provider.return;
			}
		}
		function dispatchReducerAction(fiber, queue, action) {
			var lane = requestUpdateLane();
			action = {
				lane,
				revertLane: 0,
				gesture: null,
				action,
				hasEagerState: !1,
				eagerState: null,
				next: null
			};
			isRenderPhaseUpdate(fiber) ? enqueueRenderPhaseUpdate(queue, action) : (action = enqueueConcurrentHookUpdate(fiber, queue, action, lane), null !== action && (scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane)));
		}
		function dispatchSetState(fiber, queue, action) {
			dispatchSetStateInternal(fiber, queue, action, requestUpdateLane());
		}
		function dispatchSetStateInternal(fiber, queue, action, lane) {
			var update = {
				lane,
				revertLane: 0,
				gesture: null,
				action,
				hasEagerState: !1,
				eagerState: null,
				next: null
			};
			if (isRenderPhaseUpdate(fiber)) enqueueRenderPhaseUpdate(queue, update);
			else {
				var alternate = fiber.alternate;
				if (0 === fiber.lanes && (null === alternate || 0 === alternate.lanes) && (alternate = queue.lastRenderedReducer, null !== alternate)) try {
					var currentState = queue.lastRenderedState, eagerState = alternate(currentState, action);
					update.hasEagerState = !0;
					update.eagerState = eagerState;
					if (objectIs(eagerState, currentState)) return enqueueUpdate$1(fiber, queue, update, 0), null === workInProgressRoot && finishQueueingConcurrentUpdates(), !1;
				} catch (error) {}
				action = enqueueConcurrentHookUpdate(fiber, queue, update, lane);
				if (null !== action) return scheduleUpdateOnFiber(action, fiber, lane), entangleTransitionUpdate(action, queue, lane), !0;
			}
			return !1;
		}
		function dispatchOptimisticSetState(fiber, throwIfDuringRender, queue, action) {
			action = {
				lane: 2,
				revertLane: requestTransitionLane(),
				gesture: null,
				action,
				hasEagerState: !1,
				eagerState: null,
				next: null
			};
			if (isRenderPhaseUpdate(fiber)) {
				if (throwIfDuringRender) throw Error(formatProdErrorMessage(479));
			} else throwIfDuringRender = enqueueConcurrentHookUpdate(fiber, queue, action, 2), null !== throwIfDuringRender && scheduleUpdateOnFiber(throwIfDuringRender, fiber, 2);
		}
		function isRenderPhaseUpdate(fiber) {
			var alternate = fiber.alternate;
			return fiber === currentlyRenderingFiber || null !== alternate && alternate === currentlyRenderingFiber;
		}
		function enqueueRenderPhaseUpdate(queue, update) {
			didScheduleRenderPhaseUpdateDuringThisPass = didScheduleRenderPhaseUpdate = !0;
			var pending = queue.pending;
			null === pending ? update.next = update : (update.next = pending.next, pending.next = update);
			queue.pending = update;
		}
		function entangleTransitionUpdate(root, queue, lane) {
			if (0 !== (lane & 4194048)) {
				var queueLanes = queue.lanes;
				queueLanes &= root.pendingLanes;
				lane |= queueLanes;
				queue.lanes = lane;
				markRootEntangled(root, lane);
			}
		}
		function applyDerivedStateFromProps(workInProgress, ctor, getDerivedStateFromProps, nextProps) {
			ctor = workInProgress.memoizedState;
			getDerivedStateFromProps = getDerivedStateFromProps(nextProps, ctor);
			getDerivedStateFromProps = null === getDerivedStateFromProps || void 0 === getDerivedStateFromProps ? ctor : assign({}, ctor, getDerivedStateFromProps);
			workInProgress.memoizedState = getDerivedStateFromProps;
			0 === workInProgress.lanes && (workInProgress.updateQueue.baseState = getDerivedStateFromProps);
		}
		function checkShouldComponentUpdate(workInProgress, ctor, oldProps, newProps, oldState, newState, nextContext) {
			workInProgress = workInProgress.stateNode;
			return "function" === typeof workInProgress.shouldComponentUpdate ? workInProgress.shouldComponentUpdate(newProps, newState, nextContext) : ctor.prototype && ctor.prototype.isPureReactComponent ? !shallowEqual(oldProps, newProps) || !shallowEqual(oldState, newState) : !0;
		}
		function callComponentWillReceiveProps(workInProgress, instance, newProps, nextContext) {
			workInProgress = instance.state;
			"function" === typeof instance.componentWillReceiveProps && instance.componentWillReceiveProps(newProps, nextContext);
			"function" === typeof instance.UNSAFE_componentWillReceiveProps && instance.UNSAFE_componentWillReceiveProps(newProps, nextContext);
			instance.state !== workInProgress && classComponentUpdater.enqueueReplaceState(instance, instance.state, null);
		}
		function resolveClassComponentProps(Component, baseProps) {
			var newProps = baseProps;
			if ("ref" in baseProps) {
				newProps = {};
				for (var propName in baseProps) "ref" !== propName && (newProps[propName] = baseProps[propName]);
			}
			if (Component = Component.defaultProps) {
				newProps === baseProps && (newProps = assign({}, newProps));
				for (var propName$59 in Component) void 0 === newProps[propName$59] && (newProps[propName$59] = Component[propName$59]);
			}
			return newProps;
		}
		function logUncaughtError(root, errorInfo) {
			try {
				(0, root.onUncaughtError)(errorInfo.value, { componentStack: errorInfo.stack });
			} catch (e) {
				setTimeout(function() {
					throw e;
				});
			}
		}
		function logCaughtError(root, boundary, errorInfo) {
			try {
				(0, root.onCaughtError)(errorInfo.value, {
					componentStack: errorInfo.stack,
					errorBoundary: 1 === boundary.tag ? boundary.stateNode : null
				});
			} catch (e) {
				setTimeout(function() {
					throw e;
				});
			}
		}
		function createRootErrorUpdate(root, errorInfo, lane) {
			lane = createUpdate(lane);
			lane.tag = 3;
			lane.payload = { element: null };
			lane.callback = function() {
				logUncaughtError(root, errorInfo);
			};
			return lane;
		}
		function createClassErrorUpdate(lane) {
			lane = createUpdate(lane);
			lane.tag = 3;
			return lane;
		}
		function initializeClassErrorUpdate(update, root, fiber, errorInfo) {
			var getDerivedStateFromError = fiber.type.getDerivedStateFromError;
			if ("function" === typeof getDerivedStateFromError) {
				var error = errorInfo.value;
				update.payload = function() {
					return getDerivedStateFromError(error);
				};
				update.callback = function() {
					logCaughtError(root, fiber, errorInfo);
				};
			}
			var inst = fiber.stateNode;
			null !== inst && "function" === typeof inst.componentDidCatch && (update.callback = function() {
				logCaughtError(root, fiber, errorInfo);
				"function" !== typeof getDerivedStateFromError && (null === legacyErrorBoundariesThatAlreadyFailed ? legacyErrorBoundariesThatAlreadyFailed = /* @__PURE__ */ new Set([this]) : legacyErrorBoundariesThatAlreadyFailed.add(this));
				var stack = errorInfo.stack;
				this.componentDidCatch(errorInfo.value, { componentStack: null !== stack ? stack : "" });
			});
		}
		function throwException(root, returnFiber, sourceFiber, value, rootRenderLanes) {
			sourceFiber.flags |= 32768;
			if (null !== value && "object" === typeof value && "function" === typeof value.then) {
				returnFiber = sourceFiber.alternate;
				null !== returnFiber && propagateParentContextChanges(returnFiber, sourceFiber, rootRenderLanes, !0);
				sourceFiber = suspenseHandlerStackCursor.current;
				if (null !== sourceFiber) {
					switch (sourceFiber.tag) {
						case 31:
						case 13:
						case 19: return null === shellBoundary ? renderDidSuspendDelayIfPossible() : null === sourceFiber.alternate && 0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 3), sourceFiber.flags &= -257, sourceFiber.flags |= 65536, sourceFiber.lanes = rootRenderLanes, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? sourceFiber.updateQueue = /* @__PURE__ */ new Set([value]) : returnFiber.add(value), attachPingListener(root, value, rootRenderLanes)), !1;
						case 22: return sourceFiber.flags |= 65536, value === noopSuspenseyCommitThenable ? sourceFiber.flags |= 16384 : (returnFiber = sourceFiber.updateQueue, null === returnFiber ? (returnFiber = {
							transitions: null,
							markerInstances: null,
							retryQueue: /* @__PURE__ */ new Set([value])
						}, sourceFiber.updateQueue = returnFiber) : (sourceFiber = returnFiber.retryQueue, null === sourceFiber ? returnFiber.retryQueue = /* @__PURE__ */ new Set([value]) : sourceFiber.add(value)), attachPingListener(root, value, rootRenderLanes)), !1;
					}
					throw Error(formatProdErrorMessage(435, sourceFiber.tag));
				}
				attachPingListener(root, value, rootRenderLanes);
				renderDidSuspendDelayIfPossible();
				return !1;
			}
			if (isHydrating) return returnFiber = suspenseHandlerStackCursor.current, null !== returnFiber ? (0 === (returnFiber.flags & 65536) && (returnFiber.flags |= 256), returnFiber.flags |= 65536, returnFiber.lanes = rootRenderLanes, value !== HydrationMismatchException && (root = Error(formatProdErrorMessage(422), { cause: value }), queueHydrationError(createCapturedValueAtFiber(root, sourceFiber)))) : (value !== HydrationMismatchException && (returnFiber = Error(formatProdErrorMessage(423), { cause: value }), queueHydrationError(createCapturedValueAtFiber(returnFiber, sourceFiber))), root = root.current.alternate, root.flags |= 65536, rootRenderLanes &= -rootRenderLanes, root.lanes |= rootRenderLanes, value = createCapturedValueAtFiber(value, sourceFiber), rootRenderLanes = createRootErrorUpdate(root.stateNode, value, rootRenderLanes), enqueueCapturedUpdate(root, rootRenderLanes), 4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2)), !1;
			var wrapperError = Error(formatProdErrorMessage(520), { cause: value });
			wrapperError = createCapturedValueAtFiber(wrapperError, sourceFiber);
			null === workInProgressRootConcurrentErrors ? workInProgressRootConcurrentErrors = [wrapperError] : workInProgressRootConcurrentErrors.push(wrapperError);
			4 !== workInProgressRootExitStatus && (workInProgressRootExitStatus = 2);
			if (null === returnFiber) return !0;
			value = createCapturedValueAtFiber(value, sourceFiber);
			sourceFiber = returnFiber;
			do {
				switch (sourceFiber.tag) {
					case 3: return sourceFiber.flags |= 65536, root = rootRenderLanes & -rootRenderLanes, sourceFiber.lanes |= root, root = createRootErrorUpdate(sourceFiber.stateNode, value, root), enqueueCapturedUpdate(sourceFiber, root), !1;
					case 1:
						returnFiber = sourceFiber.type;
						wrapperError = sourceFiber.stateNode;
						if (0 === (sourceFiber.flags & 128) && ("function" === typeof returnFiber.getDerivedStateFromError || null !== wrapperError && "function" === typeof wrapperError.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(wrapperError)))) return sourceFiber.flags |= 65536, rootRenderLanes &= -rootRenderLanes, sourceFiber.lanes |= rootRenderLanes, rootRenderLanes = createClassErrorUpdate(rootRenderLanes), initializeClassErrorUpdate(rootRenderLanes, root, sourceFiber, value), enqueueCapturedUpdate(sourceFiber, rootRenderLanes), !1;
						break;
					case 22: if (null !== sourceFiber.memoizedState) return sourceFiber.flags |= 65536, !1;
				}
				sourceFiber = sourceFiber.return;
			} while (null !== sourceFiber);
			return !1;
		}
		function reconcileChildren(current, workInProgress, nextChildren, renderLanes) {
			workInProgress.child = null === current ? mountChildFibers(workInProgress, null, nextChildren, renderLanes) : reconcileChildFibers(workInProgress, current.child, nextChildren, renderLanes);
		}
		function updateForwardRef(current, workInProgress, Component, nextProps, renderLanes) {
			Component = Component.render;
			var ref = workInProgress.ref;
			if ("ref" in nextProps) {
				var propsWithoutRef = {};
				for (var key in nextProps) "ref" !== key && (propsWithoutRef[key] = nextProps[key]);
			} else propsWithoutRef = nextProps;
			prepareToReadContext(workInProgress);
			nextProps = renderWithHooks(current, workInProgress, Component, propsWithoutRef, ref, renderLanes);
			key = checkDidRenderIdHook();
			if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
			isHydrating && key && pushMaterializedTreeId(workInProgress);
			workInProgress.flags |= 1;
			reconcileChildren(current, workInProgress, nextProps, renderLanes);
			return workInProgress.child;
		}
		function updateMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
			if (null === current) {
				var type = Component.type;
				if ("function" === typeof type && !shouldConstruct(type) && void 0 === type.defaultProps && null === Component.compare) return workInProgress.tag = 15, workInProgress.type = type, updateSimpleMemoComponent(current, workInProgress, type, nextProps, renderLanes);
				current = createFiberFromTypeAndProps(Component.type, null, nextProps, workInProgress, workInProgress.mode, renderLanes);
				current.ref = workInProgress.ref;
				current.return = workInProgress;
				return workInProgress.child = current;
			}
			type = current.child;
			if (!checkScheduledUpdateOrContext(current, renderLanes)) {
				var prevProps = type.memoizedProps;
				Component = Component.compare;
				Component = null !== Component ? Component : shallowEqual;
				if (Component(prevProps, nextProps) && current.ref === workInProgress.ref) return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
			}
			workInProgress.flags |= 1;
			current = createWorkInProgress(type, nextProps);
			current.ref = workInProgress.ref;
			current.return = workInProgress;
			return workInProgress.child = current;
		}
		function updateSimpleMemoComponent(current, workInProgress, Component, nextProps, renderLanes) {
			if (null !== current) {
				var prevProps = current.memoizedProps;
				if (shallowEqual(prevProps, nextProps) && current.ref === workInProgress.ref) if (didReceiveUpdate = !1, workInProgress.pendingProps = nextProps = prevProps, checkScheduledUpdateOrContext(current, renderLanes)) 0 !== (current.flags & 131072) && (didReceiveUpdate = !0);
				else return workInProgress.lanes = current.lanes, bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
			}
			return updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes);
		}
		function updateOffscreenComponent(current, workInProgress, renderLanes, nextProps) {
			var nextChildren = nextProps.children, prevState = null !== current ? current.memoizedState : null;
			null === current && null === workInProgress.stateNode && (workInProgress.stateNode = {
				_visibility: 1,
				_pendingMarkers: null,
				_retryCache: null,
				_transitions: null
			});
			if ("hidden" === nextProps.mode) {
				if (0 !== (workInProgress.flags & 128)) {
					prevState = null !== prevState ? prevState.baseLanes | renderLanes : renderLanes;
					if (null !== current) {
						nextProps = workInProgress.child = current.child;
						for (nextChildren = 0; null !== nextProps;) nextChildren = nextChildren | nextProps.lanes | nextProps.childLanes, nextProps = nextProps.sibling;
						nextProps = nextChildren & ~prevState;
					} else nextProps = 0, workInProgress.child = null;
					return deferHiddenOffscreenComponent(current, workInProgress, prevState, renderLanes, nextProps);
				}
				if (0 !== (renderLanes & 536870912)) workInProgress.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, null !== current && pushTransition(workInProgress, null !== prevState ? prevState.cachePool : null), null !== prevState ? pushHiddenContext(workInProgress, prevState) : reuseHiddenContextOnStack(), pushOffscreenSuspenseHandler(workInProgress);
				else return nextProps = workInProgress.lanes = 536870912, deferHiddenOffscreenComponent(current, workInProgress, null !== prevState ? prevState.baseLanes | renderLanes : renderLanes, renderLanes, nextProps);
			} else null !== prevState ? (pushTransition(workInProgress, prevState.cachePool), pushHiddenContext(workInProgress, prevState), reuseSuspenseHandlerOnStack(), workInProgress.memoizedState = null) : (null !== current && pushTransition(workInProgress, null), reuseHiddenContextOnStack(), reuseSuspenseHandlerOnStack());
			reconcileChildren(current, workInProgress, nextChildren, renderLanes);
			return workInProgress.child;
		}
		function bailoutOffscreenComponent(current, workInProgress) {
			null !== current && 22 === current.tag || null !== workInProgress.stateNode || (workInProgress.stateNode = {
				_visibility: 1,
				_pendingMarkers: null,
				_retryCache: null,
				_transitions: null
			});
			return workInProgress.sibling;
		}
		function deferHiddenOffscreenComponent(current, workInProgress, nextBaseLanes, renderLanes, remainingChildLanes) {
			var JSCompiler_inline_result = peekCacheFromPool();
			JSCompiler_inline_result = null === JSCompiler_inline_result ? null : {
				parent: isPrimaryRenderer ? CacheContext._currentValue : CacheContext._currentValue2,
				pool: JSCompiler_inline_result
			};
			workInProgress.memoizedState = {
				baseLanes: nextBaseLanes,
				cachePool: JSCompiler_inline_result
			};
			null !== current && pushTransition(workInProgress, null);
			reuseHiddenContextOnStack();
			pushOffscreenSuspenseHandler(workInProgress);
			null !== current && propagateParentContextChanges(current, workInProgress, renderLanes, !0);
			workInProgress.childLanes = remainingChildLanes;
			return null;
		}
		function mountActivityChildren(workInProgress, nextProps) {
			nextProps = mountWorkInProgressOffscreenFiber({
				mode: nextProps.mode,
				children: nextProps.children
			}, workInProgress.mode);
			nextProps.ref = workInProgress.ref;
			workInProgress.child = nextProps;
			nextProps.return = workInProgress;
			return nextProps;
		}
		function retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes) {
			reconcileChildFibers(workInProgress, current.child, null, renderLanes);
			current = mountActivityChildren(workInProgress, workInProgress.pendingProps);
			current.flags |= 2;
			popSuspenseHandler(workInProgress);
			workInProgress.memoizedState = null;
			return current;
		}
		function updateActivityComponent(current, workInProgress, renderLanes) {
			var nextProps = workInProgress.pendingProps, didSuspend = 0 !== (workInProgress.flags & 128);
			workInProgress.flags &= -129;
			if (null === current) {
				if (isHydrating) {
					if ("hidden" === nextProps.mode) return current = mountActivityChildren(workInProgress, nextProps), workInProgress.lanes = 536870912, current.memoizedState = {
						baseLanes: 0,
						cachePool: null
					}, bailoutOffscreenComponent(null, current);
					pushDehydratedActivitySuspenseHandler(workInProgress);
					(current = nextHydratableInstance) ? (current = canHydrateActivityInstance(current, rootOrSingletonContext), null !== current && (workInProgress.memoizedState = {
						dehydrated: current,
						treeContext: null !== treeContextProvider ? {
							id: treeContextId,
							overflow: treeContextOverflow
						} : null,
						retryLane: 536870912,
						hydrationErrors: null
					}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
					if (null === current) throw throwOnHydrationMismatch(workInProgress);
					workInProgress.lanes = 536870912;
					return null;
				}
				return mountActivityChildren(workInProgress, nextProps);
			}
			var prevState = current.memoizedState;
			if (null !== prevState) {
				var dehydrated = prevState.dehydrated;
				pushDehydratedActivitySuspenseHandler(workInProgress);
				if (didSuspend) if (workInProgress.flags & 256) workInProgress.flags &= -257, workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
				else if (null !== workInProgress.memoizedState) workInProgress.child = current.child, workInProgress.flags |= 128, workInProgress = null;
				else throw Error(formatProdErrorMessage(558));
				else if (didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1), didSuspend = 0 !== (renderLanes & current.childLanes), didReceiveUpdate || didSuspend) {
					if (null === currentTreeHiddenStackCursor.current) {
						nextProps = workInProgressRoot;
						if (null !== nextProps && (dehydrated = getBumpedLaneForHydration(nextProps, renderLanes), 0 !== dehydrated && dehydrated !== prevState.retryLane)) throw prevState.retryLane = dehydrated, enqueueConcurrentRenderForLane(current, dehydrated), scheduleUpdateOnFiber(nextProps, current, dehydrated), SelectiveHydrationException;
						renderDidSuspendDelayIfPossible();
					}
					workInProgress = retryActivityComponentWithoutHydrating(current, workInProgress, renderLanes);
				} else current = prevState.treeContext, supportsHydration && (nextHydratableInstance = getFirstHydratableChildWithinActivityInstance(dehydrated), hydrationParentFiber = workInProgress, isHydrating = !0, hydrationErrors = null, rootOrSingletonContext = !1, null !== current && restoreSuspendedTreeContext(workInProgress, current)), workInProgress = mountActivityChildren(workInProgress, nextProps), workInProgress.flags |= 0x8001000;
				return workInProgress;
			}
			current = createWorkInProgress(current.child, {
				mode: nextProps.mode,
				children: nextProps.children
			});
			current.ref = workInProgress.ref;
			workInProgress.child = current;
			current.return = workInProgress;
			return current;
		}
		function markRef(current, workInProgress) {
			var ref = workInProgress.ref;
			if (null === ref) null !== current && null !== current.ref && (workInProgress.flags |= 4194816);
			else {
				if ("function" !== typeof ref && "object" !== typeof ref) throw Error(formatProdErrorMessage(284));
				if (null === current || current.ref !== ref) workInProgress.flags |= 4194816;
			}
		}
		function updateFunctionComponent(current, workInProgress, Component, nextProps, renderLanes) {
			prepareToReadContext(workInProgress);
			Component = renderWithHooks(current, workInProgress, Component, nextProps, void 0, renderLanes);
			nextProps = checkDidRenderIdHook();
			if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
			isHydrating && nextProps && pushMaterializedTreeId(workInProgress);
			workInProgress.flags |= 1;
			reconcileChildren(current, workInProgress, Component, renderLanes);
			return workInProgress.child;
		}
		function replayFunctionComponent(current, workInProgress, nextProps, Component, secondArg, renderLanes) {
			prepareToReadContext(workInProgress);
			workInProgress.updateQueue = null;
			nextProps = renderWithHooksAgain(workInProgress, Component, nextProps, secondArg);
			finishRenderingHooks(current);
			Component = checkDidRenderIdHook();
			if (null !== current && !didReceiveUpdate) return bailoutHooks(current, workInProgress, renderLanes), bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
			isHydrating && Component && pushMaterializedTreeId(workInProgress);
			workInProgress.flags |= 1;
			reconcileChildren(current, workInProgress, nextProps, renderLanes);
			return workInProgress.child;
		}
		function updateClassComponent(current, workInProgress, Component, nextProps, renderLanes) {
			prepareToReadContext(workInProgress);
			if (null === workInProgress.stateNode) {
				var context = emptyContextObject, contextType = Component.contextType;
				"object" === typeof contextType && null !== contextType && (context = readContext(contextType));
				context = new Component(nextProps, context);
				workInProgress.memoizedState = null !== context.state && void 0 !== context.state ? context.state : null;
				context.updater = classComponentUpdater;
				workInProgress.stateNode = context;
				context._reactInternals = workInProgress;
				context = workInProgress.stateNode;
				context.props = nextProps;
				context.state = workInProgress.memoizedState;
				context.refs = {};
				initializeUpdateQueue(workInProgress);
				contextType = Component.contextType;
				context.context = "object" === typeof contextType && null !== contextType ? readContext(contextType) : emptyContextObject;
				context.state = workInProgress.memoizedState;
				contextType = Component.getDerivedStateFromProps;
				"function" === typeof contextType && (applyDerivedStateFromProps(workInProgress, Component, contextType, nextProps), context.state = workInProgress.memoizedState);
				"function" === typeof Component.getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || (contextType = context.state, "function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount(), contextType !== context.state && classComponentUpdater.enqueueReplaceState(context, context.state, null), processUpdateQueue(workInProgress, nextProps, context, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction(), context.state = workInProgress.memoizedState);
				"function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308);
				nextProps = !0;
			} else if (null === current) {
				context = workInProgress.stateNode;
				var unresolvedOldProps = workInProgress.memoizedProps, oldProps = resolveClassComponentProps(Component, unresolvedOldProps);
				context.props = oldProps;
				var oldContext = context.context, contextType$jscomp$0 = Component.contextType;
				contextType = emptyContextObject;
				"object" === typeof contextType$jscomp$0 && null !== contextType$jscomp$0 && (contextType = readContext(contextType$jscomp$0));
				var getDerivedStateFromProps = Component.getDerivedStateFromProps;
				contextType$jscomp$0 = "function" === typeof getDerivedStateFromProps || "function" === typeof context.getSnapshotBeforeUpdate;
				unresolvedOldProps = workInProgress.pendingProps !== unresolvedOldProps;
				contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (unresolvedOldProps || oldContext !== contextType) && callComponentWillReceiveProps(workInProgress, context, nextProps, contextType);
				hasForceUpdate = !1;
				var oldState = workInProgress.memoizedState;
				context.state = oldState;
				processUpdateQueue(workInProgress, nextProps, context, renderLanes);
				suspendIfUpdateReadFromEntangledAsyncAction();
				oldContext = workInProgress.memoizedState;
				unresolvedOldProps || oldState !== oldContext || hasForceUpdate ? ("function" === typeof getDerivedStateFromProps && (applyDerivedStateFromProps(workInProgress, Component, getDerivedStateFromProps, nextProps), oldContext = workInProgress.memoizedState), (oldProps = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, oldProps, nextProps, oldState, oldContext, contextType)) ? (contextType$jscomp$0 || "function" !== typeof context.UNSAFE_componentWillMount && "function" !== typeof context.componentWillMount || ("function" === typeof context.componentWillMount && context.componentWillMount(), "function" === typeof context.UNSAFE_componentWillMount && context.UNSAFE_componentWillMount()), "function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308)) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = oldContext), context.props = nextProps, context.state = oldContext, context.context = contextType, nextProps = oldProps) : ("function" === typeof context.componentDidMount && (workInProgress.flags |= 4194308), nextProps = !1);
			} else {
				context = workInProgress.stateNode;
				cloneUpdateQueue(current, workInProgress);
				contextType = workInProgress.memoizedProps;
				contextType$jscomp$0 = resolveClassComponentProps(Component, contextType);
				context.props = contextType$jscomp$0;
				getDerivedStateFromProps = workInProgress.pendingProps;
				oldState = context.context;
				oldContext = Component.contextType;
				oldProps = emptyContextObject;
				"object" === typeof oldContext && null !== oldContext && (oldProps = readContext(oldContext));
				unresolvedOldProps = Component.getDerivedStateFromProps;
				(oldContext = "function" === typeof unresolvedOldProps || "function" === typeof context.getSnapshotBeforeUpdate) || "function" !== typeof context.UNSAFE_componentWillReceiveProps && "function" !== typeof context.componentWillReceiveProps || (contextType !== getDerivedStateFromProps || oldState !== oldProps) && callComponentWillReceiveProps(workInProgress, context, nextProps, oldProps);
				hasForceUpdate = !1;
				oldState = workInProgress.memoizedState;
				context.state = oldState;
				processUpdateQueue(workInProgress, nextProps, context, renderLanes);
				suspendIfUpdateReadFromEntangledAsyncAction();
				var newState = workInProgress.memoizedState;
				contextType !== getDerivedStateFromProps || oldState !== newState || hasForceUpdate || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies) ? ("function" === typeof unresolvedOldProps && (applyDerivedStateFromProps(workInProgress, Component, unresolvedOldProps, nextProps), newState = workInProgress.memoizedState), (contextType$jscomp$0 = hasForceUpdate || checkShouldComponentUpdate(workInProgress, Component, contextType$jscomp$0, nextProps, oldState, newState, oldProps) || null !== current && null !== current.dependencies && checkIfContextChanged(current.dependencies)) ? (oldContext || "function" !== typeof context.UNSAFE_componentWillUpdate && "function" !== typeof context.componentWillUpdate || ("function" === typeof context.componentWillUpdate && context.componentWillUpdate(nextProps, newState, oldProps), "function" === typeof context.UNSAFE_componentWillUpdate && context.UNSAFE_componentWillUpdate(nextProps, newState, oldProps)), "function" === typeof context.componentDidUpdate && (workInProgress.flags |= 4), "function" === typeof context.getSnapshotBeforeUpdate && (workInProgress.flags |= 1024)) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), workInProgress.memoizedProps = nextProps, workInProgress.memoizedState = newState), context.props = nextProps, context.state = newState, context.context = oldProps, nextProps = contextType$jscomp$0) : ("function" !== typeof context.componentDidUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 4), "function" !== typeof context.getSnapshotBeforeUpdate || contextType === current.memoizedProps && oldState === current.memoizedState || (workInProgress.flags |= 1024), nextProps = !1);
			}
			context = nextProps;
			markRef(current, workInProgress);
			nextProps = 0 !== (workInProgress.flags & 128);
			context || nextProps ? (context = workInProgress.stateNode, Component = nextProps && "function" !== typeof Component.getDerivedStateFromError ? null : context.render(), workInProgress.flags |= 1, null !== current && nextProps ? (workInProgress.child = reconcileChildFibers(workInProgress, current.child, null, renderLanes), workInProgress.child = reconcileChildFibers(workInProgress, null, Component, renderLanes)) : reconcileChildren(current, workInProgress, Component, renderLanes), workInProgress.memoizedState = context.state, current = workInProgress.child) : current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
			return current;
		}
		function mountHostRootWithoutHydrating(current, workInProgress, nextChildren, renderLanes) {
			resetHydrationState();
			workInProgress.flags |= 256;
			reconcileChildren(current, workInProgress, nextChildren, renderLanes);
			return workInProgress.child;
		}
		function mountSuspenseOffscreenState(renderLanes) {
			return {
				baseLanes: renderLanes,
				cachePool: getSuspendedCache()
			};
		}
		function getRemainingWorkInPrimaryTree(current, primaryTreeDidDefer, renderLanes) {
			current = null !== current ? current.childLanes & ~renderLanes : 0;
			primaryTreeDidDefer && (current |= workInProgressDeferredLane);
			return current;
		}
		function updateSuspenseComponent(current, workInProgress, renderLanes) {
			var nextProps = workInProgress.pendingProps, showFallback = !1, didSuspend = 0 !== (workInProgress.flags & 128), JSCompiler_temp;
			(JSCompiler_temp = didSuspend) || (JSCompiler_temp = null !== current && null === current.memoizedState ? !1 : 0 !== (suspenseStackCursor.current & 2));
			JSCompiler_temp && (showFallback = !0, workInProgress.flags &= -129);
			JSCompiler_temp = 0 !== (workInProgress.flags & 32);
			workInProgress.flags &= -33;
			if (null === current) {
				if (isHydrating) {
					showFallback ? pushPrimaryTreeSuspenseHandler(workInProgress) : reuseSuspenseHandlerOnStack();
					(current = nextHydratableInstance) ? (current = canHydrateSuspenseInstance(current, rootOrSingletonContext), null !== current && (workInProgress.memoizedState = {
						dehydrated: current,
						treeContext: null !== treeContextProvider ? {
							id: treeContextId,
							overflow: treeContextOverflow
						} : null,
						retryLane: 536870912,
						hydrationErrors: null
					}, renderLanes = createFiberFromDehydratedFragment(current), renderLanes.return = workInProgress, workInProgress.child = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null)) : current = null;
					if (null === current) throw throwOnHydrationMismatch(workInProgress);
					isSuspenseInstanceFallback(current) ? workInProgress.lanes = 32 : workInProgress.lanes = 536870912;
					return null;
				}
				didSuspend = nextProps.children;
				nextProps = nextProps.fallback;
				if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = workInProgress.mode, didSuspend = mountWorkInProgressOffscreenFiber({
					mode: "hidden",
					children: didSuspend
				}, showFallback), nextProps = createFiberFromFragment(nextProps, showFallback, renderLanes, null), didSuspend.return = workInProgress, nextProps.return = workInProgress, didSuspend.sibling = nextProps, workInProgress.child = didSuspend, nextProps = workInProgress.child, nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes), nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(null, nextProps);
				pushPrimaryTreeSuspenseHandler(workInProgress);
				return mountSuspensePrimaryChildren(workInProgress, didSuspend);
			}
			var prevState = current.memoizedState;
			if (null !== prevState) {
				var dehydrated$75 = prevState.dehydrated;
				if (null !== dehydrated$75) return updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, JSCompiler_temp, nextProps, dehydrated$75, prevState, renderLanes);
			}
			if (showFallback) return reuseSuspenseHandlerOnStack(), showFallback = nextProps.fallback, didSuspend = workInProgress.mode, prevState = current.child, dehydrated$75 = prevState.sibling, nextProps = createWorkInProgress(prevState, {
				mode: "hidden",
				children: nextProps.children
			}), nextProps.subtreeFlags = prevState.subtreeFlags & 0x47f00000, null !== dehydrated$75 ? showFallback = createWorkInProgress(dehydrated$75, showFallback) : (showFallback = createFiberFromFragment(showFallback, didSuspend, renderLanes, null), showFallback.flags |= 2), showFallback.return = workInProgress, nextProps.return = workInProgress, nextProps.sibling = showFallback, workInProgress.child = nextProps, bailoutOffscreenComponent(null, nextProps), nextProps = workInProgress.child, showFallback = current.child.memoizedState, null === showFallback ? showFallback = mountSuspenseOffscreenState(renderLanes) : (didSuspend = showFallback.cachePool, null !== didSuspend ? (prevState = isPrimaryRenderer ? CacheContext._currentValue : CacheContext._currentValue2, didSuspend = didSuspend.parent !== prevState ? {
				parent: prevState,
				pool: prevState
			} : didSuspend) : didSuspend = getSuspendedCache(), showFallback = {
				baseLanes: showFallback.baseLanes | renderLanes,
				cachePool: didSuspend
			}), nextProps.memoizedState = showFallback, nextProps.childLanes = getRemainingWorkInPrimaryTree(current, JSCompiler_temp, renderLanes), workInProgress.memoizedState = SUSPENDED_MARKER, bailoutOffscreenComponent(current.child, nextProps);
			pushPrimaryTreeSuspenseHandler(workInProgress);
			renderLanes = current.child;
			current = renderLanes.sibling;
			renderLanes = createWorkInProgress(renderLanes, {
				mode: "visible",
				children: nextProps.children
			});
			renderLanes.return = workInProgress;
			renderLanes.sibling = null;
			null !== current && (JSCompiler_temp = workInProgress.deletions, null === JSCompiler_temp ? (workInProgress.deletions = [current], workInProgress.flags |= 16) : JSCompiler_temp.push(current));
			workInProgress.child = renderLanes;
			workInProgress.memoizedState = null;
			return renderLanes;
		}
		function mountSuspensePrimaryChildren(workInProgress, primaryChildren) {
			primaryChildren = mountWorkInProgressOffscreenFiber({
				mode: "visible",
				children: primaryChildren
			}, workInProgress.mode);
			primaryChildren.return = workInProgress;
			return workInProgress.child = primaryChildren;
		}
		function mountWorkInProgressOffscreenFiber(offscreenProps, mode) {
			offscreenProps = createFiber(22, offscreenProps, null, mode);
			offscreenProps.lanes = 0;
			return offscreenProps;
		}
		function retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes) {
			reconcileChildFibers(workInProgress, current.child, null, renderLanes);
			current = mountSuspensePrimaryChildren(workInProgress, workInProgress.pendingProps.children);
			current.flags |= 2;
			workInProgress.memoizedState = null;
			return current;
		}
		function updateDehydratedSuspenseComponent(current, workInProgress, didSuspend, didPrimaryChildrenDefer, nextProps, suspenseInstance, suspenseState, renderLanes) {
			if (didSuspend) {
				if (workInProgress.flags & 256) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags &= -257, retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
				if (null !== workInProgress.memoizedState) return reuseSuspenseHandlerOnStack(), workInProgress.child = current.child, workInProgress.flags |= 128, null;
				reuseSuspenseHandlerOnStack();
				suspenseInstance = nextProps.fallback;
				suspenseState = workInProgress.mode;
				nextProps = mountWorkInProgressOffscreenFiber({
					mode: "visible",
					children: nextProps.children
				}, suspenseState);
				suspenseInstance = createFiberFromFragment(suspenseInstance, suspenseState, renderLanes, null);
				suspenseInstance.flags |= 2;
				nextProps.return = workInProgress;
				suspenseInstance.return = workInProgress;
				nextProps.sibling = suspenseInstance;
				workInProgress.child = nextProps;
				reconcileChildFibers(workInProgress, current.child, null, renderLanes);
				nextProps = workInProgress.child;
				nextProps.memoizedState = mountSuspenseOffscreenState(renderLanes);
				nextProps.childLanes = getRemainingWorkInPrimaryTree(current, didPrimaryChildrenDefer, renderLanes);
				workInProgress.memoizedState = SUSPENDED_MARKER;
				return bailoutOffscreenComponent(null, nextProps);
			}
			pushPrimaryTreeSuspenseHandler(workInProgress);
			if (isSuspenseInstanceFallback(suspenseInstance)) return didPrimaryChildrenDefer = getSuspenseInstanceFallbackErrorDetails(suspenseInstance).digest, "" !== didPrimaryChildrenDefer && (nextProps = Error(formatProdErrorMessage(419)), nextProps.stack = "", nextProps.digest = didPrimaryChildrenDefer, queueHydrationError({
				value: nextProps,
				source: null,
				stack: null
			})), retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			didReceiveUpdate || propagateParentContextChanges(current, workInProgress, renderLanes, !1);
			didPrimaryChildrenDefer = 0 !== (renderLanes & current.childLanes);
			if (didReceiveUpdate || didPrimaryChildrenDefer) {
				if (null !== currentTreeHiddenStackCursor.current) return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
				didPrimaryChildrenDefer = workInProgressRoot;
				if (null !== didPrimaryChildrenDefer && (nextProps = getBumpedLaneForHydration(didPrimaryChildrenDefer, renderLanes), 0 !== nextProps && nextProps !== suspenseState.retryLane)) throw suspenseState.retryLane = nextProps, enqueueConcurrentRenderForLane(current, nextProps), scheduleUpdateOnFiber(didPrimaryChildrenDefer, current, nextProps), SelectiveHydrationException;
				isSuspenseInstancePending(suspenseInstance) || renderDidSuspendDelayIfPossible();
				return retrySuspenseComponentWithoutHydrating(current, workInProgress, renderLanes);
			}
			if (isSuspenseInstancePending(suspenseInstance)) return workInProgress.flags |= 192, workInProgress.child = current.child, null;
			current = suspenseState.treeContext;
			supportsHydration && (nextHydratableInstance = getFirstHydratableChildWithinSuspenseInstance(suspenseInstance), hydrationParentFiber = workInProgress, isHydrating = !0, hydrationErrors = null, rootOrSingletonContext = !1, null !== current && restoreSuspendedTreeContext(workInProgress, current));
			workInProgress = mountSuspensePrimaryChildren(workInProgress, nextProps.children);
			workInProgress.flags |= 0x8001000;
			return workInProgress;
		}
		function scheduleSuspenseWorkOnFiber(fiber, renderLanes, propagationRoot) {
			fiber.lanes |= renderLanes;
			var alternate = fiber.alternate;
			null !== alternate && (alternate.lanes |= renderLanes);
			scheduleContextWorkOnParentPath(fiber.return, renderLanes, propagationRoot);
		}
		function findLastContentRow(firstChild) {
			for (var lastContentRow = null; null !== firstChild;) {
				var currentRow = firstChild.alternate;
				null !== currentRow && null === findFirstSuspended(currentRow) && (lastContentRow = firstChild);
				firstChild = firstChild.sibling;
			}
			return lastContentRow;
		}
		function initSuspenseListRenderState(workInProgress, isBackwards, tail, lastContentRow, tailMode, treeForkCount) {
			var renderState = workInProgress.memoizedState;
			null === renderState ? workInProgress.memoizedState = {
				isBackwards,
				rendering: null,
				renderingStartTime: 0,
				last: lastContentRow,
				tail,
				tailMode,
				treeForkCount
			} : (renderState.isBackwards = isBackwards, renderState.rendering = null, renderState.renderingStartTime = 0, renderState.last = lastContentRow, renderState.tail = tail, renderState.tailMode = tailMode, renderState.treeForkCount = treeForkCount);
		}
		function reverseChildren(fiber) {
			var row = fiber.child;
			for (fiber.child = null; null !== row;) {
				var nextRow = row.sibling;
				row.sibling = fiber.child;
				fiber.child = row;
				row = nextRow;
			}
		}
		function updateSuspenseListComponent(current, workInProgress, renderLanes) {
			var nextProps = workInProgress.pendingProps, revealOrder = nextProps.revealOrder, tailMode = nextProps.tail;
			nextProps = nextProps.children;
			var suspenseContext = suspenseStackCursor.current;
			if (workInProgress.flags & 128) return pushSuspenseListContext(workInProgress, suspenseContext), null;
			var shouldForceFallback = 0 !== (suspenseContext & 2);
			shouldForceFallback ? (suspenseContext = suspenseContext & 1 | 2, workInProgress.flags |= 128) : suspenseContext &= 1;
			pushSuspenseListContext(workInProgress, suspenseContext);
			"backwards" === revealOrder && null !== current ? (reverseChildren(current), reconcileChildren(current, workInProgress, nextProps, renderLanes), reverseChildren(current)) : reconcileChildren(current, workInProgress, nextProps, renderLanes);
			nextProps = isHydrating ? treeForkCount : 0;
			if (!shouldForceFallback && null !== current && 0 !== (current.flags & 128)) a: for (current = workInProgress.child; null !== current;) {
				if (13 === current.tag) null !== current.memoizedState && scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
				else if (19 === current.tag) scheduleSuspenseWorkOnFiber(current, renderLanes, workInProgress);
				else if (null !== current.child) {
					current.child.return = current;
					current = current.child;
					continue;
				}
				if (current === workInProgress) break a;
				for (; null === current.sibling;) {
					if (null === current.return || current.return === workInProgress) break a;
					current = current.return;
				}
				current.sibling.return = current.return;
				current = current.sibling;
			}
			switch (revealOrder) {
				case "backwards":
					renderLanes = findLastContentRow(workInProgress.child);
					null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null, reverseChildren(workInProgress));
					initSuspenseListRenderState(workInProgress, !0, revealOrder, null, tailMode, nextProps);
					break;
				case "unstable_legacy-backwards":
					renderLanes = null;
					revealOrder = workInProgress.child;
					for (workInProgress.child = null; null !== revealOrder;) {
						current = revealOrder.alternate;
						if (null !== current && null === findFirstSuspended(current)) {
							workInProgress.child = revealOrder;
							break;
						}
						current = revealOrder.sibling;
						revealOrder.sibling = renderLanes;
						renderLanes = revealOrder;
						revealOrder = current;
					}
					initSuspenseListRenderState(workInProgress, !0, renderLanes, null, tailMode, nextProps);
					break;
				case "together":
					initSuspenseListRenderState(workInProgress, !1, null, null, void 0, nextProps);
					break;
				case "independent":
					workInProgress.memoizedState = null;
					break;
				default: renderLanes = findLastContentRow(workInProgress.child), null === renderLanes ? (revealOrder = workInProgress.child, workInProgress.child = null) : (revealOrder = renderLanes.sibling, renderLanes.sibling = null), initSuspenseListRenderState(workInProgress, !1, revealOrder, renderLanes, tailMode, nextProps);
			}
			return workInProgress.child;
		}
		function updateContextProvider(current, workInProgress, renderLanes) {
			var newProps = workInProgress.pendingProps;
			pushProvider(workInProgress, workInProgress.type, newProps.value);
			reconcileChildren(current, workInProgress, newProps.children, renderLanes);
			return workInProgress.child;
		}
		function bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes) {
			null !== current && (workInProgress.dependencies = current.dependencies);
			workInProgressRootSkippedLanes |= workInProgress.lanes;
			if (0 === (renderLanes & workInProgress.childLanes)) if (null !== current) {
				if (propagateParentContextChanges(current, workInProgress, renderLanes, !1), 0 === (renderLanes & workInProgress.childLanes)) return null;
			} else return null;
			if (null !== current && workInProgress.child !== current.child) throw Error(formatProdErrorMessage(153));
			if (null !== workInProgress.child) {
				current = workInProgress.child;
				renderLanes = createWorkInProgress(current, current.pendingProps);
				workInProgress.child = renderLanes;
				for (renderLanes.return = workInProgress; null !== current.sibling;) current = current.sibling, renderLanes = renderLanes.sibling = createWorkInProgress(current, current.pendingProps), renderLanes.return = workInProgress;
				renderLanes.sibling = null;
			}
			return workInProgress.child;
		}
		function checkScheduledUpdateOrContext(current, renderLanes) {
			if (0 !== (current.lanes & renderLanes)) return !0;
			current = current.dependencies;
			return null !== current && checkIfContextChanged(current) ? !0 : !1;
		}
		function attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes) {
			switch (workInProgress.tag) {
				case 3:
					pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
					pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
					resetHydrationState();
					break;
				case 27:
				case 5:
					pushHostContext(workInProgress);
					break;
				case 4:
					pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
					break;
				case 10:
					pushProvider(workInProgress, workInProgress.type, workInProgress.memoizedProps.value);
					break;
				case 31:
					if (null !== workInProgress.memoizedState) return workInProgress.flags |= 128, pushDehydratedActivitySuspenseHandler(workInProgress), null;
					break;
				case 13:
					var state$86 = workInProgress.memoizedState;
					if (null !== state$86) {
						if (null !== state$86.dehydrated) return pushPrimaryTreeSuspenseHandler(workInProgress), workInProgress.flags |= 128, null;
						state$86 = propagateParentContextChanges(current, workInProgress, renderLanes, !1);
						var primaryChildLanes = workInProgress.child.childLanes;
						if (state$86 || 0 !== (renderLanes & primaryChildLanes)) return updateSuspenseComponent(current, workInProgress, renderLanes);
						pushPrimaryTreeSuspenseHandler(workInProgress);
						current = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
						return null !== current ? current.sibling : null;
					}
					pushPrimaryTreeSuspenseHandler(workInProgress);
					break;
				case 19:
					if (workInProgress.flags & 128) return updateSuspenseListComponent(current, workInProgress, renderLanes);
					primaryChildLanes = 0 !== (current.flags & 128);
					state$86 = 0 !== (renderLanes & workInProgress.childLanes);
					state$86 || (propagateParentContextChanges(current, workInProgress, renderLanes, !1), state$86 = 0 !== (renderLanes & workInProgress.childLanes));
					if (primaryChildLanes) {
						if (state$86) return updateSuspenseListComponent(current, workInProgress, renderLanes);
						workInProgress.flags |= 128;
					}
					primaryChildLanes = workInProgress.memoizedState;
					null !== primaryChildLanes && (primaryChildLanes.rendering = null, primaryChildLanes.tail = null, primaryChildLanes.lastEffect = null);
					pushSuspenseListContext(workInProgress, suspenseStackCursor.current);
					if (state$86) break;
					else return null;
				case 22: return workInProgress.lanes = 0, updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
				case 24: pushProvider(workInProgress, CacheContext, current.memoizedState.cache);
			}
			return bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
		}
		function beginWork(current, workInProgress, renderLanes) {
			if (null !== current) if (current.memoizedProps !== workInProgress.pendingProps) didReceiveUpdate = !0;
			else {
				if (!checkScheduledUpdateOrContext(current, renderLanes) && 0 === (workInProgress.flags & 128)) return didReceiveUpdate = !1, attemptEarlyBailoutIfNoScheduledUpdate(current, workInProgress, renderLanes);
				didReceiveUpdate = 0 !== (current.flags & 131072) ? !0 : !1;
			}
			else didReceiveUpdate = !1, isHydrating && 0 !== (workInProgress.flags & 1048576) && pushTreeId(workInProgress, treeForkCount, workInProgress.index);
			workInProgress.lanes = 0;
			switch (workInProgress.tag) {
				case 16:
					a: {
						var props = workInProgress.pendingProps;
						current = resolveLazy(workInProgress.elementType);
						workInProgress.type = current;
						if ("function" === typeof current) shouldConstruct(current) ? (props = resolveClassComponentProps(current, props), workInProgress.tag = 1, workInProgress = updateClassComponent(null, workInProgress, current, props, renderLanes)) : (workInProgress.tag = 0, workInProgress = updateFunctionComponent(null, workInProgress, current, props, renderLanes));
						else {
							if (void 0 !== current && null !== current) {
								var $$typeof = current.$$typeof;
								if ($$typeof === REACT_FORWARD_REF_TYPE) {
									workInProgress.tag = 11;
									workInProgress = updateForwardRef(null, workInProgress, current, props, renderLanes);
									break a;
								} else if ($$typeof === REACT_MEMO_TYPE) {
									workInProgress.tag = 14;
									workInProgress = updateMemoComponent(null, workInProgress, current, props, renderLanes);
									break a;
								} else if ($$typeof === REACT_CONTEXT_TYPE) {
									workInProgress.tag = 10;
									workInProgress.type = current;
									workInProgress = updateContextProvider(null, workInProgress, renderLanes);
									break a;
								}
							}
							workInProgress = getComponentNameFromType(current) || current;
							throw Error(formatProdErrorMessage(306, workInProgress, ""));
						}
					}
					return workInProgress;
				case 0: return updateFunctionComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
				case 1: return props = workInProgress.type, $$typeof = resolveClassComponentProps(props, workInProgress.pendingProps), updateClassComponent(current, workInProgress, props, $$typeof, renderLanes);
				case 3:
					a: {
						pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo);
						if (null === current) throw Error(formatProdErrorMessage(387));
						var nextProps = workInProgress.pendingProps;
						$$typeof = workInProgress.memoizedState;
						props = $$typeof.element;
						cloneUpdateQueue(current, workInProgress);
						processUpdateQueue(workInProgress, nextProps, null, renderLanes);
						var nextState = workInProgress.memoizedState;
						nextProps = nextState.cache;
						pushProvider(workInProgress, CacheContext, nextProps);
						nextProps !== $$typeof.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0);
						suspendIfUpdateReadFromEntangledAsyncAction();
						nextProps = nextState.element;
						if (supportsHydration && $$typeof.isDehydrated) if ($$typeof = {
							element: nextProps,
							isDehydrated: !1,
							cache: nextState.cache
						}, workInProgress.updateQueue.baseState = $$typeof, workInProgress.memoizedState = $$typeof, workInProgress.flags & 256) {
							workInProgress = mountHostRootWithoutHydrating(current, workInProgress, nextProps, renderLanes);
							break a;
						} else if (nextProps !== props) {
							props = createCapturedValueAtFiber(Error(formatProdErrorMessage(424)), workInProgress);
							queueHydrationError(props);
							workInProgress = mountHostRootWithoutHydrating(current, workInProgress, nextProps, renderLanes);
							break a;
						} else for (supportsHydration && (nextHydratableInstance = getFirstHydratableChildWithinContainer(workInProgress.stateNode.containerInfo), hydrationParentFiber = workInProgress, isHydrating = !0, hydrationErrors = null, rootOrSingletonContext = !0), renderLanes = mountChildFibers(workInProgress, null, nextProps, renderLanes), workInProgress.child = renderLanes; renderLanes;) renderLanes.flags = renderLanes.flags & -3 | 0x8001000, renderLanes = renderLanes.sibling;
						else {
							resetHydrationState();
							if (nextProps === props) {
								workInProgress = bailoutOnAlreadyFinishedWork(current, workInProgress, renderLanes);
								break a;
							}
							reconcileChildren(current, workInProgress, nextProps, renderLanes);
						}
						workInProgress = workInProgress.child;
					}
					return workInProgress;
				case 26: if (supportsResources) return markRef(current, workInProgress), null === current ? (renderLanes = getResource(workInProgress.type, null, workInProgress.pendingProps, null)) ? workInProgress.memoizedState = renderLanes : isHydrating || (workInProgress.stateNode = createHoistableInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current, workInProgress)) : workInProgress.memoizedState = getResource(workInProgress.type, current.memoizedProps, workInProgress.pendingProps, current.memoizedState), null;
				case 27: if (supportsSingletons) return pushHostContext(workInProgress), null === current && supportsSingletons && isHydrating && (props = workInProgress.stateNode = resolveSingletonInstance(workInProgress.type, workInProgress.pendingProps, rootInstanceStackCursor.current, contextStackCursor.current, !1), hydrationParentFiber = workInProgress, rootOrSingletonContext = !0, nextHydratableInstance = getFirstHydratableChildWithinSingleton(workInProgress.type, props, nextHydratableInstance)), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), markRef(current, workInProgress), null === current && (workInProgress.flags |= 4194304), workInProgress.child;
				case 5:
					if (null === current && isHydrating) {
						validateHydratableInstance(workInProgress.type, workInProgress.pendingProps, contextStackCursor.current);
						if ($$typeof = props = nextHydratableInstance) props = canHydrateInstance(props, workInProgress.type, workInProgress.pendingProps, rootOrSingletonContext), null !== props ? (workInProgress.stateNode = props, hydrationParentFiber = workInProgress, nextHydratableInstance = getFirstHydratableChild(props), rootOrSingletonContext = !1, $$typeof = !0) : $$typeof = !1;
						$$typeof || throwOnHydrationMismatch(workInProgress);
					}
					pushHostContext(workInProgress);
					$$typeof = workInProgress.type;
					nextProps = workInProgress.pendingProps;
					nextState = null !== current ? current.memoizedProps : null;
					props = nextProps.children;
					shouldSetTextContent($$typeof, nextProps) ? props = null : null !== nextState && shouldSetTextContent($$typeof, nextState) && (workInProgress.flags |= 32);
					null !== workInProgress.memoizedState && ($$typeof = renderWithHooks(current, workInProgress, TransitionAwareHostComponent, null, null, renderLanes), isPrimaryRenderer ? HostTransitionContext._currentValue = $$typeof : HostTransitionContext._currentValue2 = $$typeof);
					markRef(current, workInProgress);
					reconcileChildren(current, workInProgress, props, renderLanes);
					return workInProgress.child;
				case 6:
					if (null === current && isHydrating) {
						validateHydratableTextInstance(workInProgress.pendingProps, contextStackCursor.current);
						if (current = renderLanes = nextHydratableInstance) renderLanes = canHydrateTextInstance(renderLanes, workInProgress.pendingProps, rootOrSingletonContext), null !== renderLanes ? (workInProgress.stateNode = renderLanes, hydrationParentFiber = workInProgress, nextHydratableInstance = null, current = !0) : current = !1;
						current || throwOnHydrationMismatch(workInProgress);
					}
					return null;
				case 13: return updateSuspenseComponent(current, workInProgress, renderLanes);
				case 4: return pushHostContainer(workInProgress, workInProgress.stateNode.containerInfo), props = workInProgress.pendingProps, null === current ? workInProgress.child = reconcileChildFibers(workInProgress, null, props, renderLanes) : reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
				case 11: return updateForwardRef(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
				case 7: return props = workInProgress.pendingProps, markRef(current, workInProgress), reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
				case 8: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
				case 12: return reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
				case 10: return updateContextProvider(current, workInProgress, renderLanes);
				case 9: return $$typeof = workInProgress.type._context, props = workInProgress.pendingProps.children, prepareToReadContext(workInProgress), $$typeof = readContext($$typeof), props = props($$typeof), workInProgress.flags |= 1, reconcileChildren(current, workInProgress, props, renderLanes), workInProgress.child;
				case 14: return updateMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
				case 15: return updateSimpleMemoComponent(current, workInProgress, workInProgress.type, workInProgress.pendingProps, renderLanes);
				case 19: return updateSuspenseListComponent(current, workInProgress, renderLanes);
				case 31: return updateActivityComponent(current, workInProgress, renderLanes);
				case 22: return updateOffscreenComponent(current, workInProgress, renderLanes, workInProgress.pendingProps);
				case 24: return prepareToReadContext(workInProgress), props = readContext(CacheContext), null === current ? ($$typeof = peekCacheFromPool(), null === $$typeof && ($$typeof = workInProgressRoot, nextProps = createCache(), $$typeof.pooledCache = nextProps, nextProps.refCount++, null !== nextProps && ($$typeof.pooledCacheLanes |= renderLanes), $$typeof = nextProps), workInProgress.memoizedState = {
					parent: props,
					cache: $$typeof
				}, initializeUpdateQueue(workInProgress), pushProvider(workInProgress, CacheContext, $$typeof)) : (0 !== (current.lanes & renderLanes) && (cloneUpdateQueue(current, workInProgress), processUpdateQueue(workInProgress, null, null, renderLanes), suspendIfUpdateReadFromEntangledAsyncAction()), $$typeof = current.memoizedState, nextProps = workInProgress.memoizedState, $$typeof.parent !== props ? ($$typeof = {
					parent: props,
					cache: props
				}, workInProgress.memoizedState = $$typeof, 0 === workInProgress.lanes && (workInProgress.memoizedState = workInProgress.updateQueue.baseState = $$typeof), pushProvider(workInProgress, CacheContext, props)) : (props = nextProps.cache, pushProvider(workInProgress, CacheContext, props), props !== $$typeof.cache && propagateContextChanges(workInProgress, [CacheContext], renderLanes, !0))), reconcileChildren(current, workInProgress, workInProgress.pendingProps.children, renderLanes), workInProgress.child;
				case 30: return null === workInProgress.stateNode && (workInProgress.stateNode = {
					autoName: null,
					paired: null,
					clones: null,
					ref: null
				}), props = workInProgress.pendingProps, null != props.name && "auto" !== props.name ? workInProgress.flags |= null === current ? 18882560 : 18874368 : isHydrating && pushMaterializedTreeId(workInProgress), null !== current && current.memoizedProps.name !== props.name ? workInProgress.flags |= 4194816 : markRef(current, workInProgress), reconcileChildren(current, workInProgress, props.children, renderLanes), workInProgress.child;
				case 29: throw workInProgress.pendingProps;
			}
			throw Error(formatProdErrorMessage(156, workInProgress.tag));
		}
		function markUpdate(workInProgress) {
			workInProgress.flags |= 4;
		}
		function markCloned(workInProgress) {
			supportsPersistence && (workInProgress.flags |= 8);
		}
		function doesRequireClone(current, completedWork) {
			if (null !== current && current.child === completedWork.child) return !1;
			if (0 !== (completedWork.flags & 16)) return !0;
			for (current = completedWork.child; null !== current;) {
				if (0 !== (current.flags & 8218) || 0 !== (current.subtreeFlags & 8218)) return !0;
				current = current.sibling;
			}
			return !1;
		}
		function appendAllChildren(parent, workInProgress, needsVisibilityToggle, isHidden) {
			if (supportsMutation) for (needsVisibilityToggle = workInProgress.child; null !== needsVisibilityToggle;) {
				if (5 === needsVisibilityToggle.tag || 6 === needsVisibilityToggle.tag) appendInitialChild(parent, needsVisibilityToggle.stateNode);
				else if (!(4 === needsVisibilityToggle.tag || supportsSingletons && 27 === needsVisibilityToggle.tag) && null !== needsVisibilityToggle.child) {
					needsVisibilityToggle.child.return = needsVisibilityToggle;
					needsVisibilityToggle = needsVisibilityToggle.child;
					continue;
				}
				if (needsVisibilityToggle === workInProgress) break;
				for (; null === needsVisibilityToggle.sibling;) {
					if (null === needsVisibilityToggle.return || needsVisibilityToggle.return === workInProgress) return;
					needsVisibilityToggle = needsVisibilityToggle.return;
				}
				needsVisibilityToggle.sibling.return = needsVisibilityToggle.return;
				needsVisibilityToggle = needsVisibilityToggle.sibling;
			}
			else if (supportsPersistence) for (var node$89 = workInProgress.child; null !== node$89;) {
				if (5 === node$89.tag) {
					var instance = node$89.stateNode;
					needsVisibilityToggle && isHidden && (instance = cloneHiddenInstance(instance, node$89.type, node$89.memoizedProps));
					appendInitialChild(parent, instance);
				} else if (6 === node$89.tag) instance = node$89.stateNode, needsVisibilityToggle && isHidden && (instance = cloneHiddenTextInstance(instance, node$89.memoizedProps)), appendInitialChild(parent, instance);
				else if (4 !== node$89.tag) {
					if (22 === node$89.tag && null !== node$89.memoizedState) instance = node$89.child, null !== instance && (instance.return = node$89), appendAllChildren(parent, node$89, !0, !0);
					else if (null !== node$89.child) {
						node$89.child.return = node$89;
						node$89 = node$89.child;
						continue;
					}
				}
				if (node$89 === workInProgress) break;
				for (; null === node$89.sibling;) {
					if (null === node$89.return || node$89.return === workInProgress) return;
					node$89 = node$89.return;
				}
				node$89.sibling.return = node$89.return;
				node$89 = node$89.sibling;
			}
		}
		function appendAllChildrenToContainer(containerChildSet, workInProgress, needsVisibilityToggle, isHidden) {
			var hasOffscreenComponentChild = !1;
			if (supportsPersistence) for (var node = workInProgress.child; null !== node;) {
				if (5 === node.tag) {
					var instance = node.stateNode;
					needsVisibilityToggle && isHidden && (instance = cloneHiddenInstance(instance, node.type, node.memoizedProps));
					appendChildToContainerChildSet(containerChildSet, instance);
				} else if (6 === node.tag) instance = node.stateNode, needsVisibilityToggle && isHidden && (instance = cloneHiddenTextInstance(instance, node.memoizedProps)), appendChildToContainerChildSet(containerChildSet, instance);
				else if (4 !== node.tag) {
					if (22 === node.tag && null !== node.memoizedState) hasOffscreenComponentChild = node.child, null !== hasOffscreenComponentChild && (hasOffscreenComponentChild.return = node), appendAllChildrenToContainer(containerChildSet, node, !0, !0), hasOffscreenComponentChild = !0;
					else if (null !== node.child) {
						node.child.return = node;
						node = node.child;
						continue;
					}
				}
				if (node === workInProgress) break;
				for (; null === node.sibling;) {
					if (null === node.return || node.return === workInProgress) return hasOffscreenComponentChild;
					node = node.return;
				}
				node.sibling.return = node.return;
				node = node.sibling;
			}
			return hasOffscreenComponentChild;
		}
		function updateHostContainer(current, workInProgress) {
			if (supportsPersistence && doesRequireClone(current, workInProgress)) {
				current = workInProgress.stateNode;
				var container = current.containerInfo, newChildSet = createContainerChildSet();
				appendAllChildrenToContainer(newChildSet, workInProgress, !1, !1);
				current.pendingChildren = newChildSet;
				markUpdate(workInProgress);
				finalizeContainerChildren(container, newChildSet);
			}
		}
		function updateHostComponent(current, workInProgress, type, newProps) {
			if (supportsMutation) current.memoizedProps !== newProps && markUpdate(workInProgress);
			else if (supportsPersistence) {
				var currentInstance = current.stateNode, oldProps$92 = current.memoizedProps;
				if ((current = doesRequireClone(current, workInProgress)) || oldProps$92 !== newProps) {
					var currentHostContext = contextStackCursor.current;
					oldProps$92 = cloneInstance(currentInstance, type, oldProps$92, newProps, !current, null);
					oldProps$92 === currentInstance ? workInProgress.stateNode = currentInstance : (markCloned(workInProgress), finalizeInitialChildren(oldProps$92, type, newProps, currentHostContext) && markUpdate(workInProgress), workInProgress.stateNode = oldProps$92, current && appendAllChildren(oldProps$92, workInProgress, !1, !1));
				} else workInProgress.stateNode = currentInstance;
			}
		}
		function preloadInstanceAndSuspendIfNeeded(workInProgress, type, oldProps, newProps, renderLanes) {
			if (0 !== (workInProgress.mode & 32) && (null === oldProps ? maySuspendCommit(type, newProps) : maySuspendCommitOnUpdate(type, oldProps, newProps))) {
				if (workInProgress.flags |= 16777216, (renderLanes & 335544128) === renderLanes || maySuspendCommitInSyncRender(type, newProps)) if (preloadInstance(workInProgress.stateNode, type, newProps)) workInProgress.flags |= 8192;
				else if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
				else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
			} else workInProgress.flags &= -16777217;
		}
		function preloadResourceAndSuspendIfNeeded(workInProgress, resource) {
			if (mayResourceSuspendCommit(resource)) {
				if (workInProgress.flags |= 16777216, !preloadResource(resource)) if (shouldRemainOnPreviousScreen()) workInProgress.flags |= 8192;
				else throw suspendedThenable = noopSuspenseyCommitThenable, SuspenseyCommitException;
			} else workInProgress.flags &= -16777217;
		}
		function scheduleRetryEffect(workInProgress, retryQueue) {
			null !== retryQueue && (workInProgress.flags |= 4);
			workInProgress.flags & 16384 && (retryQueue = 22 !== workInProgress.tag ? claimNextRetryLane() : 536870912, workInProgress.lanes |= retryQueue, workInProgressSuspendedRetryLanes |= retryQueue);
		}
		function cutOffTailIfNeeded(renderState, hasRenderedATailFallback) {
			if (!isHydrating) switch (renderState.tailMode) {
				case "visible": break;
				case "collapsed":
					for (var tailNode = renderState.tail, lastTailNode = null; null !== tailNode;) null !== tailNode.alternate && (lastTailNode = tailNode), tailNode = tailNode.sibling;
					null === lastTailNode ? hasRenderedATailFallback || null === renderState.tail ? renderState.tail = null : renderState.tail.sibling = null : lastTailNode.sibling = null;
					break;
				default:
					hasRenderedATailFallback = renderState.tail;
					for (tailNode = null; null !== hasRenderedATailFallback;) null !== hasRenderedATailFallback.alternate && (tailNode = hasRenderedATailFallback), hasRenderedATailFallback = hasRenderedATailFallback.sibling;
					null === tailNode ? renderState.tail = null : tailNode.sibling = null;
			}
		}
		function bubbleProperties(completedWork) {
			var didBailout = null !== completedWork.alternate && completedWork.alternate.child === completedWork.child, newChildLanes = 0, subtreeFlags = 0;
			if (didBailout) for (var child$95 = completedWork.child; null !== child$95;) newChildLanes |= child$95.lanes | child$95.childLanes, subtreeFlags |= child$95.subtreeFlags & 0x47f00000, subtreeFlags |= child$95.flags & 0x47f00000, child$95.return = completedWork, child$95 = child$95.sibling;
			else for (child$95 = completedWork.child; null !== child$95;) newChildLanes |= child$95.lanes | child$95.childLanes, subtreeFlags |= child$95.subtreeFlags, subtreeFlags |= child$95.flags, child$95.return = completedWork, child$95 = child$95.sibling;
			completedWork.subtreeFlags |= subtreeFlags;
			completedWork.childLanes = newChildLanes;
			return didBailout;
		}
		function completeWork(current, workInProgress, renderLanes) {
			var newProps = workInProgress.pendingProps;
			popTreeContext(workInProgress);
			switch (workInProgress.tag) {
				case 16:
				case 15:
				case 0:
				case 11:
				case 7:
				case 8:
				case 12:
				case 9:
				case 14: return bubbleProperties(workInProgress), null;
				case 1: return bubbleProperties(workInProgress), null;
				case 3:
					renderLanes = workInProgress.stateNode;
					newProps = null;
					null !== current && (newProps = current.memoizedState.cache);
					workInProgress.memoizedState.cache !== newProps && (workInProgress.flags |= 2048);
					popProvider(CacheContext);
					popHostContainer();
					renderLanes.pendingContext && (renderLanes.context = renderLanes.pendingContext, renderLanes.pendingContext = null);
					if (null === current || null === current.child) popHydrationState(workInProgress) ? markUpdate(workInProgress) : null === current || current.memoizedState.isDehydrated && 0 === (workInProgress.flags & 256) || (workInProgress.flags |= 1024, upgradeHydrationErrorsToRecoverable());
					updateHostContainer(current, workInProgress);
					bubbleProperties(workInProgress);
					return null;
				case 26: if (supportsResources) {
					var type = workInProgress.type, nextResource = workInProgress.memoizedState;
					null === current ? (markUpdate(workInProgress), null !== nextResource ? (bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, null, newProps, renderLanes))) : nextResource ? nextResource !== current.memoizedState ? (markUpdate(workInProgress), bubbleProperties(workInProgress), preloadResourceAndSuspendIfNeeded(workInProgress, nextResource)) : (bubbleProperties(workInProgress), workInProgress.flags &= -16777217) : (nextResource = current.memoizedProps, supportsMutation ? nextResource !== newProps && markUpdate(workInProgress) : updateHostComponent(current, workInProgress, type, newProps), bubbleProperties(workInProgress), preloadInstanceAndSuspendIfNeeded(workInProgress, type, nextResource, newProps, renderLanes));
					return null;
				}
				case 27: if (supportsSingletons) {
					popHostContext(workInProgress);
					renderLanes = rootInstanceStackCursor.current;
					type = workInProgress.type;
					if (null !== current && null != workInProgress.stateNode) supportsMutation ? current.memoizedProps !== newProps && markUpdate(workInProgress) : updateHostComponent(current, workInProgress, type, newProps);
					else {
						if (!newProps) {
							if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
							bubbleProperties(workInProgress);
							workInProgress.subtreeFlags &= -33554433;
							return null;
						}
						current = contextStackCursor.current;
						popHydrationState(workInProgress) ? prepareToHydrateHostInstance(workInProgress, current) : (current = resolveSingletonInstance(type, newProps, renderLanes, current, !0), workInProgress.stateNode = current, markUpdate(workInProgress));
					}
					bubbleProperties(workInProgress);
					workInProgress.subtreeFlags &= -33554433;
					return null;
				}
				case 5:
					popHostContext(workInProgress);
					type = workInProgress.type;
					if (null !== current && null != workInProgress.stateNode) updateHostComponent(current, workInProgress, type, newProps);
					else {
						if (!newProps) {
							if (null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
							bubbleProperties(workInProgress);
							workInProgress.subtreeFlags &= -33554433;
							return null;
						}
						nextResource = contextStackCursor.current;
						if (popHydrationState(workInProgress)) prepareToHydrateHostInstance(workInProgress, nextResource), finalizeHydratedChildren(workInProgress.stateNode, type, newProps, nextResource) && (workInProgress.flags |= 64);
						else {
							var instance$105 = createInstance(type, newProps, rootInstanceStackCursor.current, nextResource, workInProgress);
							markCloned(workInProgress);
							appendAllChildren(instance$105, workInProgress, !1, !1);
							workInProgress.stateNode = instance$105;
							finalizeInitialChildren(instance$105, type, newProps, nextResource) && markUpdate(workInProgress);
						}
					}
					bubbleProperties(workInProgress);
					workInProgress.subtreeFlags &= -33554433;
					preloadInstanceAndSuspendIfNeeded(workInProgress, workInProgress.type, null === current ? null : current.memoizedProps, workInProgress.pendingProps, renderLanes);
					return null;
				case 6:
					if (current && null != workInProgress.stateNode) renderLanes = current.memoizedProps, supportsMutation ? renderLanes !== newProps && markUpdate(workInProgress) : supportsPersistence && (renderLanes !== newProps ? (current = rootInstanceStackCursor.current, renderLanes = contextStackCursor.current, markCloned(workInProgress), workInProgress.stateNode = createTextInstance(newProps, current, renderLanes, workInProgress)) : workInProgress.stateNode = current.stateNode);
					else {
						if ("string" !== typeof newProps && null === workInProgress.stateNode) throw Error(formatProdErrorMessage(166));
						current = rootInstanceStackCursor.current;
						renderLanes = contextStackCursor.current;
						if (popHydrationState(workInProgress)) {
							if (!supportsHydration) throw Error(formatProdErrorMessage(176));
							current = workInProgress.stateNode;
							renderLanes = workInProgress.memoizedProps;
							newProps = null;
							type = hydrationParentFiber;
							if (null !== type) switch (type.tag) {
								case 27:
								case 5: newProps = type.memoizedProps;
							}
							hydrateTextInstance(current, renderLanes, workInProgress, newProps) || throwOnHydrationMismatch(workInProgress, !0);
						} else markCloned(workInProgress), workInProgress.stateNode = createTextInstance(newProps, current, renderLanes, workInProgress);
					}
					bubbleProperties(workInProgress);
					return null;
				case 31:
					renderLanes = workInProgress.memoizedState;
					if (null === current || null !== current.memoizedState) {
						newProps = popHydrationState(workInProgress);
						if (null !== renderLanes) {
							if (null === current) {
								if (!newProps) throw Error(formatProdErrorMessage(318));
								if (!supportsHydration) throw Error(formatProdErrorMessage(556));
								current = workInProgress.memoizedState;
								current = null !== current ? current.dehydrated : null;
								if (!current) throw Error(formatProdErrorMessage(557));
								hydrateActivityInstance(current, workInProgress);
							} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
							bubbleProperties(workInProgress);
							current = !1;
						} else renderLanes = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = renderLanes), current = !0;
						if (!current) {
							if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
							popSuspenseHandler(workInProgress);
							return null;
						}
						if (0 !== (workInProgress.flags & 128)) throw Error(formatProdErrorMessage(558));
					}
					bubbleProperties(workInProgress);
					return null;
				case 13:
					newProps = workInProgress.memoizedState;
					if (null === current || null !== current.memoizedState && null !== current.memoizedState.dehydrated) {
						type = popHydrationState(workInProgress);
						if (null !== newProps && null !== newProps.dehydrated) {
							if (null === current) {
								if (!type) throw Error(formatProdErrorMessage(318));
								if (!supportsHydration) throw Error(formatProdErrorMessage(344));
								type = workInProgress.memoizedState;
								type = null !== type ? type.dehydrated : null;
								if (!type) throw Error(formatProdErrorMessage(317));
								hydrateSuspenseInstance(type, workInProgress);
							} else resetHydrationState(), 0 === (workInProgress.flags & 128) && (workInProgress.memoizedState = null), workInProgress.flags |= 4;
							bubbleProperties(workInProgress);
							type = !1;
						} else type = upgradeHydrationErrorsToRecoverable(), null !== current && null !== current.memoizedState && (current.memoizedState.hydrationErrors = type), type = !0;
						if (!type) {
							if (workInProgress.flags & 256) return popSuspenseHandler(workInProgress), workInProgress;
							popSuspenseHandler(workInProgress);
							return null;
						}
					}
					popSuspenseHandler(workInProgress);
					if (0 !== (workInProgress.flags & 128)) return workInProgress.lanes = renderLanes, workInProgress;
					renderLanes = null !== newProps;
					current = null !== current && null !== current.memoizedState;
					renderLanes && (newProps = workInProgress.child, type = null, null !== newProps.alternate && null !== newProps.alternate.memoizedState && null !== newProps.alternate.memoizedState.cachePool && (type = newProps.alternate.memoizedState.cachePool.pool), nextResource = null, null !== newProps.memoizedState && null !== newProps.memoizedState.cachePool && (nextResource = newProps.memoizedState.cachePool.pool), nextResource !== type && (newProps.flags |= 2048));
					renderLanes !== current && renderLanes && (workInProgress.child.flags |= 8192);
					scheduleRetryEffect(workInProgress, workInProgress.updateQueue);
					bubbleProperties(workInProgress);
					return null;
				case 4: return popHostContainer(), updateHostContainer(current, workInProgress), null === current && preparePortalMount(workInProgress.stateNode.containerInfo), workInProgress.flags |= 67108864, bubbleProperties(workInProgress), null;
				case 10: return popProvider(workInProgress.type), bubbleProperties(workInProgress), null;
				case 19:
					popSuspenseListContext(workInProgress);
					newProps = workInProgress.memoizedState;
					if (null === newProps) return bubbleProperties(workInProgress), null;
					type = 0 !== (workInProgress.flags & 128);
					nextResource = newProps.rendering;
					if (null === nextResource) if (type) cutOffTailIfNeeded(newProps, !1);
					else {
						if (0 !== workInProgressRootExitStatus || null !== current && 0 !== (current.flags & 128)) for (current = workInProgress.child; null !== current;) {
							nextResource = findFirstSuspended(current);
							if (null !== nextResource) {
								workInProgress.flags |= 128;
								cutOffTailIfNeeded(newProps, !1);
								current = nextResource.updateQueue;
								workInProgress.updateQueue = current;
								scheduleRetryEffect(workInProgress, current);
								workInProgress.subtreeFlags = 0;
								current = renderLanes;
								for (renderLanes = workInProgress.child; null !== renderLanes;) resetWorkInProgress(renderLanes, current), renderLanes = renderLanes.sibling;
								pushSuspenseListContext(workInProgress, suspenseStackCursor.current & 1 | 2);
								isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
								return workInProgress.child;
							}
							current = current.sibling;
						}
						null !== newProps.tail && now() > workInProgressRootRenderTargetTime && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
					}
					else {
						if (!type) if (current = findFirstSuspended(nextResource), null !== current) {
							if (workInProgress.flags |= 128, type = !0, current = current.updateQueue, workInProgress.updateQueue = current, scheduleRetryEffect(workInProgress, current), cutOffTailIfNeeded(newProps, !0), null === newProps.tail && "collapsed" !== newProps.tailMode && "visible" !== newProps.tailMode && !nextResource.alternate && !isHydrating) return bubbleProperties(workInProgress), null;
						} else 2 * now() - newProps.renderingStartTime > workInProgressRootRenderTargetTime && 536870912 !== renderLanes && (workInProgress.flags |= 128, type = !0, cutOffTailIfNeeded(newProps, !1), workInProgress.lanes = 4194304);
						newProps.isBackwards ? (nextResource.sibling = workInProgress.child, workInProgress.child = nextResource) : (current = newProps.last, null !== current ? current.sibling = nextResource : workInProgress.child = nextResource, newProps.last = nextResource);
					}
					if (null !== newProps.tail) {
						current = newProps.tail;
						a: {
							for (renderLanes = current; null !== renderLanes;) {
								if (null !== renderLanes.alternate) {
									renderLanes = !1;
									break a;
								}
								renderLanes = renderLanes.sibling;
							}
							renderLanes = !0;
						}
						newProps.rendering = current;
						newProps.tail = current.sibling;
						newProps.renderingStartTime = now();
						current.sibling = null;
						nextResource = suspenseStackCursor.current;
						nextResource = type ? nextResource & 1 | 2 : nextResource & 1;
						"visible" === newProps.tailMode || "collapsed" === newProps.tailMode || !renderLanes || isHydrating ? pushSuspenseListContext(workInProgress, nextResource) : (renderLanes = nextResource, push(suspenseHandlerStackCursor, workInProgress), push(suspenseStackCursor, renderLanes), null === shellBoundary && (shellBoundary = workInProgress));
						isHydrating && pushTreeFork(workInProgress, newProps.treeForkCount);
						return current;
					}
					bubbleProperties(workInProgress);
					return null;
				case 22:
				case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), newProps = null !== workInProgress.memoizedState, null !== current ? null !== current.memoizedState !== newProps && (workInProgress.flags |= 8192) : newProps && (workInProgress.flags |= 8192), newProps ? 0 !== (renderLanes & 536870912) && 0 === (workInProgress.flags & 128) && (bubbleProperties(workInProgress), workInProgress.subtreeFlags & 6 && (workInProgress.flags |= 8192)) : bubbleProperties(workInProgress), renderLanes = workInProgress.updateQueue, null !== renderLanes && scheduleRetryEffect(workInProgress, renderLanes.retryQueue), renderLanes = null, null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (renderLanes = current.memoizedState.cachePool.pool), newProps = null, null !== workInProgress.memoizedState && null !== workInProgress.memoizedState.cachePool && (newProps = workInProgress.memoizedState.cachePool.pool), newProps !== renderLanes && (workInProgress.flags |= 2048), null !== current && pop(resumedCache), null;
				case 24: return renderLanes = null, null !== current && (renderLanes = current.memoizedState.cache), workInProgress.memoizedState.cache !== renderLanes && (workInProgress.flags |= 2048), popProvider(CacheContext), bubbleProperties(workInProgress), null;
				case 25: return null;
				case 30: return workInProgress.flags |= 33554432, bubbleProperties(workInProgress), null;
			}
			throw Error(formatProdErrorMessage(156, workInProgress.tag));
		}
		function unwindWork(current, workInProgress) {
			popTreeContext(workInProgress);
			switch (workInProgress.tag) {
				case 1: return current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
				case 3: return popProvider(CacheContext), popHostContainer(), current = workInProgress.flags, 0 !== (current & 65536) && 0 === (current & 128) ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
				case 26:
				case 27:
				case 5: return popHostContext(workInProgress), null;
				case 31:
					if (null !== workInProgress.memoizedState) {
						popSuspenseHandler(workInProgress);
						if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
						resetHydrationState();
					}
					current = workInProgress.flags;
					return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
				case 13:
					popSuspenseHandler(workInProgress);
					current = workInProgress.memoizedState;
					if (null !== current && null !== current.dehydrated) {
						if (null === workInProgress.alternate) throw Error(formatProdErrorMessage(340));
						resetHydrationState();
					}
					current = workInProgress.flags;
					return current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
				case 19: return popSuspenseListContext(workInProgress), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, current = workInProgress.memoizedState, null !== current && (current.rendering = null, current.tail = null), workInProgress.flags |= 4, workInProgress) : null;
				case 4: return popHostContainer(), null;
				case 10: return popProvider(workInProgress.type), null;
				case 22:
				case 23: return popSuspenseHandler(workInProgress), popHiddenContext(), null !== current && pop(resumedCache), current = workInProgress.flags, current & 65536 ? (workInProgress.flags = current & -65537 | 128, workInProgress) : null;
				case 24: return popProvider(CacheContext), null;
				case 25: return null;
				default: return null;
			}
		}
		function unwindInterruptedWork(current, interruptedWork) {
			popTreeContext(interruptedWork);
			switch (interruptedWork.tag) {
				case 3:
					popProvider(CacheContext);
					popHostContainer();
					break;
				case 26:
				case 27:
				case 5:
					popHostContext(interruptedWork);
					break;
				case 4:
					popHostContainer();
					break;
				case 31:
					null !== interruptedWork.memoizedState && popSuspenseHandler(interruptedWork);
					break;
				case 13:
					popSuspenseHandler(interruptedWork);
					break;
				case 19:
					popSuspenseListContext(interruptedWork);
					break;
				case 10:
					popProvider(interruptedWork.type);
					break;
				case 22:
				case 23:
					popSuspenseHandler(interruptedWork);
					popHiddenContext();
					null !== current && pop(resumedCache);
					break;
				case 24: popProvider(CacheContext);
			}
		}
		function commitHookEffectListMount(flags, finishedWork) {
			try {
				var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
				if (null !== lastEffect) {
					var firstEffect = lastEffect.next;
					updateQueue = firstEffect;
					do {
						if ((updateQueue.tag & flags) === flags) {
							lastEffect = void 0;
							var create = updateQueue.create, inst = updateQueue.inst;
							lastEffect = create();
							inst.destroy = lastEffect;
						}
						updateQueue = updateQueue.next;
					} while (updateQueue !== firstEffect);
				}
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
		function commitHookEffectListUnmount(flags, finishedWork, nearestMountedAncestor$jscomp$0) {
			try {
				var updateQueue = finishedWork.updateQueue, lastEffect = null !== updateQueue ? updateQueue.lastEffect : null;
				if (null !== lastEffect) {
					var firstEffect = lastEffect.next;
					updateQueue = firstEffect;
					do {
						if ((updateQueue.tag & flags) === flags) {
							var inst = updateQueue.inst, destroy = inst.destroy;
							if (void 0 !== destroy) {
								inst.destroy = void 0;
								lastEffect = finishedWork;
								var nearestMountedAncestor = nearestMountedAncestor$jscomp$0, destroy_ = destroy;
								try {
									destroy_();
								} catch (error) {
									captureCommitPhaseError(lastEffect, nearestMountedAncestor, error);
								}
							}
						}
						updateQueue = updateQueue.next;
					} while (updateQueue !== firstEffect);
				}
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
		function commitClassCallbacks(finishedWork) {
			var updateQueue = finishedWork.updateQueue;
			if (null !== updateQueue) {
				var instance = finishedWork.stateNode;
				try {
					commitCallbacks(updateQueue, instance);
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
			}
		}
		function safelyCallComponentWillUnmount(current, nearestMountedAncestor, instance) {
			instance.props = resolveClassComponentProps(current.type, current.memoizedProps);
			instance.state = current.memoizedState;
			try {
				instance.componentWillUnmount();
			} catch (error) {
				captureCommitPhaseError(current, nearestMountedAncestor, error);
			}
		}
		function safelyAttachRef(current, nearestMountedAncestor) {
			try {
				var ref = current.ref;
				if (null !== ref) {
					switch (current.tag) {
						case 26:
						case 27:
						case 5:
							var instanceToUse = getPublicInstance(current.stateNode);
							break;
						case 30:
							var instance = current.stateNode, name = getViewTransitionName(current.memoizedProps, instance);
							if (null === instance.ref || instance.ref.name !== name) instance.ref = createViewTransitionInstance(name);
							instanceToUse = instance.ref;
							break;
						case 7:
							null === current.stateNode && (current.stateNode = createFragmentInstance(current));
							instanceToUse = current.stateNode;
							break;
						default: instanceToUse = current.stateNode;
					}
					"function" === typeof ref ? current.refCleanup = ref(instanceToUse) : ref.current = instanceToUse;
				}
			} catch (error) {
				captureCommitPhaseError(current, nearestMountedAncestor, error);
			}
		}
		function safelyDetachRef(current, nearestMountedAncestor) {
			var ref = current.ref, refCleanup = current.refCleanup;
			if (null !== ref) if ("function" === typeof refCleanup) try {
				refCleanup();
			} catch (error) {
				captureCommitPhaseError(current, nearestMountedAncestor, error);
			} finally {
				current.refCleanup = null, current = current.alternate, null != current && (current.refCleanup = null);
			}
			else if ("function" === typeof ref) try {
				ref(null);
			} catch (error$130) {
				captureCommitPhaseError(current, nearestMountedAncestor, error$130);
			}
			else ref.current = null;
		}
		function pushMutationContext() {
			var prev = viewTransitionMutationContext;
			viewTransitionMutationContext = !1;
			return prev;
		}
		function commitNewChildToFragmentInstances(fiber, parentFragmentInstances) {
			if ((5 === fiber.tag || 27 === fiber.tag || 6 === fiber.tag) && null === fiber.alternate && null !== parentFragmentInstances) for (var i = 0; i < parentFragmentInstances.length; i++) commitNewChildToFragmentInstance(fiber.stateNode, parentFragmentInstances[i]);
		}
		function commitFragmentInstanceInsertionEffects(fiber) {
			for (var parent = fiber.return; null !== parent;) {
				isFragmentInstanceParent(parent) && commitNewChildToFragmentInstance(fiber.stateNode, parent.stateNode);
				if (isFragmentInstanceHostBoundary(parent)) break;
				parent = parent.return;
			}
		}
		function commitFragmentInstanceDeletionEffects(fiber) {
			for (var parent = fiber.return; null !== parent;) {
				isFragmentInstanceParent(parent) && deleteChildFromFragmentInstance(fiber.stateNode, parent.stateNode);
				if (isFragmentInstanceHostBoundary(parent)) break;
				parent = parent.return;
			}
		}
		function isFragmentInstanceHostBoundary(fiber) {
			return 5 === fiber.tag || 3 === fiber.tag || (supportsSingletons ? 27 === fiber.tag : !1);
		}
		function isFragmentInstanceParent(fiber) {
			return fiber && 7 === fiber.tag && null !== fiber.stateNode;
		}
		function commitHostMount(finishedWork) {
			var type = finishedWork.type, props = finishedWork.memoizedProps, instance = finishedWork.stateNode;
			try {
				commitMount(instance, type, props, finishedWork);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
		function commitHostUpdate(finishedWork, newProps, oldProps) {
			try {
				commitUpdate(finishedWork.stateNode, finishedWork.type, oldProps, newProps, finishedWork);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
		function isHostParent(fiber) {
			return 5 === fiber.tag || 3 === fiber.tag || (supportsResources ? 26 === fiber.tag : !1) || (supportsSingletons ? 27 === fiber.tag && isSingletonScope(fiber.type) : !1) || 4 === fiber.tag;
		}
		function getHostSibling(fiber) {
			a: for (;;) {
				for (; null === fiber.sibling;) {
					if (null === fiber.return || isHostParent(fiber.return)) return null;
					fiber = fiber.return;
				}
				fiber.sibling.return = fiber.return;
				for (fiber = fiber.sibling; 5 !== fiber.tag && 6 !== fiber.tag && 18 !== fiber.tag;) {
					if (supportsSingletons && 27 === fiber.tag && isSingletonScope(fiber.type)) continue a;
					if (fiber.flags & 2) continue a;
					if (null === fiber.child || 4 === fiber.tag) continue a;
					else fiber.child.return = fiber, fiber = fiber.child;
				}
				if (!(fiber.flags & 2)) return fiber.stateNode;
			}
		}
		function insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances) {
			var tag = node.tag;
			if (5 === tag || 6 === tag) tag = node.stateNode, before ? insertInContainerBefore(parent, tag, before) : appendChildToContainer(parent, tag), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
			else if (4 !== tag && (supportsSingletons && 27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode, before = null)), node = node.child, null !== node)) for (insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNodeIntoContainer(node, before, parent, parentFragmentInstances), node = node.sibling;
		}
		function insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances) {
			var tag = node.tag;
			if (5 === tag || 6 === tag) tag = node.stateNode, before ? insertBefore(parent, tag, before) : appendChild(parent, tag), commitNewChildToFragmentInstances(node, parentFragmentInstances), viewTransitionMutationContext = !0;
			else if (4 !== tag && (supportsSingletons && 27 === tag && (commitNewChildToFragmentInstances(node, parentFragmentInstances), parentFragmentInstances = null, isSingletonScope(node.type) && (parent = node.stateNode)), node = node.child, null !== node)) for (insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling; null !== node;) insertOrAppendPlacementNode(node, before, parent, parentFragmentInstances), node = node.sibling;
		}
		function commitImmutablePlacementNodeToFragmentInstances(finishedWork, parentFragmentInstances) {
			if (5 === finishedWork.tag || supportsSingletons && 27 === finishedWork.tag) commitNewChildToFragmentInstances(finishedWork, parentFragmentInstances);
			else if (4 !== finishedWork.tag && (finishedWork = finishedWork.child, null !== finishedWork)) for (commitImmutablePlacementNodeToFragmentInstances(finishedWork, parentFragmentInstances), finishedWork = finishedWork.sibling; null !== finishedWork;) commitImmutablePlacementNodeToFragmentInstances(finishedWork, parentFragmentInstances), finishedWork = finishedWork.sibling;
		}
		function commitHostPortalContainerChildren(portal, finishedWork, pendingChildren) {
			portal = portal.containerInfo;
			try {
				replaceContainerChildren(portal, pendingChildren);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
		function commitHostSingletonAcquisition(finishedWork) {
			var singleton = finishedWork.stateNode, props = finishedWork.memoizedProps;
			try {
				acquireSingletonInstance(finishedWork.type, props, singleton, finishedWork);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
		function trackEnterViewTransitions(placement) {
			if (30 === placement.tag || 0 !== (placement.subtreeFlags & 33554432)) shouldStartViewTransition = !0;
		}
		function pushViewTransitionCancelableScope() {
			var prevChildren = viewTransitionCancelableChildren;
			viewTransitionCancelableChildren = null;
			return prevChildren;
		}
		function applyViewTransitionToHostInstances(fiber, name, className, collectMeasurements, stopAtNestedViewTransitions) {
			viewTransitionHostInstanceIdx = 0;
			return applyViewTransitionToHostInstancesRecursive(fiber.child, name, className, collectMeasurements, stopAtNestedViewTransitions);
		}
		function applyViewTransitionToHostInstancesRecursive(child, name, className, collectMeasurements, stopAtNestedViewTransitions) {
			if (!supportsMutation) return !1;
			for (var inViewport = !1; null !== child;) {
				if (5 === child.tag) {
					var instance = child.stateNode;
					if (null !== collectMeasurements) {
						var measurement = measureInstance(instance);
						collectMeasurements.push(measurement);
						wasInstanceInViewport(measurement) && (inViewport = !0);
					} else inViewport || wasInstanceInViewport(measureInstance(instance)) && (inViewport = !0);
					shouldStartViewTransition = !0;
					applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? name : name + "_" + viewTransitionHostInstanceIdx, className);
					viewTransitionHostInstanceIdx++;
				} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || applyViewTransitionToHostInstancesRecursive(child.child, name, className, collectMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
				child = child.sibling;
			}
			return inViewport;
		}
		function restoreViewTransitionOnHostInstances(child, stopAtNestedViewTransitions) {
			if (supportsMutation) for (; null !== child;) {
				if (5 === child.tag) restoreViewTransitionName(child.stateNode, child.memoizedProps);
				else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions || restoreViewTransitionOnHostInstances(child.child, stopAtNestedViewTransitions);
				child = child.sibling;
			}
		}
		function commitAppearingPairViewTransitions(placement) {
			if (0 !== (placement.subtreeFlags & 18874368)) for (placement = placement.child; null !== placement;) {
				if (22 !== placement.tag || null === placement.memoizedState) {
					if (commitAppearingPairViewTransitions(placement), 30 === placement.tag && 0 !== (placement.flags & 18874368) && placement.stateNode.paired) {
						var props = placement.memoizedProps;
						if (null == props.name || "auto" === props.name) throw Error(formatProdErrorMessage(544));
						var name = props.name;
						props = getViewTransitionClassName(props.default, props.share);
						"none" !== props && (applyViewTransitionToHostInstances(placement, name, props, null, !1) || restoreViewTransitionOnHostInstances(placement.child, !1));
					}
				}
				placement = placement.sibling;
			}
		}
		function commitEnterViewTransitions(placement, gesture) {
			if (30 === placement.tag) {
				var state = placement.stateNode, props = placement.memoizedProps, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, state.paired ? props.share : props.enter);
				"none" !== className ? applyViewTransitionToHostInstances(placement, name, className, null, !1) ? (commitAppearingPairViewTransitions(placement), state.paired || gesture || scheduleViewTransitionEvent(placement, props.onEnter)) : restoreViewTransitionOnHostInstances(placement.child, !1) : commitAppearingPairViewTransitions(placement);
			} else if (0 !== (placement.subtreeFlags & 33554432)) for (placement = placement.child; null !== placement;) commitEnterViewTransitions(placement, gesture), placement = placement.sibling;
			else commitAppearingPairViewTransitions(placement);
		}
		function commitDeletedPairViewTransitions(deletion) {
			if (null !== appearingViewTransitions && 0 !== appearingViewTransitions.size) {
				var pairs = appearingViewTransitions;
				if (0 !== (deletion.subtreeFlags & 18874368)) for (deletion = deletion.child; null !== deletion;) {
					if (22 !== deletion.tag || null === deletion.memoizedState) {
						if (30 === deletion.tag && 0 !== (deletion.flags & 18874368)) {
							var props = deletion.memoizedProps, name = props.name;
							if (null != name && "auto" !== name) {
								var pair = pairs.get(name);
								if (void 0 !== pair) {
									var className = getViewTransitionClassName(props.default, props.share);
									"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, scheduleViewTransitionEvent(deletion, props.onShare)) : restoreViewTransitionOnHostInstances(deletion.child, !1));
									pairs.delete(name);
									if (0 === pairs.size) break;
								}
							}
						}
						commitDeletedPairViewTransitions(deletion);
					}
					deletion = deletion.sibling;
				}
			}
		}
		function commitExitViewTransitions(deletion) {
			if (30 === deletion.tag) {
				var props = deletion.memoizedProps, name = getViewTransitionName(props, deletion.stateNode), pair = null !== appearingViewTransitions ? appearingViewTransitions.get(name) : void 0, className = getViewTransitionClassName(props.default, void 0 !== pair ? props.share : props.exit);
				"none" !== className && (applyViewTransitionToHostInstances(deletion, name, className, null, !1) ? void 0 !== pair ? (className = deletion.stateNode, pair.paired = className, className.paired = pair, appearingViewTransitions.delete(name), scheduleViewTransitionEvent(deletion, props.onShare)) : scheduleViewTransitionEvent(deletion, props.onExit) : restoreViewTransitionOnHostInstances(deletion.child, !1));
				null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
			} else if (0 !== (deletion.subtreeFlags & 33554432)) for (deletion = deletion.child; null !== deletion;) commitExitViewTransitions(deletion), deletion = deletion.sibling;
			else null !== appearingViewTransitions && commitDeletedPairViewTransitions(deletion);
		}
		function commitNestedViewTransitions(changedParent) {
			for (changedParent = changedParent.child; null !== changedParent;) {
				if (30 === changedParent.tag) {
					var props = changedParent.memoizedProps, name = getViewTransitionName(props, changedParent.stateNode);
					props = getViewTransitionClassName(props.default, props.update);
					changedParent.flags &= -5;
					"none" !== props && applyViewTransitionToHostInstances(changedParent, name, props, changedParent.memoizedState = [], !1);
				} else 0 !== (changedParent.subtreeFlags & 33554432) && commitNestedViewTransitions(changedParent);
				changedParent = changedParent.sibling;
			}
		}
		function restorePairedViewTransitions(parent) {
			if (0 !== (parent.subtreeFlags & 18874368)) for (parent = parent.child; null !== parent;) {
				if (22 !== parent.tag || null === parent.memoizedState) {
					if (30 === parent.tag && 0 !== (parent.flags & 18874368)) {
						var instance = parent.stateNode;
						null !== instance.paired && (instance.paired = null, restoreViewTransitionOnHostInstances(parent.child, !1));
					}
					restorePairedViewTransitions(parent);
				}
				parent = parent.sibling;
			}
		}
		function restoreEnterOrExitViewTransitions(fiber) {
			if (30 === fiber.tag) fiber.stateNode.paired = null, restoreViewTransitionOnHostInstances(fiber.child, !1), restorePairedViewTransitions(fiber);
			else if (0 !== (fiber.subtreeFlags & 33554432)) for (fiber = fiber.child; null !== fiber;) restoreEnterOrExitViewTransitions(fiber), fiber = fiber.sibling;
			else restorePairedViewTransitions(fiber);
		}
		function restoreNestedViewTransitions(changedParent) {
			for (changedParent = changedParent.child; null !== changedParent;) 30 === changedParent.tag ? restoreViewTransitionOnHostInstances(changedParent.child, !1) : 0 !== (changedParent.subtreeFlags & 33554432) && restoreNestedViewTransitions(changedParent), changedParent = changedParent.sibling;
		}
		function measureViewTransitionHostInstancesRecursive(parentViewTransition, child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) {
			if (!supportsMutation) return !1;
			for (var inViewport = !1; null !== child;) {
				if (5 === child.tag) {
					var instance = child.stateNode;
					if (null !== previousMeasurements && viewTransitionHostInstanceIdx < previousMeasurements.length) {
						var previousMeasurement = previousMeasurements[viewTransitionHostInstanceIdx], nextMeasurement = measureInstance(instance);
						if (wasInstanceInViewport(previousMeasurement) || wasInstanceInViewport(nextMeasurement)) inViewport = !0;
						0 === (parentViewTransition.flags & 4) && hasInstanceChanged(previousMeasurement, nextMeasurement) && (parentViewTransition.flags |= 4);
						hasInstanceAffectedParent(previousMeasurement, nextMeasurement) && (parentViewTransition.flags |= 32);
					} else parentViewTransition.flags |= 32;
					0 !== (parentViewTransition.flags & 4) && applyViewTransitionName(instance, 0 === viewTransitionHostInstanceIdx ? newName : newName + "_" + viewTransitionHostInstanceIdx, className);
					inViewport && 0 !== (parentViewTransition.flags & 4) || (null === viewTransitionCancelableChildren && (viewTransitionCancelableChildren = []), viewTransitionCancelableChildren.push(instance, 0 === viewTransitionHostInstanceIdx ? oldName : oldName + "_" + viewTransitionHostInstanceIdx, child.memoizedProps));
					viewTransitionHostInstanceIdx++;
				} else if (22 !== child.tag || null === child.memoizedState) 30 === child.tag && stopAtNestedViewTransitions ? parentViewTransition.flags |= child.flags & 32 : measureViewTransitionHostInstancesRecursive(parentViewTransition, child.child, newName, oldName, className, previousMeasurements, stopAtNestedViewTransitions) && (inViewport = !0);
				child = child.sibling;
			}
			return inViewport;
		}
		function measureNestedViewTransitions(changedParent, gesture) {
			for (changedParent = changedParent.child; null !== changedParent;) {
				if (30 === changedParent.tag) {
					var props = changedParent.memoizedProps, state = changedParent.stateNode, name = getViewTransitionName(props, state), className = getViewTransitionClassName(props.default, props.update);
					if (gesture) {
						state = state.clones;
						var previousMeasurements = null === state ? null : state.map(measureClonedInstance);
					} else previousMeasurements = changedParent.memoizedState, changedParent.memoizedState = null;
					state = changedParent;
					var child = changedParent.child;
					viewTransitionHostInstanceIdx = 0;
					name = measureViewTransitionHostInstancesRecursive(state, child, name, name, className, previousMeasurements, !1);
					0 !== (changedParent.flags & 4) && name && (gesture || scheduleViewTransitionEvent(changedParent, props.onUpdate));
				} else 0 !== (changedParent.subtreeFlags & 33554432) && measureNestedViewTransitions(changedParent, gesture);
				changedParent = changedParent.sibling;
			}
		}
		function commitBeforeMutationEffects(root, firstChild, committedLanes) {
			prepareForCommit(root.containerInfo);
			root = (committedLanes & 335544064) === committedLanes;
			nextEffect = firstChild;
			for (firstChild = root ? 9270 : 1024; null !== nextEffect;) {
				committedLanes = nextEffect;
				if (root) {
					var deletions = committedLanes.deletions;
					if (null !== deletions) for (var i = 0; i < deletions.length; i++) root && commitExitViewTransitions(deletions[i]);
				}
				if (null === committedLanes.alternate && 0 !== (committedLanes.flags & 2)) root && trackEnterViewTransitions(committedLanes), commitBeforeMutationEffects_complete(root);
				else {
					if (22 === committedLanes.tag) {
						if (deletions = committedLanes.alternate, null !== committedLanes.memoizedState) {
							null !== deletions && null === deletions.memoizedState && root && commitExitViewTransitions(deletions);
							commitBeforeMutationEffects_complete(root);
							continue;
						} else if (null !== deletions && null !== deletions.memoizedState) {
							root && trackEnterViewTransitions(committedLanes);
							commitBeforeMutationEffects_complete(root);
							continue;
						}
					}
					deletions = committedLanes.child;
					0 !== (committedLanes.subtreeFlags & firstChild) && null !== deletions ? (deletions.return = committedLanes, nextEffect = deletions) : (root && commitNestedViewTransitions(committedLanes), commitBeforeMutationEffects_complete(root));
				}
			}
			appearingViewTransitions = null;
		}
		function commitBeforeMutationEffects_complete(isViewTransitionEligible$jscomp$0) {
			for (; null !== nextEffect;) {
				var fiber = nextEffect, isViewTransitionEligible = isViewTransitionEligible$jscomp$0, current = fiber.alternate, flags = fiber.flags;
				switch (fiber.tag) {
					case 0:
					case 11:
					case 15: break;
					case 1:
						if (0 !== (flags & 1024) && null !== current) {
							isViewTransitionEligible = void 0;
							flags = current.memoizedProps;
							current = current.memoizedState;
							var instance = fiber.stateNode;
							try {
								var resolvedPrevProps = resolveClassComponentProps(fiber.type, flags);
								isViewTransitionEligible = instance.getSnapshotBeforeUpdate(resolvedPrevProps, current);
								instance.__reactInternalSnapshotBeforeUpdate = isViewTransitionEligible;
							} catch (error) {
								captureCommitPhaseError(fiber, fiber.return, error);
							}
						}
						break;
					case 3:
						0 !== (flags & 1024) && supportsMutation && clearContainer(fiber.stateNode.containerInfo);
						break;
					case 5:
					case 26:
					case 27:
					case 6:
					case 4:
					case 17: break;
					case 30:
						isViewTransitionEligible && null !== current && (isViewTransitionEligible = getViewTransitionName(current.memoizedProps, current.stateNode), flags = fiber.memoizedProps, flags = getViewTransitionClassName(flags.default, flags.update), "none" !== flags && applyViewTransitionToHostInstances(current, isViewTransitionEligible, flags, current.memoizedState = [], !0));
						break;
					default: if (0 !== (flags & 1024)) throw Error(formatProdErrorMessage(163));
				}
				current = fiber.sibling;
				if (null !== current) {
					current.return = fiber.return;
					nextEffect = current;
					break;
				}
				nextEffect = fiber.return;
			}
		}
		function commitLayoutEffectOnFiber(finishedRoot, current, finishedWork) {
			var flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					flags & 4 && commitHookEffectListMount(5, finishedWork);
					break;
				case 1:
					recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					if (flags & 4) if (finishedRoot = finishedWork.stateNode, null === current) try {
						finishedRoot.componentDidMount();
					} catch (error) {
						captureCommitPhaseError(finishedWork, finishedWork.return, error);
					}
					else {
						var prevProps = resolveClassComponentProps(finishedWork.type, current.memoizedProps);
						current = current.memoizedState;
						try {
							finishedRoot.componentDidUpdate(prevProps, current, finishedRoot.__reactInternalSnapshotBeforeUpdate);
						} catch (error$128) {
							captureCommitPhaseError(finishedWork, finishedWork.return, error$128);
						}
					}
					flags & 64 && commitClassCallbacks(finishedWork);
					flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 3:
					recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					if (flags & 64 && (flags = finishedWork.updateQueue, null !== flags)) {
						finishedRoot = null;
						if (null !== finishedWork.child) switch (finishedWork.child.tag) {
							case 27:
							case 5:
								finishedRoot = getPublicInstance(finishedWork.child.stateNode);
								break;
							case 1: finishedRoot = finishedWork.child.stateNode;
						}
						try {
							commitCallbacks(flags, finishedRoot);
						} catch (error) {
							captureCommitPhaseError(finishedWork, finishedWork.return, error);
						}
					}
					break;
				case 27: supportsSingletons && null === current && flags & 4 && commitHostSingletonAcquisition(finishedWork);
				case 26:
				case 5:
					recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					if (null === current) {
						if (flags & 4) commitHostMount(finishedWork);
						else if (flags & 64) {
							finishedRoot = finishedWork.type;
							current = finishedWork.memoizedProps;
							prevProps = finishedWork.stateNode;
							try {
								commitHydratedInstance(prevProps, finishedRoot, current, finishedWork);
							} catch (error) {
								captureCommitPhaseError(finishedWork, finishedWork.return, error);
							}
						}
					}
					flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 12:
					recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					break;
				case 31:
					recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
					break;
				case 13:
					recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
					flags & 64 && (flags = finishedWork.memoizedState, null !== flags && (flags = flags.dehydrated, null !== flags && (finishedWork = retryDehydratedSuspenseBoundary.bind(null, finishedWork), registerSuspenseInstanceRetry(flags, finishedWork))));
					break;
				case 22:
					flags = null !== finishedWork.memoizedState || offscreenSubtreeIsHidden;
					if (!flags) {
						var newOffscreenSubtreeWasHidden = null !== current && null !== current.memoizedState || offscreenSubtreeWasHidden;
						current = offscreenSubtreeIsHidden;
						prevProps = offscreenSubtreeWasHidden;
						offscreenSubtreeIsHidden = flags;
						(offscreenSubtreeWasHidden = newOffscreenSubtreeWasHidden) && !prevProps ? (flags = supportsSingletons ? 2 : 0, 0 !== (finishedWork.subtreeFlags & 8772) && (flags |= 1), recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, flags)) : recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
						offscreenSubtreeIsHidden = current;
						offscreenSubtreeWasHidden = prevProps;
					}
					break;
				case 30:
					recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
					flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
					break;
				case 7: flags & 512 && safelyAttachRef(finishedWork, finishedWork.return);
				default: recursivelyTraverseLayoutEffects(finishedRoot, finishedWork);
			}
		}
		function hideOrUnhideAllChildren(parentFiber, isHidden) {
			if (supportsMutation) for (parentFiber = parentFiber.child; null !== parentFiber;) hideOrUnhideAllChildrenOnFiber(parentFiber, isHidden), parentFiber = parentFiber.sibling;
		}
		function hideOrUnhideAllChildrenOnFiber(fiber, isHidden) {
			if (supportsMutation) switch (fiber.tag) {
				case 5:
				case 26:
					try {
						var instance = fiber.stateNode;
						isHidden ? hideInstance(instance) : unhideInstance(fiber.stateNode, fiber.memoizedProps);
					} catch (error) {
						captureCommitPhaseError(fiber, fiber.return, error);
					}
					hideOrUnhideNearestPortals(fiber, isHidden);
					break;
				case 6:
					try {
						var instance$jscomp$0 = fiber.stateNode;
						isHidden ? hideTextInstance(instance$jscomp$0) : unhideTextInstance(instance$jscomp$0, fiber.memoizedProps);
						viewTransitionMutationContext = !0;
					} catch (error) {
						captureCommitPhaseError(fiber, fiber.return, error);
					}
					break;
				case 18:
					try {
						var instance$jscomp$1 = fiber.stateNode;
						isHidden ? hideDehydratedBoundary(instance$jscomp$1) : unhideDehydratedBoundary(fiber.stateNode);
					} catch (error) {
						captureCommitPhaseError(fiber, fiber.return, error);
					}
					break;
				case 22:
				case 23:
					null === fiber.memoizedState && hideOrUnhideAllChildren(fiber, isHidden);
					break;
				default: hideOrUnhideAllChildren(fiber, isHidden);
			}
		}
		function hideOrUnhideNearestPortals(parentFiber, isHidden$jscomp$0) {
			if (supportsMutation && parentFiber.subtreeFlags & 67108864) for (parentFiber = parentFiber.child; null !== parentFiber;) {
				var fiber = parentFiber, isHidden = isHidden$jscomp$0;
				if (supportsMutation) switch (fiber.tag) {
					case 4:
						hideOrUnhideAllChildrenOnFiber(fiber, isHidden);
						break;
					case 22:
						null === fiber.memoizedState && hideOrUnhideNearestPortals(fiber, isHidden);
						break;
					default: hideOrUnhideNearestPortals(fiber, isHidden);
				}
				parentFiber = parentFiber.sibling;
			}
		}
		function detachFiberAfterEffects(fiber) {
			var alternate = fiber.alternate;
			null !== alternate && (fiber.alternate = null, detachFiberAfterEffects(alternate));
			fiber.child = null;
			fiber.deletions = null;
			fiber.sibling = null;
			5 === fiber.tag && (alternate = fiber.stateNode, null !== alternate && detachDeletedInstance(alternate));
			fiber.stateNode = null;
			fiber.return = null;
			fiber.dependencies = null;
			fiber.memoizedProps = null;
			fiber.memoizedState = null;
			fiber.pendingProps = null;
			fiber.stateNode = null;
			fiber.updateQueue = null;
		}
		function recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, parent) {
			for (parent = parent.child; null !== parent;) commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, parent), parent = parent.sibling;
		}
		function commitDeletionEffectsOnFiber(finishedRoot, nearestMountedAncestor, deletedFiber) {
			if (injectedHook && "function" === typeof injectedHook.onCommitFiberUnmount) try {
				injectedHook.onCommitFiberUnmount(rendererID, deletedFiber);
			} catch (err) {}
			switch (deletedFiber.tag) {
				case 26: if (supportsResources) {
					offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
					recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
					deletedFiber.memoizedState ? releaseResource(deletedFiber.memoizedState) : deletedFiber.stateNode && (offscreenSubtreeWasHidden || unmountHoistable(deletedFiber.stateNode));
					break;
				}
				case 27: if (supportsSingletons) {
					offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
					commitFragmentInstanceDeletionEffects(deletedFiber);
					var prevHostParent = hostParent, prevHostParentIsContainer = hostParentIsContainer;
					isSingletonScope(deletedFiber.type) && (hostParent = deletedFiber.stateNode, hostParentIsContainer = !1);
					recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
					releaseSingletonInstance(deletedFiber.stateNode, deletedFiber.type, deletedFiber.memoizedProps);
					hostParent = prevHostParent;
					hostParentIsContainer = prevHostParentIsContainer;
					break;
				}
				case 5: offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor), commitFragmentInstanceDeletionEffects(deletedFiber);
				case 6:
					6 === deletedFiber.tag && commitFragmentInstanceDeletionEffects(deletedFiber);
					if (supportsMutation) {
						if (prevHostParent = hostParent, prevHostParentIsContainer = hostParentIsContainer, hostParent = null, recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber), hostParent = prevHostParent, hostParentIsContainer = prevHostParentIsContainer, null !== hostParent) if (hostParentIsContainer) try {
							removeChildFromContainer(hostParent, deletedFiber.stateNode), viewTransitionMutationContext = !0;
						} catch (error) {
							captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
						}
						else try {
							removeChild(hostParent, deletedFiber.stateNode), viewTransitionMutationContext = !0;
						} catch (error) {
							captureCommitPhaseError(deletedFiber, nearestMountedAncestor, error);
						}
					} else recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
					break;
				case 18:
					supportsMutation && null !== hostParent && (hostParentIsContainer ? clearSuspenseBoundaryFromContainer(hostParent, deletedFiber.stateNode) : clearSuspenseBoundary(hostParent, deletedFiber.stateNode));
					break;
				case 4:
					supportsMutation ? (prevHostParent = hostParent, prevHostParentIsContainer = hostParentIsContainer, hostParent = deletedFiber.stateNode.containerInfo, hostParentIsContainer = !0, recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber), hostParent = prevHostParent, hostParentIsContainer = prevHostParentIsContainer) : (supportsPersistence && commitHostPortalContainerChildren(deletedFiber.stateNode, deletedFiber, createContainerChildSet()), recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber));
					break;
				case 0:
				case 11:
				case 14:
				case 15:
					commitHookEffectListUnmount(2, deletedFiber, nearestMountedAncestor);
					offscreenSubtreeWasHidden || commitHookEffectListUnmount(4, deletedFiber, nearestMountedAncestor);
					recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
					break;
				case 1:
					offscreenSubtreeWasHidden || (safelyDetachRef(deletedFiber, nearestMountedAncestor), prevHostParent = deletedFiber.stateNode, "function" === typeof prevHostParent.componentWillUnmount && safelyCallComponentWillUnmount(deletedFiber, nearestMountedAncestor, prevHostParent));
					recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
					break;
				case 21:
					recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
					break;
				case 22:
					offscreenSubtreeWasHidden = (prevHostParent = offscreenSubtreeWasHidden) || null !== deletedFiber.memoizedState;
					recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
					offscreenSubtreeWasHidden = prevHostParent;
					break;
				case 30:
					safelyDetachRef(deletedFiber, nearestMountedAncestor);
					recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
					break;
				case 7:
					offscreenSubtreeWasHidden || safelyDetachRef(deletedFiber, nearestMountedAncestor);
					recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
					break;
				default: recursivelyTraverseDeletionEffects(finishedRoot, nearestMountedAncestor, deletedFiber);
			}
		}
		function commitActivityHydrationCallbacks(finishedRoot, finishedWork) {
			if (supportsHydration && null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot))) {
				finishedRoot = finishedRoot.dehydrated;
				try {
					commitHydratedActivityInstance(finishedRoot);
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
			}
		}
		function commitSuspenseHydrationCallbacks(finishedRoot, finishedWork) {
			if (supportsHydration && null === finishedWork.memoizedState && (finishedRoot = finishedWork.alternate, null !== finishedRoot && (finishedRoot = finishedRoot.memoizedState, null !== finishedRoot && (finishedRoot = finishedRoot.dehydrated, null !== finishedRoot)))) try {
				commitHydratedSuspenseInstance(finishedRoot);
			} catch (error) {
				captureCommitPhaseError(finishedWork, finishedWork.return, error);
			}
		}
		function getRetryCache(finishedWork) {
			switch (finishedWork.tag) {
				case 31:
				case 13:
				case 19:
					var retryCache = finishedWork.stateNode;
					null === retryCache && (retryCache = finishedWork.stateNode = new PossiblyWeakSet());
					return retryCache;
				case 22: return finishedWork = finishedWork.stateNode, retryCache = finishedWork._retryCache, null === retryCache && (retryCache = finishedWork._retryCache = new PossiblyWeakSet()), retryCache;
				default: throw Error(formatProdErrorMessage(435, finishedWork.tag));
			}
		}
		function attachSuspenseRetryListeners(finishedWork, wakeables) {
			var retryCache = getRetryCache(finishedWork);
			wakeables.forEach(function(wakeable) {
				if (!retryCache.has(wakeable)) {
					retryCache.add(wakeable);
					var retry = resolveRetryWakeable.bind(null, finishedWork, wakeable);
					wakeable.then(retry, retry);
				}
			});
		}
		function recursivelyTraverseMutationEffects(root$jscomp$0, parentFiber, lanes) {
			var deletions = parentFiber.deletions;
			if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
				var childToDelete = deletions[i], root = root$jscomp$0, returnFiber = parentFiber;
				if (supportsMutation) {
					var parent = returnFiber;
					a: for (; null !== parent;) {
						switch (parent.tag) {
							case 27: if (supportsSingletons) {
								if (isSingletonScope(parent.type)) {
									hostParent = parent.stateNode;
									hostParentIsContainer = !1;
									break a;
								}
								break;
							}
							case 5:
								hostParent = parent.stateNode;
								hostParentIsContainer = !1;
								break a;
							case 3:
							case 4:
								hostParent = parent.stateNode.containerInfo;
								hostParentIsContainer = !0;
								break a;
						}
						parent = parent.return;
					}
					if (null === hostParent) throw Error(formatProdErrorMessage(160));
					commitDeletionEffectsOnFiber(root, returnFiber, childToDelete);
					hostParent = null;
					hostParentIsContainer = !1;
				} else commitDeletionEffectsOnFiber(root, returnFiber, childToDelete);
				root = childToDelete.alternate;
				null !== root && (root.return = null);
				childToDelete.return = null;
			}
			if (parentFiber.subtreeFlags & 13886) for (parentFiber = parentFiber.child; null !== parentFiber;) commitMutationEffectsOnFiber(parentFiber, root$jscomp$0, lanes), parentFiber = parentFiber.sibling;
		}
		function commitMutationEffectsOnFiber(finishedWork, root, lanes) {
			var current = finishedWork.alternate, flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					if (flags & 4 && (current = finishedWork.updateQueue, current = null !== current ? current.events : null, null !== current)) for (var ii = 0; ii < current.length; ii++) {
						var _eventPayloads$ii2 = current[ii];
						_eventPayloads$ii2.ref.impl = _eventPayloads$ii2.nextImpl;
					}
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					flags & 4 && (commitHookEffectListUnmount(3, finishedWork, finishedWork.return), commitHookEffectListMount(3, finishedWork), commitHookEffectListUnmount(5, finishedWork, finishedWork.return));
					break;
				case 1:
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
					flags & 64 && offscreenSubtreeIsHidden && (finishedWork = finishedWork.updateQueue, null !== finishedWork && (root = finishedWork.callbacks, null !== root && (flags = finishedWork.shared.hiddenCallbacks, finishedWork.shared.hiddenCallbacks = null === flags ? root : flags.concat(root))));
					break;
				case 26: if (supportsResources) {
					ii = currentHoistableRoot;
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
					flags & 4 && (lanes = null !== current ? current.memoizedState : null, flags = finishedWork.memoizedState, null === current ? null === flags ? null === finishedWork.stateNode ? finishedWork.stateNode = offscreenSubtreeIsHidden ? createHoistableInstance(finishedWork.type, finishedWork.memoizedProps, root.containerInfo, finishedWork) : hydrateHoistable(ii, finishedWork.type, finishedWork.memoizedProps, finishedWork) : offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode) : finishedWork.stateNode = acquireResource(ii, flags, finishedWork.memoizedProps) : lanes !== flags ? (null === lanes ? (root = current.stateNode, null === root || offscreenSubtreeWasHidden || unmountHoistable(root)) : releaseResource(lanes), null === flags ? offscreenSubtreeIsHidden || mountHoistable(ii, finishedWork.type, finishedWork.stateNode) : acquireResource(ii, flags, finishedWork.memoizedProps)) : null === flags && null !== finishedWork.stateNode && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps));
					break;
				}
				case 27: if (supportsSingletons) {
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
					null !== current && flags & 4 && commitHostUpdate(finishedWork, finishedWork.memoizedProps, current.memoizedProps);
					break;
				}
				case 5:
					ii = offscreenDirectParentIsHidden;
					offscreenDirectParentIsHidden = !1;
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					offscreenDirectParentIsHidden = ii;
					commitReconciliationEffects(finishedWork);
					flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
					if (supportsMutation) {
						if (finishedWork.flags & 32) {
							root = finishedWork.stateNode;
							try {
								resetTextContent(root), viewTransitionMutationContext = !0;
							} catch (error) {
								captureCommitPhaseError(finishedWork, finishedWork.return, error);
							}
						}
						flags & 4 && null != finishedWork.stateNode && (root = finishedWork.memoizedProps, commitHostUpdate(finishedWork, root, null !== current ? current.memoizedProps : root));
						flags & 1024 && (needsFormReset = !0);
					} else supportsPersistence && null !== finishedWork.alternate && (finishedWork.alternate.stateNode = finishedWork.stateNode);
					break;
				case 6:
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					if (flags & 4 && supportsMutation) {
						if (null === finishedWork.stateNode) throw Error(formatProdErrorMessage(162));
						root = finishedWork.memoizedProps;
						flags = null !== current ? current.memoizedProps : root;
						lanes = finishedWork.stateNode;
						try {
							commitTextUpdate(lanes, flags, root), viewTransitionMutationContext = !0;
						} catch (error) {
							captureCommitPhaseError(finishedWork, finishedWork.return, error);
						}
					}
					break;
				case 3:
					viewTransitionMutationContext = !1;
					supportsResources ? (prepareToCommitHoistables(), ii = currentHoistableRoot, currentHoistableRoot = getHoistableRoot(root.containerInfo), recursivelyTraverseMutationEffects(root, finishedWork, lanes), currentHoistableRoot = ii) : recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					if (flags & 4) {
						if (supportsMutation && supportsHydration && null !== current && current.memoizedState.isDehydrated) try {
							commitHydratedContainer(root.containerInfo);
						} catch (error) {
							captureCommitPhaseError(finishedWork, finishedWork.return, error);
						}
						if (supportsPersistence) {
							flags = root.containerInfo;
							root = root.pendingChildren;
							try {
								replaceContainerChildren(flags, root), viewTransitionMutationContext = !0;
							} catch (error) {
								captureCommitPhaseError(finishedWork, finishedWork.return, error);
							}
						}
					}
					needsFormReset && (needsFormReset = !1, recursivelyResetForms(finishedWork));
					viewTransitionMutationContext = !1;
					break;
				case 4:
					current = offscreenDirectParentIsHidden;
					offscreenDirectParentIsHidden = offscreenSubtreeIsHidden;
					ii = pushMutationContext();
					supportsResources ? (_eventPayloads$ii2 = currentHoistableRoot, currentHoistableRoot = getHoistableRoot(finishedWork.stateNode.containerInfo), recursivelyTraverseMutationEffects(root, finishedWork, lanes), commitReconciliationEffects(finishedWork), currentHoistableRoot = _eventPayloads$ii2) : (recursivelyTraverseMutationEffects(root, finishedWork, lanes), commitReconciliationEffects(finishedWork));
					viewTransitionMutationContext && inUpdateViewTransition && (rootViewTransitionAffected = !0);
					viewTransitionMutationContext = ii;
					offscreenDirectParentIsHidden = current;
					flags & 4 && supportsPersistence && commitHostPortalContainerChildren(finishedWork.stateNode, finishedWork, finishedWork.stateNode.pendingChildren);
					break;
				case 12:
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					break;
				case 31:
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
					break;
				case 13:
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					finishedWork.child.flags & 8192 && null !== finishedWork.memoizedState !== (null !== current && null !== current.memoizedState) && (globalMostRecentFallbackTime = now());
					flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
					break;
				case 22:
					ii = null !== finishedWork.memoizedState;
					_eventPayloads$ii2 = null !== current && null !== current.memoizedState;
					var prevOffscreenSubtreeIsHidden = offscreenSubtreeIsHidden, prevOffscreenSubtreeWasHidden = offscreenSubtreeWasHidden, prevOffscreenDirectParentIsHidden$147 = offscreenDirectParentIsHidden;
					offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden || ii;
					offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$147 || ii;
					offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden || _eventPayloads$ii2;
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					offscreenSubtreeWasHidden = prevOffscreenSubtreeWasHidden;
					offscreenDirectParentIsHidden = prevOffscreenDirectParentIsHidden$147;
					offscreenSubtreeIsHidden = prevOffscreenSubtreeIsHidden;
					commitReconciliationEffects(finishedWork);
					flags & 8192 && (root = finishedWork.stateNode, root._visibility = ii ? root._visibility & -2 : root._visibility | 1, !ii || null === current || _eventPayloads$ii2 || offscreenSubtreeIsHidden || offscreenSubtreeWasHidden || (root = supportsSingletons ? 2 : 0, lanes = _eventPayloads$ii2 || offscreenSubtreeWasHidden, current = offscreenSubtreeIsHidden, _eventPayloads$ii2 = offscreenSubtreeWasHidden, offscreenSubtreeIsHidden = ii || offscreenSubtreeIsHidden, offscreenSubtreeWasHidden = lanes, recursivelyTraverseDisappearLayoutEffects(finishedWork, root), offscreenSubtreeIsHidden = current, offscreenSubtreeWasHidden = _eventPayloads$ii2), supportsMutation && (ii || !offscreenDirectParentIsHidden) && hideOrUnhideAllChildren(finishedWork, ii));
					flags & 4 && (root = finishedWork.updateQueue, null !== root && (flags = root.retryQueue, null !== flags && (root.retryQueue = null, attachSuspenseRetryListeners(finishedWork, flags))));
					break;
				case 19:
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					flags & 4 && (root = finishedWork.updateQueue, null !== root && (finishedWork.updateQueue = null, attachSuspenseRetryListeners(finishedWork, root)));
					break;
				case 30:
					flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return));
					flags = pushMutationContext();
					ii = inUpdateViewTransition;
					_eventPayloads$ii2 = (lanes & 335544064) === lanes;
					prevOffscreenSubtreeIsHidden = finishedWork.memoizedProps;
					inUpdateViewTransition = _eventPayloads$ii2 && "none" !== getViewTransitionClassName(prevOffscreenSubtreeIsHidden.default, prevOffscreenSubtreeIsHidden.update);
					recursivelyTraverseMutationEffects(root, finishedWork, lanes);
					commitReconciliationEffects(finishedWork);
					_eventPayloads$ii2 && null !== current && viewTransitionMutationContext && (finishedWork.flags |= 4);
					inUpdateViewTransition = ii;
					viewTransitionMutationContext = flags;
					break;
				case 21: break;
				case 7: flags & 512 && (offscreenSubtreeWasHidden || null === current || safelyDetachRef(current, current.return)), current && null !== current.stateNode && updateFragmentInstanceFiber(finishedWork, current.stateNode);
				default: recursivelyTraverseMutationEffects(root, finishedWork, lanes), commitReconciliationEffects(finishedWork);
			}
		}
		function commitReconciliationEffects(finishedWork) {
			var flags = finishedWork.flags;
			if (flags & 2) {
				try {
					for (var hostParentFiber, parentFiber = finishedWork.return; null !== parentFiber;) {
						if (isHostParent(parentFiber)) {
							hostParentFiber = parentFiber;
							break;
						}
						parentFiber = parentFiber.return;
					}
					parentFiber = null;
					for (var parent = finishedWork.return; null !== parent;) {
						if (isFragmentInstanceParent(parent)) {
							var fragmentInstance = parent.stateNode;
							null === parentFiber ? parentFiber = [fragmentInstance] : parentFiber.push(fragmentInstance);
						}
						if (isFragmentInstanceHostBoundary(parent)) break;
						parent = parent.return;
					}
					var JSCompiler_inline_result = parentFiber;
					if (supportsMutation) {
						if (null == hostParentFiber) throw Error(formatProdErrorMessage(160));
						switch (hostParentFiber.tag) {
							case 27: if (supportsSingletons) {
								var parent$jscomp$0 = hostParentFiber.stateNode;
								insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$jscomp$0, JSCompiler_inline_result);
								break;
							}
							case 5:
								var parent$131 = hostParentFiber.stateNode;
								hostParentFiber.flags & 32 && (resetTextContent(parent$131), hostParentFiber.flags &= -33);
								insertOrAppendPlacementNode(finishedWork, getHostSibling(finishedWork), parent$131, JSCompiler_inline_result);
								break;
							case 3:
							case 4:
								var parent$133 = hostParentFiber.stateNode.containerInfo;
								insertOrAppendPlacementNodeIntoContainer(finishedWork, getHostSibling(finishedWork), parent$133, JSCompiler_inline_result);
								break;
							default: throw Error(formatProdErrorMessage(161));
						}
					} else commitImmutablePlacementNodeToFragmentInstances(finishedWork, JSCompiler_inline_result);
				} catch (error) {
					captureCommitPhaseError(finishedWork, finishedWork.return, error);
				}
				finishedWork.flags &= -3;
			}
			flags & 4096 && (finishedWork.flags &= -4097);
		}
		function recursivelyResetForms(parentFiber) {
			if (parentFiber.subtreeFlags & 1024) for (parentFiber = parentFiber.child; null !== parentFiber;) {
				var fiber = parentFiber;
				recursivelyResetForms(fiber);
				5 === fiber.tag && fiber.flags & 1024 && resetFormInstance(fiber.stateNode);
				parentFiber = parentFiber.sibling;
			}
		}
		function recursivelyTraverseAfterMutationEffects(root, parentFiber) {
			if (parentFiber.subtreeFlags & 9270) for (parentFiber = parentFiber.child; null !== parentFiber;) commitAfterMutationEffectsOnFiber(parentFiber, root), parentFiber = parentFiber.sibling;
			else measureNestedViewTransitions(parentFiber, !1);
		}
		function commitAfterMutationEffectsOnFiber(finishedWork, root) {
			var current = finishedWork.alternate;
			if (null === current) commitEnterViewTransitions(finishedWork, !1);
			else switch (finishedWork.tag) {
				case 3:
					rootViewTransitionNameCanceled = viewTransitionContextChanged = !1;
					pushViewTransitionCancelableScope();
					recursivelyTraverseAfterMutationEffects(root, finishedWork);
					if (!viewTransitionContextChanged && !rootViewTransitionAffected) {
						finishedWork = viewTransitionCancelableChildren;
						if (null !== finishedWork) for (var i = 0; i < finishedWork.length; i += 3) cancelViewTransitionName(finishedWork[i], finishedWork[i + 1], finishedWork[i + 2]);
						cancelRootViewTransitionName(root.containerInfo);
						rootViewTransitionNameCanceled = !0;
					}
					viewTransitionCancelableChildren = null;
					break;
				case 5:
					recursivelyTraverseAfterMutationEffects(root, finishedWork);
					break;
				case 4:
					i = viewTransitionContextChanged;
					viewTransitionContextChanged = !1;
					recursivelyTraverseAfterMutationEffects(root, finishedWork);
					viewTransitionContextChanged && (rootViewTransitionAffected = !0);
					viewTransitionContextChanged = i;
					break;
				case 22:
					null === finishedWork.memoizedState && (null !== current.memoizedState ? commitEnterViewTransitions(finishedWork, !1) : recursivelyTraverseAfterMutationEffects(root, finishedWork));
					break;
				case 30:
					i = viewTransitionContextChanged;
					var prevCancelableChildren = pushViewTransitionCancelableScope();
					viewTransitionContextChanged = !1;
					recursivelyTraverseAfterMutationEffects(root, finishedWork);
					viewTransitionContextChanged && (finishedWork.flags |= 4);
					var props = finishedWork.memoizedProps, state = finishedWork.stateNode;
					root = getViewTransitionName(props, state);
					state = getViewTransitionName(current.memoizedProps, state);
					var className = getViewTransitionClassName(props.default, props.update);
					"none" === className ? current = !1 : (props = current.memoizedState, current.memoizedState = null, current = finishedWork.child, viewTransitionHostInstanceIdx = 0, current = measureViewTransitionHostInstancesRecursive(finishedWork, current, root, state, className, props, !0), viewTransitionHostInstanceIdx !== (null === props ? 0 : props.length) && (finishedWork.flags |= 32));
					0 !== (finishedWork.flags & 4) && current ? (scheduleViewTransitionEvent(finishedWork, finishedWork.memoizedProps.onUpdate), viewTransitionCancelableChildren = prevCancelableChildren) : null !== prevCancelableChildren && (prevCancelableChildren.push.apply(prevCancelableChildren, viewTransitionCancelableChildren), viewTransitionCancelableChildren = prevCancelableChildren);
					viewTransitionContextChanged = 0 !== (finishedWork.flags & 32) ? !0 : i;
					break;
				default: recursivelyTraverseAfterMutationEffects(root, finishedWork);
			}
		}
		function recursivelyTraverseLayoutEffects(root, parentFiber) {
			if (parentFiber.subtreeFlags & 8772) for (parentFiber = parentFiber.child; null !== parentFiber;) commitLayoutEffectOnFiber(root, parentFiber.alternate, parentFiber), parentFiber = parentFiber.sibling;
		}
		function recursivelyTraverseDisappearLayoutEffects(parentFiber, layoutEffectTraversalFlags$jscomp$0) {
			for (parentFiber = parentFiber.child; null !== parentFiber;) {
				var finishedWork = parentFiber, layoutEffectTraversalFlags = layoutEffectTraversalFlags$jscomp$0;
				switch (finishedWork.tag) {
					case 0:
					case 11:
					case 14:
					case 15:
						commitHookEffectListUnmount(4, finishedWork, finishedWork.return);
						recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
						break;
					case 1:
						safelyDetachRef(finishedWork, finishedWork.return);
						var instance = finishedWork.stateNode;
						"function" === typeof instance.componentWillUnmount && safelyCallComponentWillUnmount(finishedWork, finishedWork.return, instance);
						recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
						break;
					case 27: supportsSingletons && 0 !== (layoutEffectTraversalFlags & 2) && releaseSingletonInstance(finishedWork.stateNode, finishedWork.type, finishedWork.memoizedProps);
					case 5:
						safelyDetachRef(finishedWork, finishedWork.return);
						5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceDeletionEffects(finishedWork);
						recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
						break;
					case 6:
						commitFragmentInstanceDeletionEffects(finishedWork);
						break;
					case 26:
						safelyDetachRef(finishedWork, finishedWork.return);
						supportsResources && (instance = finishedWork.stateNode, null !== finishedWork.memoizedState || null === instance || offscreenSubtreeWasHidden || unmountHoistable(instance));
						recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
						break;
					case 22:
						null === finishedWork.memoizedState && recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
						break;
					case 30:
						safelyDetachRef(finishedWork, finishedWork.return);
						recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
						break;
					case 7: safelyDetachRef(finishedWork, finishedWork.return);
					default: recursivelyTraverseDisappearLayoutEffects(finishedWork, layoutEffectTraversalFlags);
				}
				parentFiber = parentFiber.sibling;
			}
		}
		function recursivelyTraverseReappearLayoutEffects(finishedRoot$jscomp$0, parentFiber, layoutEffectTraversalFlags) {
			layoutEffectTraversalFlags = 0 !== (parentFiber.subtreeFlags & 8772) ? layoutEffectTraversalFlags : layoutEffectTraversalFlags & -2;
			for (parentFiber = parentFiber.child; null !== parentFiber;) {
				var current = parentFiber.alternate, finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags, includeWorkInProgressEffects = 0 !== (layoutEffectTraversalFlags & 1);
				switch (finishedWork.tag) {
					case 0:
					case 11:
					case 15:
						recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
						commitHookEffectListMount(4, finishedWork);
						break;
					case 1:
						recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
						current = finishedWork;
						finishedRoot = current.stateNode;
						if ("function" === typeof finishedRoot.componentDidMount) try {
							finishedRoot.componentDidMount();
						} catch (error) {
							captureCommitPhaseError(current, current.return, error);
						}
						current = finishedWork;
						finishedRoot = current.updateQueue;
						if (null !== finishedRoot) {
							var instance = current.stateNode;
							try {
								var hiddenCallbacks = finishedRoot.shared.hiddenCallbacks;
								if (null !== hiddenCallbacks) for (finishedRoot.shared.hiddenCallbacks = null, finishedRoot = 0; finishedRoot < hiddenCallbacks.length; finishedRoot++) callCallback(hiddenCallbacks[finishedRoot], instance);
							} catch (error) {
								captureCommitPhaseError(current, current.return, error);
							}
						}
						includeWorkInProgressEffects && flags & 64 && commitClassCallbacks(finishedWork);
						safelyAttachRef(finishedWork, finishedWork.return);
						break;
					case 27: supportsSingletons && 0 !== (layoutEffectTraversalFlags & 2) && commitHostSingletonAcquisition(finishedWork);
					case 5:
						5 !== finishedWork.tag && 27 !== finishedWork.tag || commitFragmentInstanceInsertionEffects(finishedWork);
						recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
						includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
						safelyAttachRef(finishedWork, finishedWork.return);
						break;
					case 6:
						commitFragmentInstanceInsertionEffects(finishedWork);
						break;
					case 26:
						supportsResources && (instance = finishedWork.stateNode, null !== finishedWork.memoizedState || null === instance || offscreenSubtreeIsHidden || mountHoistable(getHoistableRoot(instance.ownerDocument), finishedWork.type, instance));
						recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
						includeWorkInProgressEffects && null === current && flags & 4 && commitHostMount(finishedWork);
						safelyAttachRef(finishedWork, finishedWork.return);
						break;
					case 12:
						recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
						break;
					case 31:
						recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
						includeWorkInProgressEffects && flags & 4 && commitActivityHydrationCallbacks(finishedRoot, finishedWork);
						break;
					case 13:
						recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
						includeWorkInProgressEffects && flags & 4 && commitSuspenseHydrationCallbacks(finishedRoot, finishedWork);
						break;
					case 22:
						null === finishedWork.memoizedState && recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
						safelyAttachRef(finishedWork, finishedWork.return);
						break;
					case 30:
						recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
						safelyAttachRef(finishedWork, finishedWork.return);
						break;
					case 7: safelyAttachRef(finishedWork, finishedWork.return);
					default: recursivelyTraverseReappearLayoutEffects(finishedRoot, finishedWork, layoutEffectTraversalFlags);
				}
				parentFiber = parentFiber.sibling;
			}
		}
		function commitOffscreenPassiveMountEffects(current, finishedWork) {
			var previousCache = null;
			null !== current && null !== current.memoizedState && null !== current.memoizedState.cachePool && (previousCache = current.memoizedState.cachePool.pool);
			current = null;
			null !== finishedWork.memoizedState && null !== finishedWork.memoizedState.cachePool && (current = finishedWork.memoizedState.cachePool.pool);
			current !== previousCache && (null != current && current.refCount++, null != previousCache && releaseCache(previousCache));
		}
		function commitCachePassiveMountEffect(current, finishedWork) {
			current = null;
			null !== finishedWork.alternate && (current = finishedWork.alternate.memoizedState.cache);
			finishedWork = finishedWork.memoizedState.cache;
			finishedWork !== current && (finishedWork.refCount++, null != current && releaseCache(current));
		}
		function recursivelyTraversePassiveMountEffects(root, parentFiber, committedLanes, committedTransitions) {
			var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
			if (parentFiber.subtreeFlags & (isViewTransitionEligible ? 10262 : 10256)) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveMountOnFiber(root, parentFiber, committedLanes, committedTransitions), parentFiber = parentFiber.sibling;
			else isViewTransitionEligible && restoreNestedViewTransitions(parentFiber);
		}
		function commitPassiveMountOnFiber(finishedRoot, finishedWork, committedLanes, committedTransitions) {
			var isViewTransitionEligible = (committedLanes & 335544064) === committedLanes;
			isViewTransitionEligible && null === finishedWork.alternate && null !== finishedWork.return && null !== finishedWork.return.alternate && restoreEnterOrExitViewTransitions(finishedWork);
			var flags = finishedWork.flags;
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					flags & 2048 && commitHookEffectListMount(9, finishedWork);
					break;
				case 1:
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					break;
				case 3:
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					isViewTransitionEligible && supportsMutation && rootViewTransitionNameCanceled && restoreRootViewTransitionName(finishedRoot.containerInfo);
					flags & 2048 && (finishedRoot = null, null !== finishedWork.alternate && (finishedRoot = finishedWork.alternate.memoizedState.cache), finishedWork = finishedWork.memoizedState.cache, finishedWork !== finishedRoot && (finishedWork.refCount++, null != finishedRoot && releaseCache(finishedRoot)));
					break;
				case 12:
					if (flags & 2048) {
						recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
						finishedRoot = finishedWork.stateNode;
						try {
							var _finishedWork$memoize2 = finishedWork.memoizedProps, id = _finishedWork$memoize2.id, onPostCommit = _finishedWork$memoize2.onPostCommit;
							"function" === typeof onPostCommit && onPostCommit(id, null === finishedWork.alternate ? "mount" : "update", finishedRoot.passiveEffectDuration, -0);
						} catch (error) {
							captureCommitPhaseError(finishedWork, finishedWork.return, error);
						}
					} else recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					break;
				case 31:
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					break;
				case 13:
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					break;
				case 23: break;
				case 22:
					_finishedWork$memoize2 = finishedWork.stateNode;
					id = finishedWork.alternate;
					null !== finishedWork.memoizedState ? (isViewTransitionEligible && null !== id && null === id.memoizedState && restoreEnterOrExitViewTransitions(id), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork)) : (isViewTransitionEligible && null !== id && null !== id.memoizedState && restoreEnterOrExitViewTransitions(finishedWork), _finishedWork$memoize2._visibility & 2 ? recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions) : (_finishedWork$memoize2._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, 0 !== (finishedWork.subtreeFlags & 10256) || !1)));
					flags & 2048 && commitOffscreenPassiveMountEffects(id, finishedWork);
					break;
				case 24:
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
					break;
				case 30:
					isViewTransitionEligible && (isViewTransitionEligible = finishedWork.alternate, null !== isViewTransitionEligible && (restoreViewTransitionOnHostInstances(isViewTransitionEligible.child, !0), restoreViewTransitionOnHostInstances(finishedWork.child, !0)));
					recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
					break;
				default: recursivelyTraversePassiveMountEffects(finishedRoot, finishedWork, committedLanes, committedTransitions);
			}
		}
		function recursivelyTraverseReconnectPassiveEffects(finishedRoot$jscomp$0, parentFiber, committedLanes$jscomp$0, committedTransitions$jscomp$0, includeWorkInProgressEffects) {
			includeWorkInProgressEffects = includeWorkInProgressEffects && (0 !== (parentFiber.subtreeFlags & 10256) || !1);
			for (parentFiber = parentFiber.child; null !== parentFiber;) {
				var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, committedLanes = committedLanes$jscomp$0, committedTransitions = committedTransitions$jscomp$0, flags = finishedWork.flags;
				switch (finishedWork.tag) {
					case 0:
					case 11:
					case 15:
						recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
						commitHookEffectListMount(8, finishedWork);
						break;
					case 23: break;
					case 22:
						var instance = finishedWork.stateNode;
						null !== finishedWork.memoizedState ? instance._visibility & 2 ? recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects) : recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork) : (instance._visibility |= 2, recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects));
						includeWorkInProgressEffects && flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
						break;
					case 24:
						recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
						includeWorkInProgressEffects && flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
						break;
					default: recursivelyTraverseReconnectPassiveEffects(finishedRoot, finishedWork, committedLanes, committedTransitions, includeWorkInProgressEffects);
				}
				parentFiber = parentFiber.sibling;
			}
		}
		function recursivelyTraverseAtomicPassiveEffects(finishedRoot$jscomp$0, parentFiber) {
			if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) {
				var finishedRoot = finishedRoot$jscomp$0, finishedWork = parentFiber, flags = finishedWork.flags;
				switch (finishedWork.tag) {
					case 22:
						recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
						flags & 2048 && commitOffscreenPassiveMountEffects(finishedWork.alternate, finishedWork);
						break;
					case 24:
						recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
						flags & 2048 && commitCachePassiveMountEffect(finishedWork.alternate, finishedWork);
						break;
					default: recursivelyTraverseAtomicPassiveEffects(finishedRoot, finishedWork);
				}
				parentFiber = parentFiber.sibling;
			}
		}
		function recursivelyAccumulateSuspenseyCommit(parentFiber, committedLanes, suspendedState) {
			if (parentFiber.subtreeFlags & suspenseyCommitFlag) for (parentFiber = parentFiber.child; null !== parentFiber;) accumulateSuspenseyCommitOnFiber(parentFiber, committedLanes, suspendedState), parentFiber = parentFiber.sibling;
		}
		function accumulateSuspenseyCommitOnFiber(fiber, committedLanes, suspendedState) {
			switch (fiber.tag) {
				case 26:
					recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
					if (fiber.flags & suspenseyCommitFlag) if (null !== fiber.memoizedState) suspendResource(suspendedState, currentHoistableRoot, fiber.memoizedState, fiber.memoizedProps);
					else {
						var instance = fiber.stateNode, type = fiber.type;
						fiber = fiber.memoizedProps;
						((committedLanes & 335544128) === committedLanes || maySuspendCommitInSyncRender(type, fiber)) && suspendInstance(suspendedState, instance, type, fiber);
					}
					break;
				case 5:
					recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
					fiber.flags & suspenseyCommitFlag && (instance = fiber.stateNode, type = fiber.type, fiber = fiber.memoizedProps, ((committedLanes & 335544128) === committedLanes || maySuspendCommitInSyncRender(type, fiber)) && suspendInstance(suspendedState, instance, type, fiber));
					break;
				case 3:
				case 4:
					supportsResources ? (instance = currentHoistableRoot, currentHoistableRoot = getHoistableRoot(fiber.stateNode.containerInfo), recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState), currentHoistableRoot = instance) : recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
					break;
				case 22:
					null === fiber.memoizedState && (instance = fiber.alternate, null !== instance && null !== instance.memoizedState ? (instance = suspenseyCommitFlag, suspenseyCommitFlag = 16777216, recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState), suspenseyCommitFlag = instance) : recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState));
					break;
				case 30:
					0 !== (fiber.flags & suspenseyCommitFlag) && (instance = fiber.memoizedProps.name, null != instance && "auto" !== instance && (type = fiber.stateNode, type.paired = null, null === appearingViewTransitions && (appearingViewTransitions = /* @__PURE__ */ new Map()), appearingViewTransitions.set(instance, type)));
					recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
					break;
				default: recursivelyAccumulateSuspenseyCommit(fiber, committedLanes, suspendedState);
			}
		}
		function detachAlternateSiblings(parentFiber) {
			var previousFiber = parentFiber.alternate;
			if (null !== previousFiber && (parentFiber = previousFiber.child, null !== parentFiber)) {
				previousFiber.child = null;
				do
					previousFiber = parentFiber.sibling, parentFiber.sibling = null, parentFiber = previousFiber;
				while (null !== parentFiber);
			}
		}
		function recursivelyTraversePassiveUnmountEffects(parentFiber) {
			var deletions = parentFiber.deletions;
			if (0 !== (parentFiber.flags & 16)) {
				if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
					var childToDelete = deletions[i];
					nextEffect = childToDelete;
					commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
				}
				detachAlternateSiblings(parentFiber);
			}
			if (parentFiber.subtreeFlags & 10256) for (parentFiber = parentFiber.child; null !== parentFiber;) commitPassiveUnmountOnFiber(parentFiber), parentFiber = parentFiber.sibling;
		}
		function commitPassiveUnmountOnFiber(finishedWork) {
			switch (finishedWork.tag) {
				case 0:
				case 11:
				case 15:
					recursivelyTraversePassiveUnmountEffects(finishedWork);
					finishedWork.flags & 2048 && commitHookEffectListUnmount(9, finishedWork, finishedWork.return);
					break;
				case 3:
					recursivelyTraversePassiveUnmountEffects(finishedWork);
					break;
				case 12:
					recursivelyTraversePassiveUnmountEffects(finishedWork);
					break;
				case 22:
					var instance = finishedWork.stateNode;
					null !== finishedWork.memoizedState && instance._visibility & 2 && (null === finishedWork.return || 13 !== finishedWork.return.tag) ? (instance._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(finishedWork)) : recursivelyTraversePassiveUnmountEffects(finishedWork);
					break;
				default: recursivelyTraversePassiveUnmountEffects(finishedWork);
			}
		}
		function recursivelyTraverseDisconnectPassiveEffects(parentFiber) {
			var deletions = parentFiber.deletions;
			if (0 !== (parentFiber.flags & 16)) {
				if (null !== deletions) for (var i = 0; i < deletions.length; i++) {
					var childToDelete = deletions[i];
					nextEffect = childToDelete;
					commitPassiveUnmountEffectsInsideOfDeletedTree_begin(childToDelete, parentFiber);
				}
				detachAlternateSiblings(parentFiber);
			}
			for (parentFiber = parentFiber.child; null !== parentFiber;) {
				deletions = parentFiber;
				switch (deletions.tag) {
					case 0:
					case 11:
					case 15:
						commitHookEffectListUnmount(8, deletions, deletions.return);
						recursivelyTraverseDisconnectPassiveEffects(deletions);
						break;
					case 22:
						i = deletions.stateNode;
						i._visibility & 2 && (i._visibility &= -3, recursivelyTraverseDisconnectPassiveEffects(deletions));
						break;
					default: recursivelyTraverseDisconnectPassiveEffects(deletions);
				}
				parentFiber = parentFiber.sibling;
			}
		}
		function commitPassiveUnmountEffectsInsideOfDeletedTree_begin(deletedSubtreeRoot, nearestMountedAncestor) {
			for (; null !== nextEffect;) {
				var fiber = nextEffect;
				switch (fiber.tag) {
					case 0:
					case 11:
					case 15:
						commitHookEffectListUnmount(8, fiber, nearestMountedAncestor);
						break;
					case 23:
					case 22:
						if (null !== fiber.memoizedState && null !== fiber.memoizedState.cachePool) {
							var cache = fiber.memoizedState.cachePool.pool;
							null != cache && cache.refCount++;
						}
						break;
					case 24: releaseCache(fiber.memoizedState.cache);
				}
				cache = fiber.child;
				if (null !== cache) cache.return = fiber, nextEffect = cache;
				else a: for (fiber = deletedSubtreeRoot; null !== nextEffect;) {
					cache = nextEffect;
					var sibling = cache.sibling, returnFiber = cache.return;
					detachFiberAfterEffects(cache);
					if (cache === fiber) {
						nextEffect = null;
						break a;
					}
					if (null !== sibling) {
						sibling.return = returnFiber;
						nextEffect = sibling;
						break a;
					}
					nextEffect = returnFiber;
				}
			}
		}
		function findFiberRootForHostRoot(hostRoot) {
			var maybeFiber = getInstanceFromNode(hostRoot);
			if (null != maybeFiber) {
				if ("string" !== typeof maybeFiber.memoizedProps["data-testname"]) throw Error(formatProdErrorMessage(364));
				return maybeFiber;
			}
			hostRoot = findFiberRoot(hostRoot);
			if (null === hostRoot) throw Error(formatProdErrorMessage(362));
			return hostRoot.stateNode.current;
		}
		function matchSelector(fiber$jscomp$0, selector) {
			var tag = fiber$jscomp$0.tag;
			switch (selector.$$typeof) {
				case COMPONENT_TYPE:
					if (fiber$jscomp$0.type === selector.value) return !0;
					break;
				case HAS_PSEUDO_CLASS_TYPE:
					a: {
						selector = selector.value;
						fiber$jscomp$0 = [fiber$jscomp$0, 0];
						for (tag = 0; tag < fiber$jscomp$0.length;) {
							var fiber = fiber$jscomp$0[tag++], tag$jscomp$0 = fiber.tag, selectorIndex = fiber$jscomp$0[tag++], selector$jscomp$0 = selector[selectorIndex];
							if (5 !== tag$jscomp$0 && 26 !== tag$jscomp$0 && 27 !== tag$jscomp$0 || !isHiddenSubtree(fiber)) {
								for (; null != selector$jscomp$0 && matchSelector(fiber, selector$jscomp$0);) selectorIndex++, selector$jscomp$0 = selector[selectorIndex];
								if (selectorIndex === selector.length) {
									selector = !0;
									break a;
								} else for (fiber = fiber.child; null !== fiber;) fiber$jscomp$0.push(fiber, selectorIndex), fiber = fiber.sibling;
							}
						}
						selector = !1;
					}
					return selector;
				case ROLE_TYPE:
					if ((5 === tag || 26 === tag || 27 === tag) && matchAccessibilityRole(fiber$jscomp$0.stateNode, selector.value)) return !0;
					break;
				case TEXT_TYPE:
					if (5 === tag || 6 === tag || 26 === tag || 27 === tag) {
						if (fiber$jscomp$0 = getTextContent(fiber$jscomp$0), null !== fiber$jscomp$0 && 0 <= fiber$jscomp$0.indexOf(selector.value)) return !0;
					}
					break;
				case TEST_NAME_TYPE:
					if (5 === tag || 26 === tag || 27 === tag) {
						if (fiber$jscomp$0 = fiber$jscomp$0.memoizedProps["data-testname"], "string" === typeof fiber$jscomp$0 && fiber$jscomp$0.toLowerCase() === selector.value.toLowerCase()) return !0;
					}
					break;
				default: throw Error(formatProdErrorMessage(365));
			}
			return !1;
		}
		function selectorToString(selector) {
			switch (selector.$$typeof) {
				case COMPONENT_TYPE: return "<" + (getComponentNameFromType(selector.value) || "Unknown") + ">";
				case HAS_PSEUDO_CLASS_TYPE: return ":has(" + (selectorToString(selector) || "") + ")";
				case ROLE_TYPE: return "[role=\"" + selector.value + "\"]";
				case TEXT_TYPE: return "\"" + selector.value + "\"";
				case TEST_NAME_TYPE: return "[data-testname=\"" + selector.value + "\"]";
				default: throw Error(formatProdErrorMessage(365));
			}
		}
		function findPaths(root, selectors) {
			var matchingFibers = [];
			root = [root, 0];
			for (var index = 0; index < root.length;) {
				var fiber = root[index++], tag = fiber.tag, selectorIndex = root[index++], selector = selectors[selectorIndex];
				if (5 !== tag && 26 !== tag && 27 !== tag || !isHiddenSubtree(fiber)) {
					for (; null != selector && matchSelector(fiber, selector);) selectorIndex++, selector = selectors[selectorIndex];
					if (selectorIndex === selectors.length) matchingFibers.push(fiber);
					else for (fiber = fiber.child; null !== fiber;) root.push(fiber, selectorIndex), fiber = fiber.sibling;
				}
			}
			return matchingFibers;
		}
		function findAllNodes(hostRoot, selectors) {
			if (!supportsTestSelectors) throw Error(formatProdErrorMessage(363));
			hostRoot = findFiberRootForHostRoot(hostRoot);
			hostRoot = findPaths(hostRoot, selectors);
			selectors = [];
			hostRoot = Array.from(hostRoot);
			for (var index = 0; index < hostRoot.length;) {
				var node = hostRoot[index++], tag = node.tag;
				if (5 === tag || 26 === tag || 27 === tag) isHiddenSubtree(node) || selectors.push(node.stateNode);
				else for (node = node.child; null !== node;) hostRoot.push(node), node = node.sibling;
			}
			return selectors;
		}
		function requestUpdateLane() {
			return 0 !== (executionContext & 2) && 0 !== workInProgressRootRenderLanes ? workInProgressRootRenderLanes & -workInProgressRootRenderLanes : null !== ReactSharedInternals.T ? requestTransitionLane() : resolveUpdatePriority();
		}
		function requestDeferredLane() {
			if (0 === workInProgressDeferredLane) if (0 === (workInProgressRootRenderLanes & 536870912) || isHydrating) {
				var lane = nextTransitionDeferredLane;
				nextTransitionDeferredLane <<= 1;
				0 === (nextTransitionDeferredLane & 3932160) && (nextTransitionDeferredLane = 262144);
				workInProgressDeferredLane = lane;
			} else workInProgressDeferredLane = 536870912;
			lane = suspenseHandlerStackCursor.current;
			null !== lane && (lane.flags |= 32);
			return workInProgressDeferredLane;
		}
		function scheduleViewTransitionEvent(fiber, callback) {
			if (null != callback) {
				var state = fiber.stateNode, instance = state.ref;
				null === instance && (instance = state.ref = createViewTransitionInstance(getViewTransitionName(fiber.memoizedProps, state)));
				null === pendingViewTransitionEvents && (pendingViewTransitionEvents = []);
				pendingViewTransitionEvents.push(callback.bind(null, instance));
			}
		}
		function scheduleUpdateOnFiber(root, fiber, lane) {
			if (root === workInProgressRoot && (2 === workInProgressSuspendedReason || 9 === workInProgressSuspendedReason) || null !== root.cancelPendingCommit) prepareFreshStack(root, 0), markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
			markRootUpdated$1(root, lane);
			if (0 === (executionContext & 2) || root !== workInProgressRoot) root === workInProgressRoot && (0 === (executionContext & 2) && (workInProgressRootInterleavedUpdatedLanes |= lane), 4 === workInProgressRootExitStatus && markRootSuspended(root, workInProgressRootRenderLanes, workInProgressDeferredLane, !1)), ensureRootIsScheduled(root);
		}
		function performWorkOnRoot(root$jscomp$0, lanes, forceSync) {
			if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
			var shouldTimeSlice = !forceSync && 0 === (lanes & 127) && 0 === (lanes & root$jscomp$0.expiredLanes) || checkIfRootIsPrerendering(root$jscomp$0, lanes), exitStatus = shouldTimeSlice ? renderRootConcurrent(root$jscomp$0, lanes) : renderRootSync(root$jscomp$0, lanes, !0), renderWasConcurrent = shouldTimeSlice;
			do {
				if (0 === exitStatus) {
					workInProgressRootIsPrerendering && !shouldTimeSlice && markRootSuspended(root$jscomp$0, lanes, 0, !1);
					break;
				} else {
					forceSync = root$jscomp$0.current.alternate;
					if (renderWasConcurrent && !isRenderConsistentWithExternalStores(forceSync)) {
						exitStatus = renderRootSync(root$jscomp$0, lanes, !1);
						renderWasConcurrent = !1;
						continue;
					}
					if (2 === exitStatus) {
						renderWasConcurrent = lanes;
						if (root$jscomp$0.errorRecoveryDisabledLanes & renderWasConcurrent) var JSCompiler_inline_result = 0;
						else JSCompiler_inline_result = root$jscomp$0.pendingLanes & -536870913, JSCompiler_inline_result = 0 !== JSCompiler_inline_result ? JSCompiler_inline_result : JSCompiler_inline_result & 536870912 ? 536870912 : 0;
						if (0 !== JSCompiler_inline_result) {
							lanes = JSCompiler_inline_result;
							a: {
								var root = root$jscomp$0;
								exitStatus = workInProgressRootConcurrentErrors;
								var wasRootDehydrated = supportsHydration && root.current.memoizedState.isDehydrated;
								wasRootDehydrated && (prepareFreshStack(root, JSCompiler_inline_result).flags |= 256);
								JSCompiler_inline_result = renderRootSync(root, JSCompiler_inline_result, !1);
								if (2 !== JSCompiler_inline_result && 6 !== JSCompiler_inline_result) {
									if (workInProgressRootDidAttachPingListener && !wasRootDehydrated) {
										root.errorRecoveryDisabledLanes |= renderWasConcurrent;
										workInProgressRootInterleavedUpdatedLanes |= renderWasConcurrent;
										exitStatus = 4;
										break a;
									}
									renderWasConcurrent = workInProgressRootRecoverableErrors;
									workInProgressRootRecoverableErrors = exitStatus;
									null !== renderWasConcurrent && (null === workInProgressRootRecoverableErrors ? workInProgressRootRecoverableErrors = renderWasConcurrent : workInProgressRootRecoverableErrors.push.apply(workInProgressRootRecoverableErrors, renderWasConcurrent));
								}
								exitStatus = JSCompiler_inline_result;
							}
							renderWasConcurrent = !1;
							if (2 !== exitStatus) continue;
						}
					}
					if (1 === exitStatus) {
						prepareFreshStack(root$jscomp$0, 0);
						markRootSuspended(root$jscomp$0, lanes, 0, !0);
						break;
					}
					a: {
						shouldTimeSlice = root$jscomp$0;
						renderWasConcurrent = exitStatus;
						switch (renderWasConcurrent) {
							case 0:
							case 1: throw Error(formatProdErrorMessage(345));
							case 4: if ((lanes & 4194048) !== lanes && (lanes & 62914560) !== lanes) break;
							case 6:
								markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
								break a;
							case 2:
								workInProgressRootRecoverableErrors = null;
								break;
							case 3:
							case 5: break;
							default: throw Error(formatProdErrorMessage(329));
						}
						if ((lanes & 62914560) === lanes && (exitStatus = globalMostRecentFallbackTime + 300 - now(), 10 < exitStatus)) {
							markRootSuspended(shouldTimeSlice, lanes, workInProgressDeferredLane, !workInProgressRootDidSkipSuspendedSiblings);
							if (0 !== getNextLanes(shouldTimeSlice, 0, !0)) break a;
							pendingEffectsLanes = lanes;
							shouldTimeSlice.timeoutHandle = scheduleTimeout(completeRootWhenReady.bind(null, shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, "Throttled", -0, 0), exitStatus);
							break a;
						}
						completeRootWhenReady(shouldTimeSlice, forceSync, workInProgressRootRecoverableErrors, workInProgressTransitions, workInProgressRootDidIncludeRecursiveRenderUpdate, lanes, workInProgressDeferredLane, workInProgressRootInterleavedUpdatedLanes, workInProgressSuspendedRetryLanes, workInProgressRootDidSkipSuspendedSiblings, renderWasConcurrent, null, -0, 0);
					}
				}
				break;
			} while (1);
			ensureRootIsScheduled(root$jscomp$0);
		}
		function completeRootWhenReady(root, finishedWork, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, completedRenderStartTime, completedRenderEndTime) {
			root.timeoutHandle = noTimeout;
			var subtreeFlags = finishedWork.subtreeFlags, isViewTransitionEligible = (lanes & 335544064) === lanes;
			suspendedCommitReason = null;
			if (isViewTransitionEligible || subtreeFlags & 8192 || 16785408 === (subtreeFlags & 16785408)) {
				if (suspendedCommitReason = startSuspendingCommit(), appearingViewTransitions = null, accumulateSuspenseyCommitOnFiber(finishedWork, lanes, suspendedCommitReason), isViewTransitionEligible && suspendOnActiveViewTransition(suspendedCommitReason, root.containerInfo), subtreeFlags = (lanes & 62914560) === lanes ? globalMostRecentFallbackTime - now() : (lanes & 4194048) === lanes ? globalMostRecentTransitionTime - now() : 0, subtreeFlags = waitForCommitToBeReady(suspendedCommitReason, subtreeFlags), null !== subtreeFlags) {
					pendingEffectsLanes = lanes;
					root.cancelPendingCommit = subtreeFlags(completeRoot.bind(null, root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason, null, completedRenderStartTime, completedRenderEndTime));
					markRootSuspended(root, lanes, spawnedLane, !didSkipSuspendedSiblings);
					return;
				}
			}
			completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedCommitReason);
		}
		function isRenderConsistentWithExternalStores(finishedWork) {
			for (var node = finishedWork;;) {
				var tag = node.tag;
				if ((0 === tag || 11 === tag || 15 === tag) && node.flags & 16384 && (tag = node.updateQueue, null !== tag && (tag = tag.stores, null !== tag))) for (var i = 0; i < tag.length; i++) {
					var check = tag[i], getSnapshot = check.getSnapshot;
					check = check.value;
					try {
						if (!objectIs(getSnapshot(), check)) return !1;
					} catch (error) {
						return !1;
					}
				}
				tag = node.child;
				if (node.subtreeFlags & 16384 && null !== tag) tag.return = node, node = tag;
				else {
					if (node === finishedWork) break;
					for (; null === node.sibling;) {
						if (null === node.return || node.return === finishedWork) return !0;
						node = node.return;
					}
					node.sibling.return = node.return;
					node = node.sibling;
				}
			}
			return !0;
		}
		function markRootSuspended(root, suspendedLanes, spawnedLane, didAttemptEntireTree) {
			suspendedLanes = getEntangledLanes(root, suspendedLanes);
			suspendedLanes &= ~workInProgressRootPingedLanes;
			suspendedLanes &= ~workInProgressRootInterleavedUpdatedLanes;
			root.suspendedLanes |= suspendedLanes;
			root.pingedLanes &= ~suspendedLanes;
			didAttemptEntireTree && (root.warmLanes |= suspendedLanes);
			didAttemptEntireTree = root.expirationTimes;
			for (var lanes = suspendedLanes; 0 < lanes;) {
				var index$4 = 31 - clz32(lanes), lane = 1 << index$4;
				didAttemptEntireTree[index$4] = -1;
				lanes &= ~lane;
			}
			0 !== spawnedLane && markSpawnedDeferredLane(root, spawnedLane, suspendedLanes);
		}
		function flushSyncWork() {
			return 0 === (executionContext & 6) ? (flushSyncWorkAcrossRoots_impl(0, !1), !1) : !0;
		}
		function resetWorkInProgressStack() {
			if (null !== workInProgress) {
				if (0 === workInProgressSuspendedReason) var interruptedWork = workInProgress.return;
				else interruptedWork = workInProgress, lastContextDependency = currentlyRenderingFiber$1 = null, resetHooksOnUnwind(interruptedWork), thenableState$1 = null, thenableIndexCounter$1 = 0, interruptedWork = workInProgress;
				for (; null !== interruptedWork;) unwindInterruptedWork(interruptedWork.alternate, interruptedWork), interruptedWork = interruptedWork.return;
				workInProgress = null;
			}
		}
		function prepareFreshStack(root, lanes) {
			var timeoutHandle = root.timeoutHandle;
			timeoutHandle !== noTimeout && (root.timeoutHandle = noTimeout, cancelTimeout(timeoutHandle));
			timeoutHandle = root.cancelPendingCommit;
			null !== timeoutHandle && (root.cancelPendingCommit = null, timeoutHandle());
			pendingEffectsLanes = 0;
			resetWorkInProgressStack();
			workInProgressRoot = root;
			workInProgress = timeoutHandle = createWorkInProgress(root.current, null);
			workInProgressRootRenderLanes = lanes;
			workInProgressSuspendedReason = 0;
			workInProgressThrownValue = null;
			workInProgressRootDidSkipSuspendedSiblings = !1;
			workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
			workInProgressRootDidAttachPingListener = !1;
			workInProgressSuspendedRetryLanes = workInProgressDeferredLane = workInProgressRootPingedLanes = workInProgressRootInterleavedUpdatedLanes = workInProgressRootSkippedLanes = workInProgressRootExitStatus = 0;
			workInProgressRootRecoverableErrors = workInProgressRootConcurrentErrors = null;
			workInProgressRootDidIncludeRecursiveRenderUpdate = !1;
			entangledRenderLanes = getEntangledLanes(root, lanes);
			finishQueueingConcurrentUpdates();
			return timeoutHandle;
		}
		function handleThrow(root, thrownValue) {
			currentlyRenderingFiber = null;
			ReactSharedInternals.H = ContextOnlyDispatcher;
			thrownValue === SuspenseException || thrownValue === SuspenseActionException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 3) : thrownValue === SuspenseyCommitException ? (thrownValue = getSuspendedThenable(), workInProgressSuspendedReason = 4) : workInProgressSuspendedReason = thrownValue === SelectiveHydrationException ? 8 : null !== thrownValue && "object" === typeof thrownValue && "function" === typeof thrownValue.then ? 6 : 1;
			workInProgressThrownValue = thrownValue;
			null === workInProgress && (workInProgressRootExitStatus = 1, logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current)));
		}
		function shouldRemainOnPreviousScreen() {
			var handler = suspenseHandlerStackCursor.current;
			return null === handler ? !0 : (workInProgressRootRenderLanes & 4194048) === workInProgressRootRenderLanes ? null === shellBoundary ? !0 : !1 : (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes || 0 !== (workInProgressRootRenderLanes & 536870912) ? handler === shellBoundary : !1;
		}
		function pushDispatcher() {
			var prevDispatcher = ReactSharedInternals.H;
			ReactSharedInternals.H = ContextOnlyDispatcher;
			return null === prevDispatcher ? ContextOnlyDispatcher : prevDispatcher;
		}
		function pushAsyncDispatcher() {
			var prevAsyncDispatcher = ReactSharedInternals.A;
			ReactSharedInternals.A = DefaultAsyncDispatcher;
			return prevAsyncDispatcher;
		}
		function renderDidSuspendDelayIfPossible() {
			workInProgressRootExitStatus = 4;
			workInProgressRootDidSkipSuspendedSiblings || (workInProgressRootRenderLanes & 4194048) !== workInProgressRootRenderLanes && null !== suspenseHandlerStackCursor.current || (workInProgressRootIsPrerendering = !0);
			0 === (workInProgressRootSkippedLanes & 0x7ffffff) && 0 === (workInProgressRootInterleavedUpdatedLanes & 0x7ffffff) || null === workInProgressRoot || markRootSuspended(workInProgressRoot, workInProgressRootRenderLanes, workInProgressDeferredLane, !1);
		}
		function renderRootSync(root, lanes, shouldYieldForPrerendering) {
			var prevExecutionContext = executionContext;
			executionContext |= 2;
			var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
			if (workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes) workInProgressTransitions = null, prepareFreshStack(root, lanes);
			lanes = !1;
			var exitStatus = workInProgressRootExitStatus;
			a: do
				try {
					if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
						var unitOfWork = workInProgress, thrownValue = workInProgressThrownValue;
						switch (workInProgressSuspendedReason) {
							case 8:
								resetWorkInProgressStack();
								exitStatus = 6;
								break a;
							case 3:
							case 2:
							case 9:
							case 6:
								null === suspenseHandlerStackCursor.current && (lanes = !0);
								var reason = workInProgressSuspendedReason;
								workInProgressSuspendedReason = 0;
								workInProgressThrownValue = null;
								throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
								if (shouldYieldForPrerendering && workInProgressRootIsPrerendering) {
									exitStatus = 0;
									break a;
								}
								break;
							default: reason = workInProgressSuspendedReason, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, reason);
						}
					}
					workLoopSync();
					exitStatus = workInProgressRootExitStatus;
					break;
				} catch (thrownValue$169) {
					handleThrow(root, thrownValue$169);
				}
			while (1);
			lanes && root.shellSuspendCounter++;
			lastContextDependency = currentlyRenderingFiber$1 = null;
			executionContext = prevExecutionContext;
			ReactSharedInternals.H = prevDispatcher;
			ReactSharedInternals.A = prevAsyncDispatcher;
			null === workInProgress && (workInProgressRoot = null, workInProgressRootRenderLanes = 0, finishQueueingConcurrentUpdates());
			return exitStatus;
		}
		function workLoopSync() {
			for (; null !== workInProgress;) performUnitOfWork(workInProgress);
		}
		function renderRootConcurrent(root, lanes) {
			var prevExecutionContext = executionContext;
			executionContext |= 2;
			var prevDispatcher = pushDispatcher(), prevAsyncDispatcher = pushAsyncDispatcher();
			workInProgressRoot !== root || workInProgressRootRenderLanes !== lanes ? (workInProgressTransitions = null, workInProgressRootRenderTargetTime = now() + 500, prepareFreshStack(root, lanes)) : workInProgressRootIsPrerendering = checkIfRootIsPrerendering(root, lanes);
			a: do
				try {
					if (0 !== workInProgressSuspendedReason && null !== workInProgress) {
						lanes = workInProgress;
						var thrownValue = workInProgressThrownValue;
						b: switch (workInProgressSuspendedReason) {
							case 1:
								workInProgressSuspendedReason = 0;
								workInProgressThrownValue = null;
								throwAndUnwindWorkLoop(root, lanes, thrownValue, 1);
								break;
							case 2:
							case 9:
								if (isThenableResolved(thrownValue)) {
									workInProgressSuspendedReason = 0;
									workInProgressThrownValue = null;
									replaySuspendedUnitOfWork(lanes);
									break;
								}
								lanes = function() {
									2 !== workInProgressSuspendedReason && 9 !== workInProgressSuspendedReason || workInProgressRoot !== root || (workInProgressSuspendedReason = 7);
									ensureRootIsScheduled(root);
								};
								thrownValue.then(lanes, lanes);
								break a;
							case 3:
								workInProgressSuspendedReason = 7;
								break a;
							case 4:
								workInProgressSuspendedReason = 5;
								break a;
							case 7:
								isThenableResolved(thrownValue) ? (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, replaySuspendedUnitOfWork(lanes)) : (workInProgressSuspendedReason = 0, workInProgressThrownValue = null, throwAndUnwindWorkLoop(root, lanes, thrownValue, 7));
								break;
							case 5:
								var resource = null;
								switch (workInProgress.tag) {
									case 26: resource = workInProgress.memoizedState;
									case 5:
									case 27:
										var hostFiber = workInProgress, type = hostFiber.type, props = hostFiber.pendingProps;
										if (resource ? preloadResource(resource) : preloadInstance(hostFiber.stateNode, type, props)) {
											workInProgressSuspendedReason = 0;
											workInProgressThrownValue = null;
											var sibling = hostFiber.sibling;
											if (null !== sibling) workInProgress = sibling;
											else {
												var returnFiber = hostFiber.return;
												null !== returnFiber ? (workInProgress = returnFiber, completeUnitOfWork(returnFiber)) : workInProgress = null;
											}
											break b;
										}
								}
								workInProgressSuspendedReason = 0;
								workInProgressThrownValue = null;
								throwAndUnwindWorkLoop(root, lanes, thrownValue, 5);
								break;
							case 6:
								workInProgressSuspendedReason = 0;
								workInProgressThrownValue = null;
								throwAndUnwindWorkLoop(root, lanes, thrownValue, 6);
								break;
							case 8:
								resetWorkInProgressStack();
								workInProgressRootExitStatus = 6;
								break a;
							default: throw Error(formatProdErrorMessage(462));
						}
					}
					workLoopConcurrentByScheduler();
					break;
				} catch (thrownValue$171) {
					handleThrow(root, thrownValue$171);
				}
			while (1);
			lastContextDependency = currentlyRenderingFiber$1 = null;
			ReactSharedInternals.H = prevDispatcher;
			ReactSharedInternals.A = prevAsyncDispatcher;
			executionContext = prevExecutionContext;
			if (null !== workInProgress) return 0;
			workInProgressRoot = null;
			workInProgressRootRenderLanes = 0;
			finishQueueingConcurrentUpdates();
			return workInProgressRootExitStatus;
		}
		function workLoopConcurrentByScheduler() {
			for (; null !== workInProgress && !shouldYield();) performUnitOfWork(workInProgress);
		}
		function performUnitOfWork(unitOfWork) {
			var next = beginWork(unitOfWork.alternate, unitOfWork, entangledRenderLanes);
			unitOfWork.memoizedProps = unitOfWork.pendingProps;
			null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
		}
		function replaySuspendedUnitOfWork(unitOfWork) {
			var next = unitOfWork;
			var current = next.alternate;
			switch (next.tag) {
				case 15:
				case 0:
					next = replayFunctionComponent(current, next, next.pendingProps, next.type, void 0, workInProgressRootRenderLanes);
					break;
				case 11:
					next = replayFunctionComponent(current, next, next.pendingProps, next.type.render, next.ref, workInProgressRootRenderLanes);
					break;
				case 5:
					resetHooksOnUnwind(next);
					var fiber = next;
					supportsHydration && fiber === hydrationParentFiber && (isHydrating ? (popToNextHostParent(fiber), 5 === fiber.tag && null != fiber.stateNode && (nextHydratableInstance = fiber.stateNode)) : (popToNextHostParent(fiber), isHydrating = !0));
				default: unwindInterruptedWork(current, next), next = workInProgress = resetWorkInProgress(next, entangledRenderLanes), next = beginWork(current, next, entangledRenderLanes);
			}
			unitOfWork.memoizedProps = unitOfWork.pendingProps;
			null === next ? completeUnitOfWork(unitOfWork) : workInProgress = next;
		}
		function throwAndUnwindWorkLoop(root, unitOfWork, thrownValue, suspendedReason) {
			lastContextDependency = currentlyRenderingFiber$1 = null;
			resetHooksOnUnwind(unitOfWork);
			thenableState$1 = null;
			thenableIndexCounter$1 = 0;
			var returnFiber = unitOfWork.return;
			try {
				if (throwException(root, returnFiber, unitOfWork, thrownValue, workInProgressRootRenderLanes)) {
					workInProgressRootExitStatus = 1;
					logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
					workInProgress = null;
					return;
				}
			} catch (error) {
				if (null !== returnFiber) throw workInProgress = returnFiber, error;
				workInProgressRootExitStatus = 1;
				logUncaughtError(root, createCapturedValueAtFiber(thrownValue, root.current));
				workInProgress = null;
				return;
			}
			if (unitOfWork.flags & 32768) {
				if (isHydrating || 1 === suspendedReason) root = !0;
				else if (workInProgressRootIsPrerendering || 0 !== (workInProgressRootRenderLanes & 536870912)) root = !1;
				else if (workInProgressRootDidSkipSuspendedSiblings = root = !0, 2 === suspendedReason || 9 === suspendedReason || 3 === suspendedReason || 6 === suspendedReason) suspendedReason = suspenseHandlerStackCursor.current, null !== suspendedReason && 13 === suspendedReason.tag && (suspendedReason.flags |= 16384);
				unwindUnitOfWork(unitOfWork, root);
			} else completeUnitOfWork(unitOfWork);
		}
		function completeUnitOfWork(unitOfWork) {
			var completedWork = unitOfWork;
			do {
				if (0 !== (completedWork.flags & 32768)) {
					unwindUnitOfWork(completedWork, workInProgressRootDidSkipSuspendedSiblings);
					return;
				}
				unitOfWork = completedWork.return;
				var next = completeWork(completedWork.alternate, completedWork, entangledRenderLanes);
				if (null !== next) {
					workInProgress = next;
					return;
				}
				completedWork = completedWork.sibling;
				if (null !== completedWork) {
					workInProgress = completedWork;
					return;
				}
				workInProgress = completedWork = unitOfWork;
			} while (null !== completedWork);
			0 === workInProgressRootExitStatus && (workInProgressRootExitStatus = 5);
		}
		function unwindUnitOfWork(unitOfWork, skipSiblings) {
			do {
				var next = unwindWork(unitOfWork.alternate, unitOfWork);
				if (null !== next) {
					next.flags &= 32767;
					workInProgress = next;
					return;
				}
				next = unitOfWork.return;
				null !== next && (next.flags |= 32768, next.subtreeFlags = 0, next.deletions = null);
				if (!skipSiblings && (unitOfWork = unitOfWork.sibling, null !== unitOfWork)) {
					workInProgress = unitOfWork;
					return;
				}
				workInProgress = unitOfWork = next;
			} while (null !== unitOfWork);
			workInProgressRootExitStatus = 6;
			workInProgress = null;
		}
		function completeRoot(root, finishedWork, lanes, recoverableErrors, transitions, didIncludeRenderPhaseUpdate, spawnedLane, updatedLanes, suspendedRetryLanes, didSkipSuspendedSiblings, exitStatus, suspendedState) {
			root.cancelPendingCommit = null;
			do
				flushPendingEffects();
			while (0 !== pendingEffectsStatus);
			if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(327));
			if (null !== finishedWork) {
				if (finishedWork === root.current) throw Error(formatProdErrorMessage(177));
				root === workInProgressRoot && (workInProgress = workInProgressRoot = null, workInProgressRootRenderLanes = 0);
				pendingFinishedWork = finishedWork;
				pendingEffectsRoot = root;
				pendingEffectsLanes = lanes;
				pendingPassiveTransitions = transitions;
				pendingRecoverableErrors = recoverableErrors;
				commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState);
			}
		}
		function commitRoot(root, finishedWork, lanes, spawnedLane, updatedLanes, suspendedRetryLanes, suspendedState) {
			var remainingLanes = finishedWork.lanes | finishedWork.childLanes;
			pendingEffectsRemainingLanes = remainingLanes;
			remainingLanes |= concurrentlyUpdatedLanes;
			markRootFinished(root, lanes, remainingLanes, spawnedLane, updatedLanes, suspendedRetryLanes);
			pendingViewTransitionEvents = null;
			(lanes & 335544064) === lanes ? (pendingTransitionTypes = claimQueuedTransitionTypes(root), spawnedLane = 10262) : (pendingTransitionTypes = null, spawnedLane = 10256);
			0 !== (finishedWork.subtreeFlags & spawnedLane) || 0 !== (finishedWork.flags & spawnedLane) ? (root.callbackNode = null, root.callbackPriority = 0, scheduleCallback(NormalPriority$1, function() {
				flushPassiveEffects();
				return null;
			})) : (root.callbackNode = null, root.callbackPriority = 0);
			shouldStartViewTransition = !1;
			spawnedLane = 0 !== (finishedWork.flags & 13878);
			if (0 !== (finishedWork.subtreeFlags & 13878) || spawnedLane) {
				spawnedLane = ReactSharedInternals.T;
				ReactSharedInternals.T = null;
				updatedLanes = getCurrentUpdatePriority();
				setCurrentUpdatePriority(2);
				suspendedRetryLanes = executionContext;
				executionContext |= 4;
				try {
					commitBeforeMutationEffects(root, finishedWork, lanes);
				} finally {
					executionContext = suspendedRetryLanes, setCurrentUpdatePriority(updatedLanes), ReactSharedInternals.T = spawnedLane;
				}
			}
			pendingEffectsStatus = 1;
			shouldStartViewTransition ? pendingViewTransition = startViewTransition(suspendedState, root.containerInfo, pendingTransitionTypes, flushMutationEffects, flushLayoutEffects, flushAfterMutationEffects, flushSpawnedWork, flushPassiveEffects, reportViewTransitionError, null, null) : (flushMutationEffects(), flushLayoutEffects(), flushSpawnedWork());
		}
		function reportViewTransitionError(error) {
			if (0 !== pendingEffectsStatus) (0, pendingEffectsRoot.onRecoverableError)(error, { componentStack: null });
		}
		function flushAfterMutationEffects() {
			3 === pendingEffectsStatus && (pendingEffectsStatus = 0, commitAfterMutationEffectsOnFiber(pendingFinishedWork, pendingEffectsRoot), pendingEffectsStatus = 4);
		}
		function flushMutationEffects() {
			if (1 === pendingEffectsStatus) {
				pendingEffectsStatus = 0;
				var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, rootMutationHasEffect = 0 !== (finishedWork.flags & 13878);
				if (0 !== (finishedWork.subtreeFlags & 13878) || rootMutationHasEffect) {
					rootMutationHasEffect = ReactSharedInternals.T;
					ReactSharedInternals.T = null;
					var previousPriority = getCurrentUpdatePriority();
					setCurrentUpdatePriority(2);
					var prevExecutionContext = executionContext;
					executionContext |= 4;
					try {
						inUpdateViewTransition = rootViewTransitionAffected = !1, commitMutationEffectsOnFiber(finishedWork, root, lanes), resetAfterCommit(root.containerInfo);
					} finally {
						executionContext = prevExecutionContext, setCurrentUpdatePriority(previousPriority), ReactSharedInternals.T = rootMutationHasEffect;
					}
				}
				root.current = finishedWork;
				pendingEffectsStatus = 2;
			}
		}
		function flushLayoutEffects() {
			if (2 === pendingEffectsStatus) {
				pendingEffectsStatus = 0;
				var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, rootHasLayoutEffect = 0 !== (finishedWork.flags & 8772);
				if (0 !== (finishedWork.subtreeFlags & 8772) || rootHasLayoutEffect) {
					rootHasLayoutEffect = ReactSharedInternals.T;
					ReactSharedInternals.T = null;
					var previousPriority = getCurrentUpdatePriority();
					setCurrentUpdatePriority(2);
					var prevExecutionContext = executionContext;
					executionContext |= 4;
					try {
						commitLayoutEffectOnFiber(root, finishedWork.alternate, finishedWork);
					} finally {
						executionContext = prevExecutionContext, setCurrentUpdatePriority(previousPriority), ReactSharedInternals.T = rootHasLayoutEffect;
					}
				}
				pendingEffectsStatus = 3;
			}
		}
		function flushSpawnedWork() {
			if (4 === pendingEffectsStatus || 3 === pendingEffectsStatus) {
				pendingEffectsStatus = 0;
				var committedViewTransition = pendingViewTransition;
				pendingViewTransition = null;
				requestPaint();
				var root = pendingEffectsRoot, finishedWork = pendingFinishedWork, lanes = pendingEffectsLanes, recoverableErrors = pendingRecoverableErrors, passiveSubtreeMask = (lanes & 335544064) === lanes ? 10262 : 10256;
				0 !== (finishedWork.subtreeFlags & passiveSubtreeMask) || 0 !== (finishedWork.flags & passiveSubtreeMask) ? pendingEffectsStatus = 5 : (pendingEffectsStatus = 0, pendingFinishedWork = pendingEffectsRoot = null, releaseRootPooledCache(root, root.pendingLanes));
				passiveSubtreeMask = root.pendingLanes;
				0 === passiveSubtreeMask && (legacyErrorBoundariesThatAlreadyFailed = null);
				lanesToEventPriority(lanes);
				finishedWork = finishedWork.stateNode;
				if (injectedHook && "function" === typeof injectedHook.onCommitFiberRoot) try {
					injectedHook.onCommitFiberRoot(rendererID, finishedWork, void 0, 128 === (finishedWork.current.flags & 128));
				} catch (err) {}
				if (null !== recoverableErrors) {
					finishedWork = ReactSharedInternals.T;
					passiveSubtreeMask = getCurrentUpdatePriority();
					setCurrentUpdatePriority(2);
					ReactSharedInternals.T = null;
					try {
						for (var onRecoverableError = root.onRecoverableError, i = 0; i < recoverableErrors.length; i++) {
							var recoverableError = recoverableErrors[i];
							onRecoverableError(recoverableError.value, { componentStack: recoverableError.stack });
						}
					} finally {
						ReactSharedInternals.T = finishedWork, setCurrentUpdatePriority(passiveSubtreeMask);
					}
				}
				recoverableErrors = pendingViewTransitionEvents;
				onRecoverableError = pendingTransitionTypes;
				pendingTransitionTypes = null;
				if (null !== recoverableErrors && (pendingViewTransitionEvents = null, null === onRecoverableError && (onRecoverableError = []), null !== committedViewTransition)) for (recoverableError = 0; recoverableError < recoverableErrors.length; recoverableError++) finishedWork = (0, recoverableErrors[recoverableError])(onRecoverableError), void 0 !== finishedWork && addViewTransitionFinishedListener(committedViewTransition, finishedWork);
				0 !== (pendingEffectsLanes & 3) && flushPendingEffects();
				ensureRootIsScheduled(root);
				passiveSubtreeMask = root.pendingLanes;
				0 !== (lanes & 261930) && 0 !== (passiveSubtreeMask & 42) ? root === rootWithNestedUpdates ? nestedUpdateCount++ : (nestedUpdateCount = 0, rootWithNestedUpdates = root) : (nestedUpdateCount = 0, rootWithNestedUpdates = null);
				supportsHydration && flushHydrationEvents();
				flushSyncWorkAcrossRoots_impl(0, !1);
			}
		}
		function releaseRootPooledCache(root, remainingLanes) {
			0 === (root.pooledCacheLanes &= remainingLanes) && (remainingLanes = root.pooledCache, null != remainingLanes && (root.pooledCache = null, releaseCache(remainingLanes)));
		}
		function flushPendingEffects() {
			null !== pendingViewTransition && (stopViewTransition(pendingViewTransition), pendingViewTransition = null);
			flushMutationEffects();
			flushLayoutEffects();
			flushSpawnedWork();
			return flushPassiveEffects();
		}
		function flushPassiveEffects() {
			if (5 !== pendingEffectsStatus) return !1;
			var root = pendingEffectsRoot, remainingLanes = pendingEffectsRemainingLanes;
			pendingEffectsRemainingLanes = 0;
			var renderPriority = lanesToEventPriority(pendingEffectsLanes), priority = 32 > renderPriority ? 32 : renderPriority;
			renderPriority = ReactSharedInternals.T;
			var previousPriority = getCurrentUpdatePriority();
			try {
				setCurrentUpdatePriority(priority);
				ReactSharedInternals.T = null;
				priority = pendingPassiveTransitions;
				pendingPassiveTransitions = null;
				var root$jscomp$0 = pendingEffectsRoot, lanes = pendingEffectsLanes;
				pendingEffectsStatus = 0;
				pendingFinishedWork = pendingEffectsRoot = null;
				pendingEffectsLanes = 0;
				if (0 !== (executionContext & 6)) throw Error(formatProdErrorMessage(331));
				var prevExecutionContext = executionContext;
				executionContext |= 4;
				commitPassiveUnmountOnFiber(root$jscomp$0.current);
				commitPassiveMountOnFiber(root$jscomp$0, root$jscomp$0.current, lanes, priority);
				executionContext = prevExecutionContext;
				flushSyncWorkAcrossRoots_impl(0, !1);
				if (injectedHook && "function" === typeof injectedHook.onPostCommitFiberRoot) try {
					injectedHook.onPostCommitFiberRoot(rendererID, root$jscomp$0);
				} catch (err) {}
				return !0;
			} finally {
				setCurrentUpdatePriority(previousPriority), ReactSharedInternals.T = renderPriority, releaseRootPooledCache(root, remainingLanes);
			}
		}
		function captureCommitPhaseErrorOnRoot(rootFiber, sourceFiber, error) {
			sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
			sourceFiber = createRootErrorUpdate(rootFiber.stateNode, sourceFiber, 2);
			rootFiber = enqueueUpdate(rootFiber, sourceFiber, 2);
			null !== rootFiber && (markRootUpdated$1(rootFiber, 2), ensureRootIsScheduled(rootFiber));
		}
		function captureCommitPhaseError(sourceFiber, nearestMountedAncestor, error) {
			if (3 === sourceFiber.tag) captureCommitPhaseErrorOnRoot(sourceFiber, sourceFiber, error);
			else for (; null !== nearestMountedAncestor;) {
				if (3 === nearestMountedAncestor.tag) {
					captureCommitPhaseErrorOnRoot(nearestMountedAncestor, sourceFiber, error);
					break;
				} else if (1 === nearestMountedAncestor.tag) {
					var instance = nearestMountedAncestor.stateNode;
					if ("function" === typeof nearestMountedAncestor.type.getDerivedStateFromError || "function" === typeof instance.componentDidCatch && (null === legacyErrorBoundariesThatAlreadyFailed || !legacyErrorBoundariesThatAlreadyFailed.has(instance))) {
						sourceFiber = createCapturedValueAtFiber(error, sourceFiber);
						error = createClassErrorUpdate(2);
						instance = enqueueUpdate(nearestMountedAncestor, error, 2);
						null !== instance && (initializeClassErrorUpdate(error, instance, nearestMountedAncestor, sourceFiber), markRootUpdated$1(instance, 2), ensureRootIsScheduled(instance));
						break;
					}
				}
				nearestMountedAncestor = nearestMountedAncestor.return;
			}
		}
		function attachPingListener(root, wakeable, lanes) {
			var pingCache = root.pingCache;
			if (null === pingCache) {
				pingCache = root.pingCache = new PossiblyWeakMap();
				var threadIDs = /* @__PURE__ */ new Set();
				pingCache.set(wakeable, threadIDs);
			} else threadIDs = pingCache.get(wakeable), void 0 === threadIDs && (threadIDs = /* @__PURE__ */ new Set(), pingCache.set(wakeable, threadIDs));
			threadIDs.has(lanes) || (workInProgressRootDidAttachPingListener = !0, threadIDs.add(lanes), root = pingSuspendedRoot.bind(null, root, wakeable, lanes), wakeable.then(root, root));
		}
		function pingSuspendedRoot(root, wakeable, pingedLanes) {
			var pingCache = root.pingCache;
			null !== pingCache && pingCache.delete(wakeable);
			root.pingedLanes |= root.suspendedLanes & pingedLanes;
			root.warmLanes &= ~pingedLanes;
			workInProgressRoot === root && (workInProgressRootRenderLanes & pingedLanes) === pingedLanes && (4 === workInProgressRootExitStatus || 3 === workInProgressRootExitStatus && (workInProgressRootRenderLanes & 62914560) === workInProgressRootRenderLanes && 300 > now() - globalMostRecentFallbackTime ? 0 === (executionContext & 2) ? prepareFreshStack(root, 0) : workInProgressRootPingedLanes |= pingedLanes : workInProgressRootPingedLanes |= pingedLanes, workInProgressSuspendedRetryLanes === workInProgressRootRenderLanes && (workInProgressSuspendedRetryLanes = 0));
			ensureRootIsScheduled(root);
		}
		function retryTimedOutBoundary(boundaryFiber, retryLane) {
			0 === retryLane && (retryLane = claimNextRetryLane());
			boundaryFiber = enqueueConcurrentRenderForLane(boundaryFiber, retryLane);
			null !== boundaryFiber && (markRootUpdated$1(boundaryFiber, retryLane), ensureRootIsScheduled(boundaryFiber));
		}
		function retryDehydratedSuspenseBoundary(boundaryFiber) {
			var suspenseState = boundaryFiber.memoizedState, retryLane = 0;
			null !== suspenseState && (retryLane = suspenseState.retryLane);
			retryTimedOutBoundary(boundaryFiber, retryLane);
		}
		function resolveRetryWakeable(boundaryFiber, wakeable) {
			var retryLane = 0;
			switch (boundaryFiber.tag) {
				case 31:
				case 13:
					var retryCache = boundaryFiber.stateNode;
					var suspenseState = boundaryFiber.memoizedState;
					null !== suspenseState && (retryLane = suspenseState.retryLane);
					break;
				case 19:
					retryCache = boundaryFiber.stateNode;
					break;
				case 22:
					retryCache = boundaryFiber.stateNode._retryCache;
					break;
				default: throw Error(formatProdErrorMessage(314));
			}
			null !== retryCache && retryCache.delete(wakeable);
			retryTimedOutBoundary(boundaryFiber, retryLane);
		}
		function scheduleCallback(priorityLevel, callback) {
			return scheduleCallback$3(priorityLevel, callback);
		}
		function FiberNode(tag, pendingProps, key, mode) {
			this.tag = tag;
			this.key = key;
			this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null;
			this.index = 0;
			this.refCleanup = this.ref = null;
			this.pendingProps = pendingProps;
			this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null;
			this.mode = mode;
			this.subtreeFlags = this.flags = 0;
			this.deletions = null;
			this.childLanes = this.lanes = 0;
			this.alternate = null;
		}
		function shouldConstruct(Component) {
			Component = Component.prototype;
			return !(!Component || !Component.isReactComponent);
		}
		function createWorkInProgress(current, pendingProps) {
			var workInProgress = current.alternate;
			null === workInProgress ? (workInProgress = createFiber(current.tag, pendingProps, current.key, current.mode), workInProgress.elementType = current.elementType, workInProgress.type = current.type, workInProgress.stateNode = current.stateNode, workInProgress.alternate = current, current.alternate = workInProgress) : (workInProgress.pendingProps = pendingProps, workInProgress.type = current.type, workInProgress.flags = 0, workInProgress.subtreeFlags = 0, workInProgress.deletions = null);
			workInProgress.flags = current.flags & 0x47f00000;
			workInProgress.childLanes = current.childLanes;
			workInProgress.lanes = current.lanes;
			workInProgress.child = current.child;
			workInProgress.memoizedProps = current.memoizedProps;
			workInProgress.memoizedState = current.memoizedState;
			workInProgress.updateQueue = current.updateQueue;
			pendingProps = current.dependencies;
			workInProgress.dependencies = null === pendingProps ? null : {
				lanes: pendingProps.lanes,
				firstContext: pendingProps.firstContext
			};
			workInProgress.sibling = current.sibling;
			workInProgress.index = current.index;
			workInProgress.ref = current.ref;
			workInProgress.refCleanup = current.refCleanup;
			return workInProgress;
		}
		function resetWorkInProgress(workInProgress, renderLanes) {
			workInProgress.flags &= 0x47f00002;
			var current = workInProgress.alternate;
			null === current ? (workInProgress.childLanes = 0, workInProgress.lanes = renderLanes, workInProgress.child = null, workInProgress.subtreeFlags = 0, workInProgress.memoizedProps = null, workInProgress.memoizedState = null, workInProgress.updateQueue = null, workInProgress.dependencies = null, workInProgress.stateNode = null) : (workInProgress.childLanes = current.childLanes, workInProgress.lanes = current.lanes, workInProgress.child = current.child, workInProgress.subtreeFlags = 0, workInProgress.deletions = null, workInProgress.memoizedProps = current.memoizedProps, workInProgress.memoizedState = current.memoizedState, workInProgress.updateQueue = current.updateQueue, workInProgress.type = current.type, renderLanes = current.dependencies, workInProgress.dependencies = null === renderLanes ? null : {
				lanes: renderLanes.lanes,
				firstContext: renderLanes.firstContext
			});
			return workInProgress;
		}
		function createFiberFromTypeAndProps(type, key, pendingProps, owner, mode, lanes) {
			var fiberTag = 0;
			owner = type;
			if ("function" === typeof owner) shouldConstruct(owner) && (fiberTag = 1);
			else if ("string" === typeof owner) fiberTag = supportsResources && supportsSingletons ? isHostHoistableType(type, pendingProps, contextStackCursor.current) ? 26 : isHostSingletonType(type) ? 27 : 5 : supportsResources ? isHostHoistableType(type, pendingProps, contextStackCursor.current) ? 26 : 5 : supportsSingletons ? isHostSingletonType(type) ? 27 : 5 : 5;
			else a: switch (owner) {
				case REACT_ACTIVITY_TYPE: return type = createFiber(31, pendingProps, key, mode), type.elementType = REACT_ACTIVITY_TYPE, type.lanes = lanes, type;
				case REACT_FRAGMENT_TYPE: return createFiberFromFragment(pendingProps.children, mode, lanes, key);
				case REACT_STRICT_MODE_TYPE:
					fiberTag = 8;
					mode |= 24;
					break;
				case REACT_PROFILER_TYPE: return type = createFiber(12, pendingProps, key, mode | 2), type.elementType = REACT_PROFILER_TYPE, type.lanes = lanes, type;
				case REACT_SUSPENSE_TYPE: return type = createFiber(13, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_TYPE, type.lanes = lanes, type;
				case REACT_SUSPENSE_LIST_TYPE: return type = createFiber(19, pendingProps, key, mode), type.elementType = REACT_SUSPENSE_LIST_TYPE, type.lanes = lanes, type;
				case REACT_LEGACY_HIDDEN_TYPE:
				case REACT_VIEW_TRANSITION_TYPE: return type = mode | 32, type = createFiber(30, pendingProps, key, type), type.elementType = REACT_VIEW_TRANSITION_TYPE, type.lanes = lanes, type.stateNode = {
					autoName: null,
					paired: null,
					clones: null,
					ref: null
				}, type;
				default:
					if ("object" === typeof owner && null !== owner) switch (owner.$$typeof) {
						case REACT_CONTEXT_TYPE:
							fiberTag = 10;
							break a;
						case REACT_CONSUMER_TYPE:
							fiberTag = 9;
							break a;
						case REACT_FORWARD_REF_TYPE:
							fiberTag = 11;
							break a;
						case REACT_MEMO_TYPE:
							fiberTag = 14;
							break a;
						case REACT_LAZY_TYPE:
							fiberTag = 16;
							owner = null;
							break a;
					}
					fiberTag = 29;
					pendingProps = Error(formatProdErrorMessage(130, null === type ? "null" : typeof type, ""));
					owner = null;
			}
			key = createFiber(fiberTag, pendingProps, key, mode);
			key.elementType = type;
			key.type = owner;
			key.lanes = lanes;
			return key;
		}
		function createFiberFromFragment(elements, mode, lanes, key) {
			elements = createFiber(7, elements, key, mode);
			elements.lanes = lanes;
			return elements;
		}
		function createFiberFromText(content, mode, lanes) {
			content = createFiber(6, content, null, mode);
			content.lanes = lanes;
			return content;
		}
		function createFiberFromDehydratedFragment(dehydratedNode) {
			var fiber = createFiber(18, null, null, 0);
			fiber.stateNode = dehydratedNode;
			return fiber;
		}
		function createFiberFromPortal(portal, mode, lanes) {
			mode = createFiber(4, null !== portal.children ? portal.children : [], portal.key, mode);
			mode.lanes = lanes;
			mode.stateNode = {
				containerInfo: portal.containerInfo,
				pendingChildren: null,
				implementation: portal.implementation
			};
			return mode;
		}
		function FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState) {
			this.tag = 1;
			this.containerInfo = containerInfo;
			this.pingCache = this.current = this.pendingChildren = null;
			this.timeoutHandle = noTimeout;
			this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null;
			this.callbackPriority = 0;
			this.expirationTimes = createLaneMap(-1);
			this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0;
			this.entanglements = createLaneMap(0);
			this.hiddenUpdates = createLaneMap(null);
			this.identifierPrefix = identifierPrefix;
			this.onUncaughtError = onUncaughtError;
			this.onCaughtError = onCaughtError;
			this.onRecoverableError = onRecoverableError;
			this.pooledCache = null;
			this.pooledCacheLanes = 0;
			this.formState = formState;
			this.transitionTypes = null;
			this.incompleteTransitions = /* @__PURE__ */ new Map();
		}
		function createFiberRoot(containerInfo, tag, hydrate, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, formState, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator) {
			containerInfo = new FiberRootNode(containerInfo, tag, hydrate, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, formState);
			tag = 1;
			!0 === isStrictMode && (tag |= 24);
			isStrictMode = createFiber(3, null, null, tag);
			containerInfo.current = isStrictMode;
			isStrictMode.stateNode = containerInfo;
			tag = createCache();
			tag.refCount++;
			containerInfo.pooledCache = tag;
			tag.refCount++;
			isStrictMode.memoizedState = {
				element: initialChildren,
				isDehydrated: hydrate,
				cache: tag
			};
			initializeUpdateQueue(isStrictMode);
			return containerInfo;
		}
		function getContextForSubtree(parentComponent) {
			if (!parentComponent) return emptyContextObject;
			parentComponent = emptyContextObject;
			return parentComponent;
		}
		function findHostInstance(component) {
			var fiber = component._reactInternals;
			if (void 0 === fiber) {
				if ("function" === typeof component.render) throw Error(formatProdErrorMessage(188));
				component = Object.keys(component).join(",");
				throw Error(formatProdErrorMessage(268, component));
			}
			component = findCurrentFiberUsingSlowPath(fiber);
			component = null !== component ? findCurrentHostFiberImpl(component) : null;
			return null === component ? null : getPublicInstance(component.stateNode);
		}
		function updateContainerImpl(rootFiber, lane, element, container, parentComponent, callback) {
			parentComponent = getContextForSubtree(parentComponent);
			null === container.context ? container.context = parentComponent : container.pendingContext = parentComponent;
			container = createUpdate(lane);
			container.payload = { element };
			callback = void 0 === callback ? null : callback;
			null !== callback && (container.callback = callback);
			element = enqueueUpdate(rootFiber, container, lane);
			null !== element && (scheduleUpdateOnFiber(element, rootFiber, lane), entangleTransitions(element, rootFiber, lane));
		}
		function markRetryLaneImpl(fiber, retryLane) {
			fiber = fiber.memoizedState;
			if (null !== fiber && null !== fiber.dehydrated) {
				var a = fiber.retryLane;
				fiber.retryLane = 0 !== a && a < retryLane ? a : retryLane;
			}
		}
		function markRetryLaneIfNotHydrated(fiber, retryLane) {
			markRetryLaneImpl(fiber, retryLane);
			(fiber = fiber.alternate) && markRetryLaneImpl(fiber, retryLane);
		}
		var exports = {};
		var React = require_react(), Scheduler = require_scheduler(), assign = Object.assign, REACT_LEGACY_ELEMENT_TYPE = Symbol.for("react.element"), REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element"), REACT_PORTAL_TYPE = Symbol.for("react.portal"), REACT_FRAGMENT_TYPE = Symbol.for("react.fragment"), REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode"), REACT_PROFILER_TYPE = Symbol.for("react.profiler"), REACT_CONSUMER_TYPE = Symbol.for("react.consumer"), REACT_CONTEXT_TYPE = Symbol.for("react.context"), REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref"), REACT_SUSPENSE_TYPE = Symbol.for("react.suspense"), REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list"), REACT_MEMO_TYPE = Symbol.for("react.memo"), REACT_LAZY_TYPE = Symbol.for("react.lazy");
		var REACT_ACTIVITY_TYPE = Symbol.for("react.activity"), REACT_LEGACY_HIDDEN_TYPE = Symbol.for("react.legacy_hidden");
		var REACT_MEMO_CACHE_SENTINEL = Symbol.for("react.memo_cache_sentinel"), REACT_VIEW_TRANSITION_TYPE = Symbol.for("react.view_transition"), REACT_RECOVERABLE_TYPE = Symbol.for("react.recoverable"), MAYBE_ITERATOR_SYMBOL = Symbol.iterator, REACT_OPTIMISTIC_KEY = Symbol.for("react.optimistic_key"), REACT_CLIENT_REFERENCE = Symbol.for("react.client.reference"), isArrayImpl = Array.isArray, ReactSharedInternals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, rendererVersion = $$$config.rendererVersion, rendererPackageName = $$$config.rendererPackageName, extraDevToolsConfig = $$$config.extraDevToolsConfig, getPublicInstance = $$$config.getPublicInstance, getRootHostContext = $$$config.getRootHostContext, getChildHostContext = $$$config.getChildHostContext, prepareForCommit = $$$config.prepareForCommit, resetAfterCommit = $$$config.resetAfterCommit, createInstance = $$$config.createInstance;
		$$$config.cloneMutableInstance;
		var appendInitialChild = $$$config.appendInitialChild, finalizeInitialChildren = $$$config.finalizeInitialChildren, shouldSetTextContent = $$$config.shouldSetTextContent, createTextInstance = $$$config.createTextInstance;
		$$$config.cloneMutableTextInstance;
		var scheduleTimeout = $$$config.scheduleTimeout, cancelTimeout = $$$config.cancelTimeout, noTimeout = $$$config.noTimeout, isPrimaryRenderer = $$$config.isPrimaryRenderer;
		$$$config.warnsIfNotActing;
		var supportsMutation = $$$config.supportsMutation, supportsPersistence = $$$config.supportsPersistence, supportsHydration = $$$config.supportsHydration, getInstanceFromNode = $$$config.getInstanceFromNode;
		$$$config.beforeActiveInstanceBlur;
		var preparePortalMount = $$$config.preparePortalMount;
		$$$config.prepareScopeUpdate;
		$$$config.getInstanceFromScope;
		var setCurrentUpdatePriority = $$$config.setCurrentUpdatePriority, getCurrentUpdatePriority = $$$config.getCurrentUpdatePriority, resolveUpdatePriority = $$$config.resolveUpdatePriority;
		$$$config.trackSchedulerEvent;
		$$$config.resolveEventType;
		$$$config.resolveEventTimeStamp;
		var shouldAttemptEagerTransition = $$$config.shouldAttemptEagerTransition, detachDeletedInstance = $$$config.detachDeletedInstance;
		$$$config.requestPostPaintCallback;
		var maySuspendCommit = $$$config.maySuspendCommit, maySuspendCommitOnUpdate = $$$config.maySuspendCommitOnUpdate, maySuspendCommitInSyncRender = $$$config.maySuspendCommitInSyncRender, preloadInstance = $$$config.preloadInstance, startSuspendingCommit = $$$config.startSuspendingCommit, suspendInstance = $$$config.suspendInstance, suspendOnActiveViewTransition = $$$config.suspendOnActiveViewTransition, waitForCommitToBeReady = $$$config.waitForCommitToBeReady;
		$$$config.getSuspendedCommitReason;
		var NotPendingTransition = $$$config.NotPendingTransition, HostTransitionContext = $$$config.HostTransitionContext, resetFormInstance = $$$config.resetFormInstance;
		$$$config.bindToConsole;
		var supportsMicrotasks = $$$config.supportsMicrotasks, scheduleMicrotask = $$$config.scheduleMicrotask, supportsTestSelectors = $$$config.supportsTestSelectors, findFiberRoot = $$$config.findFiberRoot, getBoundingRect = $$$config.getBoundingRect, getTextContent = $$$config.getTextContent, isHiddenSubtree = $$$config.isHiddenSubtree, matchAccessibilityRole = $$$config.matchAccessibilityRole, setFocusIfFocusable = $$$config.setFocusIfFocusable, setupIntersectionObserver = $$$config.setupIntersectionObserver, appendChild = $$$config.appendChild, appendChildToContainer = $$$config.appendChildToContainer, commitTextUpdate = $$$config.commitTextUpdate, commitMount = $$$config.commitMount, commitUpdate = $$$config.commitUpdate, insertBefore = $$$config.insertBefore, insertInContainerBefore = $$$config.insertInContainerBefore, removeChild = $$$config.removeChild, removeChildFromContainer = $$$config.removeChildFromContainer, resetTextContent = $$$config.resetTextContent, hideInstance = $$$config.hideInstance, hideTextInstance = $$$config.hideTextInstance, unhideInstance = $$$config.unhideInstance, unhideTextInstance = $$$config.unhideTextInstance, applyViewTransitionName = $$$config.applyViewTransitionName, restoreViewTransitionName = $$$config.restoreViewTransitionName, cancelViewTransitionName = $$$config.cancelViewTransitionName, cancelRootViewTransitionName = $$$config.cancelRootViewTransitionName, restoreRootViewTransitionName = $$$config.restoreRootViewTransitionName;
		$$$config.cloneRootViewTransitionContainer;
		$$$config.removeRootViewTransitionClone;
		var measureInstance = $$$config.measureInstance, measureClonedInstance = $$$config.measureClonedInstance, wasInstanceInViewport = $$$config.wasInstanceInViewport, hasInstanceChanged = $$$config.hasInstanceChanged, hasInstanceAffectedParent = $$$config.hasInstanceAffectedParent, startViewTransition = $$$config.startViewTransition;
		$$$config.startGestureTransition;
		var stopViewTransition = $$$config.stopViewTransition, addViewTransitionFinishedListener = $$$config.addViewTransitionFinishedListener;
		$$$config.getCurrentGestureOffset;
		var createViewTransitionInstance = $$$config.createViewTransitionInstance, clearContainer = $$$config.clearContainer, createFragmentInstance = $$$config.createFragmentInstance, updateFragmentInstanceFiber = $$$config.updateFragmentInstanceFiber, commitNewChildToFragmentInstance = $$$config.commitNewChildToFragmentInstance, deleteChildFromFragmentInstance = $$$config.deleteChildFromFragmentInstance, cloneInstance = $$$config.cloneInstance, createContainerChildSet = $$$config.createContainerChildSet, appendChildToContainerChildSet = $$$config.appendChildToContainerChildSet, finalizeContainerChildren = $$$config.finalizeContainerChildren, replaceContainerChildren = $$$config.replaceContainerChildren, cloneHiddenInstance = $$$config.cloneHiddenInstance, cloneHiddenTextInstance = $$$config.cloneHiddenTextInstance, isSuspenseInstancePending = $$$config.isSuspenseInstancePending, isSuspenseInstanceFallback = $$$config.isSuspenseInstanceFallback, getSuspenseInstanceFallbackErrorDetails = $$$config.getSuspenseInstanceFallbackErrorDetails, registerSuspenseInstanceRetry = $$$config.registerSuspenseInstanceRetry, canHydrateFormStateMarker = $$$config.canHydrateFormStateMarker, isFormStateMarkerMatching = $$$config.isFormStateMarkerMatching, getNextHydratableSibling = $$$config.getNextHydratableSibling, getNextHydratableSiblingAfterSingleton = $$$config.getNextHydratableSiblingAfterSingleton, getFirstHydratableChild = $$$config.getFirstHydratableChild, getFirstHydratableChildWithinContainer = $$$config.getFirstHydratableChildWithinContainer, getFirstHydratableChildWithinActivityInstance = $$$config.getFirstHydratableChildWithinActivityInstance, getFirstHydratableChildWithinSuspenseInstance = $$$config.getFirstHydratableChildWithinSuspenseInstance, getFirstHydratableChildWithinSingleton = $$$config.getFirstHydratableChildWithinSingleton, canHydrateInstance = $$$config.canHydrateInstance, canHydrateTextInstance = $$$config.canHydrateTextInstance, canHydrateActivityInstance = $$$config.canHydrateActivityInstance, canHydrateSuspenseInstance = $$$config.canHydrateSuspenseInstance, hydrateInstance = $$$config.hydrateInstance, hydrateTextInstance = $$$config.hydrateTextInstance, hydrateActivityInstance = $$$config.hydrateActivityInstance, hydrateSuspenseInstance = $$$config.hydrateSuspenseInstance, getNextHydratableInstanceAfterActivityInstance = $$$config.getNextHydratableInstanceAfterActivityInstance, getNextHydratableInstanceAfterSuspenseInstance = $$$config.getNextHydratableInstanceAfterSuspenseInstance, commitHydratedInstance = $$$config.commitHydratedInstance, commitHydratedContainer = $$$config.commitHydratedContainer, commitHydratedActivityInstance = $$$config.commitHydratedActivityInstance, commitHydratedSuspenseInstance = $$$config.commitHydratedSuspenseInstance, finalizeHydratedChildren = $$$config.finalizeHydratedChildren, flushHydrationEvents = $$$config.flushHydrationEvents;
		$$$config.clearActivityBoundary;
		var clearSuspenseBoundary = $$$config.clearSuspenseBoundary;
		$$$config.clearActivityBoundaryFromContainer;
		var clearSuspenseBoundaryFromContainer = $$$config.clearSuspenseBoundaryFromContainer, hideDehydratedBoundary = $$$config.hideDehydratedBoundary, unhideDehydratedBoundary = $$$config.unhideDehydratedBoundary, shouldDeleteUnhydratedTailInstances = $$$config.shouldDeleteUnhydratedTailInstances;
		$$$config.diffHydratedPropsForDevWarnings;
		$$$config.diffHydratedTextForDevWarnings;
		$$$config.describeHydratableInstanceForDevWarnings;
		var validateHydratableInstance = $$$config.validateHydratableInstance, validateHydratableTextInstance = $$$config.validateHydratableTextInstance, supportsResources = $$$config.supportsResources, isHostHoistableType = $$$config.isHostHoistableType, getHoistableRoot = $$$config.getHoistableRoot, getResource = $$$config.getResource, acquireResource = $$$config.acquireResource, releaseResource = $$$config.releaseResource, hydrateHoistable = $$$config.hydrateHoistable, mountHoistable = $$$config.mountHoistable, unmountHoistable = $$$config.unmountHoistable, createHoistableInstance = $$$config.createHoistableInstance, prepareToCommitHoistables = $$$config.prepareToCommitHoistables, mayResourceSuspendCommit = $$$config.mayResourceSuspendCommit, preloadResource = $$$config.preloadResource, suspendResource = $$$config.suspendResource, supportsSingletons = $$$config.supportsSingletons, resolveSingletonInstance = $$$config.resolveSingletonInstance, acquireSingletonInstance = $$$config.acquireSingletonInstance, releaseSingletonInstance = $$$config.releaseSingletonInstance, isHostSingletonType = $$$config.isHostSingletonType, isSingletonScope = $$$config.isSingletonScope, valueStack = [], index$jscomp$0 = -1, emptyContextObject = {}, clz32 = Math.clz32 ? Math.clz32 : clz32Fallback, log$1 = Math.log, LN2 = Math.LN2, nextTransitionUpdateLane = 256, nextTransitionDeferredLane = 262144, nextRetryLane = 4194304, scheduleCallback$3 = Scheduler.unstable_scheduleCallback, cancelCallback$1 = Scheduler.unstable_cancelCallback, shouldYield = Scheduler.unstable_shouldYield, requestPaint = Scheduler.unstable_requestPaint, now = Scheduler.unstable_now, ImmediatePriority = Scheduler.unstable_ImmediatePriority, UserBlockingPriority = Scheduler.unstable_UserBlockingPriority, NormalPriority$1 = Scheduler.unstable_NormalPriority, IdlePriority = Scheduler.unstable_IdlePriority, log = Scheduler.log, unstable_setDisableYieldValue = Scheduler.unstable_setDisableYieldValue, rendererID = null, injectedHook = null, globalClientIdCounter$1 = 0, objectIs = "function" === typeof Object.is ? Object.is : is, reportGlobalError = "function" === typeof reportError ? reportError : function(error) {
			if ("object" === typeof window && "function" === typeof window.ErrorEvent) {
				var event = new window.ErrorEvent("error", {
					bubbles: !0,
					cancelable: !0,
					message: "object" === typeof error && null !== error && "string" === typeof error.message ? String(error.message) : String(error),
					error
				});
				if (!window.dispatchEvent(event)) return;
			} else if ("object" === typeof process && "function" === typeof process.emit) {
				process.emit("uncaughtException", error);
				return;
			}
			console.error(error);
		}, hasOwnProperty = Object.prototype.hasOwnProperty, prefix, suffix, reentry = !1, CapturedStacks = /* @__PURE__ */ new WeakMap(), forkStack = [], forkStackIndex = 0, treeForkProvider = null, treeForkCount = 0, idStack = [], idStackIndex = 0, treeContextProvider = null, treeContextId = 1, treeContextOverflow = "", contextStackCursor = createCursor(null), contextFiberStackCursor = createCursor(null), rootInstanceStackCursor = createCursor(null), hostTransitionProviderCursor = createCursor(null), hydrationParentFiber = null, nextHydratableInstance = null, isHydrating = !1, hydrationErrors = null, rootOrSingletonContext = !1, HydrationMismatchException = Error(formatProdErrorMessage(519)), valueCursor = createCursor(null), currentlyRenderingFiber$1 = null, lastContextDependency = null, AbortControllerLocal = "undefined" !== typeof AbortController ? AbortController : function() {
			var listeners = [], signal = this.signal = {
				aborted: !1,
				addEventListener: function(type, listener) {
					listeners.push(listener);
				}
			};
			this.abort = function() {
				signal.aborted = !0;
				listeners.forEach(function(listener) {
					return listener();
				});
			};
		}, scheduleCallback$2 = Scheduler.unstable_scheduleCallback, NormalPriority = Scheduler.unstable_NormalPriority, CacheContext = {
			$$typeof: REACT_CONTEXT_TYPE,
			Consumer: null,
			Provider: null,
			_currentValue: null,
			_currentValue2: null,
			_threadCount: 0
		}, entangledTransitionTypes = null, firstScheduledRoot = null, lastScheduledRoot = null, didScheduleMicrotask = !1, mightHavePendingSyncWork = !1, isFlushingWork = !1, currentEventTransitionLane = 0, currentEntangledListeners = null, currentEntangledPendingCount = 0, currentEntangledLane = 0, currentEntangledActionThenable = null, prevOnStartTransitionFinish = ReactSharedInternals.S;
		ReactSharedInternals.S = function(transition, returnValue) {
			globalMostRecentTransitionTime = now();
			"object" === typeof returnValue && null !== returnValue && "function" === typeof returnValue.then && entangleAsyncAction(transition, returnValue);
			if (null !== entangledTransitionTypes) for (var root = firstScheduledRoot; null !== root;) queueTransitionTypes(root, entangledTransitionTypes), root = root.next;
			root = transition.types;
			if (null !== root) {
				for (var root$19 = firstScheduledRoot; null !== root$19;) queueTransitionTypes(root$19, root), root$19 = root$19.next;
				if (0 !== currentEntangledLane) {
					root$19 = entangledTransitionTypes;
					null === root$19 && (root$19 = entangledTransitionTypes = []);
					for (var i = 0; i < root.length; i++) {
						var transitionType = root[i];
						-1 === root$19.indexOf(transitionType) && root$19.push(transitionType);
					}
				}
			}
			null !== prevOnStartTransitionFinish && prevOnStartTransitionFinish(transition, returnValue);
		};
		var resumedCache = createCursor(null), SuspenseException = Error(formatProdErrorMessage(460)), SuspenseyCommitException = Error(formatProdErrorMessage(474)), SuspenseActionException = Error(formatProdErrorMessage(542)), noopSuspenseyCommitThenable = { then: function() {} }, suspendedThenable = null, thenableState$1 = null, thenableIndexCounter$1 = 0, reconcileChildFibers = createChildReconciler(!0), mountChildFibers = createChildReconciler(!1), concurrentQueues = [], concurrentQueuesIndex = 0, concurrentlyUpdatedLanes = 0, hasForceUpdate = !1, didReadFromEntangledAsyncAction = !1, currentTreeHiddenStackCursor = createCursor(null), prevEntangledRenderLanesCursor = createCursor(0), suspenseHandlerStackCursor = createCursor(null), shellBoundary = null, suspenseStackCursor = createCursor(0), renderLanes = 0, currentlyRenderingFiber = null, currentHook = null, workInProgressHook = null, didScheduleRenderPhaseUpdate = !1, didScheduleRenderPhaseUpdateDuringThisPass = !1, shouldDoubleInvokeUserFnsInHooksDEV = !1, localIdCounter = 0, thenableIndexCounter = 0, thenableState = null, globalClientIdCounter = 0, ContextOnlyDispatcher = {
			readContext,
			use,
			useCallback: throwInvalidHookError,
			useContext: throwInvalidHookError,
			useEffect: throwInvalidHookError,
			useImperativeHandle: throwInvalidHookError,
			useLayoutEffect: throwInvalidHookError,
			useInsertionEffect: throwInvalidHookError,
			useMemo: throwInvalidHookError,
			useReducer: throwInvalidHookError,
			useRef: throwInvalidHookError,
			useState: throwInvalidHookError,
			useDebugValue: throwInvalidHookError,
			useDeferredValue: throwInvalidHookError,
			useTransition: throwInvalidHookError,
			useSyncExternalStore: throwInvalidHookError,
			useId: throwInvalidHookError,
			useHostTransitionStatus: throwInvalidHookError,
			useFormState: throwInvalidHookError,
			useActionState: throwInvalidHookError,
			useOptimistic: throwInvalidHookError,
			useMemoCache: throwInvalidHookError,
			useCacheRefresh: throwInvalidHookError,
			useEffectEvent: throwInvalidHookError
		}, HooksDispatcherOnMount = {
			readContext,
			use,
			useCallback: function(callback, deps) {
				mountWorkInProgressHook().memoizedState = [callback, void 0 === deps ? null : deps];
				return callback;
			},
			useContext: readContext,
			useEffect: mountEffect,
			useImperativeHandle: function(ref, create, deps) {
				deps = null !== deps && void 0 !== deps ? deps.concat([ref]) : null;
				mountEffectImpl(4194308, 4, imperativeHandleEffect.bind(null, create, ref), deps);
			},
			useLayoutEffect: function(create, deps) {
				return mountEffectImpl(4194308, 4, create, deps);
			},
			useInsertionEffect: function(create, deps) {
				mountEffectImpl(4, 2, create, deps);
			},
			useMemo: function(nextCreate, deps) {
				var hook = mountWorkInProgressHook();
				deps = void 0 === deps ? null : deps;
				var nextValue = nextCreate();
				if (shouldDoubleInvokeUserFnsInHooksDEV) {
					setIsStrictModeForDevtools(!0);
					try {
						nextCreate();
					} finally {
						setIsStrictModeForDevtools(!1);
					}
				}
				hook.memoizedState = [nextValue, deps];
				return nextValue;
			},
			useReducer: function(reducer, initialArg, init) {
				var hook = mountWorkInProgressHook();
				if (void 0 !== init) {
					var initialState = init(initialArg);
					if (shouldDoubleInvokeUserFnsInHooksDEV) {
						setIsStrictModeForDevtools(!0);
						try {
							init(initialArg);
						} finally {
							setIsStrictModeForDevtools(!1);
						}
					}
				} else initialState = initialArg;
				hook.memoizedState = hook.baseState = initialState;
				reducer = {
					pending: null,
					lanes: 0,
					dispatch: null,
					lastRenderedReducer: reducer,
					lastRenderedState: initialState
				};
				hook.queue = reducer;
				reducer = reducer.dispatch = dispatchReducerAction.bind(null, currentlyRenderingFiber, reducer);
				return [hook.memoizedState, reducer];
			},
			useRef: function(initialValue) {
				var hook = mountWorkInProgressHook();
				initialValue = { current: initialValue };
				return hook.memoizedState = initialValue;
			},
			useState: function(initialState) {
				initialState = mountStateImpl(initialState);
				var queue = initialState.queue, dispatch = dispatchSetState.bind(null, currentlyRenderingFiber, queue);
				queue.dispatch = dispatch;
				return [initialState.memoizedState, dispatch];
			},
			useDebugValue: mountDebugValue,
			useDeferredValue: function(value, initialValue) {
				return mountDeferredValueImpl(mountWorkInProgressHook(), value, initialValue);
			},
			useTransition: function() {
				var stateHook = mountStateImpl(!1);
				stateHook = startTransition.bind(null, currentlyRenderingFiber, stateHook.queue, !0, !1);
				mountWorkInProgressHook().memoizedState = stateHook;
				return [!1, stateHook];
			},
			useSyncExternalStore: function(subscribe, getSnapshot, getServerSnapshot) {
				var fiber = currentlyRenderingFiber, hook = mountWorkInProgressHook();
				if (isHydrating) {
					if (void 0 === getServerSnapshot) throw Error(formatProdErrorMessage(407));
					getServerSnapshot = getServerSnapshot();
				} else {
					getServerSnapshot = getSnapshot();
					if (null === workInProgressRoot) throw Error(formatProdErrorMessage(349));
					0 !== (workInProgressRootRenderLanes & 127) || pushStoreConsistencyCheck(fiber, getSnapshot, getServerSnapshot);
				}
				hook.memoizedState = getServerSnapshot;
				var inst = {
					value: getServerSnapshot,
					getSnapshot
				};
				hook.queue = inst;
				mountEffect(subscribeToStore.bind(null, fiber, inst, subscribe), [subscribe]);
				fiber.flags |= 2048;
				pushSimpleEffect(9, { destroy: void 0 }, updateStoreInstance.bind(null, fiber, inst, getServerSnapshot, getSnapshot), null);
				return getServerSnapshot;
			},
			useId: function() {
				var hook = mountWorkInProgressHook(), identifierPrefix = workInProgressRoot.identifierPrefix;
				if (isHydrating) {
					var JSCompiler_inline_result = treeContextOverflow;
					var idWithLeadingBit = treeContextId;
					JSCompiler_inline_result = (idWithLeadingBit & ~(1 << 32 - clz32(idWithLeadingBit) - 1)).toString(32) + JSCompiler_inline_result;
					identifierPrefix = "_" + identifierPrefix + "R_" + JSCompiler_inline_result;
					JSCompiler_inline_result = localIdCounter++;
					0 < JSCompiler_inline_result && (identifierPrefix += "H" + JSCompiler_inline_result.toString(32));
					identifierPrefix += "_";
				} else JSCompiler_inline_result = globalClientIdCounter++, identifierPrefix = "_" + identifierPrefix + "r_" + JSCompiler_inline_result.toString(32) + "_";
				return hook.memoizedState = identifierPrefix;
			},
			useHostTransitionStatus,
			useFormState: mountActionState,
			useActionState: mountActionState,
			useOptimistic: function(passthrough) {
				var hook = mountWorkInProgressHook();
				hook.memoizedState = hook.baseState = passthrough;
				var queue = {
					pending: null,
					lanes: 0,
					dispatch: null,
					lastRenderedReducer: null,
					lastRenderedState: null
				};
				hook.queue = queue;
				hook = dispatchOptimisticSetState.bind(null, currentlyRenderingFiber, !0, queue);
				queue.dispatch = hook;
				return [passthrough, hook];
			},
			useMemoCache,
			useCacheRefresh: function() {
				return mountWorkInProgressHook().memoizedState = refreshCache.bind(null, currentlyRenderingFiber);
			},
			useEffectEvent: function(callback) {
				var hook = mountWorkInProgressHook(), ref = { impl: callback };
				hook.memoizedState = ref;
				return function() {
					if (0 !== (executionContext & 2)) throw Error(formatProdErrorMessage(440));
					return ref.impl.apply(void 0, arguments);
				};
			}
		}, HooksDispatcherOnUpdate = {
			readContext,
			use,
			useCallback: updateCallback,
			useContext: readContext,
			useEffect: updateEffect,
			useImperativeHandle: updateImperativeHandle,
			useInsertionEffect: updateInsertionEffect,
			useLayoutEffect: updateLayoutEffect,
			useMemo: updateMemo,
			useReducer: updateReducer,
			useRef: updateRef,
			useState: function() {
				return updateReducer(basicStateReducer);
			},
			useDebugValue: mountDebugValue,
			useDeferredValue: function(value, initialValue) {
				return updateDeferredValueImpl(updateWorkInProgressHook(), currentHook.memoizedState, value, initialValue);
			},
			useTransition: function() {
				var booleanOrThenable = updateReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
				return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
			},
			useSyncExternalStore: updateSyncExternalStore,
			useId: updateId,
			useHostTransitionStatus,
			useFormState: updateActionState,
			useActionState: updateActionState,
			useOptimistic: function(passthrough, reducer) {
				return updateOptimisticImpl(updateWorkInProgressHook(), currentHook, passthrough, reducer);
			},
			useMemoCache,
			useCacheRefresh: updateRefresh,
			useEffectEvent: updateEvent
		}, HooksDispatcherOnRerender = {
			readContext,
			use,
			useCallback: updateCallback,
			useContext: readContext,
			useEffect: updateEffect,
			useImperativeHandle: updateImperativeHandle,
			useInsertionEffect: updateInsertionEffect,
			useLayoutEffect: updateLayoutEffect,
			useMemo: updateMemo,
			useReducer: rerenderReducer,
			useRef: updateRef,
			useState: function() {
				return rerenderReducer(basicStateReducer);
			},
			useDebugValue: mountDebugValue,
			useDeferredValue: function(value, initialValue) {
				var hook = updateWorkInProgressHook();
				return null === currentHook ? mountDeferredValueImpl(hook, value, initialValue) : updateDeferredValueImpl(hook, currentHook.memoizedState, value, initialValue);
			},
			useTransition: function() {
				var booleanOrThenable = rerenderReducer(basicStateReducer)[0], start = updateWorkInProgressHook().memoizedState;
				return ["boolean" === typeof booleanOrThenable ? booleanOrThenable : useThenable(booleanOrThenable), start];
			},
			useSyncExternalStore: updateSyncExternalStore,
			useId: updateId,
			useHostTransitionStatus,
			useFormState: rerenderActionState,
			useActionState: rerenderActionState,
			useOptimistic: function(passthrough, reducer) {
				var hook = updateWorkInProgressHook();
				if (null !== currentHook) return updateOptimisticImpl(hook, currentHook, passthrough, reducer);
				hook.baseState = passthrough;
				return [passthrough, hook.queue.dispatch];
			},
			useMemoCache,
			useCacheRefresh: updateRefresh,
			useEffectEvent: updateEvent
		}, classComponentUpdater = {
			enqueueSetState: function(inst, payload, callback) {
				inst = inst._reactInternals;
				var lane = requestUpdateLane(), update = createUpdate(lane);
				update.payload = payload;
				void 0 !== callback && null !== callback && (update.callback = callback);
				payload = enqueueUpdate(inst, update, lane);
				null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
			},
			enqueueReplaceState: function(inst, payload, callback) {
				inst = inst._reactInternals;
				var lane = requestUpdateLane(), update = createUpdate(lane);
				update.tag = 1;
				update.payload = payload;
				void 0 !== callback && null !== callback && (update.callback = callback);
				payload = enqueueUpdate(inst, update, lane);
				null !== payload && (scheduleUpdateOnFiber(payload, inst, lane), entangleTransitions(payload, inst, lane));
			},
			enqueueForceUpdate: function(inst, callback) {
				inst = inst._reactInternals;
				var lane = requestUpdateLane(), update = createUpdate(lane);
				update.tag = 2;
				void 0 !== callback && null !== callback && (update.callback = callback);
				callback = enqueueUpdate(inst, update, lane);
				null !== callback && (scheduleUpdateOnFiber(callback, inst, lane), entangleTransitions(callback, inst, lane));
			}
		}, SelectiveHydrationException = Error(formatProdErrorMessage(461)), didReceiveUpdate = !1, SUSPENDED_MARKER = {
			dehydrated: null,
			treeContext: null,
			retryLane: 0,
			hydrationErrors: null
		}, viewTransitionMutationContext = !1, shouldStartViewTransition = !1, appearingViewTransitions = null, viewTransitionCancelableChildren = null, viewTransitionHostInstanceIdx = 0, offscreenSubtreeIsHidden = !1, offscreenSubtreeWasHidden = !1, offscreenDirectParentIsHidden = !1, needsFormReset = !1, PossiblyWeakSet = "function" === typeof WeakSet ? WeakSet : Set, nextEffect = null, viewTransitionContextChanged = !1, inUpdateViewTransition = !1, rootViewTransitionAffected = !1, rootViewTransitionNameCanceled = !1, hostParent = null, hostParentIsContainer = !1, currentHoistableRoot = null, suspenseyCommitFlag = 8192, DefaultAsyncDispatcher = {
			getCacheForType: function(resourceType) {
				var cache = readContext(CacheContext), cacheForType = cache.data.get(resourceType);
				void 0 === cacheForType && (cacheForType = resourceType(), cache.data.set(resourceType, cacheForType));
				return cacheForType;
			},
			cacheSignal: function() {
				return readContext(CacheContext).controller.signal;
			}
		}, COMPONENT_TYPE = 0, HAS_PSEUDO_CLASS_TYPE = 1, ROLE_TYPE = 2, TEST_NAME_TYPE = 3, TEXT_TYPE = 4;
		if ("function" === typeof Symbol && Symbol.for) {
			var symbolFor = Symbol.for;
			COMPONENT_TYPE = symbolFor("selector.component");
			HAS_PSEUDO_CLASS_TYPE = symbolFor("selector.has_pseudo_class");
			ROLE_TYPE = symbolFor("selector.role");
			TEST_NAME_TYPE = symbolFor("selector.test_id");
			TEXT_TYPE = symbolFor("selector.text");
		}
		var PossiblyWeakMap = "function" === typeof WeakMap ? WeakMap : Map, executionContext = 0, workInProgressRoot = null, workInProgress = null, workInProgressRootRenderLanes = 0, workInProgressSuspendedReason = 0, workInProgressThrownValue = null, workInProgressRootDidSkipSuspendedSiblings = !1, workInProgressRootIsPrerendering = !1, workInProgressRootDidAttachPingListener = !1, entangledRenderLanes = 0, workInProgressRootExitStatus = 0, workInProgressRootSkippedLanes = 0, workInProgressRootInterleavedUpdatedLanes = 0, workInProgressRootPingedLanes = 0, workInProgressDeferredLane = 0, workInProgressSuspendedRetryLanes = 0, workInProgressRootConcurrentErrors = null, workInProgressRootRecoverableErrors = null, workInProgressRootDidIncludeRecursiveRenderUpdate = !1, globalMostRecentFallbackTime = 0, globalMostRecentTransitionTime = 0, workInProgressRootRenderTargetTime = 1e400, workInProgressTransitions = null, legacyErrorBoundariesThatAlreadyFailed = null, pendingEffectsStatus = 0, pendingEffectsRoot = null, pendingFinishedWork = null, pendingEffectsLanes = 0, pendingEffectsRemainingLanes = 0, pendingPassiveTransitions = null, pendingRecoverableErrors = null, pendingViewTransition = null, pendingViewTransitionEvents = null, pendingTransitionTypes = null, nestedUpdateCount = 0, rootWithNestedUpdates = null;
		exports.attemptContinuousHydration = function(fiber) {
			if (13 === fiber.tag || 31 === fiber.tag) {
				var root = enqueueConcurrentRenderForLane(fiber, 67108864);
				null !== root && scheduleUpdateOnFiber(root, fiber, 67108864);
				markRetryLaneIfNotHydrated(fiber, 67108864);
			}
		};
		exports.attemptHydrationAtCurrentPriority = function(fiber) {
			if (13 === fiber.tag || 31 === fiber.tag) {
				var lane = requestUpdateLane();
				lane = getBumpedLaneForHydrationByLane(lane);
				var root = enqueueConcurrentRenderForLane(fiber, lane);
				null !== root && scheduleUpdateOnFiber(root, fiber, lane);
				markRetryLaneIfNotHydrated(fiber, lane);
			}
		};
		exports.attemptSynchronousHydration = function(fiber) {
			switch (fiber.tag) {
				case 3:
					fiber = fiber.stateNode;
					if (fiber.current.memoizedState.isDehydrated) {
						var lanes = getHighestPriorityLanes(fiber.pendingLanes);
						if (0 !== lanes) {
							fiber.pendingLanes |= 2;
							for (fiber.entangledLanes |= 2; lanes;) {
								var lane = 1 << 31 - clz32(lanes);
								fiber.entanglements[1] |= lane;
								lanes &= ~lane;
							}
							ensureRootIsScheduled(fiber);
							0 === (executionContext & 6) && (workInProgressRootRenderTargetTime = now() + 500, flushSyncWorkAcrossRoots_impl(0, !1));
						}
					}
					break;
				case 31:
				case 13: lanes = enqueueConcurrentRenderForLane(fiber, 2), null !== lanes && scheduleUpdateOnFiber(lanes, fiber, 2), flushSyncWork(), markRetryLaneIfNotHydrated(fiber, 2);
			}
		};
		exports.batchedUpdates = function(fn, a) {
			return fn(a);
		};
		exports.createComponentSelector = function(component) {
			return {
				$$typeof: COMPONENT_TYPE,
				value: component
			};
		};
		exports.createContainer = function(containerInfo, tag, hydrationCallbacks, isStrictMode, concurrentUpdatesByDefaultOverride, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator) {
			return createFiberRoot(containerInfo, tag, !1, null, hydrationCallbacks, isStrictMode, identifierPrefix, null, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator);
		};
		exports.createHasPseudoClassSelector = function(selectors) {
			return {
				$$typeof: HAS_PSEUDO_CLASS_TYPE,
				value: selectors
			};
		};
		exports.createHydrationContainer = function(initialChildren, callback, containerInfo, tag, hydrationCallbacks, isStrictMode, concurrentUpdatesByDefaultOverride, identifierPrefix, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator, transitionCallbacks, formState) {
			initialChildren = createFiberRoot(containerInfo, tag, !0, initialChildren, hydrationCallbacks, isStrictMode, identifierPrefix, formState, onUncaughtError, onCaughtError, onRecoverableError, onDefaultTransitionIndicator);
			initialChildren.context = getContextForSubtree(null);
			containerInfo = initialChildren.current;
			tag = requestUpdateLane();
			tag = getBumpedLaneForHydrationByLane(tag);
			hydrationCallbacks = createUpdate(tag);
			hydrationCallbacks.callback = void 0 !== callback && null !== callback ? callback : null;
			enqueueUpdate(containerInfo, hydrationCallbacks, tag);
			callback = tag;
			initialChildren.current.lanes = callback;
			markRootUpdated$1(initialChildren, callback);
			ensureRootIsScheduled(initialChildren);
			return initialChildren;
		};
		exports.createPortal = function(children, containerInfo, implementation) {
			var key = 3 < arguments.length && void 0 !== arguments[3] ? arguments[3] : null;
			return {
				$$typeof: REACT_PORTAL_TYPE,
				key: null == key ? null : key === REACT_OPTIMISTIC_KEY ? REACT_OPTIMISTIC_KEY : "" + key,
				children,
				containerInfo,
				implementation
			};
		};
		exports.createRoleSelector = function(role) {
			return {
				$$typeof: ROLE_TYPE,
				value: role
			};
		};
		exports.createTestNameSelector = function(id) {
			return {
				$$typeof: TEST_NAME_TYPE,
				value: id
			};
		};
		exports.createTextSelector = function(text) {
			return {
				$$typeof: TEXT_TYPE,
				value: text
			};
		};
		exports.defaultOnCaughtError = function(error) {
			console.error(error);
		};
		exports.defaultOnRecoverableError = function(error) {
			reportGlobalError(error);
		};
		exports.defaultOnUncaughtError = function(error) {
			reportGlobalError(error);
		};
		exports.deferredUpdates = function(fn) {
			var prevTransition = ReactSharedInternals.T, previousPriority = getCurrentUpdatePriority();
			try {
				return setCurrentUpdatePriority(32), ReactSharedInternals.T = null, fn();
			} finally {
				setCurrentUpdatePriority(previousPriority), ReactSharedInternals.T = prevTransition;
			}
		};
		exports.discreteUpdates = function(fn, a, b, c, d) {
			var prevTransition = ReactSharedInternals.T, previousPriority = getCurrentUpdatePriority();
			try {
				return setCurrentUpdatePriority(2), ReactSharedInternals.T = null, fn(a, b, c, d);
			} finally {
				setCurrentUpdatePriority(previousPriority), ReactSharedInternals.T = prevTransition, 0 === executionContext && (workInProgressRootRenderTargetTime = now() + 500);
			}
		};
		exports.findAllNodes = findAllNodes;
		exports.findBoundingRects = function(hostRoot, selectors) {
			if (!supportsTestSelectors) throw Error(formatProdErrorMessage(363));
			selectors = findAllNodes(hostRoot, selectors);
			hostRoot = [];
			for (var i = 0; i < selectors.length; i++) hostRoot.push(getBoundingRect(selectors[i]));
			for (selectors = hostRoot.length - 1; 0 < selectors; selectors--) {
				i = hostRoot[selectors];
				for (var targetLeft = i.x, targetRight = targetLeft + i.width, targetTop = i.y, targetBottom = targetTop + i.height, j = selectors - 1; 0 <= j; j--) if (selectors !== j) {
					var otherRect = hostRoot[j], otherLeft = otherRect.x, otherRight = otherLeft + otherRect.width, otherTop = otherRect.y, otherBottom = otherTop + otherRect.height;
					if (targetLeft >= otherLeft && targetTop >= otherTop && targetRight <= otherRight && targetBottom <= otherBottom) {
						hostRoot.splice(selectors, 1);
						break;
					} else if (!(targetLeft !== otherLeft || i.width !== otherRect.width || otherBottom < targetTop || otherTop > targetBottom)) {
						otherTop > targetTop && (otherRect.height += otherTop - targetTop, otherRect.y = targetTop);
						otherBottom < targetBottom && (otherRect.height = targetBottom - otherTop);
						hostRoot.splice(selectors, 1);
						break;
					} else if (!(targetTop !== otherTop || i.height !== otherRect.height || otherRight < targetLeft || otherLeft > targetRight)) {
						otherLeft > targetLeft && (otherRect.width += otherLeft - targetLeft, otherRect.x = targetLeft);
						otherRight < targetRight && (otherRect.width = targetRight - otherLeft);
						hostRoot.splice(selectors, 1);
						break;
					}
				}
			}
			return hostRoot;
		};
		exports.findHostInstance = findHostInstance;
		exports.findHostInstanceWithNoPortals = function(fiber) {
			fiber = findCurrentFiberUsingSlowPath(fiber);
			fiber = null !== fiber ? findCurrentHostFiberWithNoPortalsImpl(fiber) : null;
			return null === fiber ? null : getPublicInstance(fiber.stateNode);
		};
		exports.findHostInstanceWithWarning = function(component) {
			return findHostInstance(component);
		};
		exports.flushPassiveEffects = flushPendingEffects;
		exports.flushSyncFromReconciler = function(fn) {
			var prevExecutionContext = executionContext;
			executionContext |= 1;
			var prevTransition = ReactSharedInternals.T, previousPriority = getCurrentUpdatePriority();
			try {
				if (setCurrentUpdatePriority(2), ReactSharedInternals.T = null, fn) return fn();
			} finally {
				setCurrentUpdatePriority(previousPriority), ReactSharedInternals.T = prevTransition, executionContext = prevExecutionContext, 0 === (executionContext & 6) && flushSyncWorkAcrossRoots_impl(0, !1);
			}
		};
		exports.flushSyncWork = flushSyncWork;
		exports.focusWithin = function(hostRoot, selectors) {
			if (!supportsTestSelectors) throw Error(formatProdErrorMessage(363));
			hostRoot = findFiberRootForHostRoot(hostRoot);
			selectors = findPaths(hostRoot, selectors);
			selectors = Array.from(selectors);
			for (hostRoot = 0; hostRoot < selectors.length;) {
				var fiber = selectors[hostRoot++], tag = fiber.tag;
				if (!isHiddenSubtree(fiber)) {
					if ((5 === tag || 26 === tag || 27 === tag) && setFocusIfFocusable(fiber.stateNode)) return !0;
					for (fiber = fiber.child; null !== fiber;) selectors.push(fiber), fiber = fiber.sibling;
				}
			}
			return !1;
		};
		exports.getFindAllNodesFailureDescription = function(hostRoot, selectors) {
			if (!supportsTestSelectors) throw Error(formatProdErrorMessage(363));
			var maxSelectorIndex = 0, matchedNames = [];
			hostRoot = [findFiberRootForHostRoot(hostRoot), 0];
			for (var index = 0; index < hostRoot.length;) {
				var fiber = hostRoot[index++], tag = fiber.tag, selectorIndex = hostRoot[index++], selector = selectors[selectorIndex];
				if (5 !== tag && 26 !== tag && 27 !== tag || !isHiddenSubtree(fiber)) {
					if (matchSelector(fiber, selector) && (matchedNames.push(selectorToString(selector)), selectorIndex++, selectorIndex > maxSelectorIndex && (maxSelectorIndex = selectorIndex)), selectorIndex < selectors.length) for (fiber = fiber.child; null !== fiber;) hostRoot.push(fiber, selectorIndex), fiber = fiber.sibling;
				}
			}
			if (maxSelectorIndex < selectors.length) {
				for (hostRoot = []; maxSelectorIndex < selectors.length; maxSelectorIndex++) hostRoot.push(selectorToString(selectors[maxSelectorIndex]));
				return "findAllNodes was able to match part of the selector:\n  " + (matchedNames.join(" > ") + "\n\nNo matching component was found for:\n  ") + hostRoot.join(" > ");
			}
			return null;
		};
		exports.getPublicRootInstance = function(container) {
			container = container.current;
			if (!container.child) return null;
			switch (container.child.tag) {
				case 27:
				case 5: return getPublicInstance(container.child.stateNode);
				default: return container.child.stateNode;
			}
		};
		exports.injectIntoDevTools = function() {
			var internals = {
				bundleType: 0,
				version: rendererVersion,
				rendererPackageName,
				currentDispatcherRef: ReactSharedInternals,
				reconcilerVersion: "19.3.0"
			};
			null !== extraDevToolsConfig && (internals.rendererConfig = extraDevToolsConfig);
			if ("undefined" === typeof __REACT_DEVTOOLS_GLOBAL_HOOK__) internals = !1;
			else {
				var hook = __REACT_DEVTOOLS_GLOBAL_HOOK__;
				if (hook.isDisabled || !hook.supportsFiber) internals = !0;
				else {
					try {
						rendererID = hook.inject(internals), injectedHook = hook;
					} catch (err) {}
					internals = hook.checkDCE ? !0 : !1;
				}
			}
			return internals;
		};
		exports.isAlreadyRendering = function() {
			return 0 !== (executionContext & 6);
		};
		exports.observeVisibleRects = function(hostRoot, selectors, callback, options) {
			if (!supportsTestSelectors) throw Error(formatProdErrorMessage(363));
			hostRoot = findAllNodes(hostRoot, selectors);
			var disconnect = setupIntersectionObserver(hostRoot, callback, options).disconnect;
			return { disconnect: function() {
				disconnect();
			} };
		};
		exports.shouldError = function() {
			return null;
		};
		exports.shouldSuspend = function() {
			return !1;
		};
		exports.startHostTransition = function(formFiber, pendingState, action, formData) {
			if (5 !== formFiber.tag) throw Error(formatProdErrorMessage(476));
			startTransition(formFiber, ensureFormComponentIsStateful(formFiber).queue, pendingState, NotPendingTransition, null === action ? noop : function() {
				var stateHook = ensureFormComponentIsStateful(formFiber);
				null === stateHook.next && (stateHook = formFiber.alternate.memoizedState);
				dispatchSetStateInternal(formFiber, stateHook.next.queue, {}, requestUpdateLane());
				return action(formData);
			});
		};
		exports.updateContainer = function(element, container, parentComponent, callback) {
			var current = container.current, lane = requestUpdateLane();
			updateContainerImpl(current, lane, element, container, parentComponent, callback);
			return lane;
		};
		exports.updateContainerSync = function(element, container, parentComponent, callback) {
			updateContainerImpl(container.current, 2, element, container, parentComponent, callback);
			return 2;
		};
		return exports;
	};
	module.exports.default = module.exports;
	Object.defineProperty(module.exports, "__esModule", { value: !0 });
}));

// node_modules/.pnpm/react-reconciler@0.34.0_react@19.3.1/node_modules/react-reconciler/index.js
var require_react_reconciler = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_reconciler_production();
}));

// node_modules/.pnpm/react-reconciler@0.34.0_react@19.3.1/node_modules/react-reconciler/cjs/react-reconciler-constants.production.js
/**
* @license React
* react-reconciler-constants.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_reconciler_constants_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	exports.ConcurrentRoot = 1;
	exports.DefaultEventPriority = 32;
	exports.NoEventPriority = 0;
}));

// node_modules/.pnpm/react-reconciler@0.34.0_react@19.3.1/node_modules/react-reconciler/constants.js
var require_constants = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_reconciler_constants_production();
}));

// packages/reel/src/react.ts
function useTimeline() {
	const t = (0, import_react.useContext)(TimelineContext);
	if (!t) throw new Error("reel/react: use this inside a composition made with defineReactComposition");
	return t;
}
/** The current frame: 0 at the start of the video, or of the `<Sequence>` it is in. */
function useCurrentFrame() {
	return useTimeline().frame;
}
/** The composition's size, rate and length. */
function useVideoConfig() {
	return useTimeline().config;
}
/**
* Shows its children during frames `from` to `from + durationInFrames - 1`, where
* `useCurrentFrame()` counts from 0. The children stay mounted (hidden outside the run), so their
* images load before the first frame.
*/
function Sequence(props) {
	const parent = useTimeline();
	const t = sequence({
		from: props.from,
		durationInFrames: props.durationInFrames
	});
	const length = Math.min(t.durationInFrames, Math.max(0, parent.length - t.from));
	const value = {
		...parent,
		frame: t.local(parent.frame),
		length
	};
	const ref = (0, import_react.useCallback)((n) => {
		if (!n) return;
		parent.stage.adopt(n);
		parent.stage.annotate(n, {
			kind: "sequence",
			run: {
				from: t.from,
				end: t.end
			}
		});
	}, [
		parent.stage,
		t.from,
		t.end
	]);
	return (0, import_react.createElement)("view", {
		w: parent.config.width,
		h: parent.config.height,
		hidden: !t.contains(parent.frame),
		name: `sequence ${t.from}-${t.end - 1}`,
		"data-loc": props["data-loc"],
		ref
	}, (0, import_react.createElement)(TimelineContext.Provider, { value }, props.children));
}
/**
* An alpha that fades in over the first `fadeIn` frames of the current sequence (or the video)
* and out over its last `fadeOut` frames.
*/
function useFade(o = {}) {
	const t = useTimeline();
	const fin = o.fadeIn ?? 0;
	const fout = o.fadeOut ?? 0;
	const a = fin > 0 ? Math.min(1, Math.max(0, t.frame / fin)) : 1;
	const end = Number.isFinite(t.length) ? t.length - 1 : 1e400;
	const b = fout > 0 ? Math.min(1, Math.max(0, (end - t.frame) / fout)) : 1;
	return Math.min(a, b);
}
/** Plays its `<Series.Sequence>` children one after the other. */
function Series(props) {
	let at = props.from ?? 0;
	const parts = import_react.Children.toArray(props.children).map((child) => {
		if (!(0, import_react.isValidElement)(child) || child.type !== SeriesSequence) throw new Error("reel/react: <Series> takes only <Series.Sequence> children");
		const from = at + (child.props.offset ?? 0);
		at = from + child.props.durationInFrames;
		return (0, import_react.createElement)(Sequence, {
			key: child.key,
			from,
			durationInFrames: child.props.durationInFrames,
			"data-loc": child.props["data-loc"]
		}, child.props.children);
	});
	return (0, import_react.createElement)(TimelineContext.Provider, { value: useTimeline() }, parts);
}
/** One part of a `<Series>`: starts where the previous part ends (plus `offset`). */
function SeriesSequence(_props) {
	throw new Error("reel/react: <Series.Sequence> must be a child of <Series>");
}
/** The text of a `<text>` element's children: strings and numbers, joined. */
function textOf(children) {
	if (children == null || typeof children === "boolean") return "";
	if (Array.isArray(children)) return children.map(textOf).join("");
	if (typeof children === "string" || typeof children === "number") return String(children);
	throw new Error("reel/react: a <text> holds only strings and numbers");
}
/** Sets the props that changed; a prop that went away goes back to its default. */
function applyProps(node, type, props, old, stage) {
	defaults ??= stage.renderer.createNode();
	const target = node;
	if (old) {
		for (const k in old) if (!SKIP.has(k) && !(k in props)) target[k] = defaults[k];
	}
	for (const k in props) if (!SKIP.has(k) && (!old || props[k] !== old[k])) target[k] = props[k];
	if (type === "text" && props.text === void 0) {
		const text = textOf(props.children);
		if (node.text !== text) node.text = text;
	}
}
/** Makes a composition drawn by a React component. */
function defineReactComposition(c) {
	const { component, setup, ...config } = c;
	return {
		...config,
		async setup(stage) {
			await setup?.(stage);
			reconciler ??= (0, import_react_reconciler.default)(host);
			const r = reconciler;
			let failure = null;
			const fail = (e) => {
				failure ??= e;
			};
			const root = r.createContainer({
				stage,
				node: stage.root
			}, import_constants.ConcurrentRoot, null, false, null, "", fail, fail, fail, () => {}, null);
			const length = config.durationInFrames;
			const pose = (frame) => {
				current = stage;
				r.updateContainerSync((0, import_react.createElement)(TimelineContext.Provider, { value: {
					frame,
					length,
					config,
					stage
				} }, (0, import_react.createElement)(component)), root, null, null);
				r.flushSyncWork();
				current = null;
				if (failure) {
					const e = failure;
					failure = null;
					throw e;
				}
				stage.adopt(stage.root);
			};
			pose(0);
			return pose;
		}
	};
}
var import_react, import_react_reconciler, import_constants, TimelineContext, SKIP, defaults, priority, host, current, reconciler;
var init_react = __esmMin((() => {
	import_react = require_react();
	import_react_reconciler = /* @__PURE__ */ __toESM(require_react_reconciler(), 1);
	import_constants = require_constants();
	/* @__PURE__ */ init_sequence();
	TimelineContext = (0, import_react.createContext)(null);
	Series.Sequence = SeriesSequence;
	SKIP = /* @__PURE__ */ new Set([
		"children",
		"key",
		"ref"
	]);
	defaults = null;
	priority = import_constants.NoEventPriority;
	host = {
		supportsMutation: true,
		supportsPersistence: false,
		supportsHydration: false,
		isPrimaryRenderer: false,
		supportsMicrotasks: true,
		scheduleMicrotask: queueMicrotask,
		scheduleTimeout: setTimeout,
		cancelTimeout: clearTimeout,
		noTimeout: -1,
		rendererVersion: "0.0.0",
		rendererPackageName: "@js-stack/reel/react",
		extraDevToolsConfig: null,
		createInstance(type, props, root) {
			if (type === "reel-node") return props.node;
			if (type !== "view" && type !== "text") throw new Error(`reel/react: unknown element <${type}> (use <view> or <text>)`);
			const node = root.stage.renderer.createNode();
			applyProps(node, type, props, null, root.stage);
			return node;
		},
		createTextInstance(text) {
			throw new Error(`reel/react: text ${JSON.stringify(text)} must be inside a <text>`);
		},
		appendInitialChild: (parent, child) => void parent.insert(child),
		appendChild: (parent, child) => void parent.insert(child),
		appendChildToContainer: (c, child) => void c.node.insert(child),
		insertBefore: (parent, child, before) => void parent.insert(child, before),
		insertInContainerBefore: (c, child, before) => void c.node.insert(child, before),
		removeChild: (parent, child) => parent.remove(child),
		removeChildFromContainer: (c, child) => c.node.remove(child),
		clearContainer: (c) => {
			while (c.node.children.length) c.node.remove(c.node.children[c.node.children.length - 1]);
		},
		finalizeInitialChildren: () => false,
		shouldSetTextContent: (type) => type === "text",
		getRootHostContext: (root) => root,
		getChildHostContext: (parent) => parent,
		getPublicInstance: (node) => node,
		prepareForCommit: () => null,
		resetAfterCommit: () => {},
		preparePortalMount: () => {},
		commitUpdate(node, type, old, props) {
			if (type === "reel-node") return;
			applyProps(node, type, props, old, current);
		},
		commitMount: () => {},
		resetTextContent: () => {},
		hideInstance: (node) => void (node.hidden = true),
		unhideInstance: (node, props) => void (node.hidden = props.hidden === true),
		hideTextInstance: () => {},
		unhideTextInstance: () => {},
		getInstanceFromNode: () => null,
		beforeActiveInstanceBlur: () => {},
		afterActiveInstanceBlur: () => {},
		prepareScopeUpdate: () => {},
		getInstanceFromScope: () => null,
		detachDeletedInstance: () => {},
		setCurrentUpdatePriority: (p) => void (priority = p),
		getCurrentUpdatePriority: () => priority,
		resolveUpdatePriority: () => priority || 32,
		NotPendingTransition: null,
		HostTransitionContext: (0, import_react.createContext)(null),
		resetFormInstance: () => {},
		requestPostPaintCallback: () => {},
		shouldAttemptEagerTransition: () => false,
		trackSchedulerEvent: () => {},
		resolveEventType: () => null,
		resolveEventTimeStamp: () => -1.1,
		maySuspendCommit: () => false,
		maySuspendCommitOnUpdate: () => false,
		maySuspendCommitInSyncRender: () => false,
		preloadInstance: () => true,
		startSuspendingCommit: () => null,
		suspendInstance: () => {},
		suspendOnActiveViewTransition: () => {},
		waitForCommitToBeReady: () => null,
		getSuspendedCommitReason: () => null,
		bindToConsole: (method, args) => console[method].bind(console, ...args)
	};
	current = null;
	reconciler = null;
}));

// node_modules/.pnpm/react@19.3.1/node_modules/react/cjs/react-jsx-runtime.production.js
/**
* @license React
* react-jsx-runtime.production.js
*
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*/
var require_react_jsx_runtime_production = /* @__PURE__ */ __commonJSMin(((exports) => {
	var REACT_ELEMENT_TYPE = Symbol.for("react.transitional.element");
	var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
	function jsxProd(type, config, maybeKey) {
		var key = null;
		void 0 !== maybeKey && (key = "" + maybeKey);
		void 0 !== config.key && (key = "" + config.key);
		if ("key" in config) {
			maybeKey = {};
			for (var propName in config) "key" !== propName && (maybeKey[propName] = config[propName]);
		} else maybeKey = config;
		config = maybeKey.ref;
		return {
			$$typeof: REACT_ELEMENT_TYPE,
			type,
			key,
			ref: void 0 !== config ? config : null,
			props: maybeKey
		};
	}
	exports.Fragment = REACT_FRAGMENT_TYPE;
	exports.jsx = jsxProd;
	exports.jsxs = jsxProd;
}));

// node_modules/.pnpm/react@19.3.1/node_modules/react/jsx-runtime.js
var require_jsx_runtime = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_react_jsx_runtime_production();
}));

// packages/reel/src/react/jsx-runtime.ts
var import_jsx_runtime;
var init_jsx_runtime = __esmMin((() => {
	import_jsx_runtime = require_jsx_runtime();
}));

// examples/react-intro/scene.tsx
var scene_exports = /* @__PURE__ */ __exportAll({ default: () => scene_default });
function Title() {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const enter = spring({
		frame,
		fps,
		config: { damping: 14 }
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
		"data-loc": "loc:/examples/react-intro/scene.tsx:16:5",
		name: "title",
		x: interpolate(enter, [0, 1], [32, SAFE_X]),
		y: 300,
		w: 1536,
		maxLines: 1,
		alpha: interpolate(frame, [0, 12], [0, 1]),
		fontSize: 120,
		fontWeight: 800,
		color: "#ffffff",
		children: "Made with React"
	});
}
function Feature(props) {
	const alpha = useFade({
		fadeIn: 10,
		fadeOut: 10
	});
	const frame = useCurrentFrame();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("view", {
		"data-loc": "loc:/examples/react-intro/scene.tsx:27:5",
		name: "feature",
		x: SAFE_X,
		y: 560 + interpolate(frame, [0, 12], [24, 0], { extrapolateRight: "clamp" }),
		alpha,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("view", {
			"data-loc": "loc:/examples/react-intro/scene.tsx:28:7",
			name: "dot",
			y: 22,
			w: 28,
			h: 28,
			radius: 14,
			color: "#61dafb"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
			"data-loc": "loc:/examples/react-intro/scene.tsx:29:7",
			name: "feature text",
			x: 56,
			w: 1400,
			maxLines: 1,
			fontSize: 64,
			color: "#d8e2f0",
			children: props.text
		})]
	});
}
var FEATURES, SAFE_X, scene_default;
var init_scene = __esmMin((() => {
	init_src();
	init_react();
	init_jsx_runtime();
	FEATURES = [
		"Stills in under 0.1 s",
		"Problems with file:line",
		"MP4 from WebCodecs"
	];
	SAFE_X = 192;
	scene_default = defineReactComposition({
		width: 1920,
		height: 1080,
		fps: 30,
		durationInFrames: 180,
		background: "#0f1720",
		component: () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Title, { "data-loc": "loc:/examples/react-intro/scene.tsx:42:7" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Series, {
			"data-loc": "loc:/examples/react-intro/scene.tsx:43:7",
			children: FEATURES.map((text, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Series.Sequence, {
				"data-loc": "loc:/examples/react-intro/scene.tsx:45:11",
				durationInFrames: 50,
				offset: i === 0 ? 20 : 0,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Feature, {
					"data-loc": "loc:/examples/react-intro/scene.tsx:46:13",
					text
				})
			}, text))
		})] })
	});
}));

// .reel/cache/668f5cd2ac73/main.ts
play(() => Promise.resolve().then(() => (init_scene(), scene_exports)));

