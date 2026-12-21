import { MAX_IMAGE_LENGTH, newId, type Photo } from './journal';

export async function importPhoto(file: File): Promise<Photo> {
  const source = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = source;
    await image.decode();

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image conversion is unavailable.');

    for (const dimension of [1800, 1400, 1050, 750]) {
      const scale = Math.min(
        1,
        dimension / Math.max(image.naturalWidth, image.naturalHeight),
      );
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = 'white';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const src = canvas.toDataURL('image/jpeg', 0.82);
      if (src.length <= MAX_IMAGE_LENGTH) {
        return { id: newId(), src, alt: '', note: '' };
      }
    }
    throw new Error('The image is too large.');
  } finally {
    URL.revokeObjectURL(source);
  }
}
