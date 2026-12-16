// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __esmMin = (fn, res, err) => () => {
	if (err) throw err[0];
	try {
		return fn && (res = fn(fn = 0)), res;
	} catch (e) {
		throw err = [e], e;
	}
};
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

// packages/reel/src/core/audio.ts
/** Checks an audio track and fills in its defaults. */
function normalizeAudioTrack(t) {
	const n = {
		src: t.src,
		from: t.from ?? 0,
		trimStart: t.trimStart ?? 0,
		duration: t.duration ?? null,
		volume: t.volume ?? 1,
		fadeIn: t.fadeIn ?? 0,
		fadeOut: t.fadeOut ?? 0
	};
	if (!n.src) throw new Error("audio: src is required");
	if (!Number.isInteger(n.from) || n.from < 0) throw new Error(`audio: from must be a frame >= 0 (got ${n.from})`);
	for (const k of [
		"trimStart",
		"volume",
		"fadeIn",
		"fadeOut"
	]) if (!(n[k] >= 0)) throw new Error(`audio: ${k} must be >= 0 (got ${n[k]})`);
	if (n.duration !== null && !(n.duration > 0)) throw new Error(`audio: duration must be > 0 (got ${n.duration})`);
	return n;
}
var init_audio = __esmMin((() => {}));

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

// packages/reel/src/core/composition.ts
/** Checks a composition and returns it (typed). */
function defineComposition$1(composition) {
	const { width, height, fps, durationInFrames } = composition;
	const whole = (v) => Number.isInteger(v) && v > 0;
	if (!whole(width) || !whole(height) || width % 2 || height % 2) throw new Error(`composition: width and height must be even positive integers (got ${width}x${height})`);
	if (!(fps > 0)) throw new Error(`composition: fps must be > 0 (got ${fps})`);
	if (!whole(durationInFrames)) throw new Error(`composition: durationInFrames must be a positive integer (got ${durationInFrames})`);
	if (typeof composition.setup !== "function") throw new Error("composition: setup must be a function");
	for (const track of composition.audio ?? []) normalizeAudioTrack(track);
	return composition;
}
var init_composition = __esmMin((() => {
	/* @__PURE__ */ init_audio();
}));

// packages/reel/src/index.ts
/** Checks a composition drawn on the reel stage and returns it. */
function defineComposition(composition) {
	return defineComposition$1(composition);
}
var init_src = __esmMin((() => {
	/* @__PURE__ */ init_interpolate();
	/* @__PURE__ */ init_sequence();
	/* @__PURE__ */ init_audio();
	init_composition();
}));

