// Reads QR codes from the rear camera. Uses the browser's BarcodeDetector where it
// exists (Chrome on Android) and falls back to jsQR everywhere else (iPhone included).

type Detector = { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> }
// Not in TypeScript's DOM types yet.
type DetectorClass = {
  new (options: { formats: string[] }): Detector
  getSupportedFormats(): Promise<string[]>
}

export interface ScannerHandle {
  stop(): void
}

export class CameraError extends Error {}

async function nativeDetector(): Promise<Detector | null> {
  const BD = (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector
  if (!BD) return null
  try {
    const formats = await BD.getSupportedFormats()
    return formats.includes('qr_code') ? new BD({ formats: ['qr_code'] }) : null
  } catch {
    return null
  }
}

/** Decode one frame with jsQR. Exported for testing. */
export async function decodeWithJsQR(canvas: HTMLCanvasElement): Promise<string | null> {
  const { default: jsQR } = await import('jsqr')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  return jsQR(data, width, height, { inversionAttempts: 'dontInvert' })?.data ?? null
}

export async function startScanner(
  video: HTMLVideoElement,
  onCode: (text: string) => void,
): Promise<ScannerHandle> {
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError('This browser can’t use the camera here.')
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // Ask for HD: browsers often default to 640×480, and more pixels per QR square
      // makes dense codes (10 long names) far more forgiving of blur and distance.
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    })
  } catch (e) {
    const name = (e as DOMException).name
    throw new CameraError(
      name === 'NotAllowedError'
        ? 'Camera access was blocked. Allow it in your browser settings, or paste a code instead.'
        : 'Couldn’t start the camera. You can paste a code instead.',
    )
  }

  video.srcObject = stream
  video.setAttribute('playsinline', '')
  video.muted = true
  await video.play()

  const detector = await nativeDetector()
  const canvas = document.createElement('canvas')
  let stopped = false
  let timer = 0

  const scan = async () => {
    if (stopped) return
    try {
      if (video.readyState >= 2 && video.videoWidth) {
        let text: string | null = null
        if (detector) {
          text = (await detector.detect(video))[0]?.rawValue ?? null
        } else {
          // Only shrink frames bigger than HD: keeps jsQR fast without losing detail.
          const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight))
          canvas.width = Math.round(video.videoWidth * scale)
          canvas.height = Math.round(video.videoHeight * scale)
          canvas
            .getContext('2d', { willReadFrequently: true })!
            .drawImage(video, 0, 0, canvas.width, canvas.height)
          text = await decodeWithJsQR(canvas)
        }
        if (text && !stopped) onCode(text)
      }
    } catch {
      // A bad frame; try the next one.
    }
    if (!stopped) timer = window.setTimeout(scan, 150)
  }
  void scan()

  return {
    stop() {
      stopped = true
      clearTimeout(timer)
      stream.getTracks().forEach((t) => t.stop())
      video.srcObject = null
    },
  }
}
