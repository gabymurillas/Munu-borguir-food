/**
 * Reduce una foto del teléfono (a menudo 4000 px y varios MB) a WebP de máximo 1000 px antes
 * de subirla: carga más rápido en el menú y respeta el límite de 2 MB del bucket.
 */
const MAX_SIZE = 1000;
const QUALITY = 0.82;

export async function toWebp(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo no es una imagen.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIZE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('El navegador no pudo procesar la imagen.');
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', QUALITY),
  );
  if (!blob) throw new Error('No se pudo convertir la imagen.');
  return blob;
}
