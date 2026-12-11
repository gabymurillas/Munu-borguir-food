/** Tamaño final de las fotos de producto (4:3), suficiente para pantallas retina. */
const WIDTH = 800;
const HEIGHT = 600;
const QUALITY = 0.82;

export interface ProductPhoto {
  dataUrl: string;
  /** Extensión del archivo a subir: WebP donde se puede crear; JPEG en Safari (iPhone/Mac). */
  ext: 'webp' | 'jpg';
}

/** Lee la foto. `createImageBitmap` es lo más rápido; `<img>` es el respaldo (Safari viejo, HEIC). */
async function decode(
  file: File,
): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  try {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return {
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        release: () => URL.revokeObjectURL(url),
      };
    } catch {
      URL.revokeObjectURL(url);
      throw new Error('No se pudo leer la imagen. Prueba con otra foto (JPG o PNG).');
    }
  }
}

/**
 * Recorta al centro en 4:3, reduce a 800×600 y la comprime en el navegador. Así una foto de
 * 4 MB del teléfono queda en ~80–150 KB antes de subirla. Safari no sabe crear WebP, así que
 * ahí se usa JPEG (todas las pantallas lo muestran igual).
 */
export async function toProductPhoto(file: File): Promise<ProductPhoto> {
  if (file.type && !file.type.startsWith('image/')) throw new Error('El archivo no es una imagen.');
  const image = await decode(file);
  if (!image.width || !image.height) {
    image.release();
    throw new Error('No se pudo leer la imagen. Prueba con otra foto.');
  }

  const scale = Math.max(WIDTH / image.width, HEIGHT / image.height);
  const w = image.width * scale;
  const h = image.height * scale;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    image.release();
    throw new Error('Tu navegador no puede procesar imágenes.');
  }
  // Fondo blanco: las PNG con transparencia no quedan negras al pasar a JPEG.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image.source, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
  image.release();

  const webp = canvas.toDataURL('image/webp', QUALITY);
  if (webp.startsWith('data:image/webp')) return { dataUrl: webp, ext: 'webp' };

  const jpeg = canvas.toDataURL('image/jpeg', QUALITY);
  if (jpeg.startsWith('data:image/jpeg')) return { dataUrl: jpeg, ext: 'jpg' };
  throw new Error('Tu navegador no pudo procesar la foto. Intenta de nuevo.');
}
