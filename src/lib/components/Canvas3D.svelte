<script lang="ts">
  import { Canvas } from '@threlte/core';

  interface Props {
    renderMode?: 'always' | 'on-demand';
    children?: import('svelte').Snippet;
  }

  let { renderMode = 'always', children }: Props = $props();
</script>

<div style="width:100%;height:100%;position:absolute;inset:0">
  <Canvas renderMode={renderMode}>
    {@render children?.()}
  </Canvas>
</div>
