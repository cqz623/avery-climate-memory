/* V10.2.3: display-only surroundings from the existing embedded study model. */
(() => {
  'use strict';

  function create({ THREE, context, ground, isExplore, compatible }) {
    const records = new Map();
    const noPick = () => {};
    let active = false;
    let disposed = false;

    function remember(object) {
      if (!records.has(object)) records.set(object, {
        material: object.material,
        renderOrder: object.renderOrder,
        raycast: object.raycast,
        ownRaycast: Object.prototype.hasOwnProperty.call(object, 'raycast'),
        presentationMaterial: null,
      });
      return records.get(object);
    }

    function show() {
      if (active) return;
      active = true;
      context.traverse(object => {
        if (!object.material) return;
        const record = remember(object);
        // Opaque, unlit masses draw before Avery without writing depth. This
        // keeps foreground context from tinting or hiding the analytical map.
        // Existing positions, indices, edges and world transforms are reused.
        record.presentationMaterial = object.isLineSegments
          ? new THREE.LineBasicMaterial({ color: globalThis.AveryScientificPalettes.states.contextEdge, depthWrite: false, toneMapped: false })
          : new THREE.MeshBasicMaterial({ color: globalThis.AveryScientificPalettes.states.context, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
        object.material = record.presentationMaterial;
        object.renderOrder = object.isLineSegments ? -19 : -20;
        object.raycast = noPick;
      });
      const groundRecord=remember(ground);
      groundRecord.presentationMaterial=new THREE.MeshBasicMaterial({color:globalThis.AveryScientificPalettes.states.background,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
      ground.material=groundRecord.presentationMaterial;
      ground.renderOrder = -30;
      ground.raycast = noPick;
    }

    function restore() {
      if (!active) return;
      for (const [object, record] of records) {
        object.material = record.material;
        object.renderOrder = record.renderOrder;
        if (record.ownRaycast) object.raycast = record.raycast;
        else delete object.raycast;
        record.presentationMaterial?.dispose();
      }
      records.clear();
      active = false;
    }

    function sync() {
      if (disposed) return;
      if (isExplore() && compatible()) {
        show();
        // The legacy checkbox continues to store only the Advanced preference.
        context.visible = true;
        ground.visible = true;
      } else {
        restore();
        // Original updateLayers owns visibility outside the Explore workspace.
      }
    }

    function getSnapshot() {
      const objects = [];
      context.traverse(object => {
        if (!object.material) return;
        const position = object.geometry?.attributes.position;
        objects.push({
          type: object.type,
          vertices: position?.count || 0,
          triangles: object.isMesh ? (object.geometry.index?.count || position?.count || 0) / 3 : 0,
          material: object.material.type,
          color: '#' + object.material.color.getHexString(),
          renderOrder: object.renderOrder,
          depthWrite: object.material.depthWrite,
          transparent: object.material.transparent,
          pickExcluded: object.raycast === noPick,
        });
      });
      return {
        source: 'index.html#geomData.context',
        coordinateSystem: 'Rhino Z-up',
        units: 'feet',
        displayOnly: true,
        analytical: false,
        explorePresentation: active,
        visible: context.visible,
        groundVisible: ground.visible,
        nonPickable: active && objects.every(object => object.pickExcluded) && ground.raycast === noPick,
        geometryReused: true,
        transform: { position: context.position.toArray(), quaternion: context.quaternion.toArray(), scale: context.scale.toArray() },
        ground: { radius: ground.geometry.parameters.radius, z: ground.position.z, renderOrder: ground.renderOrder },
        objects,
      };
    }

    return Object.freeze({ sync, getSnapshot, dispose() { restore(); disposed = true; } });
  }

  Object.defineProperty(globalThis, 'AveryContextPresentation', {
    value: Object.freeze({ create }), writable: false,
  });
})();
