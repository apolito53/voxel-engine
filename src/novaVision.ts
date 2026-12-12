import * as THREE from "three";
import type { NovaImage } from "./novaLinkHost";

// 768 x 432 RGBA fits Colony Link's 2 MiB base64 envelope even as noisy PNG.
export const NOVA_VIEW = { width: 768, height: 432, fov: 68 } as const;

export function droneCamera(drone: THREE.Object3D, far: number): THREE.PerspectiveCamera {
  const { width, height, fov } = NOVA_VIEW;
  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.05, far);
  drone.getWorldPosition(camera.position);
  drone.getWorldQuaternion(camera.quaternion);
  camera.rotateY(Math.PI); // The camera looks along -Z, the pilot group along +Z.
  camera.updateMatrixWorld();
  return camera;
}

/** Freeze this pose synchronously. Restore the player's pass before awaiting GPU readback. */
export async function captureNovaView(
  renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
  sky: THREE.Object3D, hidden: THREE.Object3D[]
): Promise<NovaImage> {
  const { width, height } = NOVA_VIEW;
  const target = new THREE.WebGLRenderTarget(width, height, { colorSpace: THREE.SRGBColorSpace });
  const before = renderer.getRenderTarget();
  const visibility = hidden.map(object => object.visible);
  const skyOrigin = sky.position.clone();
  const shadows = renderer.shadowMap.autoUpdate;
  const pixels = new Uint8Array(width * height * 4);
  try {
    let read;
    try {
      for (const object of hidden) object.visible = false;
      sky.position.copy(camera.position);
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      read = renderer.readRenderTargetPixelsAsync(target, 0, 0, width, height, pixels);
    } finally {
      renderer.setRenderTarget(before);
      renderer.shadowMap.autoUpdate = shadows;
      sky.position.copy(skyOrigin);
      hidden.forEach((object, index) => { object.visible = visibility[index]; });
    }
    await read;
  } finally {
    target.dispose();
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw Error("No image encoder");
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const start = (height - y - 1) * width * 4;
    image.data.set(pixels.subarray(start, start + width * 4), y * width * 4);
  }
  context.putImageData(image, 0, 0);
  const data = canvas.toDataURL("image/png").split(",")[1];
  if (!data || data.length > 2 * 1024 * 1024 - 22) throw Error("Image unavailable");
  return { data, mimeType: "image/png" };
}
