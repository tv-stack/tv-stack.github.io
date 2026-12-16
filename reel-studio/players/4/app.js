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
var init_color = __esmMin((() => {}));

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
var DIRTY_TRANSFORM, DIRTY_ALPHA, DIRTY_VISUAL, DIRTY_TEXT, DIRTY_SIZE, DIRTY_LAYOUT, DIRTY_CHILD, nextId, Node$1;
var init_node = __esmMin((() => {
	/* @__PURE__ */ init_color();
	DIRTY_TRANSFORM = 1;
	DIRTY_ALPHA = 2;
	DIRTY_VISUAL = 4;
	DIRTY_TEXT = 8;
	DIRTY_SIZE = 16;
	DIRTY_LAYOUT = 32;
	DIRTY_CHILD = 64;
	nextId = 1;
	Node$1 = class {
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
}));

// .stack/packages/renderer/src/layout.ts
init_node();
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
/* @__PURE__ */ init_color();
init_node();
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
function createRenderer$1(options = {}) {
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
	const root = new Node$1({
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
		createNode: (props) => new Node$1(props),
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
	const renderer = createRenderer$1({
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

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/error.js
/** Return the user's error from an internal status wrapper. */ function unwrapStatusError(r) {
	return r instanceof StatusError ? r.cause : r;
}
var NotReadyError, StatusError, NoOwnerError, ContextNotFoundError;
var init_error = __esmMin((() => {
	NotReadyError = class extends Error {
		constructor(r) {
			const o = Error;
			const t = o.stackTraceLimit;
			if (t) o.stackTraceLimit = 0;
			super();
			if (t) o.stackTraceLimit = t;
			this.source = r;
		}
	};
	StatusError = class extends Error {
		constructor(r, o) {
			try {
				var t = String(o instanceof Error ? o.message : o);
			} catch {}
			super(t, { cause: o });
			this.source = r;
		}
	};
	NoOwnerError = class extends Error {
		constructor() {
			super("");
		}
	};
	ContextNotFoundError = class extends Error {
		constructor() {
			super("");
		}
	};
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/constants.js
var REACTIVE_MANUAL_WRITE, REACTIVE_FRAME_READ, REACTIVE_MISSED_WAKE, REACTIVE_REASK, REACTIVE_STAGED_READ, REACTIVE_PROBED, REACTIVE_LANE_DIRTY, REACTIVE_LANE_READ, REACTIVE_SCREEN_READ, REACTIVE_PROBE_UNANSWERED, REACTIVE_WINDOW, REACTIVE_AHEAD, REACTIVE_RELEASE_AFTER, REACTIVE_OWNER_READS, CONFIG_HELD_FRAME, CONFIG_INPUTS_PUBLISHED, CONFIG_OVERRIDE, CONFIG_SLOT_NODE, CONFIG_STAGED_ERROR, CONFIG_GUESS, CONFIG_VERDICT, CONFIG_REDERIVE, CONFIG_LAGS, CONFIG_FRESH_READ, CONFIG_PROMOTED, CONFIG_FRAME, CONFIG_MOUNT_AHEAD, CONFIG_ASYNC, CONFIG_OWN_PROBE, CONFIG_AHEAD, NOT_PENDING, NO_SNAPSHOT, SUPPORTS_PROXY, defaultContext, $REFRESH, NewSet;
var init_constants = __esmMin((() => {
	REACTIVE_MANUAL_WRITE = 1024;
	REACTIVE_FRAME_READ = 2048;
	REACTIVE_MISSED_WAKE = 4096;
	REACTIVE_REASK = 8192;
	REACTIVE_STAGED_READ = 16384;
	REACTIVE_PROBED = 32768;
	REACTIVE_LANE_DIRTY = 65536;
	REACTIVE_LANE_READ = 1 << 17;
	REACTIVE_SCREEN_READ = 1 << 18;
	REACTIVE_PROBE_UNANSWERED = 1 << 19;
	REACTIVE_WINDOW = 1 << 21;
	REACTIVE_AHEAD = 1 << 20;
	REACTIVE_RELEASE_AFTER = 1 << 22;
	REACTIVE_OWNER_READS = 1 << 23;
	CONFIG_HELD_FRAME = 1 << 20;
	CONFIG_INPUTS_PUBLISHED = 1024;
	CONFIG_OVERRIDE = 2048;
	CONFIG_SLOT_NODE = 4096;
	CONFIG_STAGED_ERROR = 1 << 21;
	CONFIG_GUESS = 8192;
	CONFIG_VERDICT = 32768;
	CONFIG_REDERIVE = 16384;
	CONFIG_LAGS = 1 << 19;
	CONFIG_FRESH_READ = 65536;
	CONFIG_PROMOTED = 1 << 22;
	CONFIG_FRAME = 1 << 23;
	CONFIG_MOUNT_AHEAD = 1 << 24;
	CONFIG_ASYNC = 1 << 29;
	CONFIG_OWN_PROBE = 0x40000000;
	CONFIG_AHEAD = -0x80000000;
	NOT_PENDING = {};
	NO_SNAPSHOT = {};
	SUPPORTS_PROXY = typeof Proxy === "function";
	defaultContext = {};
	$REFRESH = Symbol("refresh");
	NewSet = Set;
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/owner.js
function markDisposal(e) {
	let n = e.pe;
	while (n) {
		n.R |= 32;
		markDisposal(n);
		n = n.Ge;
	}
}
/** Runs a cleanup or `unobserved` hook; a throw is collected, not raised. @internal */ function runCleanup(e) {
	try {
		e();
	} catch (e) {
		cleanupError ||= [e];
		schedule();
	}
}
/** Rethrows the error `runCleanup` collected, once; `drop` discards it. @internal */ function rethrowCleanupError(e) {
	const n = cleanupError;
	cleanupError = void 0;
	if (n && !e) throw n[0];
}
function disposeChildren(e, n = false, r) {
	const t = e.R;
	if (t & 64) return;
	if (n) {
		if (!r && e.T !== null && (e.T.me !== null || e.T.Le !== null)) disposeChildren(e, false, true);
		e.R = t | 64;
		if (e.X) {
			clearInFlight(e);
			if (e.m & 1 && e.T?.Re != null || t & 2048 || pendingNodes.length) schedule();
		}
	}
	let l = r ? e.T.me : e.pe;
	if (r) e.T.me = null;
	else e.pe = null;
	while (l) {
		l.l &= ~32;
		deleteFromHeap(l, dirtyQueue);
		clearDeps(l);
		l.Me = l;
		disposeChildren(l, true);
		l = l.Ge;
	}
	if (!r) e.be = 0;
	if (n && !r && !(t & 32) && e._parent !== null && !(e._parent.R & 64)) {
		const n = e.Me;
		const r = e.Ge;
		if (n !== null) n.Ge = r;
		else e._parent.pe = r;
		if (r !== null) r.Me = n;
		e.Me = null;
	}
	runDisposal(e, r);
	if (n && e.ze) {
		const n = e.ze;
		e.ze = void 0;
		runCleanup(n);
	}
}
function linkChild(e, n) {
	const r = e.pe;
	n.Me = null;
	n.Ge = r;
	if (r !== null) r.Me = n;
	e.pe = n;
}
function runDisposal(e, n) {
	const r = n ? e.T.Le : e.ke;
	if (!r) return;
	if (n) e.T.Le = null;
	else e.ke = null;
	if (Array.isArray(r)) for (let e = r.length - 1; e >= 0; e--) runCleanup(r[e]);
	else runCleanup(r);
}
function childId(e, n) {
	while (e.l & 4 && e._parent) e = e._parent;
	if (e.id != null) return formatId(e.id, n ? e.be++ : e.be);
	throw new Error();
}
/**
* Allocates and returns the next stable child id for `owner`. Used by
* hydration plumbing and `createUniqueId`. Not part of the user-facing API.
*
* @internal
*/ function getNextChildId(e) {
	return childId(e, true);
}
/**
* The id a freshly-created node inherits: an explicit `options.id` wins;
* transparent nodes share their parent's id; otherwise the parent's next
* child id is consumed (or `undefined` outside an id-carrying tree).
*/ function inheritId(e, n, r) {
	return e?.id ?? (n ? r?.id : r?.id != null ? getNextChildId(r) : void 0);
}
function formatId(e, n) {
	const r = n.toString(36), t = r.length - 1;
	return e + (t ? String.fromCharCode(64 + t) : "") + r;
}
/**
* Returns the current reactive **owner** — the lifecycle node that the next
* `cleanup()` / `onCleanup()` / `createSignal()` etc. will be attached to.
*
* Returns `null` if called outside any owner. Capture the owner with
* `getOwner()` and re-enter it later with `runWithOwner(owner, fn)` to attach
* disposables created from a callback (event handler, async resolution, etc.)
* back to a component's lifecycle.
*
* @example
* ```ts
* function defer<T>(fn: () => T) {
*   const owner = getOwner();
*   queueMicrotask(() => runWithOwner(owner, fn));
* }
* ```
*/ function getOwner() {
	return context;
}
/**
* Low-level: registers `fn` as a disposal callback on the current owner.
* Most code should use `onCleanup()` from `solid-js`, which adds dev-mode
* checks. `cleanup()` is the unchecked primitive used by internals; `owner`
* (internal) targets a specific owner's disposal list instead of the ambient
* one.
*/ function cleanup(e, n = context) {
	if (!n) return e;
	if (!n.ke) n.ke = e;
	else if (Array.isArray(n.ke)) n.ke.push(e);
	else n.ke = [n.ke, e];
	return e;
}
function disposeRootSelf(e = true) {
	disposeChildren(this, e);
	if (cleanupError && !globalQueue.Y) rethrowCleanupError();
}
/**
* Creates a fresh owner attached as a child of the current owner (or as a
* detached root if there is none). Used by framework internals to group
* cleanups; app code should use `createRoot()` (host a reactive scope outside
* a component) or `runWithOwner()` (re-enter a captured owner).
*
* @internal
*/ function createOwner(e) {
	const n = context;
	const r = e?.transparent ?? false;
	const t = {
		id: inheritId(e, r, n),
		l: r ? 4 : 0,
		R: 0,
		Qe: true,
		Ke: n?.Qe ? n.Ke : n,
		pe: null,
		Ge: null,
		Me: null,
		ke: null,
		A: n?.A || defaultContext,
		be: 0,
		T: null,
		_parent: n,
		dispose: disposeRootSelf
	};
	if (n) linkChild(n, t);
	return t;
}
/**
* Creates a reactive root — an owner scope with its own `dispose()`. A root
* created inside an existing owner is owned by it and is disposed when the
* parent is disposed; call `dispose()` to tear it down earlier. To create a
* root that outlives its creator, detach explicitly:
* `runWithOwner(null, () => createRoot(...))`. Pass `id` to seed hydration
* ids for the tree it owns.
*
* `dispose()` tears down every signal, memo, effect, and `onCleanup`
* registered inside the root.
*
* Use this to host long-lived reactive scopes outside of a component (custom
* controllers, app bootstrapping, tests). Inside a component, prefer
* letting Solid's component lifecycle own things.
*
* @example
* ```ts
* // At module level there is no owner, so this root lives until disposed.
* const dispose = createRoot(dispose => {
*   const [n, setN] = createSignal(0);
*   createEffect(() => n(), value => console.log(value));
*   setInterval(() => setN(x => x + 1), 1000);
*   return dispose;
* });
*
* // Later, to tear everything down:
* dispose();
*
* // Inside an owner (component, effect, another root), detach explicitly
* // if the root must outlive its creator:
* const detached = runWithOwner(null, () => createRoot(d => d));
* ```
*
* @description https://docs.solidjs.com/reference/solid-js/advanced/owner-introspection/create-root
*/ function createRoot$1(e, n) {
	const r = createOwner(n);
	return runWithOwner(r, e, disposeRootSelf.bind(r, true));
}
var cleanupError;
var init_owner = __esmMin((() => {
	init_constants();
	init_core();
	init_async();
	init_graph();
	init_heap();
	init_scheduler();
	;
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/scheduler.js
/** A transaction (listed here) or a lane (lanes.ts lists its own). */ function newTransaction(e, o = null) {
	const n = {
		ln: [],
		rn: [[], []],
		fn: [],
		eo: null,
		_parent: o,
		P: e,
		Pe: null,
		tt: 0,
		nt: false,
		nn: null,
		Ue: false,
		un: false,
		I: null
	};
	if (!e) transactions.push(n);
	return n;
}
function setPassLane(e) {
	passLane = e;
}
function joinPassTx(e, o) {
	if (globalQueue.Y && !o || flushTransaction !== null) return joinFuture(e);
	if (passTx === null) passTx = resolveTx(e);
	else merge$1(resolveTx(e), passTx);
	schedule();
}
/** The transaction holding a node (CONFIG_HELD set), resolved through
* merges; the path is compressed. */ function txOf(e) {
	return e.T.Re = resolveTx(e.T.Re);
}
/** `t` resolved through merges while it is still parked or open; null once
* it has landed. */ function liveTx(e) {
	e = resolveTx(e);
	return transactions.indexOf(e) !== -1 ? e : null;
}
function resolveTx(e) {
	while (e.eo !== null) e = e.eo;
	return e;
}
function joinFuture(e) {
	if (laneStageHook && e?.P) return;
	const o = e && liveTx(e), n = flushTransaction;
	if (n === null) {
		if (e === null || o) flushTransaction = o || newTransaction(false);
	} else if (o) merge$1(o, n);
	if (!globalQueue.Y) schedule();
}
function merge$1(e, o) {
	e = resolveTx(e);
	o = resolveTx(o);
	if (e === o || e.P || o.P) return;
	if (observeFlightHook && adopter) adopted.push(e, o.nt);
	e.eo = o;
	o.tt += e.tt;
	o.nt ||= e.nt;
	append(o.ln, e.ln);
	append(o.rn[0], e.rn[0]);
	append(o.rn[1], e.rn[1]);
	append(o.fn, e.fn);
	if (e.I !== null) append(o.I ??= [], e.I);
	transactions.splice(transactions.indexOf(e), 1);
}
/** A15: a hold is a property of the async node — observed pending by a
* render reader. A transaction is blocked while a node it holds, in flight,
* has one: a pending render effect (the frame itself), or a pending held
* node a render effect reads. A stale reader served the committed value
* never went pending, but derives from the flight all the same (#3494) and
* is still linked to it; a memo between them is pending, and held, too — so
* one hop of `_subs` is the chain. Reads of the reader's LAST pass only (the
* link's generation is the pass's): a tail kept for A30 — the committed
* frame's dependency, awaiting the run that retires it — is not a read of
* the flight, and a reader that stopped reading releases it (O3, #3494).
* An errored pass (NotReady included) did not stop: it never got there, and
* its full list stands (A30) — the reads it did not reach still observe. A
* flight nobody renders holds nothing (A29). Only the nodes `t` still owns
* count: one a lane took over since is the lane's to wait on. A guess whose
* own truth is in flight blocks the lane's parent, not the lane — it stands
* in for the flight (A17: "visible until its own fetch settles"). */ function blocked(e) {
	return e.tt !== 0 || blockedBy(e.ln, e) || !!lanesBlockedHook?.(e);
}
/** `own`: the pending node's filter (`ownFlights` passes `ownSource`) — a
* parameter, not a flag, so a build without lanes or guesses (the only
* callers of `ownFlights`) does not retain `ownSource`. */ function blockedBy(e, o, n) {
	for (let t = 0; t < e.length; t++) {
		const l = e[t];
		if (!(l.m & 1) || l.R & 64 || l.l & 8192 || l.T.Re !== null && txOf(l) !== o || n && !n(l, o) || guessing && o.P && l.T.se && reasks(l)) continue;
		if (l.i === 1) {
			if (!(observeFlightHook && l.l & -0x80000000 && !o.P) && onScreen(l, judge ?? o)) return true;
			continue;
		}
		for (let e = l.o; e !== null; e = e.t) {
			const n = e.u;
			if ((n.i === 1 && n.m & 1 && !(observeFlightHook && n.l & -0x80000000 && !o.P) || n.R & 2048 || n.l & 16384 && n.m === 1) && (e.Ne === n.de || n.T?.U != null) && !(n.R & 64) && onScreen(n, judge ?? o)) return true;
		}
	}
	return false;
}
/** A frame reader whose say counts for `t`'s hold — `t` the transaction
* being judged: not a zombie whose removal `t` stages (A15 #3463: a re-ask
* in the unmount frame lands its pending on the zombie it unmounts — the
* compiled <Show> of #3372; a zombie blocks every other judgment while it
* is visible, a lane's reveal included: only the commit that disposes it
* makes its say moot), and not behind a fallback (A33: a boundary showing its fallback is the display of
* everything under it, so a reader there is not on screen and holds
* nothing — boundaries.ts). */ function onScreen(e, o) {
	return !hiddenHook?.(e) && !(e.R & 32 && removalStagedBy(e, o));
}
/** A15 (#3463): a reader whose removal is staged — a zombie, parked by a
* pass awaiting its commit — is still on screen and live for every hold,
* except the transaction staging its removal: for that one its say is moot
* (done, and the commit disposes it; not done, and it stays parked). The
* staging transaction is the one holding the pass that parked the frame:
* the nearest non-zombie ancestor. */ function removalStagedBy(e, o) {
	while (e?.R & 32) e = e._parent;
	return e?.l & 256 && e.T?.Re != null && txOf(e) === resolveTx(o);
}
function heldTrim(e) {
	heldTrims.push(e);
}
function deferZombie(e) {
	deleteFromHeap(e, dirtyQueue);
	e.R &= -4;
	deferredZombies.push(e);
}
/** Put a staged node in a transaction: flagged, stamped, on its landing
* list. */ function holdNode(e, o) {
	e.l |= 256;
	list(e, o);
}
/** Put a node on a transaction's list, once: a node's `_transaction` is the
* transaction whose `_nodes` it is on (every site that sets one does the
* other), so a re-pass, a re-landing or a re-staging adds nothing. */ function list(e, o) {
	const n = ext(e);
	if (n.Re === o) return;
	n.Re = o;
	o.ln.push(e);
}
/** Hold the (uncommitted) frame under a held pass: every computed in the
* live child chain, recursively. Plain owners are walked through, not held
* — nothing reads or re-passes them. Once per park, over the parked frames
* only; recomputes pay nothing for it. A lane's node in the frame (listed on
* a lane: a verdict reader broken out of this very hold — display-ahead — or
* a derivation of a guess, CONFIG_OVERRIDE; a lane pass's effect) is the
* lane's, as the seam's own loop has it: "lane work never makes its node
* transaction work" (A15, #3698). Re-listed here it would carry the lane's
* value on the transaction's list, where the landing nulls its transaction
* and `dissolveLane` no longer finds it — a lane node with no lane, which the
* next read of it trips over (`laneRead` → `txOf`). Its frame is the lane's
* too (ruling A: a lane pass's children are the lane's), revealed and
* retired at the lane's seam. */ function holdFrame(e, o) {
	for (let n = e.pe; n !== null; n = n.Ge) {
		if (n.T?.Re?.P) continue;
		if (n.X !== void 0) {
			if (!(n.l & 256)) holdNode(n, o);
			n.l |= CONFIG_HELD_FRAME;
		}
		holdFrame(n, o);
	}
}
/** `n` leaves the hold it was staged in: its next pass publishes mainline. */ function unhold(e) {
	e.T.Re = null;
	e.l &= ~256;
}
function schedule() {
	if (halted) {
		notifyHalted();
		return;
	}
	if (scheduled) return;
	scheduled = true;
	if (!syncDepth && !globalQueue.Y) queueMicrotask(flush);
}
function haltReactivity(e) {
	if (halted) return;
	halted = true;
	rethrowCleanupError(true);
	let o = HALTED;
	const n = e !== void 0 && globalThis.reportError;
	n || e === void 0 ? console.error(o) : console.error(o, e);
	n && n(e);
}
function notifyHalted() {
	if (haltNotified) return;
	haltNotified = true;
	console.error(HALTED);
}
/** A15's stale readers: a frame whose LAST pass read a held node as
* committed re-derives on the landed world — next round, after the commits.
* One re-derived since (any later pass cleared the bit: in the transaction,
* or without the held read) owes nothing. A run this transaction stashed
* for it is void (#3322: an effect has one value slot, and the stale pass
* overwrote the value that run was for) — the re-derivation's run replaces
* it. Truthy when an effect re-derives (`land`). */ function reruns(e) {
	let o;
	for (let n = 0; n < e.fn.length; n++) {
		const t = e.fn[n];
		const l = t.T?.U?.source;
		if (t.R & 64 || t.m & 2 && (t.i || !(t.l & 8388608)) && l !== t && (l?.m ?? 2) & 2) continue;
		if (t.R & 2048 || observeFlightHook && t.l & 32768) {
			o = 1;
			if (!e.P) t.R &= ~REACTIVE_FRAME_READ;
			t.Ae = false;
			for (let e = t.pe; e !== null; e = e.Ge) if (e.i) e.Ae = false;
			laneAdoptHook?.(t);
			enqueueSub(t);
		}
	}
	e.fn.length = 0;
	return o;
}
/** The landing: the held frame becomes the frame. */ function land(e) {
	const o = reruns(e);
	if (releaseMarksHook && e.I !== null) releaseMarksHook(e.I);
	for (let o = 0; o < e.ln.length; o++) {
		const n = e.ln[o];
		if (n.T.Re === null || txOf(n) !== e) continue;
		n.T.Re = null;
		commitPendingNode(n);
	}
	if (o) globalQueue.rn[1].push(() => releaseQueues(e));
	else releaseQueues(e);
}
/** The held runs join this flush's effect phase after its own runs (the
* landing's re-passes, in height order): the frame's effects run as one
* pass would have queued them — a shell re-derived at the landing before a
* boundary swap held since the write (#3540's log order). */ function releaseQueues(e) {
	for (let o = 0; o < 2; o++) {
		append(globalQueue.rn[o], e.rn[o]);
		e.rn[o] = [];
	}
}
/** `a.push(...b)` without the argument-count limit. */ function append(e, o) {
	for (let n = 0; n < o.length; n++) e.push(o[n]);
}
/** A15's stale reader: `c` was served the committed value of a node `t`
* holds (a render effect, a verdict reader, lane work) and is re-derived
* after `t`'s landing (`_reruns`). Called per read of a held node, so `t`'s
* list holds one entry per such read, not one per pass: `reruns` re-runs the
* reader at its first entry and skips the rest by the cleared flag. (A dedupe
* here costs ~17-30 B minified in every client bundle, which the 10 KB
* compiled floor cannot take; the repeats are inert and short-lived — the
* list empties at the landing.) */ function staleReader(e, o) {
	o.fn.push(e);
	e.R |= REACTIVE_FRAME_READ;
}
function queuePendingNode(e) {
	pendingNodes.push(e);
	if (!globalQueue.Y) markUnflushedStaged();
}
function bumpNotifyEpoch() {
	notifyEpoch++;
}
function insertSubs(e) {
	e.we = notifyEpoch;
	const n = (e.l & 512) !== 0 && e.T?.De !== void 0;
	for (let o = e.o; o !== null; o = o.t) {
		const t = o.u;
		if (t.R & 4 && o.Ne === t.de && (o !== t._ || !e.X)) t.R |= REACTIVE_MISSED_WAKE;
		if (n && t.l & 8) {
			t.R |= 256;
			continue;
		}
		enqueueSub(t);
		if (t.R & 8388608) markNode(t._parent, 1);
	}
}
/** Every flight `c` waits on is a `refresh()` re-ask (`_reask`): its own,
* with no sources, or each source's, through a source that waits on
* another's flight (a projection over the re-asked memo, #4824). The
* propagated copies can form a cycle: two keyed projections whose derives
* each read a row lent from the other's store are each pending on the
* other's derive (D-1, D-9: a read of a pending leaf is pending on it), and
* both on the real flight (#4969). A source already walked adds no flight of
* its own; the flights at the ends of the walk decide. */ function reasks(e, o = new NewSet()) {
	return [...e.T.se ?? [e]].every((n) => n === e ? n.T.Ve : o.has(n) || (o.add(n), reasks(n, o)));
}
/** Lane work re-staged (lanes.ts; `recompute`): the node's subscribers are
* notified (`insertSubs`), and the lane's members among them re-derive as
* the lane's work (REACTIVE_LANE_DIRTY), their runs held with it — not as
* stale readers republishing the committed view (#3460). `l` is a lane, so
* it has a parent. A render effect on no lane is marked too: inert for its
* pass (`recompute` seats a lane only from its own `_x`), it is a live
* write if the effect becomes a zombie later this flush — an
* on-screen reader whose removal an adopted write stages follows the lane
* (the lane-membership ruling, 2026-10-05; `_update`).
*
* A render effect re-run by a verdict memo's change (`createMemo(() =>
* latest(x))`, CONFIG_VERDICT) is the verdict reader the same read inline
* makes it, for that pass (F-6; D-26 `[s(), L()]`, #4284): a frame reader
* of its other reads — a staging's screen, a flight's committed value. One
* an earlier propagation this flush seated in another lane leaves that
* seat: its pass starts from the frame's, as the inline effect's does, and
* `laneRead` re-derives it on the screen if that lane holds (`entered`). */ function laneDirty(e, o) {
	insertSubs(e);
	for (let n = e.o; n !== null; n = n.t) {
		const t = n.u;
		let l = t.T?.Re, s = t.i === 1;
		if ((t.m & (1 | 4)) === 1 && !(t.l & 2048) && (reasks(t) || !t.i && l && !l.P && resolveTx(l) === resolveTx(o._parent))) list(t, l = o);
		if (s && e.l & 32768) t.l |= CONFIG_VERDICT, t.R &= ~REACTIVE_LANE_DIRTY;
		if (l?.P ? sameLane(l, o) || t.R & 32 : t.i) t.R |= REACTIVE_LANE_DIRTY;
	}
}
/** An effect owes a run: marked, and its bound runner queued in its phase. */ function queueEffectRun(e) {
	e.Ae = true;
	globalQueue.enqueue(e.i, e.W ??= GlobalQueue.q.bind(null, e));
}
/** One lane, or two of one link group (#3335): one reveal unit. */ function sameLane(e, o) {
	return e === o || e.nn !== null && e.nn === o.nn;
}
/** A staged value becomes the node's value: truthy when one was staged. */ function applyStaged(e) {
	return e.ue !== NOT_PENDING && (e.le = e.ue, e.ue = NOT_PENDING);
}
function superseded(e) {
	return !(e.m & 4) && !!e.T?.Ee && !e.T.Ve && (e.ue = NOT_PENDING, true);
}
function commitPendingNode(e) {
	if (!e.X) {
		e.l &= -385;
		applyStaged(e);
		return;
	}
	const o = (e.m & 1) !== 0 && (e.ue === NOT_PENDING || superseded(e));
	const n = e.l & CONFIG_STAGED_ERROR;
	if (!o && e.T) e.T.Te = null;
	e.l = o ? e.l & -1048833 | CONFIG_INPUTS_PUBLISHED : e.l & -3147137;
	if (n) {
		const o = e.ue;
		e.ue = NOT_PENDING;
		e.ie = clock + 1;
		notifyStatus(e, 2, o);
	} else if (applyStaged(e)) {
		e.m &= ~4;
		if (e.T != null) e.T.Ve = false, e.T.je = NOT_PENDING;
		if (e.i && e.i !== 3) queueEffectRun(e);
	}
	e.Ie = false;
	e.R &= ~REACTIVE_MANUAL_WRITE;
	if (e.T?.U == null) trimStaleDeps(e);
	if (!(e.m & 1)) e.m &= ~4;
	if (!o && e.T != null && (e.T.me !== null || e.T.Le !== null)) GlobalQueue.Ce(e, false, true);
}
function commitPendingNodes() {
	for (let e = 0; e < pendingNodes.length; e++) {
		const o = pendingNodes[e];
		if (!(o.l & (2048 | 256))) commitPendingNode(o);
	}
	pendingNodes.length = 0;
}
function flush(e) {
	if (actionDepth > 0) return e ? e() : void 0;
	if (e) {
		syncDepth++;
		try {
			return e();
		} finally {
			try {
				flush();
			} finally {
				syncDepth--;
			}
		}
	}
	if (globalQueue.Y) return;
	if (halted) return;
	while (scheduled) globalQueue.flush();
	rethrowCleanupError();
}
function runQueue(e, o) {
	for (let n = 0; n < e.length; n++) e[n](o);
}
var laneReadHook, laneStageHook, laneOutcomeHook, laneWriteHook, applyGuessesHook, laneSeamsHook, laneCorrectionsHook, endLanesHook, lanesBlockedHook, laneAdoptHook, laneServedHook, guessing, catchHook, freshHook, hiddenHook, boundarySeamHook, heldRunHook, storeParkHook, storeCommitHook, releaseMarksHook, releaseAmbientMarksHook, observeFlightHook, holdWorkHook, stageMarkHook, keepReadersHook, attachHook, holdStagingHook, revertHook, passHook, wireExternalSourceHook, externalUntrackHook, transactions, passLane, flushTransaction, passTx, adopted, judge, heldTrims, deferredZombies, dirtyQueue, clock, scheduled, halted, haltNotified, syncDepth, actionDepth, question, MAINLINE_QUESTION, HALTED, GlobalQueue, pendingNodes, heldRewrites, stagedReaders, notifyEpoch, globalQueue;
var init_scheduler = __esmMin((() => {
	init_constants();
	init_async();
	init_core();
	init_graph();
	init_heap();
	init_owner();
	laneReadHook = null;
	laneStageHook = null;
	laneOutcomeHook = null;
	laneWriteHook = null;
	applyGuessesHook = null;
	laneSeamsHook = null;
	laneCorrectionsHook = null;
	endLanesHook = null;
	lanesBlockedHook = null;
	laneAdoptHook = null;
	laneServedHook = null;
	guessing = false;
	catchHook = null;
	freshHook = null;
	hiddenHook = null;
	boundarySeamHook = null;
	heldRunHook = null;
	storeParkHook = null;
	storeCommitHook = null;
	releaseMarksHook = null;
	releaseAmbientMarksHook = null;
	observeFlightHook = null;
	holdWorkHook = null;
	stageMarkHook = null;
	keepReadersHook = null;
	attachHook = null;
	holdStagingHook = null;
	revertHook = null;
	passHook = null;
	wireExternalSourceHook = void 0;
	externalUntrackHook = void 0;
	transactions = [];
	passLane = null;
	flushTransaction = null;
	passTx = null;
	adopted = [];
	judge = null;
	heldTrims = [];
	deferredZombies = [];
	dirtyQueue = {
		et: new Array(2e3).fill(void 0),
		p: false,
		Fe: 0,
		Et: 0
	};
	clock = 0;
	scheduled = false;
	halted = false;
	haltNotified = false;
	syncDepth = 0;
	actionDepth = 0;
	question = 0;
	MAINLINE_QUESTION = 0x7fffffff;
	HALTED = "[REACTIVITY_HALTED]";
	GlobalQueue = class GlobalQueue {
		rn = [[], []];
		Y = false;
		flush() {
			if (this.Y) return;
			this.Y = true;
			resyncUnflushedCompanions();
			passLane = null;
			passTx = null;
			try {
				sweepDormant();
				if (revertHook) revertHook();
				runHeap(dirtyQueue, GlobalQueue._e);
				this.settle();
				clock++;
				scheduled = dirtyQueue.Et >= dirtyQueue.Fe || pendingNodes.length !== 0;
				this.run(1);
				this.run(2);
			} finally {
				this.Y = false;
				passTx = null;
			}
		}
		/** L2 — the seam: end of the pure phase. Commit this flush's staged nodes,
		* or park them with the transaction the flush joined; then land every
		* transaction no frame is waiting on. The landing flush is an ordinary
		* flush: the settle walk (async.ts) re-ran the parked readers in its pure
		* phase, and here no flight the transaction holds has a frame deriving
		* from it (`blocked`). */ settle() {
			if (laneCorrectionsHook?.()) runHeap(dirtyQueue, GlobalQueue._e);
			const e = flushTransaction;
			flushTransaction = null;
			applyGuessesHook?.(e);
			const o = e !== null && !e.P ? resolveTx(e) : null;
			if (o !== null) {
				const e = pendingNodes.length;
				for (let n = 0; n < e; n++) {
					const e = pendingNodes[n];
					if (!(e.l & (256 | 2048)) && (e.T === null || e.T.Re === null || !e.T.Re.P)) {
						if (e.ue === NOT_PENDING && e.m & 4 && e.i !== 1) continue;
						if (e.ue !== NOT_PENDING && !(e.m & (1 | 4)) && e.T?.me == null && e.T?.Le == null && !e.T?.Te && isSame(e, e.le, e.ue)) {
							e.ue = NOT_PENDING;
							e.l &= ~128;
							continue;
						}
						holdNode(e, o);
					}
					if (e.l & 128) holdFrame(e, o);
				}
				pendingNodes.length = 0;
				storeParkHook?.(o);
				const n = deferredZombies.splice(0);
				if (observeFlightHook) {
					n.sort((e, o) => e.he - o.he);
					for (const e of n) {
						const o = e.o;
						if ((e.R & (64 | 32)) === 32 && e.l & 32768 && !(o && o.u === e._parent && !o.t)) recompute(e);
					}
				}
			} else {
				commitPendingNodes();
				for (let e = 0; e < heldTrims.length; e++) {
					const o = heldTrims[e];
					if (o.T?.U == null && !o.Ae) trimStaleDeps(o);
				}
			}
			if (heldTrims.length) heldTrims.length = 0;
			const n = this.rn;
			let t = null;
			if (laneSeamsHook) {
				this.rn = t = [[], []];
				laneSeamsHook(o);
				if (stagedReaders.length) stagedReaders.length = 0;
			}
			this.rn = [[], []];
			for (let e = transactions.length - 1; e >= 0; e--) {
				const o = transactions[e];
				if (blocked(o)) continue;
				if (flushTransaction && resolveTx(flushTransaction) === o) flushTransaction = null;
				transactions.splice(e, 1);
				endLanesHook?.(o);
				land(o);
				e = transactions.length;
			}
			storeCommitHook?.();
			const l = o && liveTx(o);
			releaseAmbientMarksHook?.(l);
			const s = l !== null;
			for (let e = 0; e < 2; e++) {
				if (s) append(l.rn[e], n[e]);
				this.rn[e] = s || t?.[e].length || this.rn[e].length ? (t ? t[e] : []).concat(s ? [] : n[e], this.rn[e]) : n[e];
			}
			if (deferredZombies.length !== 0) {
				const e = deferredZombies.splice(0).sort((e, o) => e.he - o.he);
				for (let o = 0; o < e.length; o++) if (!(e[o].R & 64)) recompute(e[o]);
			}
			boundarySeamHook?.();
		}
		run(e) {
			const o = this.rn[e - 1];
			if (o.length) {
				this.rn[e - 1] = [];
				runQueue(o, e);
			}
		}
		enqueue(e, o, n = passLane) {
			if (e) (n?.P ? n : this).rn[e - 1].push(o);
			schedule();
		}
		/** Status reaching the root: pending is absorbed (the root mount defers —
		* dev records it for the ASYNC_OUTSIDE_LOADING_BOUNDARY FYI); an error is
		* unhandled (`false` → the caller halts).
		*
		* L2: this is where a transaction is registered. Pending that reaches an
		* observer (a render effect: the frame) is a frame that cannot show — the
		* flush parks, and the transaction waits on the flight while a frame
		* derives from it (`blocked`). Pending nobody observes holds nothing: a
		* memo in flight that no frame reads is not a frame waiting. (Base: the
		* queue's `_asyncReporters`, INV-3's one registration site.)
		*
		* A boundary between the observer and the root (boundaries.ts) is asked
		* first: a fallback catches what is not ready under it, and the root
		* never hears of it. */ notify(e, o, n, t) {
			if (catchHook?.(e, n & o, t)) return true;
			if (o & 1) {
				if (n & 1) {
					if (passLane === null) joinFuture(null);
				}
				return true;
			}
			return false;
		}
	};
	pendingNodes = [];
	heldRewrites = [];
	stagedReaders = [];
	notifyEpoch = 0;
	globalQueue = new GlobalQueue();
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/heap.js
/**
* Schedule one subscriber to re-run on the next flush: inserted into the
* dirty heap with the `_min` cursor pulled down. Tracked effects ride the
* heap too — the heap visit is their (empty) compute phase, which hands the
* callback to the user queue once the pass has committed (see
* GlobalQueue._update, #3291).
*/ function enqueueSub(e) {
	if (dirtyQueue.Fe > e.he) dirtyQueue.Fe = e.he;
	insertIntoHeap(e, dirtyQueue);
}
function actualInsertIntoHeap(e, t) {
	const E = (e._parent?.Qe ? e._parent.Ke?.he : e._parent?.he) ?? -1;
	if (E >= e.he) e.he = E + 1;
	const n = e.he;
	const I = t.et[n];
	if (I === void 0) t.et[n] = e;
	else {
		const t = I.We;
		t.ve = e;
		e.We = t;
		I.We = e;
	}
	if (n > t.Et) t.Et = n;
}
function insertIntoHeap(e, t) {
	let E = e.R;
	if (E & (8 | 4)) return;
	if (E & 1) e.R = E & -4 | 2 | 8;
	else {
		e.R = E | 8;
		if (t.p) markNode(e);
	}
	if (!(E & 16)) actualInsertIntoHeap(e, t);
}
function insertIntoHeapHeight(e, t) {
	let E = e.R;
	if (E & (8 | 4 | 16)) return;
	e.R = E | 16;
	actualInsertIntoHeap(e, t);
}
function deleteFromHeap(e, t) {
	const E = e.R;
	if (!(E & (8 | 16))) return;
	e.R = E & -25;
	const n = e.he;
	if (e.We === e) t.et[n] = void 0;
	else {
		const E = e.ve;
		const I = t.et[n];
		const i = E ?? I;
		if (e === I) t.et[n] = E;
		else e.We.ve = E;
		i.We = e.We;
	}
	e.We = e;
	e.ve = void 0;
}
function markHeap(e) {
	if (e.p) return;
	e.p = true;
	for (let t = 0; t <= e.Et; t++) for (let E = e.et[t]; E !== void 0; E = E.ve) if (E.R & 8) markNode(E);
}
function markNode(e, t = 2) {
	const E = e.R;
	if ((E & (1 | 2)) >= t) return;
	e.R = E & -4 | t;
	for (let t = e.o; t !== null; t = t.t) markNode(t.u, 1);
}
function runHeap(e, t) {
	e.p = false;
	for (e.Fe = 0; e.Fe <= e.Et; e.Fe++) {
		let E = e.et[e.Fe];
		while (E !== void 0) {
			if (E.R & 8) t(E);
			else adjustHeight(E, e);
			E = e.et[e.Fe];
		}
	}
	e.Et = 0;
}
function adjustHeight(e, t) {
	deleteFromHeap(e, t);
	let E = e.he;
	for (let t = e.C; t; t = t.G) {
		const e = t.S;
		if (e.X && e.he >= E) E = e.he + 1;
	}
	if (e.he !== E) {
		e.he = E;
		liftOwned(e, E);
		for (let E = e.o; E !== null; E = E.t) if (E.u !== e._parent) insertIntoHeapHeight(E.u, t);
	}
}
/**
* A raised node's owned computations (through roots) move above it (#4848).
* The heap places a node above its direct owner only, at insert, so an owner
* raised after its children's birth left a grandchild at or below it, to run
* before the owner whose run disposes it. Paid when a height changes, never
* per insert. A child waiting in the heap keeps its seat this pass (its next
* insert lifts it above its owner); what it owns moves either way.
*/ function liftOwned(e, t) {
	for (let E = e.pe; E; E = E.Ge) if (E.Qe) liftOwned(E, t);
	else if (E.he <= t) {
		const e = E.R & (8 | 16);
		deleteFromHeap(E, dirtyQueue);
		E.he = t + 1;
		if (e) (e & 8 ? insertIntoHeap : insertIntoHeapHeight)(E, dirtyQueue);
		liftOwned(E, t + 1);
	}
}
var init_heap = __esmMin((() => {
	init_constants();
	init_scheduler();
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/graph.js
function unlinkSubs(e) {
	const n = e.S;
	const l = e.G;
	const o = e.t;
	const s = e.en;
	if (o !== null) o.en = s;
	else n.Ze = s;
	if (s !== null) s.t = o;
	else {
		n.o = o;
		if (o === null) {
			if (n.l & 4096) slotUnobservedHook(n);
			else if (n.T?.Ye) runCleanup(n.T.Ye);
			n.X && n.l & 32 && !(n.R & 32) && !(n.m & 1) && (deferredReleases ? deferredReleases.push(n) : unobserved(n));
		}
	}
	return l;
}
function trimStaleDeps(e) {
	const n = e._;
	let l = n !== null ? n.G : e.C;
	if (l !== null) {
		do
			l = unlinkSubs(l);
		while (l !== null);
		if (n !== null) n.G = null;
		else e.C = null;
	}
}
function clearDeps(e) {
	if (e.C) {
		e._ = null;
		trimStaleDeps(e);
	}
}
function unobserved(e) {
	deleteFromHeap(e, dirtyQueue);
	clearDeps(e);
	disposeChildren(e, true);
}
function sweepDormant() {
	if (dormantNodes.size === 0) return;
	for (const e of dormantNodes) if (!e.o && e.l & 32 && !(e.m & 1) && !(e.R & (64 | 32))) unobserved(e);
	dormantNodes.clear();
}
/** Truthy when it reuses the link `sub`'s last pass made: a re-read. */ function link(e, n) {
	const l = n._;
	if (l !== null && l.S === e) return;
	let o = null;
	const s = n.R & 4;
	if (s) {
		o = l !== null ? l.G : n.C;
		if (o !== null && o.S === e) {
			o.Ne = n.de;
			return n._ = o;
		}
	}
	const r = e.Ze;
	if (r !== null && r.u === n && (!s || r.Ne === n.de)) return;
	const t = n._ = e.Ze = {
		S: e,
		u: n,
		G: o,
		en: r,
		t: null,
		Ne: n.de
	};
	if (l !== null) l.G = t;
	else n.C = t;
	if (r !== null) r.t = t;
	else e.o = t;
	bumpNotifyEpoch();
}
var slotUnobservedHook, deferredReleases, deferReleases, dormantNodes;
var init_graph = __esmMin((() => {
	init_constants();
	init_heap();
	init_owner();
	init_scheduler();
	;
	deferredReleases = null;
	deferReleases = (e) => deferredReleases = e;
	dormantNodes = new NewSet();
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/async.js
function addPendingSource(e, n) {
	if (e.T?.se?.has(n)) return false;
	(ext(e).se ??= new NewSet()).add(n);
	return true;
}
function removePendingSource(e, n) {
	const t = e.T?.se;
	if (!t?.delete(n)) return false;
	if (!t.size) e.T.se = void 0;
	return true;
}
function clearInFlight(e) {
	if (e.T !== null) e.T.Ee = null;
}
function clearPendingSources(e) {
	if (e.T !== null) e.T.se = void 0;
}
function retryReaches(e, n) {
	for (let t = e.C; t; t = t.G) {
		const e = t.S;
		if (!(e.R & 64) && (e === n ? e.m & 1 : e.T?.se?.has(n))) return true;
	}
	return false;
}
/** Park a loading-window node on an unready source: registered for the
* source's settle, with no visible pending and no propagation. */ function parkLoadingWindow(e, n) {
	ext(e).fe = true;
	if (n.source) addPendingSource(e, n.source);
	if (!(e.m & 2)) setPendingError(e, n.source, n);
}
function setPendingError(e, n, t) {
	if (!n) {
		if (e.T !== null) e.T.U = null;
		return;
	}
	const r = t instanceof NotReadyError && t.source === n ? t : e.T?.U;
	ext(e).U = r instanceof NotReadyError && r.source === n ? r : new NotReadyError(n);
}
function forEachDependent(e, n) {
	for (let t = e.o; t !== null; t = t.t) n(t.u, t);
}
/** Depth first. `fn` sees every arrival (`seen` on a diamond's second);
* returning false leaves the node unmarked so a later branch may walk it. */ function walkDependents(e, n) {
	const t = new NewSet();
	const visit = (e) => {
		const r = t.has(e);
		if (n(e, r) !== false && !r) {
			t.add(e);
			forEachDependent(e, visit);
		}
	};
	forEachDependent(e, visit);
}
function releaseIfSettledUnobserved(e) {
	if (e.X && e.l & 32 && !e.o && !(e.R & 32) && !(e.m & 1)) e.R & 8 ? e.R |= REACTIVE_RELEASE_AFTER : unobserved(e);
}
function releaseSettledDependents(e) {
	let n;
	walkDependents(e, (e, t) => {
		if (!t && !e.o && e.l & 32) (n ??= []).push(e);
	});
	if (n) for (const e of n) releaseIfSettledUnobserved(e);
}
/** An error a held node's pass found is an answer of that frame, staged like
* a value and published at the commit (D-41). Not for a lane pass, nor a
* node born held. Returns whether it was staged. */ function stageError(e, n, t) {
	if (!(e.l & 256 || t && e.R & 16384 && globalQueue.Y && !e.rr) || passLane) return false;
	clearPendingSources(e);
	if (e.T) e.T.fe = false;
	if (!((e.m &= 2 | 4) & 2)) setPendingError(e);
	e.ue = n instanceof StatusError ? n : new StatusError(e, n);
	e.l |= 128 | CONFIG_STAGED_ERROR;
	settlePendingSource(e);
	schedule();
	return true;
}
function settleErroredDependents(e, n) {
	let t = false;
	walkDependents(e, (e, r) => {
		if (!r && e.T?.U === n) {
			enqueueSub(e);
			t = true;
		}
	});
	if (t) schedule();
}
function settlePendingSource(e, n = e) {
	removePendingSource(e, n);
	let t = false;
	let r;
	walkDependents(e, (o, s) => {
		if (s || n !== e && retryReaches(o, n) || !removePendingSource(o, n)) return holdWorkHook && (o.l & 32768 ? enqueueSub(o) : stageMarkHook(o, e)), false;
		o.ie = clock;
		const i = o.T?.se?.values().next().value;
		const f = o.m & 2;
		if (i) {
			if (!f) setPendingError(o, i);
		} else {
			o.m &= ~1;
			if (!f) setPendingError(o);
			if (o.l & 256 && !(n.m & 1)) joinFuture(txOf(o));
			if (o.T?.fe) {
				enqueueSub(o);
				t = true;
			} else if (storeParkHook) o.rr?.st();
			if (o.T !== null) o.T.fe = false;
			if (!o.o && o.l & 32) (r ??= []).push(o);
			stageMarkHook?.(o, e);
		}
	});
	if (r) for (const e of r) releaseIfSettledUnobserved(e);
	if (t) schedule();
}
function isThenable(e) {
	return e != null && typeof e === "object" && typeof e.then === "function";
}
function releaseFlightTeardown(e) {
	const n = e.T?.Se;
	if (n != null) {
		e.T.Se = null;
		n();
	}
}
function handleAsync(e, n, t, r) {
	let o = false;
	let s = false;
	if (typeof n === "object" && n !== null) untrack(() => {
		o = n[Symbol.asyncIterator];
		s = !o && isThenable(n);
	});
	if (!s && !o) {
		if (e.T !== null) {
			e.T.Ee = null;
			if (holdWorkHook) e.l &= ~CONFIG_ASYNC;
		}
		e.Ie = false;
		return n;
	}
	ext(e).Ee = n;
	if (holdWorkHook) e.l |= CONFIG_ASYNC;
	e.T.ce = question || 0x7fffffff;
	e.T.se = void 0;
	let i;
	const handleError = (t) => {
		if (e.T?.Ee !== n) return;
		let o = t instanceof NotReadyError;
		if (o && e.Ie) {
			clearInFlight(e);
			parkLoadingWindow(e, t);
			e.ie = clock;
			return;
		}
		if (o || !stageError(e, t)) {
			notifyStatus(e, o ? 1 : 2, t);
			if (!o) disposeChildren(e, false, true);
		}
		if (o) settlePendingSource(e);
		e.ie = clock;
		if (!o) releaseSettledDependents(e);
		r?.(t, o);
	};
	const asyncWrite = (r, o) => {
		if (e.T?.Ee !== n) return;
		if (e.R & 2 && !(holdWorkHook && e.m & 4)) return;
		const s = holdWorkHook && pendingNodes.some((e) => e.ue !== NOT_PENDING);
		const i = e.m & 4;
		landStatus(e);
		if (t) {
			if (!t(r, i, handleError)) return;
		} else setSignal(e, () => r);
		if (e.ue === NOT_PENDING) {
			e.Ie = false;
			trimStaleDeps(e);
		}
		settlePendingSource(e);
		schedule();
		if (o || !s) flush();
		o?.();
	};
	const settleAutodispose = () => {
		if (e.l & 32 && !e.o && !(e.m & 1)) {
			unobserved(e);
			return true;
		}
		return false;
	};
	const consumeIterator = (t, r) => {
		const o = t[Symbol.asyncIterator]();
		let s = false;
		let f = false;
		let u = !r;
		const close = () => {
			if (f) return;
			f = true;
			try {
				const e = o.return?.();
				if (isThenable(e)) e.then(void 0, () => {});
			} catch {}
		};
		cleanup(close, r);
		ext(e).Se = close;
		const iterateOrRelease = () => {
			try {
				if (!settleAutodispose()) iterate();
			} catch (e) {
				handleError(e);
			}
		};
		const iterate = () => {
			let t, r, l = false, a = false, S = true;
			const E = o.next();
			(isThenable(E) ? E : { then: (e) => void e(E) }).then((r) => {
				if (S && u) {
					t = r;
					l = true;
					if (r.done) f = true;
				} else if (e.T?.Ee !== n) return;
				else if (!r.done) {
					s = true;
					asyncWrite(r.value, iterateOrRelease);
				} else {
					f = true;
					if (s) {
						schedule();
						flush();
					} else asyncWrite(void 0);
					settleAutodispose();
				}
			}, (t) => {
				if (S && u) {
					r = t;
					a = true;
				} else if (e.T?.Ee === n) {
					f = true;
					handleError(t);
					settleAutodispose();
				}
			});
			S = false;
			if (a) {
				f = true;
				handleError(r);
				if (u) throw r;
				return true;
			}
			if (l && !t.done) {
				i = t.value;
				s = true;
				return iterate();
			}
			return l && t.done;
		};
		const l = iterate();
		u = false;
		return s || l;
	};
	let f = null;
	const flattenIfIterable = (e, n) => {
		let t = false;
		if (typeof e === "object" && e !== null) untrack(() => {
			t = e[Symbol.asyncIterator];
		});
		if (!t) return false;
		i = void 0;
		const r = consumeIterator(e, n);
		if (!n) f = r;
		return true;
	};
	if (s) {
		let t = false, r = false, o, s = true;
		n.then((r) => {
			if (s) {
				i = r;
				t = true;
			} else {
				try {
					if (e.T?.Ee === n && !(e.R & 64) && flattenIfIterable(r, e)) return;
					asyncWrite(r);
				} catch (e) {
					handleError(e);
				}
				settleAutodispose();
			}
		}, (e) => {
			if (s) {
				o = e;
				r = true;
			} else {
				handleError(e);
				settleAutodispose();
			}
		});
		s = false;
		if (r) {
			handleError(o);
			throw o;
		} else if (!t) f = false;
		else if (!flattenIfIterable(i)) e.Ie = false;
	}
	if (o) flattenIfIterable(n);
	if (f !== null) {
		if (!f) {
			if (e.Ie) return e.le;
			throw new NotReadyError(context);
		}
		e.Ie = false;
	}
	return i;
}
function clearStatus(e, n = false) {
	if (e.T?.se) clearPendingSources(e);
	if (e.T?.fe) e.T.fe = false;
	e.m = n ? 0 : e.m & 4;
	if (e.T?.U) setPendingError(e);
	const t = statusNotifierOf(e);
	if (t) t.call(e);
}
/** A landing answers the node's own question: it retires the self entry, not
* pending its sources propagated. With another source still pending the
* node stays pending on it (#3373, #3376). `_blocked` clears, so an input
* settling unchanged does not ask again; `_error` moves off self. */ function landStatus(e, n = false) {
	const t = e.T?.se;
	if (t && (t.delete(e), t.size)) {
		e.T.fe = false;
		if (n) e.m = 1;
		setPendingError(e, t.values().next().value);
	} else clearStatus(e, n);
}
function notifyStatus(e, n, t) {
	if (n === 2 && !(t instanceof StatusError) && !(t instanceof NotReadyError)) t = new StatusError(e, t);
	const r = n === 1 && t instanceof NotReadyError && t.source;
	if (r) {
		if (e.m & 2) e.T.Te = e.T.U;
		addPendingSource(e, r);
	} else clearPendingSources(e);
	e.m = n | (n === 2 ? e.m & (4 | 8) ? 8 : 0 : n === 1 && e.m & 8 ? 4 : e.m & 4);
	if (r) setPendingError(e, r, t);
	else ext(e).U = t;
	if (guessing && n === 1 && e.l & 8192) {
		if (passLane === null) joinFuture(e.R & 8192 ? null : txOf(e)._parent);
		return;
	}
	const o = statusNotifierOf(e);
	if (o) {
		o.call(e);
		return;
	}
	propagateStatus(e, n, t);
}
/** The dependents' half of `notifyStatus`. Also used alone for a store
* family's leaves, which are not the derive's dependents. */ function propagateStatus(e, n, t) {
	const r = n === 1 && t instanceof NotReadyError && t.source;
	forEachDependent(e, (o, s) => {
		o.ie = clock;
		if (o.l & 16384 || holdWorkHook && (o.l & 32768 || r && o.l & 2097152) && !(r && holdWorkHook(o, e)) || n === 1 && s.Ne !== o.de) {
			if (n !== 1 && removePendingSource(o, e)) settlePendingSource(o, e);
			enqueueSub(o);
			schedule();
			return;
		}
		if (r && o.T?.se?.has(r)) {
			if (passLane === null && (o.l & (256 | 2048)) === 256 && globalQueue.Y && !freshHook?.(o, r.ie === clock)) joinFuture(txOf(o));
			return;
		}
		if (r || n !== 1 && (o.T?.U !== t || o.T?.se)) {
			if (laneStageHook && passLane !== null) laneStageHook(o, passLane, true, e);
			else {
				queuePendingNode(o);
				if (n === 1 && (o.l & (256 | 2048)) === 256 && !o.i) if (guessing && o.m & 1 && reasks(o)) unhold(o);
				else joinFuture(txOf(o));
			}
			notifyStatus(o, n, t);
			o.rr?.st(n, t);
		}
	});
}
var init_async = __esmMin((() => {
	init_constants();
	init_core();
	init_error();
	init_graph();
	init_heap();
	init_owner();
	init_scheduler();
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/core.js
/** The nearest non-zombie owner carries a lane's value or, an effect, is
* listed in a lane. */ function laneFrameMember(e) {
	let t = e._parent;
	while (t.R & 32) t = t._parent;
	return (t.l & (2048 | 8192)) === 2048 || t.i && t.T?.Re?.P;
}
function ownerInSnapshotScope(e) {
	while (e) {
		if (e.Oe) return true;
		e = e._parent;
	}
	return false;
}
function recompute(e, t = false) {
	bumpNotifyEpoch();
	const n = e.i;
	let o;
	let E = NOT_PENDING;
	const s = passLane;
	const r = laneRoot;
	const l = laneStageHook && (laneRoot = t && (s || r));
	if (laneAdoptHook && !t && e.T) {
		const t = e.T.He;
		if (t ? t !== e.T.Ee && (e.T.He = void 0, 1) : e.l & 2048 && !(e.R & 65536)) laneAdoptHook(e, 2);
	}
	if (laneStageHook) {
		const n = t ? creatorPass(context) : null;
		const o = n?.R | 0;
		if (o & 32768 || n && (n.l & 16777216 && n.m & 4 || n.i === 1 && n._ && hasDep(n, (e) => e.l & 32768, n._))) e.l |= CONFIG_MOUNT_AHEAD;
		setPassLane((e.R & 65536 || (e.l & (2048 | 8192)) === 2048) && e.T?.Re?.P ? e.T.Re : s?._parent.Pe != s && o & 4 ? s : null);
	}
	const a = e.l & CONFIG_STAGED_ERROR;
	let i;
	if (!t) {
		deleteFromHeap(e, dirtyQueue);
		if (laneStageHook && !n && (e.m & 1 || (e.l & (536870912 | 0x40000000 | 256)) === (536870912 | 256))) e.l &= ~CONFIG_VERDICT;
		if (e.T !== null) {
			e.T.Ee = null;
			releaseFlightTeardown(e);
		}
		if (e.l & 256) {
			const t = txOf(e);
			if (t.P || e.l & 524288);
			else if (!(e.l & (32768 | 1 << 23)) || observeFlightHook && !(e.l & 1 << 23) && bornInto(e, t)) joinPassTx(t, freshHook?.(e, e.m & 4));
			else if (t !== flushTransaction && !(e.m & 4 || e.l & 1048576)) {
				if ((E = e.ue) !== NOT_PENDING) insertSubs(e);
				e.ue = NOT_PENDING;
				e.l &= ~256;
			}
		}
		if (n === 3 || e.l & 128) {
			const t = deferredReleases;
			deferReleases(o = []);
			disposeChildren(e);
			deferReleases(t);
		} else if (e.pe !== null || e.ke !== null) parkChildren(e);
		if (passHook) {
			i = e.C !== null;
			if (e.T !== null && (e.l & 2097152 || e.T.Ft !== void 0)) passHook(e);
		}
		if (e.l & 2097152) {
			e.ue = NOT_PENDING;
			e.l ^= CONFIG_STAGED_ERROR;
		}
	}
	const I = e.m & 4;
	const _ = e.m & 2 && e.T?.U;
	const u = (e.m & 1) !== 0 && e.T?.se;
	const f = e.T?.se?.has(e);
	let T = false;
	let S = (e.R & 8192) !== 0 && !(e.T !== null && !e.T.Ve && (e.m & 1 || e.ue !== NOT_PENDING && !e.T.Ht && !(e.R & 1024)));
	const A = context;
	context = e;
	e._ = null;
	e.de++;
	const c = e.R & REACTIVE_RELEASE_AFTER;
	e.R = 4 | e.R & (32 | REACTIVE_REASK);
	e.ie = clock;
	let R = e.ue !== NOT_PENDING ? e.ue : e.le;
	let C = e.he;
	let O = false;
	let d = false;
	let D = tracking;
	tracking = true;
	try {
		if (e.l & 64) {
			R = e.X(R);
			if (e.T !== null) e.T.Ee = null;
			e.Ie = false;
		} else {
			const t = e.T?.Ee;
			const n = e.X(R);
			const o = typeof n === "object" && n !== null;
			const E = e.T?.Ee !== t;
			R = E || !o ? n : handleAsync(e, n);
			if (!E && !o) {
				if (e.T !== null) {
					e.T.Ee = null;
					if (holdWorkHook) e.l &= ~CONFIG_ASYNC;
				}
				e.Ie = false;
			}
		}
		if ((e.m !== 0 || e.T !== null) && !(laneServedHook && e.m & 1 && laneServedHook(e, null, true))) clearStatus(e, t);
	} catch (t) {
		const n = t instanceof NotReadyError;
		if (holdWorkHook && (!n || e.Ie)) e.l &= ~CONFIG_ASYNC;
		if (n && e.Ie) parkLoadingWindow(e, t);
		else {
			if (n || !(T = stageError(e, t, true))) {
				if (n) ext(e).fe = true;
				notifyStatus(e, n ? 1 : 2, t);
				if (n && f && !e.T?.Ee) settlePendingSource(e);
			}
			if ((n || T) && u) {
				for (const t of u) if (t !== e && (t.R & 64 || !(e.T?.se?.has(t) && (t.m & 1 || retryReaches(e, t))))) settlePendingSource(e, t);
			}
		}
	} finally {
		tracking = D;
		if (laneStageHook) laneRoot = r;
		O = (e.R & REACTIVE_MISSED_WAKE) !== 0;
		d = !!(e.R & (l ? s || n || !(e.m & 1) ? 128 | REACTIVE_STAGED_READ : 0 : 128));
		if (observeFlightHook) e.l = e.l & 0x3fff7fff | e.R & REACTIVE_PROBED | (e.R & REACTIVE_WINDOW) << 9 | (e.R & REACTIVE_AHEAD) << 11;
		e.R = e.R & (32 | 64 | REACTIVE_FRAME_READ | REACTIVE_STAGED_READ | REACTIVE_LANE_READ | REACTIVE_SCREEN_READ | REACTIVE_PROBE_UNANSWERED) | (t ? e.R & 256 : 0);
		context = A;
		if (o) for (const e of o) releaseIfSettledUnobserved(e);
		if (i && !S && e.m & 1) S = !!passHook(e, 1);
		if (e.T !== null) e.T.Ve = S && (e.m & 1) !== 0;
	}
	if (e.R & 64) {
		clearDeps(e);
		clearInFlight(e);
		if (laneStageHook) setPassLane(s);
		return;
	}
	let p = !laneStageHook ? null : passLane;
	const G = !!e.T?.U || T;
	if (laneStageHook && p !== null) {
		if (laneStageHook(e, p, t, G)) setPassLane(p);
		else p = null;
	}
	if (!G) {
		const o = e.ue === NOT_PENDING;
		const E = !o ? e.ue : e.le;
		const s = flushTransaction ?? passTx;
		const r = o && I && !n || !!e.T?.Te || !!(_ && s) || !!a || p !== null && e._parent?.l & 256 || !isSame(e, E, R);
		if (n && r && !(e.R & 262144 && !e.Ae && Object.is(e.ge, R)) && o) {
			e.Ae = !e.T?.U;
			if (!t) globalQueue.enqueue(n, e.W ??= GlobalQueue.q.bind(null, e), p);
		}
		if (laneOutcomeHook && !t && p === null && e.l & 8192 && laneOutcomeHook(e, R, G));
		else if (G);
		else if (r) {
			if (p !== null) {
				if (n && e.ue === NOT_PENDING) e.le = R;
				else e.ue = R;
				if (t && !n) e.m |= 4;
			} else if (t ? !(s !== null && (d || creatorPass(A)?.R & 128)) : n && e.ue === NOT_PENDING) e.le = R;
			else {
				e.ue = R;
				if (_) e.T.Te = _;
				if (t) {
					holdNode(e, s);
					e.m |= 4;
					freshHook?.(e, !l && flushTransaction);
				}
			}
			if (e.o !== null) p !== null ? laneDirty(e, p) : insertSubs(e);
		} else if (e.he != C) for (let t = e.o; t !== null; t = t.t) insertIntoHeapHeight(t.u, dirtyQueue);
		if (!r && !e.T?.U) {
			if (_) settleErroredDependents(e, _);
			if (u) {
				for (const t of u) if (t !== e) settlePendingSource(e, t);
			}
		}
		if (f && !(e.m & (1 | 4))) settlePendingSource(e);
	}
	if (t && p === null && d && e.m & 1) {
		const t = flushTransaction ?? passTx;
		t && !t.P && (n && freshHook?.(e) === 2 || holdNode(e, t));
	}
	if (!e.T?.U && (p !== null || e.ue === NOT_PENDING) && !(n && e.Ae)) {
		if (t || n === 3) trimStaleDeps(e);
		else heldTrim(e);
	}
	if (e.ue !== NOT_PENDING || e.T !== null && (e.T.me !== null || e.T.Le !== null) || (e.m & (1 | 4)) !== 0 && (!t || (e.m & 1) !== 0)) {
		e.l |= 128;
		if (p === null) queuePendingNode(e);
	}
	if (laneStageHook) setPassLane(s);
	if (O) {
		enqueueSub(e);
		schedule();
	}
	if (keepReadersHook && E !== NOT_PENDING && Object.is(R, E)) keepReadersHook(e);
	if (c) releaseIfSettledUnobserved(e);
}
function updateIfNecessary(e) {
	if (e.R & (4 | 64)) return;
	if (e.R & 1) for (let t = e.C; t; t = t.G) {
		const n = t.S;
		if (n.X) updateIfNecessary(n);
		if (e.R & 2) break;
	}
	if (e.R & 2 || e.m & 1 && e.T?.U && e.ie < clock && !e.T?.Ee) recompute(e);
	e.R = e.R & (256 | 8 | 16 | 32 | 64 | REACTIVE_MANUAL_WRITE | REACTIVE_FRAME_READ | REACTIVE_STAGED_READ | REACTIVE_LANE_READ | REACTIVE_SCREEN_READ | REACTIVE_PROBE_UNANSWERED);
}
function computed(e, t) {
	const n = t?.transparent ?? false;
	const o = t !== null && typeof t === "object" && "loadingValue" in t;
	const E = {
		id: inheritId(t, n, context),
		l: (n ? 4 : 0) | (t?.ownedWrite ? 1 : 0) | (!context || t?.lazy ? 32 : 0) | (t?.sync ? 64 : 0) | (t?.ae ? 2 : 0) | (t?.xe ?? 0) | (snapshotCaptureActive && ownerInSnapshotScope(context) ? 8 : 0),
		ye: t?.equals ?? isEqual,
		ke: null,
		A: context?.A ?? defaultContext,
		be: 0,
		X: e,
		le: o ? t.loadingValue : void 0,
		he: 0,
		ve: void 0,
		We: null,
		C: null,
		_: null,
		de: 0,
		o: null,
		Ze: null,
		_parent: context,
		Ge: null,
		Me: null,
		pe: null,
		R: t?.lazy ? 512 : 0,
		m: o ? 0 : 4,
		ie: clock,
		ue: NOT_PENDING,
		we: -1,
		Ie: o,
		T: null
	};
	if (t?.unobserved) ext(E).Ye = t.unobserved;
	setupComputedNode(E, t);
	return E;
}
/** Lazily allocate the cold extension. Hot paths read `el._x?._field` behind
* `_config` bits; never call `ext()` just to store a default. */ function ext(e) {
	return e.T ??= {
		Ee: null,
		Se: null,
		U: void 0,
		fe: void 0,
		se: void 0,
		Ye: void 0,
		De: void 0,
		me: null,
		Le: null,
		Re: null,
		Ve: false,
		je: NOT_PENDING,
		Be: -1,
		ce: 0,
		Ue: false,
		I: 0,
		Te: null
	};
}
function joinPass(e, t) {
	if (observeFlightHook && !flushTransaction) adopter = e, adopted.length = 0;
	e.R |= 128;
	if (t.m & 4 || e.i !== 1) joinPassTx(txOf(t), !e.i && e.m & 4 || freshHook?.(e));
}
/** A frame reader of a node another hold holds is served the committed value,
* publishes mainline and re-derives at that landing (D-25). Not one born
* into that hold (#4010), nor a flight whose inputs already show: that would
* tear (F-1, #3305). Lane work is a frame reader too: a lane sees the screen
* plus its own guesses (F-6). */ function frameRead(e, t) {
	const n = observeFlightHook && e.l & 32768;
	const o = laneStageHook && passLane !== null;
	if (laneStageHook && e.l & 16777216 && e.m & 4 && (!o || t.m & 1)) {
		joinPass(e, t);
		return false;
	}
	if (!(n && holdStagingHook(e, t)) && !((!o || e.m & 4 && t.m & 1) && !n && (!(e.l & 1 << 23) || t.l & 1024))) {
		const E = txOf(t);
		if (o && passLane.over && resolveTx(passLane.over) === E && !n) return false;
		if (!(!o && E === flushTransaction && !n || bornInto(e, E))) {
			staleReader(e, E);
			if (o || n) laneServedHook(e, t);
			return true;
		}
	}
	joinPass(e, t);
	return false;
}
/** Born into `t`: held and never committed, or a member of a frame its held
* pass built. It reads `t`'s values in any flush and keeps staging (#4010). */ function bornInto(e, t) {
	return (e.m & 4 || e.l & 1048576) && e.l & 256 && txOf(e) === t;
}
/** With `tail`, this pass's reads only. */ function hasDep(e, t, n) {
	for (let o = e.C; o !== null; o = o === n ? null : o.G) if (t(o.S)) return 1;
}
function readsFresh(e, t) {
	return t.ue !== NOT_PENDING && e.l & 32768 && !hasDep(e, (e) => e === t);
}
/** The computed a creation under `owner` belongs to, or null. */ function creatorPass(e) {
	return e !== null && e.Qe ? e.Ke : e;
}
/** Park the previous pass's children and disposal list until this node's
* commit replaces them. */ function parkChildren(e) {
	markDisposal(e);
	const t = ext(e);
	t.Le = e.ke;
	t.me = e.pe;
	e.ke = null;
	e.pe = null;
	e.be = 0;
}
/** One literal with every effect field, so V8 sees the full shape at construction. */ function createEffectNode(e, t, n, o, E) {
	const s = E?.transparent ?? false;
	const r = {
		id: inheritId(E, s, context),
		l: o << 23 | (s ? 4 : 0) | (E?.ownedWrite ? 1 : 0) | (E?.sync ? 64 : 0) | (E?.xe ?? 0) | (snapshotCaptureActive && ownerInSnapshotScope(context) ? 8 : 0),
		ye: false,
		ke: null,
		A: context?.A ?? defaultContext,
		be: 0,
		X: e,
		le: void 0,
		he: 0,
		ve: void 0,
		We: null,
		C: null,
		_: null,
		de: 0,
		o: null,
		Ze: null,
		_parent: context,
		Ge: null,
		Me: null,
		pe: null,
		R: 512,
		m: 4,
		ie: clock,
		ue: NOT_PENDING,
		we: -1,
		Ie: false,
		Ae: false,
		ge: void 0,
		qe: t,
		Je: n,
		ze: void 0,
		i: o,
		T: null
	};
	if (E?.unobserved) ext(r).Ye = E.unobserved;
	setupComputedNode(r, lazyOptions);
	return r;
}
function setEffectStatusNotify(e) {
	effectStatusNotify = e;
}
/** Effect nodes get the shared notifier; presence also marks a display consumer. */ function statusNotifierOf(e) {
	return e.i ? effectStatusNotify : null;
}
function setupComputedNode(e, t) {
	e.We = e;
	const n = context?.Qe ? context.Ke : context;
	if (context) linkChild(context, e);
	if (n) e.he = n.he + 1;
	wireExternalSourceHook?.(e);
	!t?.lazy && recompute(e, true);
	if (snapshotCaptureActive && !t?.lazy) {
		if (!(e.m & 1) && !(e.l & 2)) takeSnapshot(e, e.le);
	}
}
function signal(e, t) {
	const n = {
		ye: t?.equals ?? isEqual,
		l: (t?.ownedWrite ? 1 : 0) | (t?.ae ? 2 : 0),
		le: e,
		o: null,
		Ze: null,
		ie: clock,
		ue: NOT_PENDING,
		we: -1,
		T: null
	};
	if (t?.unobserved) ext(n).Ye = t.unobserved;
	if (snapshotCaptureActive && !(n.l & 2)) takeSnapshot(n, e);
	return n;
}
function isEqual(e, t) {
	return e === t;
}
/**
* Runs `fn` outside of any reactive tracking — reads inside `fn` will not
* subscribe the current scope. Returns whatever `fn` returns.
*
* Use `untrack` inside a memo or effect when you need to read a signal once
* without making the surrounding computation depend on its future changes.
*
* In a component body, `untrack` marks a read as a deliberate one-time
* snapshot and silences `STRICT_READ_UNTRACKED`. Use it only when the value
* must never update and is never downstream of async: an async-derived value
* can still be pending (the read throws) or mid-transition (the snapshot is
* the old committed value). When it should follow its source, move the read
* to where the value is used (JSX, a memo, an effect's compute, the event
* handler, or an accessor passed to the hook that needs it) instead.
*
* `untrack` stops dependency tracking, not async settlement. Reading an
* uninitialized async source still suspends the owning computation; it runs
* again when that source first resolves. Afterward, the untracked read is a
* snapshot and does not subscribe the computation to later changes.
*
* If the first read must return immediately, give the async source a
* `loadingValue` before reading it with `untrack`. `isPending` and `latest`
* inspect updates to an existing value; neither supplies a missing initial
* value.
*
* Pass a `strictReadLabel` string to enable a dev-mode warning: any reactive
* read inside `fn` that isn't inside a nested tracking scope will log a
* warning naming the label.
*
* @example
* ```ts
* createEffect(
*   () => trigger(),                 // tracks `trigger` only
*   () => {
*     const snapshot = untrack(() => state); // read once, untracked
*     log(snapshot);
*   }
* );
*
* const color = createMemo<string>(() => fetchColor(), { loadingValue: "gray" });
* const initialColor = untrack(color); // "gray" while the fetch is unresolved
* ```
*/ function untrack(e, t) {
	const n = tracking;
	tracking = false;
	try {
		if (externalUntrackHook) return externalUntrackHook(e);
		return e();
	} finally {
		tracking = n;
	}
}
/** Runs a compiled `ref()` callback untracked in the creating pass's context
* (#4761); in dev, creating a primitive there is PRIMITIVE_IN_EFFECT_CALLBACK.
*
* @internal */ function runRefCallback(e) {
	const t = refOwner;
	refOwner = context;
	try {
		untrack(e);
	} finally {
		refOwner = t;
	}
}
function prepareComputed(e, t) {
	if (e.R & 512) {
		e.R &= ~512;
		recompute(e, true);
	} else if (e.R & 64) {
		if (e.l & 32) {
			const t = e._parent;
			if (t !== null) {
				if (t.R & 64) {
					e.l &= ~32;
					return;
				}
				if (!(e.R & 32)) linkChild(t, e);
			}
			recompute(e, true);
		}
	}
}
/** Does reader `c` see a staged node's committed value? Read's fast block
* carries the same test inline. An untracked read and a frame-only reader
* (createTrackedEffect / onSettled, D-29) see the committed frame. */ function readerSeesCommitted(e, t) {
	return !t || e.ue === NOT_PENDING || t.l & 16;
}
function markUnflushedStaged() {
	unflushedStaged = true;
}
/** A write is visible from the flush that carries it (F-10): outside a flush
* a staged node serves its committed value. Promoted writes are exempt. */ function unflushedValue(e) {
	if (globalQueue.Y || e.ue === NOT_PENDING || e.l & 4194304) return NOT_PENDING;
	if (e.l & 256) return e.T.Be === clock ? e.T.je : NOT_PENDING;
	return e.le;
}
/** A held node rewritten outside a flush keeps the last flushed staging until
* the flush that carries the rewrite (F-10); the clock stamps the stash. */ function stashFlushed(e) {
	const t = e.T;
	if (t.Be !== clock) {
		if (revertHook) heldRewrites.push(e);
		t.je = e.ue;
		t.Be = clock;
		unflushedStaged = true;
	}
}
/** A derivation served the committed value because of an unflushed write runs
* again in the flush that carries it: it linked after the write walked (F-10, #3337). */ function markLateLinker(e) {
	e.R |= REACTIVE_MISSED_WAKE;
	return true;
}
function resyncUnflushedCompanions() {
	unflushedStaged = false;
	if (promotedWrites.length !== 0) {
		for (const e of promotedWrites) e.l &= ~CONFIG_PROMOTED;
		promotedWrites.length = 0;
	}
}
function pullComputed(e, t) {
	if (e.he >= dirtyQueue.Fe || e.R & 1) {
		markNode(t);
		markHeap(dirtyQueue);
		updateIfNecessary(e);
	} else if (t.l & 65536) updateIfNecessary(e);
	const n = e.he;
	if (e._parent === t) e.R |= REACTIVE_OWNER_READS;
	else if (n >= t.he) liftOwned(t, t.he = n + 1);
}
/** A first answer staged this flush and re-asked in it (D-22, F-9): a memo
* with no value derives from that answer once, as a flush of the answer
* alone would have let it, then waits on the re-ask. One served pass a
* flush (`_served`), or a pass that throws anyway re-runs without end. Not a
* render effect, lane work, a verdict lane's pass (D-25) or a held node. */ function servesStaged(e, t, n) {
	return passLane === null && e.m & n.m & 4 && t.ue !== NOT_PENDING && !(t.l & (256 | 2097152)) && !e.i && (e.R & 4096 || e.ue === NOT_PENDING && e.T?.$e !== clock && (!(e.m & 1) || e.T?.se?.delete(n.T.U.source)) && (ext(e).$e = clock, e.R |= 4096));
}
function read(e) {
	let t = context;
	if (t?.Qe) t = t.Ke;
	if (verdict !== null) return verdict(e, t);
	if (typeof e.X === "function") prepareComputed(e);
	if (!e.X && e.T?.De === void 0 && !snapshotCaptureActive && (!unflushedStaged || e.ue === NOT_PENDING) && !(e.l & 2048) && true) {
		if (t) {
			if (laneStageHook) fresh = tracking && readsFresh(t, e);
			if (tracking) link(e, t);
			if (e.l & 256 && !(t.l & 16)) {
				if (frameRead(t, e)) return e.le;
			}
		}
		if (!t || e.ue === NOT_PENDING || t.l & 16) return e.le;
		if (e.ue === e.le && Object.is(e.ue, e.le) || (observeFlightHook && t.l & 32768 || laneStageHook && passLane?.folded) && stagedScreen(t, e)) return e.le;
		stagedRead(t);
		return e.ue;
	}
	let n = false;
	let o;
	if (t) {
		if (laneStageHook) fresh = tracking && readsFresh(t, e);
		if (tracking) {
			o = link(e, t);
			if (e.X) {
				pullComputed(e, t);
				if (observeFlightHook && (t.m & 4 ? t.l & 256 || flushTransaction : t.l & 1048576)) {
					if (t.i === 1 && e.l & 32768 && !(e.m & (1 | 4))) t.R |= REACTIVE_AHEAD;
					if ((e.l & (32768 | 8388608 | 536870912 | 0x40000000)) === 32768 && !(t.l & 536870912)) {
						const n = resolveTx(t.l & 256 ? txOf(t) : flushTransaction), o = ext(e);
						if (o.Dt !== n) {
							o.Dt = n;
							recompute(e);
						}
					}
				}
				if (observeFlightHook && !t.i) t.R |= e.l & CONFIG_VERDICT & (e.m & 1 && (t.l & 128 || t.m & 4) ? t.l : -1);
			}
		}
		if (e.l & 256 && !(e.l & 2048) && !(t.l & 16)) {
			if (e.m & 4) joinPass(t, e);
			else n = frameRead(t, e);
		}
	}
	if (laneReadHook && e.l & 2048) {
		const n = laneReadHook(t, e);
		if (n !== NOT_PENDING) return n;
	}
	if (snapshotCaptureActive && t && t.l & 8) {
		const n = e.T?.De;
		if (n !== void 0 && !(e.m & 2)) {
			const o = n === NO_SNAPSHOT ? void 0 : n;
			if ((e.ue !== NOT_PENDING ? e.ue : e.le) !== o && (context !== refOwner || tracking)) t.R |= 256;
			return o;
		}
	}
	if (laneStageHook && e.m & 1 && !n && !(e.l & 2048) && !(e.m & 4)) {
		if (t !== null && t.l & 32768 && !(t.l & 16777216 && t.m & 4)) n = observeFlightHook(t, e);
		else if (passLane !== null && (!(t?.m & 4) || bornOfLaneRerun(t))) n = laneServedHook(t, e, true);
	}
	if (e.m & 1 && !n) {
		if (t) {
			if (!(t.l & 16 || refOwner !== 0 && !tracking) || e.m & 4) {
				if (observeFlightHook && servesStaged(t, e, e)) return e.ue;
				if (!tracking && e !== t) link(e, t);
				throw e.T?.U;
			}
		} else if (e.m & 4) throw e.T?.U;
	}
	if (e.X && e.m & 2) {
		if (o && e.ie < clock && !(e.R & 32)) {
			recompute(e);
			return read(e);
		}
		if (!n && e.l & 2097152) serve(e, t);
		throw e.T?.U;
	}
	if (n || !t) throwShown(e);
	const E = serve(e, n ? null : t);
	if (!t && typeof e.X === "function" && e.l & 32 && !(e.m & 1) && !e.o) {
		dormantNodes.add(e);
		schedule();
	}
	return E;
}
/** A first pass a guess lane's re-run creates stands where the memo it
* replaces stood, so lane work's read of a parent's flight is the screen's
* for it too (#4824). A boundary's structure (F-7, #3835) and a mount a
* display-ahead read opens (S-58, D-25) still see the flight. */ function bornOfLaneRerun(e) {
	const t = e._parent;
	return passLane._parent?.Pe !== passLane && t?.X && !(t.m & 4 | t.l & 8388608);
}
/** A reader served the screen reads a shown error until its replacement
* commits (D-41). */ function throwShown(e) {
	if (e.T?.Te) throw e.T.Te;
}
/** The value reader `c` (null: untracked) is served from `el`; read's fast
* block keeps its trivial ternary for speed. */ function serve(e, t) {
	if (e.ue !== NOT_PENDING && e.m & 4 && (!t || t.l & 16)) {
		if (refOwner !== 0) {
			const t = creatorPass(context);
			if (t && e.l & 256 && bornInto(t, txOf(e))) return e.ue;
		}
		throw new NotReadyError(null);
	}
	const n = t && unflushedStaged ? unflushedValue(e) : NOT_PENDING;
	if (n !== NOT_PENDING) {
		markLateLinker(t);
		return n;
	}
	if (readerSeesCommitted(e, t) || observeFlightHook && t.l & 32768 && !(e.m & 4) && stagedScreen(t, e) && !throwShown(e)) return e.le;
	stagedRead(t, e);
	if (e.l & 2097152) throw e.ue;
	return e.ue;
}
/** A pass read a staging of this flush: the seam decides (D-25). Lane work
* too: if the flush parks, the pass re-derives on the committed world and
* its lane waits that round, so the held write never shows through it. A
* folded lane only before the frame has a transaction (D-34). Not a node
* born staged: a re-run would read the same staging every round (#3969). */ function stagedRead(e, t) {
	if (!(t?.m & 4)) {
		if (laneServedHook && passLane !== null) laneServedHook(e, null);
		e.R |= REACTIVE_STAGED_READ;
		if (laneSeamsHook && (passLane !== null || e.i && e.l & 32768)) stagedReaders.push(e);
	}
}
/** A verdict reader's plain read of a staged node sees the screen once the
* frame has a transaction, and re-derives at its landing (D-25, #3322).
* Before that the seam answers. A node born into the future (F-7), a reader
* born into the transaction (#4010) or into the hold (D-25) has no screen. */ function stagedScreen(e, t) {
	if (flushTransaction === null || bornInto(e, flushTransaction) || (t?.l & (256 | 2048)) === 256 || observeFlightHook && holdStagingHook(e, t)) return false;
	if (laneStageHook && t && fresh && passLane && e.R >> 24 != 1) passLane.Gt = 1;
	staleReader(e, flushTransaction);
	return true;
}
/** A write inside a recompute outside a flush is promoted at that pass's end. */ function notePromotedWrite(e) {
	if (globalQueue.Y || e.l & 4194304) return;
	e.l |= CONFIG_PROMOTED;
	promotedWrites.push(e);
}
/** The first write during snapshot capture to a plain user signal records the
* pre-write value. Async landings reveal, and projection leaves are their
* compute's, so neither qualifies. */ function captureWriteSnapshot(e, t) {
	if (e.l & 2 || e.X !== void 0 || e.T?.De !== void 0) return;
	takeSnapshot(e, t);
}
function takeSnapshot(e, t) {
	ext(e).De = t === void 0 ? NO_SNAPSHOT : t;
	e.l |= 512;
	snapshotSources.add(e);
}
/** The one guarded comparator call. A comparator that read unresolved async
* reports a change (#4111); any other throw is `el`'s error, routed to its
* boundary and answered "same" (D-38, #2837).
* @internal */ function isSame(e, t, n) {
	if (e.ye === isEqual) return t === n;
	try {
		return e.ye && e.ye(t, n);
	} catch (t) {
		if (!(t instanceof NotReadyError)) return notifyStatus(e, 2, t), true;
	}
}
function setSignal(e, t) {
	if (writeHook !== null) writeHook(e);
	const n = e.ue === NOT_PENDING ? e.le : e.ue;
	if (typeof t === "function") t = t(n);
	if (laneWriteHook && e.l & 2048) return laneWriteHook(e, t);
	if (e.l & 256) joinFuture(txOf(e));
	const o = observeFlightHook ? e.ye !== isEqual : null;
	if (!(!!(e.m & 4) || !!e.T?.Te || (o === false ? n !== t : !isSame(e, n, t)))) return t;
	if (snapshotCaptureActive) captureWriteSnapshot(e, n);
	const s = e.ue !== NOT_PENDING;
	if (!s) queuePendingNode(e);
	else if (e.l & 256 && !globalQueue.Y) stashFlushed(e);
	e.ue = o && s && !(e.m & 4 || e.T?.Te) && isSame(e, e.le, t) ? e.le : t;
	if (context !== null) notePromotedWrite(e);
	if (e.X !== void 0) e.ie = clock;
	if (s && e.we === notifyEpoch) return t;
	insertSubs(e);
	schedule();
	return t;
}
/** User-facing setter for the memo form of `createSignal(fn)`. The write
* stages like any other, and a later source change re-derives with it as
* `prev` (D-8, CS-R31). REACTIVE_MANUAL_WRITE marks it a user proposal until
* a pass re-derives it or the commit lands it. */ function setMemo(e, t) {
	const n = e.l & 256 && !(e.R & 1024) && txOf(e) !== flushTransaction;
	if (n && typeof t === "function") {
		const n = t(e.le);
		t = () => n;
	}
	if (e.m & 2) {
		e.T.Te = e.T.U;
		notifyStatus(e, 0);
	}
	t = setSignal(e, t);
	e.l &= ~CONFIG_STAGED_ERROR;
	if (n) {
		e.R = e.R & ~1 | 2;
		insertIntoHeap(e, dirtyQueue);
		schedule();
	} else if (e.ue !== NOT_PENDING) e.R |= REACTIVE_MANUAL_WRITE;
	return t;
}
function runWithOwner(e, t, n) {
	const o = context;
	const E = tracking;
	context = e;
	tracking = false;
	try {
		return n === void 0 ? t() : t(n);
	} finally {
		context = o;
		tracking = E;
	}
}
var tracking, context, snapshotCaptureActive, laneRoot, snapshotSources, adopter, fresh, effectStatusNotify, lazyOptions, verdict, refOwner, unflushedStaged, promotedWrites, writeHook;
var init_core = __esmMin((() => {
	init_async();
	init_constants();
	init_error();
	init_graph();
	init_heap();
	init_owner();
	init_scheduler();
	GlobalQueue._e = (e) => {
		if (e.i === 3) {
			deleteFromHeap(e, dirtyQueue);
			e.Ae = true;
			globalQueue.enqueue(2, e.Z);
		} else if (e.R & 32 && !(e.R & 65536)) deferZombie(e);
		else if (laneStageHook && e.R & 32 && laneFrameMember(e)) {
			deleteFromHeap(e, dirtyQueue);
			e.R &= -65540;
		} else if (!(laneAdoptHook && e.T?.He && laneAdoptHook(e, 1))) recompute(e);
	};
	GlobalQueue.Ce = disposeChildren;
	tracking = false;
	context = null;
	snapshotCaptureActive = false;
	;
	snapshotSources = null;
	adopter = null;
	;
	effectStatusNotify = null;
	lazyOptions = { lazy: true };
	verdict = null;
	refOwner = 0;
	unflushedStaged = false;
	promotedWrites = [];
	writeHook = null;
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/identities.js
var signalHook;
var init_identities = __esmMin((() => {
	signalHook = null;
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/context.js
/**
* Low-level owner-targeted context read. The user-facing read API is
* `useContext` (in `solid-js`), which wraps this primitive. Exposed here for
* cross-package wiring (e.g. hydration-aware context plumbing).
*
* @throws `NoOwnerError` in dev if there's no owner at the time of call; production
*   reads the default instead (see below).
* @throws `ContextNotFoundError` if a context value has not been set yet.
*
* @internal
*/ function getContext(e, t = getOwner()) {
	let r;
	if (t) r = t.A[e.id];
	if (r === void 0) r = e.defaultValue;
	if (r === void 0) throw new ContextNotFoundError();
	return r;
}
/**
* Low-level owner-targeted context write. The user-facing API is
* `createContext` (in `solid-js`); its provider component wraps this
* primitive. Exposed here for cross-package wiring.
*
* @throws `NoOwnerError` if there's no owner at the time of call.
*
* @internal
*/ function setContext(e, t, r = getOwner()) {
	if (!r) throw new NoOwnerError();
	r.A = {
		...r.A,
		[e.id]: t === void 0 ? e.defaultValue : t
	};
}
var init_context = __esmMin((() => {
	init_error();
	init_owner();
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/core/effect.js
/**
* Effects are the leaf nodes of our reactive graph. When their sources change, they are
* automatically added to the queue of effects to re-execute, which will cause them to fetch their
* sources and recompute
*/ function effect$2(e, t, E, f) {
	const u = !!f?.user;
	const o = createEffectNode(e, t, E, u ? 2 : 1, f);
	recompute(o, true);
	f?.defer ? applyStaged(o) : o.ue === NOT_PENDING && (o.T?.Re?.P || o.i === 2 || f?.schedule ? globalQueue.enqueue(o.i, runEffect.bind(null, o), o.T?.Re) : runEffect(o, 0));
}
function notifyEffectStatus() {
	const e = this.m;
	const t = this.T?.U;
	if (e & 2) {
		globalQueue.notify(this, 1, 0);
		if (this.i === 2) {
			if (this.m & 2) queueEffectRun(this);
			return;
		}
		escalate(this, unwrapStatusError(t));
	} else if (this.i === 2) {
		if (e & 1 && this.Ae && !t?.source?.T?.Ve) ext(this).fe = !(this.Ae = false);
	} else if (this.i === 1) globalQueue.notify(this, 1 | 2, e, t);
}
/** An effect's error no boundary takes halts the system (boundary-or-halt):
* halted with `cause` and rethrown; dev locates it at `subject` (default:
* the effect). */ function escalate(e, t, E) {
	if (!globalQueue.notify(e, 2, 2)) {
		haltReactivity(t);
		throw t;
	}
}
function runEffect(e, t) {
	if (!e.Ae || e.R & 64) return;
	if (t && heldRunHook?.(e)) return;
	if (t && attachHook?.(e)) return;
	if (e.m & 2 && e.i === 2) {
		const t = unwrapStatusError(e.T?.U);
		e.ge = e.le;
		e.Ae = false;
		try {
			e.Je ? e.Je(t, () => {
				const t = e.ze;
				e.ze = void 0;
				t?.();
			}) : console.error(t);
		} catch (t) {
			escalate(e, t);
		}
		return;
	}
	const E = e.T?.U == null;
	const f = e.ze;
	e.ze = void 0;
	try {
		f?.();
		const t = e.qe(e.le, e.ge);
		e.ze = typeof t === "function" ? t : void 0;
	} catch (t) {
		ext(e).U = new StatusError(e, t);
		e.m |= 2;
		escalate(e, t);
	} finally {
		e.ge = e.le;
		e.Ae = false;
		if (E) trimStaleDeps(e);
	}
}
var init_effect = __esmMin((() => {
	init_constants();
	init_core();
	init_error();
	init_graph();
	init_scheduler();
	GlobalQueue.q = runEffect;
	setEffectStatusNotify(notifyEffectStatus);
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/store/types.js
function ownEnumerableKeys(e) {
	return Reflect.ownKeys(e).filter((r) => Object.prototype.propertyIsEnumerable.call(e, r));
}
var $TARGET, $PROXY, $RECORD, $THIN, storeKeys;
var init_types = __esmMin((() => {
	$TARGET = Symbol(0);
	$PROXY = Symbol(0);
	$RECORD = Symbol(0);
	$THIN = Symbol(0);
	storeKeys = null;
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/signals.js
function accessor(e) {
	const t = read.bind(null, e);
	t[$REFRESH] = e;
	return t;
}
function createSignal$1(e, t) {
	if (typeof e === "function") {
		const r = computed(e, t);
		r.l &= ~32;
		return [accessor(r), setMemo.bind(null, r)];
	}
	const r = signal(e, t);
	if (signalHook !== null) signalHook(r);
	return [accessor(r), setSignal.bind(null, r)];
}
function createMemo$1(e, t) {
	return accessor(computed(e, t));
}
/**
* Creates a reactive computation that runs during the render phase as DOM elements
* are created and updated but not necessarily connected.
*
* Same compute / effect split as `createEffect`, but scheduled inside the render
* queue rather than after it. Reach for this only when authoring renderer
* plumbing (custom DOM bindings, JSX-generated `insert()` / `spread()` calls).
* App code should use `createEffect`.
*
* ```typescript
* createRenderEffect<T>(compute, effectFn, options?: EffectOptions);
* ```
* @param compute a function that receives its previous value and returns a new value used to react on a computation
* @param effectFn a function that receives the new value and is used to perform side effects
* @param options `EffectOptions` -- name, defer, schedule, transparent
*
* @example
* ```ts
* // Custom directive: bind an element's textContent to a reactive source.
* function bindText(el: HTMLElement, source: () => string) {
*   createRenderEffect(
*     () => source(),
*     value => { el.textContent = value; }
*   );
* }
* ```
*
* @description https://docs.solidjs.com/reference/solid-js/advanced/specialized-reactivity/create-render-effect
*/ function createRenderEffect$1(e, t, r) {
	effect$2(e, t, void 0, r);
}
var init_signals = __esmMin((() => {
	init_constants();
	init_core();
	init_identities();
	init_effect();
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/flatten.js
/**
* Resolves nested accessors and arrays in a children tree to their rendered
* values. See the `children()` helper in solid-js for the memoized form.
*/
function flatten(r, t) {
	if (typeof r === "function" && !r.length) {
		if (t?.doNotUnwrap) return r;
		do
			r = r();
		while (typeof r === "function" && !r.length);
	}
	if (t?.skipNonRendered && (r == null || r === true || r === false || r === "")) return;
	if (Array.isArray(r)) {
		let e = [];
		if (flattenArray(r, e, t)) return () => {
			let r = [];
			flattenArray(e, r, {
				...t,
				doNotUnwrap: false
			});
			return r;
		};
		return e;
	}
	return r;
}
function flattenArray(r, t = [], e) {
	let o = null;
	let f = false;
	for (let n = 0; n < r.length; n++) try {
		let o = r[n];
		if (typeof o === "function" && !o.length) {
			if (e?.doNotUnwrap) {
				t.push(o);
				f = true;
				continue;
			}
			do
				o = o();
			while (typeof o === "function" && !o.length);
		}
		if (Array.isArray(o)) f = flattenArray(o, t, e) || f;
		else if (e?.skipNonRendered && (o == null || o === true || o === false || o === "")) {} else t.push(o);
	} catch (r) {
		if (!(r instanceof NotReadyError)) throw r;
		o = r;
	}
	if (o) throw o;
	return f;
}
var init_flatten = __esmMin((() => {
	init_error();
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/store/utils.js
function trueFn() {
	return true;
}
function leafOf(e, n) {
	return n === 3 ? (e = e()) || EMPTY : e;
}
function isHidden(e, n) {
	const t = e.hidden;
	return typeof t === "function" ? t(n) : t.includes(n);
}
function viewSource(e) {
	return leafOf(e.source, e.kind);
}
function recordOf(e) {
	return e[$RECORD];
}
function leafKeys(e, n) {
	if (n === 0) return Object.keys(e);
	if (n === 2 || e[$PROXY] === e) {
		const n = e[$THIN];
		return n?.p === e ? storeKeys(n) : Reflect.ownKeys(e);
	}
	return Object.keys(e);
}
/** @internal Own string keys of a source entry — every consumer skips
* symbols itself. */ function sourceKeys(e, n) {
	if (n === 1) {
		if (e.kind === 4) return mergeKeysOf(e.source, false, e);
		const n = leafKeys(viewSource(e), e.kind);
		const t = [];
		for (let r = 0; r < n.length; r++) if (!isHidden(e, n[r])) t.push(n[r]);
		return t;
	}
	return leafKeys(leafOf(e, n), n);
}
/** @internal `key in entry`. */ function sourceHas(e, n, t) {
	if (n === 1) {
		if (isHidden(e, t)) return false;
		return e.kind === 4 ? mergeHas(e.source, t) : t in viewSource(e);
	}
	return t in leafOf(e, n);
}
/** @internal `entry[key]` — the source's getter runs once, here. */ function sourceGet(e, n, t) {
	if (n === 1) {
		if (isHidden(e, t)) return void 0;
		return e.kind === 4 ? mergeGet(e.source, t) : viewSource(e)[t];
	}
	return leafOf(e, n)[t];
}
function entryHasStaticKeys(e, n) {
	if (n === 0) return true;
	if (n !== 1) return false;
	if (e.kind === 0) return true;
	return e.kind === 4 && mergeHasStaticKeys(e.source);
}
function mergeHasStaticKeys(e) {
	const n = e.sources, t = e.kinds;
	for (let e = 0; e < n.length; e++) if (!entryHasStaticKeys(n[e], t[e])) return false;
	return true;
}
/** @internal Whether the own key set of a props object cannot change
* reactively: a plain object, or a merge/omit view over plain objects only.
* A consumer may then decide from `Object.getOwnPropertyDescriptor` once —
* "no `children` key" or "a data `children`" holds for the object's lifetime,
* so no tracking scope is needed for it (#3388). For a store, or a view with
* a store or memo leaf, keys can appear later and the reactive path is the
* only correct one. */ function hasStaticKeys(e) {
	if (!($PROXY in e)) return true;
	const n = recordOf(e);
	if (n instanceof MergeView) return mergeHasStaticKeys(n);
	return n !== void 0 && entryHasStaticKeys(n, 1);
}
function accessorDescriptor(e, n = true) {
	return {
		configurable: true,
		enumerable: n,
		get: e,
		set: trueFn
	};
}
/** The descriptor a consumer should see for `key` on an entry —
* the view proxies answer `getOwnPropertyDescriptor` with it, so it tells the
* truth through any depth of merge/omit layers.
*
* A DATA descriptor means "nothing reactive can hide behind this value": the
* key is a data property of a plain-object leaf — the compiler's own
* encoding of a static attribute. Everything else is an accessor: a getter
* on a leaf, a key on a store proxy (its "data" is a signal), or a key on a
* merge memo source (the whole object is reactive). That is what lets a
* consumer skip a reactive node for a static prop at the bottom of a
* component chain, and it is why the store case must NOT forward the store's
* own descriptor, which reports a value.
*
* `configurable: true` always — the target has no such property, and the
* Proxy invariants forbid reporting a non-configurable one. */
function sourceDescriptor(e, n, t, r = false) {
	if (n === 1) {
		if (isHidden(e, t)) return void 0;
		return sourceDescriptor(e.source, e.kind, t, r);
	}
	if (n === 4) return mergeDescriptor(e, t);
	if (n === 3) return r || t in leafOf(e, n) ? accessorDescriptor(() => leafOf(e, n)[t]) : void 0;
	if (n === 2) {
		if (recordOf(e) !== void 0) return Reflect.getOwnPropertyDescriptor(e, t);
		return r || t in e ? accessorDescriptor(() => e[t]) : void 0;
	}
	const i = Reflect.getOwnPropertyDescriptor(e, t);
	if (i === void 0) return void 0;
	if (i.get !== void 0 || i.set !== void 0) return accessorDescriptor(() => e[t], i.enumerable);
	if (i.configurable) return i;
	return {
		configurable: true,
		enumerable: i.enumerable,
		writable: true,
		value: i.value
	};
}
/** @internal The record behind a merge() or omit() proxy — a `MergeView`
* (flattened `sources` with their `kinds`) or an `OmitView` — or undefined
* for anything else (a plain object, a store, a foreign proxy). Two fast
* traps on a proxy (`has`, then `$RECORD`), none on a plain object. */ function viewOf(e) {
	return e && $PROXY in e ? e[$RECORD] : void 0;
}
/** @internal The resolved key table of a merge/omit view — every own key of
* the view mapped to the plain object that owns it, in merged order (a key
* at the position of the last source that carries it, see `tableSet`) — or
* undefined when it has none: a leaf is a store or a memo source, whose
* keys can change, or the object is not a view at all.
*
* This is the flat object the eager copy used to build, made lazily and
* without copying: one pass over the leaves' own keys, then every
* `get`/`has`/descriptor is one lookup plus one read of the owning leaf, and
* a consumer (`spread` rerunning its effect) walks the table instead of
* re-deriving shadowing from the leaves each time. Own keys only, as the
* copy's were: a plain source's key set is fixed once merged (keys added to
* it later are not seen — the copy didn't see them either).
*
* It is built by an ENUMERATION — the `ownKeys` trap, or a consumer asking
* for it here — or once per-key reads have paid for it (`READS_FOR_TABLE`),
* not on the first read. A per-key read has a direct answer (a walk of the
* sources, last to first, one `in` each) whose cost is the source count,
* while the table's is every key of every leaf, so the walk wins until a
* view has been read about as many times as it has keys. On the server it
* never is: a component reads its props a few times, the element enumerates
* them once through its own source walk, and the view is gone — building on
* first read there cost a component chain a table per layer (profiled on
* the Kobalte-shaped chain: a third of SSR time in the table code and its
* garbage). On the
* client a view read on every reactive rerun crosses the threshold in its
* first few updates and is one lookup per read from then on, as before.
* Once built — by a `spread`, `Object.keys`, `{...props}`, or the count —
* every trap uses it. */ function resolvedTable(e) {
	if (!e || !($PROXY in e)) return void 0;
	const n = recordOf(e);
	if (n instanceof OmitView) return omitTable(n);
	return n === void 0 ? void 0 : mergeTable(n);
}
function mergeTable(e) {
	let n = e.table;
	if (typeof n !== "object") {
		const t = e.sources, r = e.kinds;
		for (let n = 0; n < t.length; n++) if (!entryHasStaticKeys(t[n], r[n])) {
			e.table = null;
			return;
		}
		n = /* @__PURE__ */ new Map();
		collectTable(n, e, void 0);
		e.table = n;
	}
	return n === null ? void 0 : n;
}
function collectTable(e, n, t) {
	const r = n.sources, i = n.kinds;
	for (let n = 0; n < r.length; n++) {
		const f = r[n];
		if (i[n] === 1) {
			if (f.kind === 4) {
				if (t === void 0) t = [f];
				else t.push(f);
				collectTable(e, f.source, t);
				t.pop();
				continue;
			}
			const n = f.source;
			const r = Reflect.ownKeys(n);
			for (let i = 0; i < r.length; i++) {
				const u = r[i];
				if (!isHidden(f, u) && !hiddenByAny(t, u)) tableSet(e, u, n);
			}
		} else {
			const n = Reflect.ownKeys(f);
			for (let r = 0; r < n.length; r++) {
				const i = n[r];
				if (!hiddenByAny(t, i)) tableSet(e, i, f);
			}
		}
	}
}
function hiddenByAny(e, n) {
	if (e !== void 0) {
		for (let t = e.length - 1; t >= 0; t--) if (isHidden(e[t], n)) return true;
	}
	return false;
}
function tableSet(e, n, t) {
	if (e.has(n)) e.delete(n);
	e.set(n, t);
}
function omitTable(e) {
	let n = e.table;
	if (typeof n !== "object") {
		const t = e.source;
		if (e.kind === 4) {
			if (!mergeHasStaticKeys(t)) {
				e.table = null;
				return;
			}
			n = /* @__PURE__ */ new Map();
			collectTable(n, t, [e]);
		} else if (e.kind === 0) {
			n = /* @__PURE__ */ new Map();
			const r = Reflect.ownKeys(t);
			for (let i = 0; i < r.length; i++) {
				const f = r[i];
				if (!isHidden(e, f)) n.set(f, t);
			}
		} else {
			e.table = null;
			return;
		}
		e.table = n;
	}
	return n === null ? void 0 : n;
}
function tableOwnKeys(e, n) {
	let t = e.keys;
	if (t === void 0) {
		t = e.keys = [];
		for (const [e, r] of n) if (propertyIsEnumerable.call(r, e)) t.push(e);
	}
	return t;
}
function tableDescriptor(e, n, t) {
	const r = n.get(t);
	if (r === void 0) return void 0;
	let i = e.descs;
	if (i === void 0) i = e.descs = /* @__PURE__ */ new Map();
	let f = i.get(t);
	if (f === void 0) {
		f = sourceDescriptor(r, 0, t);
		if (f === void 0) return void 0;
		i.set(t, f);
		return f;
	}
	if (f.get !== void 0) return f;
	return {
		configurable: true,
		enumerable: f.enumerable,
		writable: f.writable,
		value: r[t]
	};
}
function mergeReadTable(e) {
	const n = e.table;
	if (typeof n === "object") return n === null ? void 0 : n;
	if (n + 1 < READS_FOR_TABLE) {
		e.table = n + 1;
		return;
	}
	return mergeTable(e);
}
function tableOf(e) {
	const n = e.table;
	return typeof n === "object" && n !== null ? n : void 0;
}
function mergeLookup(e, n) {
	const t = tableOf(e);
	if (t !== void 0) {
		const e = t.get(n);
		return e === void 0 ? MISSING : e[n];
	}
	const r = e.sources, i = e.kinds;
	for (let e = r.length - 1; e >= 0; e--) {
		const t = i[e];
		if (t === 0) {
			const t = r[e];
			if (n in t) return t[n];
			continue;
		}
		if (t === 1) {
			const t = r[e];
			if (isHidden(t, n)) continue;
			if (t.kind === 4) {
				const e = mergeLookup(t.source, n);
				if (e !== MISSING) return e;
				continue;
			}
			const i = viewSource(t);
			if (n in i) return i[n];
		} else {
			const i = leafOf(r[e], t);
			if (n in i) return i[n];
		}
	}
	return MISSING;
}
function mergeGet(e, n) {
	const t = mergeLookup(e, n);
	return t === MISSING ? void 0 : t;
}
function mergeHas(e, n) {
	const t = tableOf(e);
	if (t !== void 0) return t.has(n);
	const r = e.sources, i = e.kinds;
	for (let e = r.length - 1; e >= 0; e--) if (sourceHas(r[e], i[e], n)) return true;
	return false;
}
function mergeDescriptor(e, n) {
	const t = tableOf(e);
	if (t !== void 0) return tableDescriptor(e, t, n);
	const r = e.sources, i = e.kinds;
	for (let t = r.length - 1; t >= 0; t--) {
		if (!sourceHas(r[t], i[t], n)) continue;
		return sourceDescriptor(r[t], i[t], n, true) ?? accessorDescriptor(() => mergeGet(e, n));
	}
}
function mergeKeysOf(e, n, t) {
	const r = [];
	collectKeys(e, t === void 0 ? void 0 : [t], n, r, null);
	return r;
}
function collectKeys(e, n, t, r, i) {
	const f = e.sources, u = e.kinds;
	for (let e = 0; e < f.length; e++) {
		let o = f[e], c = u[e];
		let s;
		if (c === 1) {
			if (o.kind === 4) {
				if (n === void 0) n = [o];
				else n.push(o);
				collectKeys(o.source, n, t, r, i);
				n.pop();
				continue;
			}
			s = o;
			c = o.kind;
			o = o.source;
		}
		o = leafOf(o, c);
		const d = t ? ownEnumerableKeys(o) : leafKeys(o, c);
		for (let e = 0; e < d.length; e++) {
			const t = d[e];
			if (s !== void 0 && isHidden(s, t)) continue;
			if (hiddenByAny(n, t)) continue;
			addKey(r, i, t, o);
		}
	}
}
function addKey(e, n, t, r) {
	const i = e.indexOf(t);
	if (i !== -1) {
		e.splice(i, 1);
		if (n !== null) n.splice(i, 1);
	}
	e.push(t);
	if (n !== null) n.push(r);
}
function mergeEnumerableKeys(e, n) {
	const t = mergeTable(e);
	if (t === void 0) return mergeKeysOf(e, true, n);
	const r = tableOwnKeys(e, t);
	if (n === void 0) return r;
	const i = [];
	for (let e = 0; e < r.length; e++) if (!isHidden(n, r[e])) i.push(r[e]);
	return i;
}
/**
* Merges multiple props-like objects into a single proxy that *preserves
* reactivity*. Reads are forwarded to the right-most source that defines the
* property, so later sources override earlier ones (like `Object.assign`).
*
* Function arguments are treated as memo-backed sources — useful for passing
* derived defaults whose computation should track reactively.
*
* The result is a live VIEW of its sources, never a copy: creating it costs
* nothing per key, every read goes to the source that owns the key (a getter
* runs there, a data property is read live), and writing to it is a no-op.
* A single non-function source is returned as is. To own a mutable object,
* copy it: `{ ...merged }` snapshots the current values.
*
* Use this in component bodies to merge defaults / overrides without losing
* Solid's per-property tracking.
*
* Reading props, here and anywhere: a prop's getter is defined only for a
* read through its own object (`props.x`, `{ ...props }`, `Reflect.get`,
* these views). Forwarding its descriptor onto another object and reading it
* there is not supported — the compiler's server-side props keep their state
* on the instance, so the getter needs its object as receiver. A copy that
* must stay live defines its own getter that reads through the source, as
* the no-Proxy paths of merge() and omit() do.
*
* @example
* ```tsx
* function Button(_props: { label: string; type?: string; disabled?: boolean }) {
*   const props = merge({ type: "button", disabled: false }, _props);
*
*   return <button type={props.type} disabled={props.disabled}>{props.label}</button>;
* }
* ```
*/ function merge(...e) {
	if (e.length === 1 && typeof e[0] !== "function") return e[0];
	const n = new Array(e.length);
	const t = new Array(e.length);
	let r = 0;
	let i = void 0;
	let f = 0;
	for (let u = 0; u < e.length; u++) {
		const o = e[u];
		if (!o) continue;
		f++;
		i = o;
		if (typeof o === "function") {
			n[r] = createMemo$1(o);
			t[r++] = 3;
			continue;
		}
		if ($PROXY in o) {
			const e = recordOf(o);
			if (e instanceof MergeView) for (let i = 0; i < e.sources.length; i++) {
				n[r] = e.sources[i];
				t[r++] = e.kinds[i];
			}
			else if (e !== void 0) {
				n[r] = e;
				t[r++] = 1;
			} else {
				n[r] = o;
				t[r++] = 2;
			}
			continue;
		}
		n[r] = o;
		t[r++] = 0;
	}
	if (r !== n.length) {
		n.length = r;
		t.length = r;
	}
	if (SUPPORTS_PROXY) {
		if (f === 1 && typeof i !== "function") return i;
		return new Proxy(new MergeView(n, t), mergeTraps);
	}
	const u = Object.create(null);
	let o = false;
	let c = n.length - 1;
	for (let e = c; e >= 0; e--) {
		const t = n[e];
		if (!t) {
			e === c && c--;
			continue;
		}
		const r = Object.getOwnPropertyNames(t);
		for (let n = r.length - 1; n >= 0; n--) {
			const i = r[n];
			if (i === "__proto__" || i === "constructor") continue;
			if (!u[i]) {
				o = o || e !== c;
				const n = Object.getOwnPropertyDescriptor(t, i);
				u[i] = n.get ? {
					enumerable: true,
					configurable: true,
					get: n.get.bind(t)
				} : n;
			}
		}
	}
	if (!o) return n[c];
	const s = {};
	const d = Object.keys(u);
	for (let e = d.length - 1; e >= 0; e--) {
		const n = d[e], t = u[n];
		if (t.get) Object.defineProperty(s, n, t);
		else s[n] = t.value;
	}
	return s;
}
var SOURCE_PLAIN, SOURCE_OMIT, SOURCE_PROXY, SOURCE_MEMO, SOURCE_MERGE, EMPTY, OmitView, MergeView, propertyIsEnumerable, READS_FOR_TABLE, MISSING, mergeTraps;
var init_utils = __esmMin((() => {
	init_constants();
	init_signals();
	init_types();
	SOURCE_PLAIN = 0;
	SOURCE_OMIT = 1;
	SOURCE_PROXY = 2;
	SOURCE_MEMO = 3;
	SOURCE_MERGE = 4;
	EMPTY = Object.freeze({});
	OmitView = class {
		source;
		kind;
		hidden;
		/** see `MergeView.table` */
		table = 0;
		/** see `tableOwnKeys` / `tableDescriptor` */
		keys = void 0;
		descs = void 0;
		constructor(e, n, t) {
			this.source = e;
			this.kind = n;
			this.hidden = t;
		}
	};
	MergeView = class {
		sources;
		kinds;
		/** key → the plain leaf that owns it (later sources win), built by an
		* enumeration or once the reads have paid for it (see `resolvedTable`)
		* when every leaf has static keys; `null` when one doesn't. Until then
		* the slot counts the per-key trap reads so far. One slot rather than a
		* counter field of its own: a view is built per source per component
		* layer, and each field initializer is a measurable share of a
		* constructor that small in the lower JIT tiers. */
		table = 0;
		/** see `tableOwnKeys` / `tableDescriptor` */
		keys = void 0;
		descs = void 0;
		constructor(e, n) {
			this.sources = e;
			this.kinds = n;
		}
	};
	propertyIsEnumerable = Object.prototype.propertyIsEnumerable;
	READS_FOR_TABLE = 16;
	MISSING = Symbol();
	mergeTraps = {
		get(e, n, t) {
			if (typeof n === "symbol") {
				if (n === $PROXY) return t;
				if (n === $RECORD) return e;
				if (n === $TARGET || n === $THIN) return void 0;
			}
			const r = e.table;
			let i;
			if (typeof r !== "object") {
				if (r + 1 < READS_FOR_TABLE) {
					e.table = r + 1;
					const t = e.sources, i = e.kinds;
					for (let r = t.length - 1; r >= 0; r--) {
						if (i[r] !== 0) return mergeGet(e, n);
						const f = t[r][n];
						if (f !== void 0 || n in t[r]) return f;
					}
					return;
				}
				i = mergeTable(e);
				if (i === void 0) return mergeGet(e, n);
			} else if (r === null) return mergeGet(e, n);
			else i = r;
			const f = i.get(n);
			return f === void 0 ? void 0 : f[n];
		},
		has(e, n) {
			if (n === $PROXY) return true;
			if (n === $TARGET || n === $RECORD) return false;
			const t = mergeReadTable(e);
			if (t !== void 0) return t.has(n);
			return mergeHas(e, n);
		},
		set: trueFn,
		deleteProperty: trueFn,
		getOwnPropertyDescriptor(e, n) {
			if (n === $PROXY || n === $TARGET || n === $RECORD) return void 0;
			const t = mergeReadTable(e);
			if (t !== void 0) return tableDescriptor(e, t, n);
			return mergeDescriptor(e, n);
		},
		ownKeys(e) {
			return mergeEnumerableKeys(e);
		}
	};
}));

// node_modules/.pnpm/@solidjs+signals@2.0.5/node_modules/@solidjs/signals/dist/prod/index.js
var init_prod = __esmMin((() => {
	init_error();
	init_constants();
	init_core();
	init_async();
	init_graph();
	init_heap();
	init_scheduler();
	init_owner();
	init_identities();
	init_context();
	init_types();
	init_signals();
	init_effect();
	init_flatten();
	init_utils();
}));

// node_modules/.pnpm/solid-js@2.0.5/node_modules/solid-js/dist/solid.js
function createContext(defaultValue, options) {
	function provider(props) {
		const value = props.value;
		const c = createMemo$1((p) => (p || setContext(provider, value), props.children), { lazy: true });
		return createMemo$1((p) => (p || setContext(provider, value), flatten(c())), {
			lazy: true,
			sync: true
		});
	}
	provider.id = Symbol(options && options.name || "");
	provider.defaultValue = defaultValue;
	return provider;
}
function useContext(context) {
	return getContext(context);
}
function createComponent$1(Comp, props, name, loc) {
	return untrack(() => Comp(props || {}));
}
var _createMemo, createMemo, createSignal, createRoot, createRenderEffect;
var init_solid$2 = __esmMin((() => {
	init_prod();
	;
	createMemo = (...args) => {
		return (_createMemo || createMemo$1)(...args);
	};
	createSignal = createSignal$1;
	createRoot = createRoot$1;
	createRenderEffect = createRenderEffect$1;
}));

// node_modules/.pnpm/solid-js@2.0.5/node_modules/solid-js/dist/internal.js
var init_internal = __esmMin((() => {
	init_prod();
}));

// node_modules/.pnpm/@solidjs+universal@2.0.5_solid-js@2.0.5/node_modules/@solidjs/universal/dist/universal.js
function createRenderer({ createElement, createTextNode, createSentinel = () => createTextNode(""), isTextNode, replaceText, insertNode, removeNode, cleanupNodes, setProperty, getParentNode, getFirstChild, getNextSibling }) {
	function insert(parent, accessor, marker, initial, options) {
		const onUpdate = options && options.onUpdate;
		let effectOptions = options;
		if (onUpdate) {
			const { onUpdate, ...rest } = options;
			effectOptions = rest;
		}
		effectOptions = named(effectOptions);
		const multi = marker !== void 0;
		if (multi && !initial) initial = [];
		if (typeof accessor !== "function") {
			accessor = normalize(accessor, multi, true);
			if (typeof accessor !== "function") {
				insertExpression(parent, accessor, initial, marker);
				onUpdate && onUpdate(accessor);
				return;
			}
		}
		if (multi && initial.length === 0) {
			const sentinel = createSentinel();
			insertNode(parent, sentinel, marker);
			initial = [sentinel];
		}
		let current = initial;
		let ran = false;
		effect$1(() => {
			const value = normalize(accessor(), multi, true);
			const again = ran;
			ran = true;
			if (typeof value !== "function") return value;
			effect$1(() => normalize(value, multi), (inner) => {
				insertExpression(parent, inner, current, marker);
				current = inner;
				onUpdate && onUpdate(current);
			}, again && !(options && options.schedule) ? {
				...effectOptions,
				schedule: true
			} : effectOptions);
			return INNER_OWNED;
		}, (value) => {
			if (value === INNER_OWNED) return;
			insertExpression(parent, value, current, marker);
			current = value;
			onUpdate && onUpdate(current);
		}, effectOptions);
	}
	function insertExpression(parent, value, current, marker) {
		if (value === current) return;
		const t = typeof value, multi = marker !== void 0;
		if (t === "string" || t === "number") {
			if (t === "number") value = value.toString();
			const tc = typeof current;
			if (tc === "string" || tc === "number") replaceText(getFirstChild(parent), value);
			else cleanChildren(parent, current, marker, createTextNode(value));
		} else if (value == null) cleanChildren(parent, current, marker);
		else if (Array.isArray(value)) {
			if (value.length === 0) cleanChildren(parent, current, marker);
			else if (Array.isArray(current)) {
				if (current.length === 0) appendNodes(parent, value, marker);
				else reconcileArrays(parent, current, value);
			} else if (current == null) appendNodes(parent, value);
			else reconcileArrays(parent, multi && current || [getFirstChild(parent)], value);
		} else if (Array.isArray(current)) cleanChildren(parent, current, multi ? marker : null, value);
		else if (current == null || !getFirstChild(parent)) insertNode(parent, value);
		else replaceNode(parent, value, getFirstChild(parent));
	}
	function normalize(value, multi, doNotUnwrap) {
		value = flatten(value, {
			skipNonRendered: true,
			doNotUnwrap
		});
		if (doNotUnwrap && typeof value === "function") return value;
		if (multi && !Array.isArray(value)) value = [value != null ? value : ""];
		else if (multi && !value.length) value = [createSentinel()];
		if (Array.isArray(value)) for (let i = 0, len = value.length; i < len; i++) {
			const item = value[i], t = typeof item;
			if (t === "string" || t === "number") value[i] = createTextNode("" + item);
		}
		return value;
	}
	function reconcileArrays(parentNode, a, b) {
		let bLength = b.length, aEnd = a.length, bEnd = bLength, aStart = 0, bStart = 0, after = getNextSibling(a[aEnd - 1]), map = null;
		const isLive = (n) => n && getParentNode(n) === parentNode;
		while (aStart < aEnd || bStart < bEnd) {
			if (a[aStart] === b[bStart] && isLive(a[aStart])) {
				aStart++;
				bStart++;
				continue;
			}
			while (a[aEnd - 1] === b[bEnd - 1] && isLive(a[aEnd - 1])) {
				aEnd--;
				bEnd--;
			}
			if (aEnd === aStart) {
				const node = bEnd < bLength ? bStart ? getNextSibling(b[bStart - 1]) : b[bEnd - bStart] : after;
				while (bStart < bEnd) insertNode(parentNode, b[bStart++], node);
			} else if (bEnd === bStart) while (aStart < aEnd) {
				if (!map || !map.has(a[aStart])) removeNode(parentNode, a[aStart]);
				aStart++;
			}
			else if (a[aStart] === b[bEnd - 1] && b[bStart] === a[aEnd - 1]) {
				const anchor = a[aStart];
				do {
					insertNode(parentNode, a[--aEnd], anchor);
					bStart++;
					if (aStart >= aEnd - 1 || bStart >= bEnd) break;
				} while (a[aStart] === b[bEnd - 1] && b[bStart] === a[aEnd - 1]);
			} else {
				if (!map) {
					map = /* @__PURE__ */ new Map();
					let i = bStart;
					while (i < bEnd) map.set(b[i], i++);
				}
				const index = map.get(a[aStart]);
				if (index != null) {
					if (bStart < index && index < bEnd) {
						let i = aStart, sequence = 1, t;
						while (++i < aEnd && i < bEnd) {
							if ((t = map.get(a[i])) == null || t !== index + sequence) break;
							sequence++;
						}
						if (sequence > index - bStart) {
							const node = a[aStart];
							while (bStart < index) insertNode(parentNode, b[bStart++], node);
						} else replaceNode(parentNode, b[bStart++], a[aStart++]);
					} else aStart++;
				} else removeNode(parentNode, a[aStart++]);
			}
		}
	}
	function cleanChildren(parent, current, marker, replacement) {
		if (marker === void 0) {
			let removed;
			while (removed = getFirstChild(parent)) removeNode(parent, removed);
			replacement && insertNode(parent, replacement);
			return "";
		}
		if (current.length) {
			let inserted = false;
			for (let i = current.length - 1; i >= 0; i--) {
				const el = current[i];
				if (replacement !== el) {
					const isParent = getParentNode(el) === parent;
					if (replacement && !inserted && !i) isParent ? replaceNode(parent, replacement, el) : insertNode(parent, replacement, marker);
					else isParent && removeNode(parent, el);
				} else inserted = true;
			}
		} else if (replacement) insertNode(parent, replacement, marker);
	}
	function appendNodes(parent, array, marker) {
		for (let i = 0, len = array.length; i < len; i++) insertNode(parent, array[i], marker);
	}
	function replaceNode(parent, newNode, oldNode) {
		insertNode(parent, newNode, oldNode);
		removeNode(parent, oldNode);
	}
	function collectNodes(value, nodes) {
		if (Array.isArray(value)) for (let i = 0, len = value.length; i < len; i++) collectNodes(value[i], nodes);
		else if (value != null && typeof value !== "string" && typeof value !== "number") nodes.push(value);
		return nodes;
	}
	function collectMounted(parent, value) {
		const nodes = collectNodes(value, []);
		if (!nodes.length && (typeof value === "string" || typeof value === "number")) {
			const node = getFirstChild(parent);
			if (node) nodes.push(node);
		}
		return nodes;
	}
	function defaultCleanupNodes(parent, nodes) {
		for (let i = 0, len = nodes.length; i < len; i++) {
			const node = nodes[i];
			if (getParentNode(node) === parent) removeNode(parent, node);
		}
	}
	function spread(node, props, skipChildren, options) {
		const prevProps = {};
		const apply = (newProps) => {
			for (const prop in prevProps) {
				if (prop in newProps) continue;
				if (prop !== "ref") setProperty(node, prop, void 0, prevProps[prop]);
				delete prevProps[prop];
			}
			for (const prop in newProps) {
				const value = newProps[prop];
				if (value === prevProps[prop]) continue;
				if (prop === "ref") (typeof value === "function" || Array.isArray(value)) && ref(() => value, node);
				else setProperty(node, prop, value, prevProps[prop]);
				prevProps[prop] = value;
			}
		};
		const childrenOptions = () => named(options);
		if (Array.isArray(props)) {
			if (!skipChildren) insert(node, () => {
				for (let i = props.length - 1; i >= 0; i--) {
					const s = resolveSource(props[i]);
					if (s != null && entryHas(s, "children")) return entryGet(s, "children");
				}
			}, void 0, void 0, childrenOptions());
			effect$1(() => collectSources({}, props, void 0), apply, named(options));
			return prevProps;
		}
		if (!skipChildren) {
			if (typeof props !== "function" && props != null && hasStaticKeys(props)) {
				const desc = Object.getOwnPropertyDescriptor(props, "children");
				if (desc !== void 0) {
					if (desc.get === void 0) insert(node, desc.value, void 0, void 0, childrenOptions());
					else insert(node, () => props.children, void 0, void 0, childrenOptions());
				}
			} else insert(node, () => {
				const s = resolveSource(props);
				return s != null ? entryGet(s, "children") : void 0;
			}, void 0, void 0, childrenOptions());
		}
		effect$1(() => {
			const s = resolveSource(props);
			const newProps = {};
			const table = resolvedTable(s);
			if (table !== void 0) {
				for (const [prop, leaf] of table) {
					if (typeof prop !== "string" || prop === "children") continue;
					newProps[prop] = leaf[prop];
				}
				return newProps;
			}
			if (s != null) {
				const view = viewOf(s);
				if (view instanceof OmitView) collectProps(newProps, view, 1);
				else if (view !== void 0) collectSources(newProps, view.sources, view.kinds);
				else collectProps(newProps, s, $PROXY in s ? 2 : 0);
			}
			return newProps;
		}, apply, named(options));
		return prevProps;
	}
	function resolveSource(s) {
		return typeof s === "function" ? s() : s;
	}
	function entryHas(s, key) {
		const view = viewOf(s);
		return view instanceof OmitView ? sourceHas(view, 1, key) : key in s;
	}
	function entryGet(s, key) {
		const view = viewOf(s);
		return view instanceof OmitView ? sourceGet(view, 1, key) : s[key];
	}
	function collectSources(out, sources, kinds) {
		const resolved = [];
		const resolvedKinds = [];
		for (let i = 0; i < sources.length; i++) pushEntry(resolved, resolvedKinds, sources[i], kinds !== void 0 ? kinds[i] : 3);
		for (let i = 0; i < resolved.length; i++) collectProps(out, resolved[i], resolvedKinds[i], resolved, resolvedKinds, i + 1);
		return out;
	}
	function pushEntry(resolved, kinds, s, kind) {
		if (kind !== 3) {
			resolved.push(s);
			kinds.push(kind);
			return;
		}
		s = resolveSource(s);
		if (s == null) return;
		const view = viewOf(s);
		if (view instanceof OmitView) {
			resolved.push(view);
			kinds.push(1);
		} else if (view !== void 0) {
			const f = view.sources, k = view.kinds;
			for (let j = 0; j < f.length; j++) pushEntry(resolved, kinds, f[j], k[j]);
		} else {
			resolved.push(s);
			kinds.push($PROXY in s ? 2 : 0);
		}
	}
	function collectProps(out, s, kind, later, laterKinds, from) {
		const keys = sourceKeys(s, kind);
		outer: for (let i = 0; i < keys.length; i++) {
			const prop = keys[i];
			if (typeof prop !== "string" || prop === "children") continue;
			if (later !== void 0) {
				for (let j = from; j < later.length; j++) if (sourceHas(later[j], laterKinds[j], prop)) continue outer;
			}
			out[prop] = sourceGet(s, kind, prop);
		}
		return out;
	}
	function applyRef(r, element) {
		Array.isArray(r) ? r.flat(1e400).forEach((f) => f && f(element)) : r(element);
	}
	function ref(fn, element) {
		const resolved = untrack(fn);
		runRefCallback(() => applyRef(resolved, element));
	}
	return {
		render(code, element) {
			let disposer, disposed = false, mounted = [];
			const cleanup = cleanupNodes || defaultCleanupNodes;
			try {
				createRoot((dispose) => {
					disposer = dispose;
					const tree = code();
					insert(element, () => tree, void 0, void 0, {
						schedule: true,
						onUpdate(value) {
							mounted = collectMounted(element, value);
						}
					});
				});
				flush();
			} catch (err) {
				if (disposer) disposer();
				cleanup(element, mounted);
				throw err;
			}
			return () => {
				if (disposed) return;
				disposed = true;
				disposer();
				cleanup(element, mounted);
				mounted = [];
			};
		},
		insert,
		spread,
		createElement,
		createTextNode,
		insertNode,
		setProp(node, name, value, prev) {
			setProperty(node, name, value, prev);
			return value;
		},
		mergeProps: merge,
		effect: effect$1,
		memo: memo$1,
		createComponent: createComponent$1,
		applyRef,
		ref
	};
}
var transparentOptions, syncOptions, effect$1, memo$1, named, INNER_OWNED;
var init_universal = __esmMin((() => {
	init_solid$2();
	init_internal();
	transparentOptions = {
		transparent: true,
		sync: true
	};
	syncOptions = { sync: true };
	effect$1 = (fn, effectFn, options) => createRenderEffect(fn, effectFn, options ? {
		sync: true,
		...options,
		transparent: !options.scope
	} : transparentOptions);
	memo$1 = (fn) => getOwner() ? createMemo(() => fn(), syncOptions) : fn;
	named = (options, fallback) => options;
	INNER_OWNED = {};
}));

// .stack/packages/renderer/src/solid.ts
function extra(node) {
	let e = extras.get(node);
	if (!e) {
		e = {
			kids: [],
			focus: void 0,
			focusNode: void 0,
			isText: false
		};
		extras.set(node, e);
	}
	return e;
}
/** The node's box on the screen now, from the tree (animations included): for the focus engine. */
function liveRect(n) {
	let x = 0;
	let y = 0;
	let w = n._w;
	let h = n._h;
	for (let k = n; k; k = k.parent) {
		const s = k._scale;
		x = k._x + k._lx + k._w * (1 - s) * k._pivotX + x * s;
		y = k._y + k._ly + k._h * (1 - s) * k._pivotY + y * s;
		w *= s;
		h *= s;
	}
	return {
		x,
		y,
		w,
		h
	};
}
function connected(node) {
	let k = node;
	while (k.parent) k = k.parent;
	return k === rootNode;
}
function focusParent(node) {
	for (let k = node.parent; k; k = k.parent) {
		const e = extras.get(k);
		if (e && e.focusNode && e.focusNode.group) return e.focusNode;
	}
}
function register(node) {
	const e = extras.get(node);
	let fresh;
	if (engine && e && e.focus && !e.focusNode && (e.focus.focusable || e.focus.focusGroup)) {
		const f = e.focus;
		const fn = engine.add({
			parent: focusParent(node),
			group: f.focusGroup,
			order: f.focusOrder,
			rect: () => liveRect(node),
			onAction: f.onAction,
			onFocusChange: f.onFocusChange && ((v) => f.onFocusChange(v)),
			onWithinChange: f.onWithinChange && ((v) => f.onWithinChange(v)),
			data: node
		});
		e.focusNode = fresh = fn;
		if (f.autofocus) {
			autofocus.push(fn);
			if (!autofocusQueued) {
				autofocusQueued = true;
				Promise.resolve().then(() => {
					autofocusQueued = false;
					const list = autofocus.splice(0, autofocus.length);
					const last = list[list.length - 1];
					if (last && last.attached && engine) engine.focus(last);
				});
			}
		}
	}
	for (const c of node.children) register(c);
	if (fresh && e.focus.focusRef) e.focus.focusRef(fresh);
}
function unregister(node) {
	const e = extras.get(node);
	if (e && e.focusNode) {
		if (engine && e.focusNode.attached) engine.remove(e.focusNode);
		e.focusNode = void 0;
	}
	for (const c of node.children) unregister(c);
}
function updateText(node) {
	const e = extra(node);
	let s = "";
	for (const k of e.kids) if (k instanceof TextChild) s += k.value;
	node.text = s;
}
function setProperty(node, name, value) {
	const f = FOCUS_PROPS[name];
	if (f) {
		const e = extra(node);
		if (!e.focus) e.focus = {};
		e.focus[f] = value;
		if (e.focusNode) {
			if (f === "onAction") e.focusNode.onAction = value;
			if (f === "focusOrder" && engine && typeof value === "number") engine.setOrder(e.focusNode, value);
		}
		return;
	}
	if (name === "children" || name === "ref") return;
	if (name === "style" && value && typeof value === "object") {
		node.set(value);
		return;
	}
	node[name] = value;
}
/** Renders Solid JSX into any node (a virtual list's item). Focus props register when the node is in the tree. */
function renderInto(code, node) {
	return solid.render(code, node);
}
var TextChild, extras, FOCUS_PROPS, engine, rootNode, autofocus, autofocusQueued, solid, effect, memo, createComponent, createElement, createTextNode, insertNode, insert, spread, setProp, mergeProps, applyRef, ref;
var init_solid$1 = __esmMin((() => {
	init_universal();
	init_node();
	TextChild = class {
		constructor(value) {
			this.value = value;
			this.parent = void 0;
		}
	};
	extras = /* @__PURE__ */ new WeakMap();
	FOCUS_PROPS = {
		focusable: "focusable",
		focusGroup: "focusGroup",
		focusOrder: "focusOrder",
		autofocus: "autofocus",
		onAction: "onAction",
		onFocusChange: "onFocusChange",
		onWithinChange: "onWithinChange",
		focusRef: "focusRef"
	};
	;
	;
	autofocus = [];
	autofocusQueued = false;
	solid = createRenderer({
		createElement(tag, staticProps) {
			const node = new Node$1();
			if (tag === "text") extra(node).isText = true;
			if (staticProps) for (const k in staticProps) setProperty(node, k, staticProps[k]);
			return node;
		},
		createTextNode: (value) => new TextChild(value),
		replaceText(t, value) {
			const c = t;
			c.value = value;
			if (c.parent) updateText(c.parent);
		},
		isTextNode: (n) => n instanceof TextChild,
		setProperty: (node, name, value) => setProperty(node, name, value),
		insertNode(parent, child, anchor) {
			const p = parent;
			const e = extra(p);
			const old = e.kids.indexOf(child);
			if (old >= 0) e.kids.splice(old, 1);
			const at = anchor ? e.kids.indexOf(anchor) : -1;
			if (at < 0) e.kids.push(child);
			else e.kids.splice(at, 0, child);
			if (child instanceof TextChild) {
				child.parent = p;
				updateText(p);
				return;
			}
			let before;
			for (let i = e.kids.indexOf(child) + 1; i < e.kids.length; i++) {
				const k = e.kids[i];
				if (k instanceof Node$1 && k.parent === p) {
					before = k;
					break;
				}
			}
			const was = child.parent;
			if (was && was !== p) unregister(child);
			p.insert(child, before);
			if (engine && connected(p)) register(child);
		},
		removeNode(parent, child) {
			const p = parent;
			const e = extra(p);
			const i = e.kids.indexOf(child);
			if (i >= 0) e.kids.splice(i, 1);
			if (child instanceof TextChild) {
				child.parent = void 0;
				updateText(p);
				return;
			}
			unregister(child);
			p.remove(child);
		},
		getParentNode: (n) => n instanceof TextChild ? n.parent : n.parent || void 0,
		getFirstChild: (n) => n instanceof Node$1 ? extra(n).kids[0] : void 0,
		getNextSibling(n) {
			const p = n instanceof TextChild ? n.parent : n.parent;
			if (!p) return void 0;
			const kids = extra(p).kids;
			const i = kids.indexOf(n);
			return i >= 0 ? kids[i + 1] : void 0;
		}
	});
	({effect, memo, createComponent, createElement, createTextNode, insertNode, insert, spread, setProp, mergeProps, applyRef, ref} = solid);
}));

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

// packages/reel/src/solid.ts
/** `<Ctx value={value}>{children}</Ctx>` without JSX (a Solid 2 context is its own provider). */
function provide(context, value, children) {
	return createComponent(context, {
		value,
		get children() {
			return children();
		}
	});
}
function timeline() {
	const t = useContext(TimelineContext);
	if (!t) throw new Error("reel/solid: use this inside a composition made with defineSolidComposition");
	return t;
}
/**
* The current frame as a signal: 0 at the start of the video, or of the `<Sequence>` it is in.
* Read it in JSX or in a memo; it changes once per drawn frame.
*/
function useCurrentFrame() {
	return timeline().frame;
}
/** The composition's size, rate and length. */
function useVideoConfig() {
	return timeline().config;
}
/**
* Shows its children during frames `from` to `from + durationInFrames - 1`, where
* `useCurrentFrame()` counts from 0. The children stay mounted (hidden outside the run), so their
* images load before the first frame. `from` and `durationInFrames` are read once.
*/
function Sequence(props) {
	const parent = timeline();
	const t = untrack(() => sequence({
		from: props.from,
		durationInFrames: props.durationInFrames
	}));
	const local = createMemo(() => t.local(parent.frame()));
	const group = createElement("view");
	group.w = parent.config.width;
	group.h = parent.config.height;
	group.name = `sequence ${t.from}-${t.end - 1}`;
	const loc = untrack(() => props["data-loc"]);
	if (typeof loc === "string") group["data-loc"] = loc;
	parent.stage.adopt(group);
	parent.stage.annotate(group, {
		kind: "sequence",
		run: {
			from: t.from,
			end: t.end
		}
	});
	createRenderEffect(() => t.contains(parent.frame()), (on) => {
		group.hidden = !on;
	});
	const length = Math.min(t.durationInFrames, Math.max(0, parent.length - t.from));
	insert(group, provide(TimelineContext, {
		...parent,
		frame: local,
		length
	}, () => props.children));
	return group;
}
/**
* An alpha that fades in over the first `fadeIn` frames of the current sequence (or the video)
* and out over its last `fadeOut` frames, as a signal.
*/
function useFade(o = {}) {
	const t = timeline();
	const fin = o.fadeIn ?? 0;
	const fout = o.fadeOut ?? 0;
	return createMemo(() => {
		const f = t.frame();
		const a = fin > 0 ? Math.min(1, Math.max(0, f / fin)) : 1;
		const end = Number.isFinite(t.length) ? t.length - 1 : 1e400;
		const b = fout > 0 ? Math.min(1, Math.max(0, (end - f) / fout)) : 1;
		return Math.min(a, b);
	});
}
/** Plays its `<Series.Sequence>` children one after the other. */
function Series(props) {
	let at = untrack(() => props.from ?? 0);
	return provide(SeriesContext, { next(duration, offset) {
		const from = at + offset;
		at = from + duration;
		return from;
	} }, () => props.children);
}
/** Makes a composition drawn by a Solid component. */
function defineSolidComposition(c) {
	const { component, setup, ...config } = c;
	return {
		...config,
		async setup(stage) {
			await setup?.(stage);
			const [frame, setFrame] = createSignal(0);
			renderInto(() => provide(TimelineContext, {
				frame,
				config,
				stage,
				length: config.durationInFrames
			}, component), stage.root);
			flush();
			stage.adopt(stage.root);
			return (f) => {
				setFrame(f);
				flush();
				stage.adopt(stage.root);
			};
		}
	};
}
var TimelineContext, SeriesContext;
var init_solid = __esmMin((() => {
	init_solid$2();
	init_solid$1();
	/* @__PURE__ */ init_sequence();
	TimelineContext = createContext();
	SeriesContext = createContext(null);
	/** One part of a `<Series>`: starts where the previous part ends (plus `offset`). */
	Series.Sequence = function SeriesSequence(props) {
		const series = useContext(SeriesContext);
		if (!series) throw new Error("reel/solid: <Series.Sequence> must be inside <Series>");
		return Sequence({
			from: untrack(() => series.next(props.durationInFrames, props.offset ?? 0)),
			"data-loc": untrack(() => props["data-loc"]),
			get durationInFrames() {
				return props.durationInFrames;
			},
			get children() {
				return props.children;
			}
		});
	};
}));

// examples/solid-intro/scene.tsx
var scene_exports = /* @__PURE__ */ __exportAll({ default: () => scene_default });
function Title() {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const enter = () => spring({
		frame: frame(),
		fps,
		config: { damping: 14 }
	});
	var _el$ = createElement("text", {
		"data-loc": "loc:/examples/solid-intro/scene.tsx:16:5",
		name: "title",
		y: 300,
		w: 1536,
		maxLines: 1,
		fontSize: 120,
		fontWeight: 800,
		color: "#ffffff"
	});
	insertNode(_el$, createTextNode("Made with Solid"));
	effect(() => {
		return {
			e: interpolate(enter(), [0, 1], [32, SAFE_X]),
			t: interpolate(frame(), [0, 12], [0, 1])
		};
	}, ({ e, t }, _p$) => {
		e !== _p$?.e && setProp(_el$, "x", e, _p$?.e);
		t !== _p$?.t && setProp(_el$, "alpha", t, _p$?.t);
	});
	return _el$;
}
function Feature(props) {
	const alpha = useFade({
		fadeIn: 10,
		fadeOut: 10
	});
	const frame = useCurrentFrame();
	var _el$2 = createElement("view", {
		"data-loc": "loc:/examples/solid-intro/scene.tsx:27:5",
		name: "feature",
		x: 192
	});
	var _el$3 = createElement("view", {
		"data-loc": "loc:/examples/solid-intro/scene.tsx:28:7",
		name: "dot",
		y: 22,
		w: 28,
		h: 28,
		radius: 14,
		color: "#4f88c6"
	});
	var _el$4 = createElement("text", {
		"data-loc": "loc:/examples/solid-intro/scene.tsx:29:7",
		name: "feature text",
		x: 56,
		w: 1400,
		maxLines: 1,
		fontSize: 64,
		color: "#d8e2f0"
	});
	insertNode(_el$2, _el$3);
	insertNode(_el$2, _el$4);
	insert(_el$4, () => {
		return props.text;
	});
	effect(() => {
		return {
			e: 560 + interpolate(frame(), [0, 12], [24, 0], { extrapolateRight: "clamp" }),
			t: alpha()
		};
	}, ({ e, t }, _p$) => {
		e !== _p$?.e && setProp(_el$2, "y", e, _p$?.e);
		t !== _p$?.t && setProp(_el$2, "alpha", t, _p$?.t);
	});
	return _el$2;
}
var FEATURES, SAFE_X, scene_default;
var init_scene = __esmMin((() => {
	init_solid$1();
	init_src();
	init_solid();
	FEATURES = [
		"Stills in under 0.1 s",
		"Problems with file:line",
		"MP4 from WebCodecs"
	];
	SAFE_X = 192;
	scene_default = defineSolidComposition({
		width: 1920,
		height: 1080,
		fps: 30,
		durationInFrames: 180,
		background: "#0f1720",
		component: () => [createComponent(Title, { "data-loc": "loc:/examples/solid-intro/scene.tsx:42:7" }), createComponent(Series, {
			"data-loc": "loc:/examples/solid-intro/scene.tsx:43:7",
			get children() {
				return FEATURES.map((text, i) => createComponent(Series.Sequence, {
					"data-loc": "loc:/examples/solid-intro/scene.tsx:45:11",
					durationInFrames: 50,
					offset: i === 0 ? 20 : 0,
					get children() {
						return createComponent(Feature, {
							"data-loc": "loc:/examples/solid-intro/scene.tsx:46:13",
							text
						});
					}
				}));
			}
		})]
	});
}));

// .reel/cache/c908e192c550/main.ts
play(() => Promise.resolve().then(() => (init_scene(), scene_exports)));

