/**
 * WAV Audio Header Analyzer
 * RIFF WAVE 규격을 파싱하여 정확한 재생 시간(초)을 계산합니다.
 */

export interface WavMetadata {
  durationSeconds: number;
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  byteRate: number;
  dataSize: number;
}

export function parseWavHeader(buffer: Buffer): WavMetadata | null {
  try {
    if (buffer.length < 44) return null;

    const riff = buffer.toString('ascii', 0, 4);
    const wave = buffer.toString('ascii', 8, 12);
    if (riff !== 'RIFF' || wave !== 'WAVE') return null;
    const riffEnd = buffer.readUInt32LE(4) + 8;
    if (riffEnd > buffer.length) return null;

    // fmt 청크 찾기
    let offset = 12;
    let sampleRate = 0;
    let channels = 0;
    let bitsPerSample = 0;
    let byteRate = 0;
    let dataSize = 0;

    while (offset + 8 <= riffEnd) {
      const chunkId = buffer.toString('ascii', offset, offset + 4);
      const chunkSize = buffer.readUInt32LE(offset + 4);
      if (offset + 8 + chunkSize > riffEnd) return null;

      if (chunkId === 'fmt ' && chunkSize >= 16) {
        channels = buffer.readUInt16LE(offset + 10);
        sampleRate = buffer.readUInt32LE(offset + 12);
        byteRate = buffer.readUInt32LE(offset + 16);
        bitsPerSample = buffer.readUInt16LE(offset + 22);
      } else if (chunkId === 'data') {
        dataSize = chunkSize;
      }
      if (byteRate && dataSize) break;
      offset += 8 + chunkSize + (chunkSize % 2);
    }

    if (!sampleRate || !channels || !byteRate || !dataSize) return null;

    return {
      durationSeconds: dataSize / byteRate,
      sampleRate,
      channels,
      bitsPerSample,
      byteRate,
      dataSize,
    };
  } catch (err) {
    console.error('Failed to parse WAV header:', err);
    return null;
  }
}
