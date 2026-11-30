/**
 * Client-side vehicle photo compression so IndexedDB stays fast and light,
 * even when users upload high-resolution smartphone photos.
 */

const MAX_DIMENSION = 1400;
const JPEG_QUALITY = 0.82;

export async function compressVehicleImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  // Max raw upload sanity limit: 20 MB
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Image is too large (max 20 MB).');
  }

  const dataUrl = await readFileAsDataUrl(file);

  // If SVG or running in an environment without canvas support, return directly
  if (file.type === 'image/svg+xml' || typeof document === 'undefined') {
    return dataUrl;
  }

  try {
    const img = await loadImage(dataUrl);
    let { width, height } = img;

    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;

    ctx.drawImage(img, 0, 0, width, height);

    // Prefer WebP when supported, fallback to JPEG
    const webp = canvas.toDataURL('image/webp', JPEG_QUALITY);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  } catch {
    return dataUrl;
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}
