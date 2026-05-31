<script lang="ts">
  import { T } from '@threlte/core';
  import { DEFAULT_CONFIG } from '$lib/game/engine';
</script>

<T.Mesh position={[0, 0.3, 0]} receiveShadow>
  <T.BoxGeometry args={[0.04, 0.35, DEFAULT_CONFIG.tableDepth + 0.2]} />
  <T.MeshStandardMaterial color="#1a1a1a" roughness={0.8} />
</T.Mesh>

<T.Mesh position={[0, 0.45, -DEFAULT_CONFIG.tableDepth / 2 - 0.08]} castShadow>
  <T.CylinderGeometry args={[0.04, 0.04, 0.55, 8]} />
  <T.MeshStandardMaterial color="#333" roughness={0.4} metalness={0.6} />
</T.Mesh>

<T.Mesh position={[0, 0.45, DEFAULT_CONFIG.tableDepth / 2 + 0.08]} castShadow>
  <T.CylinderGeometry args={[0.04, 0.04, 0.55, 8]} />
  <T.MeshStandardMaterial color="#333" roughness={0.4} metalness={0.6} />
</T.Mesh>
