import { describe, expect, it } from 'vitest';
import { mediaPalette, mediaStyle, paletteFromPixels } from './mediaColor';

describe('mediaPalette', () => {
  it('es determinista para el mismo seed', () => {
    expect(mediaPalette('https://cdn.example/a.jpg')).toEqual(
      mediaPalette('https://cdn.example/a.jpg')
    );
  });

  it('usa el seed de respaldo cuando está vacío', () => {
    expect(mediaPalette('')).toEqual(mediaPalette(null));
    expect(mediaPalette('   ')).toEqual(mediaPalette(undefined));
  });

  it('produce matices distintos para portadas distintas', () => {
    const first = mediaPalette('https://cdn.example/one.jpg');
    const second = mediaPalette('https://cdn.example/two.jpg');
    expect(first.hue).not.toBe(second.hue);
  });

  it('mantiene luminosidades seguras para texto sobre fondo oscuro', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      const palette = mediaPalette(seed);
      expect(palette.background).toMatch(/^hsl\(\d+ 38% 13%\)$/);
      expect(palette.accent).toMatch(/^hsl\(\d+ 68% 68%\)$/);
    }
  });
});

describe('mediaStyle', () => {
  it('expone las variables CSS de fondo y acento', () => {
    const style = mediaStyle('takt op.Destiny');
    expect(style).toContain('--media-background: hsl(');
    expect(style).toContain('--media-accent: hsl(');
  });
});

function pixels(r: number, g: number, b: number, count = 16, alpha = 255): number[] {
  const data: number[] = [];
  for (let index = 0; index < count; index += 1) {
    data.push(r, g, b, alpha);
  }
  return data;
}

describe('paletteFromPixels', () => {
  it('deriva el matiz del color dominante de la portada', () => {
    expect(paletteFromPixels(pixels(255, 0, 0))).toEqual({
      hue: 0,
      background: 'hsl(0 38% 13%)',
      accent: 'hsl(0 68% 68%)'
    });
    expect(paletteFromPixels(pixels(0, 255, 0))?.hue).toBe(120);
    expect(paletteFromPixels(pixels(0, 0, 255))?.hue).toBe(240);
  });

  it('elige el color con más peso cuando hay varios', () => {
    const mixed = [...pixels(255, 0, 0, 30), ...pixels(0, 0, 255, 4)];
    expect(paletteFromPixels(mixed)?.hue).toBe(0);
  });

  it('ignora píxeles transparentes, negros, blancos y grises', () => {
    expect(paletteFromPixels(pixels(255, 0, 0, 16, 0))).toBeNull();
    expect(paletteFromPixels(pixels(0, 0, 0))).toBeNull();
    expect(paletteFromPixels(pixels(255, 255, 255))).toBeNull();
    expect(paletteFromPixels(pixels(128, 128, 128))).toBeNull();
    expect(paletteFromPixels([])).toBeNull();
  });

  it('devuelve una paleta legible aunque el color sea muy claro', () => {
    const pale = paletteFromPixels(pixels(255, 230, 240));
    expect(pale).not.toBeNull();
    expect(pale?.background).toMatch(/^hsl\(\d+ 38% 13%\)$/);
    expect(pale?.accent).toMatch(/^hsl\(\d+ 68% 68%\)$/);
  });
});
