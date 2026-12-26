// Use the video’s intrinsic orientation. The preview is mirrored with CSS.
export function captureFrame(video: HTMLVideoElement) {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height || video.readyState < 2) throw new Error('No video frame');
  const scale = Math.min(1, 1280 / Math.max(width, height), 960 / Math.min(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  context.translate(canvas.width, 0);
  context.scale(-1, 1);
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function encode(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Encoding failed')), 'image/jpeg', quality);
  });
}

export async function compressPhoto(frame: HTMLCanvasElement) {
  let canvas = frame;
  for (const quality of [0.84, 0.76, 0.8, 0.74]) {
    const blob = await encode(canvas, quality);
    if (blob.type !== 'image/jpeg' || !blob.size) throw new Error('Invalid snapshot');
    if (blob.size <= 300_000) return blob;
    if (quality === 0.76) {
      canvas = document.createElement('canvas');
      const scale = Math.sqrt(200_000 / blob.size);
      canvas.width = Math.round(frame.width * scale);
      canvas.height = Math.round(frame.height * scale);
      canvas.getContext('2d')!.drawImage(frame, 0, 0, canvas.width, canvas.height);
    }
  }
  throw new Error('Snapshot too large');
}