// packages/reel/src/svg.ts
/** The registry of SVG markups of a stage, made (and its image source registered) on first use. */
function registry(stage) {
	let r = registries.get(stage.renderer);
	if (r) return r;
	const made = {
		ids: /* @__PURE__ */ new Map(),
		markups: []
	};
	registries.set(stage.renderer, r = made);
	stage.source(PREFIX, async (url) => {
		const m = /^reel-svg:(\d+)@(\d+)x(\d+)$/.exec(url);
		const markup = m ? made.markups[Number(m[1])] : void 0;
		if (!m || markup === void 0) throw new Error(`no SVG for ${url}`);
		return { source: await rasterize(markup, Number(m[2]), Number(m[3])) };
	});
	return r;
}
/** The image URL of `markup` at `w` x `h` on `stage`. */
function urlOf(stage, markup, w, h) {
	const r = registry(stage);
	let id = r.ids.get(markup);
	if (id === void 0) {
		id = r.markups.length;
		r.markups.push(markup);
		r.ids.set(markup, id);
	}
	const side = (v) => Math.max(1, Math.min(MAX_SIDE, Math.ceil(v)));
	return `${PREFIX}${id}@${side(w)}x${side(h)}`;
}
/** A path drawn with a stroke and a fill; set its fields in a pose to animate it. */
function path(stage, props, parent) {
	const { d, fill, stroke, strokeWidth, lineCap, lineJoin, progress, ...box } = props;
	const node = stage.node({
		name: "path",
		...box
	}, parent);
	stage.annotate(node, { shape: true });
	const shape = {
		node,
		d,
		fill,
		stroke,
		strokeWidth: strokeWidth ?? (stroke ? 2 : 0),
		progress: progress ?? 1
	};
	follow(stage, node, () => {
		const w = node.w;
		const h = node.h;
		const sw = shape.stroke ? shape.strokeWidth : 0;
		const p = Math.max(0, Math.min(1, shape.progress));
		const dash = shape.stroke && p < 1 ? ` pathLength="1" stroke-dasharray="${round$1(p)} 2"` : "";
		const attrs = [
			`d="${escapeAttr(shape.d)}"`,
			`fill="${escapeAttr(shape.fill ?? "none")}"`,
			shape.stroke ? `stroke="${escapeAttr(shape.stroke)}" stroke-width="${round$1(sw)}"` : "",
			lineCap ? `stroke-linecap="${lineCap}"` : "",
			lineJoin ? `stroke-linejoin="${lineJoin}"` : ""
		].join(" ");
		if (shape.stroke && p <= 0 && !shape.fill) return null;
		return `<svg xmlns="http://www.w3.org/2000/svg" width="${round$1(w)}" height="${round$1(h)}" viewBox="0 0 ${round$1(w)} ${round$1(h)}"><path ${attrs}${dash}/></svg>`;
	});
	return shape;
}
/**
* The SVG path of an arc of radius `r` around `cx`, `cy`, from `start` to `end` (shares of a turn,
* 0 at the top, clockwise); with `inner` > 0, a ring segment (a donut's slice).
*/
function arcPath(cx, cy, r, start, end, inner = 0) {
	const span = Math.max(0, Math.min(1, end - start));
	const point = (radius, t) => {
		const a = t * 2 * Math.PI;
		return `${round$1(cx + radius * Math.sin(a))} ${round$1(cy - radius * Math.cos(a))}`;
	};
	if (span >= .9999) {
		const ring = (radius, sweep) => `M${point(radius, 0)}A${round$1(radius)} ${round$1(radius)} 0 1 ${sweep} ${point(radius, .5)}A${round$1(radius)} ${round$1(radius)} 0 1 ${sweep} ${point(radius, 0)}Z`;
		return inner > 0 ? ring(r, 1) + ring(inner, 0) : ring(r, 1);
	}
	const large = span > .5 ? 1 : 0;
	const s = start;
	const e = start + span;
	if (inner > 0) return `M${point(r, s)}A${round$1(r)} ${round$1(r)} 0 ${large} 1 ${point(r, e)}L${point(inner, e)}A${round$1(inner)} ${round$1(inner)} 0 ${large} 0 ${point(inner, s)}Z`;
	return `M${round$1(cx)} ${round$1(cy)}L${point(r, s)}A${round$1(r)} ${round$1(r)} 0 ${large} 1 ${point(r, e)}Z`;
}
/**
* After every pose, points `node` at the raster of `markup()` at the size it is drawn at (its
* size times the scales of it and its parents, rounded up to a step). `null`: nothing to draw.
*/
function follow(stage, node, markup) {
	stage.onFrame(() => {
		if (node.hidden) return;
		const m = markup();
		if (m === null || node.w <= 0 || node.h <= 0) {
			node.src = null;
			return;
		}
		let s = 1;
		for (let n = node; n; n = n.parent) s *= n.scale;
		const step = s > 1 ? 2 ** (Math.ceil(Math.log2(s) * 4 - 1e-9) / 4) : 1;
		node.src = urlOf(stage, m, node.w * step, node.h * step);
	}, true);
}
/** The size an SVG gives itself: `width`/`height` in pixels, else its `viewBox`. */
function svgSize(markup) {
	const tag = /<svg\b[^>]*>/i.exec(markup)?.[0] ?? "";
	const attr = (name) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag)?.[1];
	const px = (v) => v && /^\s*[\d.]+(px)?\s*$/.test(v) ? parseFloat(v) : 0;
	const box = attr("viewBox")?.trim().split(/[\s,]+/).map(Number);
	return {
		width: px(attr("width")) || (box && box.length === 4 ? box[2] : 0),
		height: px(attr("height")) || (box && box.length === 4 ? box[3] : 0)
	};
}
/**
* Rasterizes an SVG at `w` x `h`: its root gets that size (its `viewBox`, or its own size as one,
* keeps the drawing in place), it is drawn on a canvas kept on the CPU, and the pixels come back
* premultiplied, as the renderer takes them.
*/
async function rasterize(markup, w, h) {
	const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
	const root = doc.documentElement;
	if (root.nodeName.toLowerCase() !== "svg" || doc.getElementsByTagName("parsererror").length) throw new Error("the SVG does not parse");
	const own = svgSize(markup);
	if (!root.getAttribute("viewBox") && own.width > 0 && own.height > 0) root.setAttribute("viewBox", `0 0 ${own.width} ${own.height}`);
	root.setAttribute("width", String(w));
	root.setAttribute("height", String(h));
	const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: "image/svg+xml" }));
	try {
		const img = new Image(w, h);
		img.src = url;
		await img.decode();
		const ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
		ctx.drawImage(img, 0, 0, w, h);
		return await createImageBitmap(ctx.getImageData(0, 0, w, h), { premultiplyAlpha: "premultiply" });
	} finally {
		URL.revokeObjectURL(url);
	}
}
var PREFIX, MAX_SIDE, registries, round$1, escapeAttr;
var init_svg = __esmMin((() => {
	PREFIX = "reel-svg:";
	MAX_SIDE = 4096;
	registries = /* @__PURE__ */ new WeakMap();
	round$1 = (v) => Math.round(v * 100) / 100;
	escapeAttr = (v) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}));

