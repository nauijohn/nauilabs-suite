function decodeText(bytes: Uint8Array) {
  const encoding = bytes[0];
  let data = bytes.slice(1);
  if (data.length > 1 && data[data.length - 1] === 0) data = data.slice(0, -1);
  const decoder = new TextDecoder(encoding === 1 || encoding === 2 ? 'utf-16be' : encoding === 3 ? 'utf-8' : 'iso-8859-1');
  return decoder.decode(data).replace(/^\uFEFF/, '').split('\0')[0].split(';')[0].trim();
}

export async function readAudioFile(file: File) {
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
  const bytes = new Uint8Array(buffer);
  const result: { title?: string; artist?: string; album?: string; artwork?: Blob } = {};
  if (bytes.length < 10 || new TextDecoder().decode(bytes.slice(0, 3)) !== 'ID3') return result;

  const size = (bytes[6] << 21) | (bytes[7] << 14) | (bytes[8] << 7) | bytes[9];
  let offset = 10;
  while (offset + 10 <= Math.min(bytes.length, size + 10)) {
    const id = new TextDecoder().decode(bytes.slice(offset, offset + 4));
    if (!/^[A-Z0-9]{4}$/.test(id)) break;
    const frameSize = new DataView(bytes.buffer, offset + 4, 4).getUint32(0);
    const body = bytes.slice(offset + 10, offset + 10 + frameSize);
    if (id === 'TIT2') result.title = decodeText(body);
    if (id === 'TPE1') result.artist = decodeText(body);
    if (id === 'TALB') result.album = decodeText(body);
    if (id === 'APIC') {
      const mimeEnd = body.indexOf(0, 1);
      const descriptionEnd = body.indexOf(0, mimeEnd + 2);
      const imageStart = descriptionEnd + 1;
      const mime = new TextDecoder().decode(body.slice(1, mimeEnd));
      if (mimeEnd > 0 && imageStart < body.length) result.artwork = new File([body.slice(imageStart)], 'cover', { type: mime });
    }
    offset += 10 + frameSize;
  }
  return result;
}
