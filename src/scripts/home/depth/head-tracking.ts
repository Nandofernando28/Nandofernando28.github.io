/**
 * Posición de la cabeza con la cámara. Todo se calcula en el navegador: ningún fotograma sale del equipo.
 * MediaPipe va fijado a 0.10.35: desde la 1.x la librería envía métricas de uso a Google.
 */
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import { createOneEuro } from './one-euro';

/** Metros respecto a la cámara. x: derecha del usuario; y: hacia abajo; z: distancia. */
export interface HeadPose {
  x: number;
  y: number;
  z: number;
}

const MODEL_URL = '/models/face_landmarker.task'; // face_landmarker float16/1
const PUPIL_DISTANCE_M = 0.063; // Media en adultos
const FOCAL_RATIO = 0.785; // Focal / ancho de imagen con ~65° de campo, típico en laptops
const LEFT_IRIS = 473;
const RIGHT_IRIS = 468;

interface HeadTrackingOptions {
  /** Cámara concreta; sin ella elige el navegador. */
  deviceId?: string;
  /** Permiso concedido; empieza la descarga del modelo. */
  onGranted: () => void;
  /** Un aviso por fotograma; null si no se ve ninguna cara. */
  onPose: (pose: HeadPose | null) => void;
}

export interface HeadTracker {
  cameraName: string;
  /** Id de la cámara siguiente, o null si no hay otra. */
  nextCamera: () => Promise<string | null>;
  stop: () => void;
}

export async function startHeadTracking({ deviceId, onGranted, onPose }: HeadTrackingOptions): Promise<HeadTracker> {
  if (!navigator.mediaDevices) throw new DOMException('Sin acceso a la cámara', 'NotFoundError');
  // Primero el permiso: si se deniega no se descarga nada
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }),
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 60 },
    },
  });
  onGranted();
  const stopStream = () => stream.getTracks().forEach((track) => track.stop());

  try {
    const { FaceLandmarker } = await import('@mediapipe/tasks-vision');
    const landmarker = await FaceLandmarker.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      { baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' }, runningMode: 'VIDEO', numFaces: 1 },
    );

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();

    const smooth = { x: createOneEuro(1.2, 6), y: createOneEuro(1.2, 6), z: createOneEuro(0.6, 2) };
    let raf = 0;
    let lastVideoTime = -1;

    const detect = (now: number) => {
      raf = requestAnimationFrame(detect);
      if (video.currentTime === lastVideoTime || video.videoWidth === 0) return;
      lastVideoTime = video.currentTime;

      const face = landmarker.detectForVideo(video, now).faceLandmarks[0];
      const left = face?.[LEFT_IRIS];
      const right = face?.[RIGHT_IRIS];
      if (!left || !right) {
        onPose(null);
        return;
      }
      const w = video.videoWidth;
      const h = video.videoHeight;
      const pupilsPx = Math.hypot((left.x - right.x) * w, (left.y - right.y) * h);
      if (pupilsPx < 4) return;
      const z = (PUPIL_DISTANCE_M * FOCAL_RATIO * w) / pupilsPx;
      const perPixel = z / (FOCAL_RATIO * w);
      const seconds = now / 1000;
      onPose({
        // La imagen no está en espejo: moverse a la derecha es ir a la izquierda de la imagen
        x: smooth.x((0.5 - (left.x + right.x) / 2) * w * perPixel, seconds),
        y: smooth.y(((left.y + right.y) / 2 - 0.5) * h * perPixel, seconds),
        z: smooth.z(z, seconds),
      });
    };
    raf = requestAnimationFrame(detect);

    return {
      cameraName: stream.getVideoTracks()[0]?.label ?? '',
      nextCamera: async () => {
        // Las infrarrojas (Windows Hello) no dan una imagen útil
        const cameras = (await navigator.mediaDevices.enumerateDevices()).filter(
          (d) => d.kind === 'videoinput' && !/\bIR\b|infrared/i.test(d.label),
        );
        const current = stream.getVideoTracks()[0]?.getSettings().deviceId;
        const next = cameras[(cameras.findIndex((d) => d.deviceId === current) + 1) % cameras.length];
        return next && next.deviceId !== current ? next.deviceId : null;
      },
      stop: () => {
        cancelAnimationFrame(raf);
        stopStream();
        video.srcObject = null;
        landmarker.close();
      },
    };
  } catch (error) {
    stopStream();
    throw error;
  }
}
