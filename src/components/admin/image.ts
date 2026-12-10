/** Tamaño final de las fotos de producto (4:3), suficiente para pantallas retina. */
const WIDTH = 800;
const HEIGHT = 600;
const QUALITY = 0.82;

/**
 * Recorta al centro en 4:3, reduce a 800×600 y convierte a WebP en el navegador. Así una foto
 * de 4 MB del teléfono queda en ~80–150 KB antes de subirla.
 */
export async function toProductPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo no es una imagen.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('No se pudo leer la imagen. Prueba con JPG o PNG.');
  });

  const scale = Math.max(WIDTH / bitmap.width, HEIGHT / bitmap.height);
  const w = bitmap.width * scale;
  const h = bitmap.height * scale;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tu navegador no puede procesar imágenes.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
  bitmap.close();

  const dataUrl = canvas.toDataURL('image/webp', QUALITY);
  if (!dataUrl.startsWith('data:image/webp')) {
    throw new Error('Tu navegador no puede crear WebP. Actualízalo o usa Chrome.');
  }
  return dataUrl;
}
