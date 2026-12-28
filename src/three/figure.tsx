"use client";

import { useThree } from "@react-three/fiber";
import { use, useEffect, useMemo } from "react";
import { Matrix4, Raycaster, SkinnedMesh, Sphere, Vector2, Vector3 } from "three";
import { ANATOMY_PARTS, loadAnatomy, type Layer } from "./anatomy";
import { boneMaterial, createPartTexture, muscleMaterial, writeParts, type PartState } from "./materials";
import type { Rig } from "./rig";

export interface FigureProps {
  rig: Rig;
  states: PartState[];
  layer?: Layer;
  /** Called with a muscle index when one is pressed (not dragged), or null for a press beside the figure. */
  onPick?: (part: number | null) => void;
  shadows?: boolean;
}

export function Figure({ rig, states, layer = "surface", onPick, shadows = true }: FigureProps) {
  const geometry = use(loadAnatomy());
  const { gl, camera, invalidate } = useThree();

  const model = useMemo(() => {
    const parts = createPartTexture(ANATOMY_PARTS.length);
    const materials = { muscle: muscleMaterial(parts), bone: boneMaterial("bone", "#e9dec7"), skin: boneMaterial("clay", "#d9c9b4") };
    const meshes = (["muscle", "bone", "skin"] as const).map((kind) => {
      const mesh = new SkinnedMesh(geometry[kind], materials[kind]);
      mesh.bind(rig.skeleton, new Matrix4());
      mesh.frustumCulled = false;
      mesh.boundingSphere = new Sphere(new Vector3(0, 0.9, 0), 4);
      return mesh;
    });
    return { parts, materials, meshes };
  }, [geometry, rig]);

  useEffect(() => {
    writeParts(model.parts, states);
    invalidate();
  }, [model, states, invalidate]);

  useEffect(() => {
    for (const mesh of model.meshes) mesh.castShadow = shadows;
    model.meshes[2].visible = layer !== "skeleton";
    invalidate();
  }, [model, layer, shadows, invalidate]);

  // Free the graphics memory when the scene closes. The download stays cached.
  useEffect(() => () => {
    model.parts.dispose();
    for (const m of Object.values(model.materials)) m.dispose();
    for (const g of Object.values(geometry)) g.dispose();
    rig.skeleton.dispose();
  }, [model, geometry, rig]);

  // One ray for each press. Hover rays against a skinned mesh would cost a frame each.
  useEffect(() => {
    if (!onPick) return;
    const el = gl.domElement, ray = new Raycaster(), at = new Vector2();
    let down: [number, number] | null = null;
    const press = (e: PointerEvent) => { down = e.isPrimary ? [e.clientX, e.clientY] : null; };
    const release = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const box = el.getBoundingClientRect();
      ray.setFromCamera(at.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
      const muscle = model.meshes[0], data = muscle.geometry.getAttribute("_data");
      const hit = ray.intersectObject(muscle, false).map((h) => (h.face ? data.getX(h.face.a) : -1)).find((i) => i >= 0 && states[i].show > 0.5);
      onPick(hit ?? null);
    };
    el.addEventListener("pointerdown", press);
    el.addEventListener("pointerup", release);
    return () => {
      el.removeEventListener("pointerdown", press);
      el.removeEventListener("pointerup", release);
    };
  }, [gl, camera, model, states, onPick]);

  return (
    <group>
      <primitive object={rig.root} dispose={null} />
      {model.meshes.map((mesh, i) => <primitive key={i} object={mesh} dispose={null} />)}
    </group>
  );
}