// packages/reel/src/charts.ts
/** The shared parts of every chart: its group, its fonts and colors, its timing. */
function base(stage, props, kind, parent) {
	const { height: H } = stage.config;
	const name = props.name ?? kind;
	const node = stage.node({
		x: props.x ?? 0,
		y: props.y ?? 0,
		w: props.w,
		h: props.h,
		name
	}, parent);
	const min = Math.ceil(24 * H / 1080);
	const fontSize = props.fontSize ?? Math.max(min, Math.round(Math.min(props.w, props.h) / 18));
	const textColor = props.textColor ?? "#ffffff";
	const lineColor = props.lineColor ?? withAlpha(textColor, 77);
	const colors = props.colors?.length ? props.colors : CHART_COLORS;
	const from = props.from ?? 0;
	const duration = props.durationInFrames ?? 30;
	const stagger = props.stagger ?? 4;
	const easing = props.easing ?? easeOutCubic;
	const format = props.format ?? defaultFormat;
	const texts = [];
	const text = (p, label) => {
		const t = stage.node({
			fontSize,
			color: textColor,
			...props.fontFamily ? { fontFamily: props.fontFamily } : {},
			lineHeight: Math.round(fontSize * 1.25),
			name: `${name} ${label}`,
			...p
		}, node);
		texts.push(t);
		return t;
	};
	const progress = (frame, i = 0) => {
		if (duration <= 0) return 1;
		const t = (frame - from - i * stagger) / duration;
		return easing(Math.max(0, Math.min(1, t)));
	};
	let top = 0;
	if (props.title) {
		const size = Math.round(fontSize * 1.4);
		text({
			x: 0,
			y: 0,
			w: props.w,
			text: props.title,
			fontSize: size,
			lineHeight: Math.round(size * 1.25),
			fontWeight: 700
		}, "title");
		top = Math.round(size * 1.25 + fontSize * .6);
	}
	return {
		node,
		name,
		fontSize,
		textColor,
		lineColor,
		colors,
		format,
		texts,
		text,
		progress,
		top
	};
}
/** A bar chart (columns, or bars with `horizontal`); each bar grows from the axis, one after the other. */
function barChart(stage, props, parent) {
	const b = base(stage, props, "bar chart", parent);
	const { w, h } = props;
	const data = props.data;
	const n = Math.max(1, data.length);
	const max = props.max ?? Math.max(0, ...data.map((d) => d.value));
	const showValues = props.values !== false;
	const lineH = Math.round(b.fontSize * 1.25);
	const bars = [];
	const values = [];
	const layout = [];
	if (!props.horizontal) {
		const labelH = lineH * 2;
		const plotTop = b.top + (showValues ? lineH : 0);
		const plotH = Math.max(1, h - plotTop - labelH - Math.round(b.fontSize * .4));
		const band = w / n;
		const barW = Math.max(1, Math.round(band * .64));
		const radius = props.radius ?? Math.min(12, Math.round(barW / 6));
		data.forEach((d, i) => {
			const x = Math.round(band * i + (band - barW) / 2);
			layout.push({
				x,
				y: plotTop + plotH,
				w: barW,
				h: max > 0 ? Math.max(0, d.value) / max * plotH : 0
			});
			bars.push(stage.node({
				x,
				y: plotTop + plotH,
				w: barW,
				h: 0,
				radius,
				color: d.color ?? b.colors[i % b.colors.length],
				name: `${b.name} bar ${d.label}`
			}, b.node));
		});
		stage.node({
			x: 0,
			y: plotTop + plotH,
			w,
			h: Math.max(1, Math.round(b.fontSize / 12)),
			color: b.lineColor,
			name: `${b.name} axis`
		}, b.node);
		data.forEach((d, i) => {
			const x = Math.round(band * i);
			b.text({
				x,
				y: plotTop + plotH + Math.round(b.fontSize * .4),
				w: Math.round(band),
				text: d.label,
				textAlign: "center",
				wrap: true,
				maxLines: 2
			}, `label ${d.label}`);
			if (showValues) values.push(b.text({
				x,
				y: plotTop + plotH,
				w: Math.round(band),
				text: b.format(d.value),
				textAlign: "center",
				alpha: 0
			}, `value ${d.label}`));
		});
	} else {
		const labelW = Math.round(Math.min(w / 3, Math.max(...data.map((d) => stage.measure(d.label, {
			fontSize: b.fontSize,
			fontFamily: props.fontFamily
		}).width), 0) + b.fontSize * .6));
		const valueW = showValues ? Math.round(Math.max(...data.map((d) => stage.measure(b.format(d.value), {
			fontSize: b.fontSize,
			fontFamily: props.fontFamily
		}).width), 0) + b.fontSize * .6) : 0;
		const plotX = labelW;
		const plotW = Math.max(1, w - labelW - valueW);
		const band = (h - b.top) / n;
		const barH = Math.max(1, Math.round(Math.min(band * .64, lineH * 1.6)));
		const radius = props.radius ?? Math.min(12, Math.round(barH / 6));
		data.forEach((d, i) => {
			const y = Math.round(b.top + band * i + (band - barH) / 2);
			layout.push({
				x: plotX,
				y,
				w: max > 0 ? Math.max(0, d.value) / max * plotW : 0,
				h: barH
			});
			bars.push(stage.node({
				x: plotX,
				y,
				w: 0,
				h: barH,
				radius,
				color: d.color ?? b.colors[i % b.colors.length],
				name: `${b.name} bar ${d.label}`
			}, b.node));
		});
		stage.node({
			x: plotX,
			y: b.top,
			w: Math.max(1, Math.round(b.fontSize / 12)),
			h: h - b.top,
			color: b.lineColor,
			name: `${b.name} axis`
		}, b.node);
		data.forEach((d, i) => {
			const y = Math.round(b.top + band * i + (band - lineH) / 2);
			b.text({
				x: 0,
				y,
				w: labelW - Math.round(b.fontSize * .4),
				text: d.label,
				textAlign: "right"
			}, `label ${d.label}`);
			if (showValues) values.push(b.text({
				x: plotX,
				y,
				w: valueW,
				text: b.format(d.value),
				alpha: 0
			}, `value ${d.label}`));
		});
	}
	stage.onFrame((frame) => {
		data.forEach((d, i) => {
			const p = b.progress(frame, i);
			const box = layout[i];
			const bar = bars[i];
			if (props.horizontal) bar.w = Math.round(box.w * p);
			else {
				bar.h = Math.round(box.h * p);
				bar.y = Math.round(box.y - box.h * p);
			}
			bar.hidden = p <= 0;
			const v = values[i];
			if (v) {
				v.text = b.format(p >= 1 ? d.value : roundLike(d.value * p, d.value));
				v.alpha = Math.min(1, p * 4);
				if (props.horizontal) v.x = Math.round(box.x + box.w * p + b.fontSize * .4);
				else v.y = Math.round(box.y - box.h * p - lineH);
			}
		});
	});
	return {
		node: b.node,
		texts: b.texts,
		progress: b.progress
	};
}
/** A line chart: each series draws itself from left to right, its dots appearing as it passes. */
function lineChart(stage, props, parent) {
	const b = base(stage, props, "line chart", parent);
	const { w, h, labels, series } = props;
	const all = series.flatMap((s) => s.values);
	const lo = props.min ?? Math.min(0, ...all);
	const want = Math.max(0, props.gridLines ?? 4);
	const step = props.max !== void 0 || !want ? 0 : niceStep(Math.max(lo + 1e-9, ...all) - lo, want + 1);
	const grid = step ? Math.max(1, Math.ceil((Math.max(lo + 1e-9, ...all) - lo) / step - 1e-9)) : want;
	const hi = props.max ?? (step ? lo + step * grid : niceMax(Math.max(lo + 1e-9, ...all)));
	const lineH = Math.round(b.fontSize * 1.25);
	const legendH = series.length > 1 ? lineH + Math.round(b.fontSize * .6) : 0;
	const top = b.top + legendH + Math.round(lineH / 2);
	const axisW = grid ? Math.round(Math.max(...Array.from({ length: grid + 1 }, (_, k) => stage.measure(b.format(lo + (hi - lo) * k / grid), {
		fontSize: b.fontSize,
		fontFamily: props.fontFamily
	}).width)) + b.fontSize * .6) : 0;
	const plotX = axisW;
	const plotW = Math.max(1, w - axisW);
	const plotH = Math.max(1, h - top - lineH - Math.round(b.fontSize * .4));
	const lw = props.lineWidth ?? Math.max(2, Math.round(b.fontSize / 7));
	const count = Math.max(1, labels.length);
	const slot = plotW / count;
	const xAt = (i) => (i + .5) * slot;
	const yAt = (v) => plotH - (v - lo) / (hi - lo || 1) * plotH;
	for (let k = 0; k <= grid; k++) {
		const y = Math.round(top + plotH - plotH * k / grid);
		stage.node({
			x: plotX,
			y,
			w: plotW,
			h: Math.max(1, Math.round(b.fontSize / 16)),
			color: b.lineColor,
			name: `${b.name} grid ${k}`
		}, b.node);
	}
	const every = Math.max(1, Math.ceil(Math.max(...labels.map((l) => stage.measure(l, {
		fontSize: b.fontSize,
		fontFamily: props.fontFamily
	}).width), 0) / (slot * .9)));
	labels.forEach((l, i) => {
		if (i % every) return;
		const lw2 = Math.round(Math.min(slot * every, plotW));
		const left = Math.max(0, Math.min(w - lw2, plotX + xAt(i) - lw2 / 2));
		b.text({
			x: Math.round(left),
			y: top + plotH + Math.round(b.fontSize * .4),
			w: lw2,
			text: l,
			textAlign: "center"
		}, `label ${l}`);
	});
	for (let k = 0; k <= grid; k++) {
		const y = Math.round(top + plotH - plotH * k / grid - lineH / 2);
		b.text({
			x: 0,
			y,
			w: axisW - Math.round(b.fontSize * .4),
			text: b.format(lo + (hi - lo) * k / grid),
			textAlign: "right"
		}, `axis ${k}`);
	}
	if (legendH) {
		let x = 0;
		series.forEach((s, i) => {
			const color = s.color ?? b.colors[i % b.colors.length];
			const sw = Math.round(b.fontSize * .7);
			stage.node({
				x,
				y: b.top + Math.round((lineH - sw) / 2),
				w: sw,
				h: sw,
				radius: sw / 2,
				color,
				name: `${b.name} key ${s.label}`
			}, b.node);
			const tw = Math.ceil(stage.measure(s.label, {
				fontSize: b.fontSize,
				fontFamily: props.fontFamily
			}).width) + 2;
			b.text({
				x: x + sw + Math.round(b.fontSize * .4),
				y: b.top,
				w: tw,
				text: s.label
			}, `legend ${s.label}`);
			x += sw + Math.round(b.fontSize * .4) + tw + b.fontSize;
		});
	}
	const lines = [];
	const dots = [];
	series.forEach((s, i) => {
		const color = s.color ?? b.colors[i % b.colors.length];
		const d = s.values.map((v, k) => `${k ? "L" : "M"}${round(xAt(k))} ${round(yAt(v) + lw)}`).join("");
		lines.push(path(stage, {
			x: plotX,
			y: top - lw,
			w: plotW,
			h: plotH + lw * 2,
			d,
			stroke: color,
			strokeWidth: lw,
			lineJoin: "round",
			lineCap: "round",
			progress: 0,
			name: `${b.name} line ${s.label}`
		}, b.node));
		const r = props.dots === false ? 0 : Math.round(lw * 1.6);
		dots.push(r ? s.values.map((v, k) => stage.node({
			x: Math.round(plotX + xAt(k) - r),
			y: Math.round(top + yAt(v) - r),
			w: 2 * r,
			h: 2 * r,
			radius: r,
			color,
			hidden: true,
			name: `${b.name} dot ${s.label} ${k}`
		}, b.node)) : []);
	});
	stage.onFrame((frame) => {
		series.forEach((s, i) => {
			const p = b.progress(frame, i);
			lines[i].progress = p;
			const reached = xAt(0) + p * (xAt(count - 1) - xAt(0));
			dots[i].forEach((dot, k) => dot.hidden = p <= 0 || xAt(k) > reached + .5);
		});
	});
	return {
		node: b.node,
		texts: b.texts,
		progress: b.progress
	};
}
/** A pie (or a donut, with `donut`): the slices sweep in clockwise from the top, a legend beside. */
function pieChart(stage, props, parent) {
	const b = base(stage, props, "pie chart", parent);
	const { w, h, data } = props;
	const total = data.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;
	const legend = props.legend !== false;
	const lineH = Math.round(b.fontSize * 1.25);
	const formatShare = props.formatShare ?? ((s) => `${Math.round(s * 100)}%`);
	const space = h - b.top;
	const legendW = legend ? Math.min(Math.round(w * .45), Math.round(Math.max(...data.map((d) => stage.measure(`${d.label}  ${formatShare(Math.max(0, d.value) / total)}`, {
		fontSize: b.fontSize,
		fontFamily: props.fontFamily
	}).width), 0) + b.fontSize * 1.6)) : 0;
	const size = Math.max(2, Math.min(space, w - legendW - (legend ? b.fontSize : 0)));
	const r = size / 2;
	const inner = Math.max(0, Math.min(.95, props.donut ?? 0)) * r;
	const px = 0;
	const py = b.top + (space - size) / 2;
	let at = 0;
	const slices = data.map((d, i) => {
		const share = Math.max(0, d.value) / total;
		const start = at;
		at += share;
		const color = d.color ?? b.colors[i % b.colors.length];
		return {
			shape: path(stage, {
				x: px,
				y: py,
				w: size,
				h: size,
				d: "",
				fill: color,
				name: `${b.name} slice ${d.label}`
			}, b.node),
			start,
			share
		};
	});
	if (legend) {
		const lx = Math.round(size + b.fontSize);
		const top = Math.round(b.top + (space - data.length * lineH * 1.3) / 2);
		data.forEach((d, i) => {
			const y = Math.round(top + i * lineH * 1.3);
			const sw = Math.round(b.fontSize * .7);
			stage.node({
				x: lx,
				y: y + Math.round((lineH - sw) / 2),
				w: sw,
				h: sw,
				radius: Math.round(sw / 4),
				color: d.color ?? b.colors[i % b.colors.length],
				name: `${b.name} key ${d.label}`
			}, b.node);
			b.text({
				x: lx + sw + Math.round(b.fontSize * .5),
				y,
				w: Math.max(1, w - lx - sw - Math.round(b.fontSize * .5)),
				text: `${d.label}  ${formatShare(Math.max(0, d.value) / total)}`
			}, `legend ${d.label}`);
		});
	}
	stage.onFrame((frame) => {
		const sweep = b.progress(frame, 0);
		slices.forEach((s, i) => {
			const end = Math.min(s.start + s.share, sweep);
			s.shape.d = end > s.start ? arcPath(r, r, r, s.start, end, inner) : "";
			s.shape.node.hidden = end <= s.start;
			s.shape.node.alpha = Math.min(1, b.progress(frame, i) * 2 + .001);
		});
	});
	return {
		node: b.node,
		texts: b.texts,
		progress: b.progress
	};
}
/** The value a y axis goes up to: `v` rounded up to 1, 2, 2.5 or 5 times a power of ten. */
function niceMax(v) {
	if (!(v > 0)) return 1;
	const p = 10 ** Math.floor(Math.log10(v));
	for (const m of [
		1,
		2,
		2.5,
		5,
		10
	]) if (m * p >= v - 1e-9) return m * p;
	return 10 * p;
}
/** The smallest round step (1, 2, 2.5 or 5 times a power of ten) that covers `range` in at most `count` steps. */
function niceStep(range, count) {
	const raw = range / Math.max(1, count);
	if (!(raw > 0)) return 1;
	const p = 10 ** Math.floor(Math.log10(raw));
	for (const m of [
		1,
		2,
		2.5,
		5,
		10
	]) if (m * p >= raw - 1e-9) return m * p;
	return 10 * p;
}
/** `v` rounded to as many decimals as `like` has (at most 2). */
function roundLike(v, like) {
	const f = 10 ** Math.min(2, (String(like).split(".")[1] ?? "").length);
	return Math.round(v * f) / f;
}
/** `#rrggbb` with an alpha byte (other colors as they are). */
function withAlpha(color, a) {
	return /^#[0-9a-f]{6}$/i.test(color) ? color + a.toString(16).padStart(2, "0") : color;
}
var CHART_COLORS, easeOutCubic, defaultFormat, round;
var init_charts = __esmMin((() => {
	init_svg();
	CHART_COLORS = [
		"#4e9cff",
		"#ff7a59",
		"#33c9a3",
		"#ffc53d",
		"#b37feb",
		"#ff5c8a",
		"#5cdbd3",
		"#a0d911"
	];
	easeOutCubic = (t) => 1 - (1 - t) ** 3;
	defaultFormat = (v) => v.toLocaleString("en-US", { maximumFractionDigits: 1 });
	round = (v) => Math.round(v * 100) / 100;
}));

