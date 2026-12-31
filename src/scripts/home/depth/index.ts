/** Profundidad de la portada: el punto de vista sigue al ratón o, si se activa, a la cabeza. */
import { byId } from '../../shared/dom';
import type { HomeStrings } from '../types';
import type { HeadPose, HeadTracker } from './head-tracking';
import { createDepthScene, type DepthSpace } from './scene';

const MOUSE_REACH = 0.8; // Parte del recorrido del ratón que hace el ojo
const HEAD_GAIN = 2; // Frente a una laptop la cabeza se mueve poco
const SCREEN_WIDTH_M = 0.32; // Pantalla de laptop de 14-15"
const CALIBRATION_FRAMES = 12;
const LOST_FACE_MS = 1200;
const UNSEEN_NOTICE_MS = 2500;

export function initDepth({ strings, reduceMotion }: { strings: HomeStrings; reduceMotion: boolean }): DepthSpace {
  const scene = createDepthScene({ reduceMotion });
  const button = byId('depth-toggle', HTMLButtonElement);
  const status = byId('depth-status', HTMLSpanElement);
  const switchButton = byId('depth-switch', HTMLButtonElement);
  const lamp = byId('depth-lamp', HTMLSpanElement);

  let tracker: HeadTracker | null = null;
  let busy = false;
  let lastSeen = -Infinity;
  // Con la cámara encendida pero sin cara a la vista, el ratón sigue mandando
  const headInControl = () => tracker !== null && performance.now() - lastSeen < LOST_FACE_MS;

  window.addEventListener('pointermove', (e) => {
    if (headInControl() || reduceMotion || e.pointerType !== 'mouse') return;
    if (document.querySelector('dialog[open]')) return;
    scene.lookFrom({
      x: (e.clientX - window.innerWidth / 2) * MOUSE_REACH,
      y: (e.clientY - window.innerHeight / 2) * MOUSE_REACH,
      distance: 1,
    });
  });
  document.documentElement.addEventListener('pointerleave', () => {
    if (!headInControl()) scene.rest();
  });

  // Se llama en cada fotograma: solo escribe si cambia, para no repetir el aviso al lector de pantalla
  function setStatus(message: string) {
    if (status.textContent !== message) status.textContent = message;
  }

  /** La postura al encender es el centro; después solo cuenta cuánto se aparta. */
  function createPoseHandler() {
    const first: HeadPose[] = [];
    let origin: HeadPose | null = null;
    let unseenSince = performance.now();
    return (pose: HeadPose | null) => {
      const now = performance.now();
      if (!pose) {
        if (tracker && switchButton.hidden && now - unseenSince > UNSEEN_NOTICE_MS) {
          setStatus(strings.depthUnseen.replace('{camera}', tracker.cameraName));
          switchButton.hidden = false;
        }
        return;
      }
      lastSeen = unseenSince = now;
      setStatus(strings.depthActive);
      switchButton.hidden = true;
      if (!origin) {
        first.push(pose);
        if (first.length < CALIBRATION_FRAMES) return;
        const mean = (key: keyof HeadPose) => first.reduce((sum, p) => sum + p[key], 0) / first.length;
        origin = { x: mean('x'), y: mean('y'), z: mean('z') };
      }
      const pxPerMeter = (window.screen.width / SCREEN_WIDTH_M) * HEAD_GAIN;
      scene.lookFrom({
        x: (pose.x - origin.x) * pxPerMeter,
        y: (pose.y - origin.y) * pxPerMeter,
        distance: pose.z / origin.z,
      });
    };
  }

  function turnOff(message = strings.depthNote) {
    tracker?.stop();
    tracker = null;
    switchButton.hidden = true;
    button.textContent = strings.depthOn;
    lamp.textContent = 'OFF';
    setStatus(message);
    scene.rest();
  }

  async function turnOn(deviceId?: string) {
    busy = true;
    button.textContent = strings.depthLoading;
    setStatus(strings.depthAsking);
    try {
      const { startHeadTracking } = await import('./head-tracking');
      tracker = await startHeadTracking({ deviceId, onGranted: () => setStatus(strings.depthNote), onPose: createPoseHandler() });
      button.textContent = strings.depthOff;
      lamp.textContent = 'ON';
    } catch (error) {
      const name = error instanceof DOMException ? error.name : '';
      if (name === 'NotAllowedError') turnOff(strings.depthDenied);
      else if (name === 'NotFoundError' || name === 'NotReadableError') turnOff(strings.depthMissing);
      else {
        console.error('[profundidad] No arrancó la cámara:', error);
        turnOff(strings.depthFailed);
      }
    } finally {
      busy = false;
    }
  }

  button.addEventListener('click', () => {
    if (busy) return;
    if (tracker) turnOff();
    else void turnOn();
  });

  switchButton.addEventListener('click', async () => {
    if (busy || !tracker) return;
    busy = true;
    const next = await tracker.nextCamera().finally(() => (busy = false));
    if (!next) {
      setStatus(strings.depthOnlyCamera);
      return;
    }
    turnOff();
    void turnOn(next);
  });

  window.addEventListener('pagehide', () => {
    if (tracker) turnOff();
  });

  return scene.space;
}
