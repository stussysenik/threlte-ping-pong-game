<script lang="ts">
  import { T } from '@threlte/core';
  import { DEFAULT_CONFIG } from '$lib/game/engine';

  const tw = DEFAULT_CONFIG.tableWidth;
  const td = DEFAULT_CONFIG.tableDepth;
  const halfW = tw / 2;
  const halfD = td / 2;
  const legY = -0.8;
  const legOffset = 0.3;
</script>

<T.Mesh position={[0, 0, 0]} receiveShadow castShadow>
  <T.BoxGeometry args={[tw, 0.1, td]} />
  <T.MeshStandardMaterial color="#0d4a2e" roughness={0.6} metalness={0.05} />
</T.Mesh>

<T.Mesh position={[0, -0.12, 0]}>
  <T.BoxGeometry args={[tw - 1, 0.12, td - 1]} />
  <T.MeshStandardMaterial color="#072d1b" roughness={0.8} />
</T.Mesh>

<T.Mesh position={[-halfW + 0.03, 0.08, 0]}>
  <T.BoxGeometry args={[0.04, 0.01, td - 0.2]} />
  <T.MeshStandardMaterial color="white" roughness={0.3} emissive="white" emissiveIntensity={0.1} />
</T.Mesh>

<T.Mesh position={[halfW - 0.03, 0.08, 0]}>
  <T.BoxGeometry args={[0.04, 0.01, td - 0.2]} />
  <T.MeshStandardMaterial color="white" roughness={0.3} emissive="white" emissiveIntensity={0.1} />
</T.Mesh>

<T.Mesh position={[0, 0.08, -halfD + 0.03]}>
  <T.BoxGeometry args={[tw - 0.2, 0.01, 0.04]} />
  <T.MeshStandardMaterial color="white" roughness={0.3} emissive="white" emissiveIntensity={0.1} />
</T.Mesh>

<T.Mesh position={[0, 0.08, halfD - 0.03]}>
  <T.BoxGeometry args={[tw - 0.2, 0.01, 0.04]} />
  <T.MeshStandardMaterial color="white" roughness={0.3} emissive="white" emissiveIntensity={0.1} />
</T.Mesh>

{#each [
  [-halfW + legOffset, legY, -halfD + legOffset],
  [-halfW + legOffset, legY, halfD - legOffset],
  [halfW - legOffset, legY, -halfD + legOffset],
  [halfW - legOffset, legY, halfD - legOffset],
] as pos}
  <T.Mesh position={[pos[0], pos[1], pos[2]]} castShadow>
    <T.BoxGeometry args={[0.12, 1.4, 0.12]} />
    <T.MeshStandardMaterial color="#1a1a2e" roughness={0.5} metalness={0.3} />
  </T.Mesh>
{/each}
