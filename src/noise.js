export class OpenSimplexNoise {
  constructor(seed = 1234) {
    if (typeof seed !== 'number') throw new Error("Seed must be a number for deterministic terrain!");
    this.perm = new Uint8Array(512);
    const source = new Uint8Array(256);
    for (let i = 0; i < 256; i++) source[i] = i;
    let rand = mulberry32(seed);
    for (let i = 255; i >= 0; i--) {
      const r = rand() * (i + 1) | 0;
      [source[i], source[r]] = [source[r], source[i]];
    }
    for (let i = 0; i < 512; i++) this.perm[i] = source[i & 255];
    this.grad2 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    function mulberry32(a) {
      return function () {
        let t = a += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
  }
  noise2D(x, y) {
    const G2 = (3 - Math.sqrt(3)) / 6;
    const s = (x + y) * 0.5 * (Math.sqrt(3) - 1);
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const t = (i + j) * G2;
    const X0 = i - t, Y0 = j - t;
    const x0 = x - X0, y0 = y - Y0;
    const i1 = x0 > y0 ? 1 : 0;
    const j1 = x0 > y0 ? 0 : 1;
    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2;
    const y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    const gi0 = this.perm[ii + this.perm[jj]] % 8;
    const gi1 = this.perm[ii + i1 + this.perm[jj + j1]] % 8;
    const gi2 = this.perm[ii + 1 + this.perm[jj + 1]] % 8;
    const t0 = 0.5 - x0 * x0 - y0 * y0;
    const n0 = t0 < 0 ? 0 : Math.pow(t0, 4) * this.dot(this.grad2[gi0], x0, y0);
    const t1 = 0.5 - x1 * x1 - y1 * y1;
    const n1 = t1 < 0 ? 0 : Math.pow(t1, 4) * this.dot(this.grad2[gi1], x1, y1);
    const t2 = 0.5 - x2 * x2 - y2 * y2;
    const n2 = t2 < 0 ? 0 : Math.pow(t2, 4) * this.dot(this.grad2[gi2], x2, y2);
    return 70 * (n0 + n1 + n2);
  }
  dot(g, x, y) {
    return g[0] * x + g[1] * y;
  }
}