// bench/reel/scenes/content/chart.ts
var chart_exports = /* @__PURE__ */ __exportAll({ default: () => chart_default });
var MONTHS, chart_default;
var init_chart = __esmMin((() => {
	init_src();
	init_charts();
	MONTHS = [
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec"
	];
	chart_default = defineComposition({
		width: 1920,
		height: 1080,
		fps: 30,
		durationInFrames: 300,
		background: "#0b1220",
		setup(stage) {
			const heading = stage.node({
				x: 192,
				y: 70,
				w: 1536,
				text: "The year in numbers",
				fontSize: 64,
				fontWeight: 800,
				color: "#ffffff"
			});
			barChart(stage, {
				x: 192,
				y: 190,
				w: 760,
				h: 380,
				title: "Members by region (k)",
				data: [
					{
						label: "Europe",
						value: 412
					},
					{
						label: "Americas",
						value: 356
					},
					{
						label: "Asia",
						value: 298
					},
					{
						label: "Africa",
						value: 121
					},
					{
						label: "Oceania",
						value: 64
					}
				],
				from: 10
			});
			pieChart(stage, {
				x: 1040,
				y: 190,
				w: 688,
				h: 380,
				title: "Viewing by device",
				data: [
					{
						label: "TV",
						value: 46
					},
					{
						label: "Phone",
						value: 31
					},
					{
						label: "Laptop",
						value: 17
					},
					{
						label: "Tablet",
						value: 6
					}
				],
				donut: .58,
				from: 40
			});
			lineChart(stage, {
				x: 192,
				y: 630,
				w: 1536,
				h: 380,
				labels: MONTHS,
				series: [{
					label: "Streams (M)",
					values: [
						12,
						14,
						13,
						17,
						19,
						22,
						26,
						25,
						28,
						31,
						35,
						39
					]
				}, {
					label: "Downloads (M)",
					values: [
						8,
						9,
						11,
						10,
						12,
						13,
						15,
						17,
						16,
						18,
						20,
						23
					]
				}],
				from: 70,
				durationInFrames: 90,
				stagger: 20
			});
			const fade = stage.cover("#000000");
			return (frame) => {
				heading.alpha = interpolate(frame, [0, 15], [0, 1]);
				fade.alpha = interpolate(frame, [285, 299], [0, 1]);
			};
		}
	});
}));

// .reel/cache/4c560f83337e/main.ts
play(() => Promise.resolve().then(() => (init_chart(), chart_exports)));

