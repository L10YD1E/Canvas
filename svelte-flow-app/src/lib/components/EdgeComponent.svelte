<script lang="ts">
  import type { Node } from '$lib/types';

  export let fromNode: Node;
  export let toNode: Node;

  // Calculate the line coordinates
  $: x1 = fromNode.x;
  $: y1 = fromNode.y;
  $: x2 = toNode.x;
  $: y2 = toNode.y;
  
  // Debug: log when positions change
  $: if (typeof window !== 'undefined') {
    console.log(`Edge update: from(${x1},${y1}) to(${x2},${y2})`);
  }

  // Calculate arrow direction
  $: dx = x2 - x1;
  $: dy = y2 - y1;
  $: length = Math.sqrt(dx * dx + dy * dy);
  $: angle = Math.atan2(dy, dx);

  // Arrow head size
  const arrowSize = 8;
  
  // Calculate arrow head points
  $: arrowX1 = x2 - arrowSize * Math.cos(angle - Math.PI / 6);
  $: arrowY1 = y2 - arrowSize * Math.sin(angle - Math.PI / 6);
  $: arrowX2 = x2 - arrowSize * Math.cos(angle + Math.PI / 6);
  $: arrowY2 = y2 - arrowSize * Math.sin(angle + Math.PI / 6);
</script>

<!-- Main line -->
<line
  x1={x1}
  y1={y1}
  x2={x2}
  y2={y2}
  stroke="#6b7280"
  stroke-width="2"
  marker-end="url(#arrowhead)"
/>

<!-- Arrow head -->
<polygon
  points="{x2},{y2} {arrowX1},{arrowY1} {arrowX2},{arrowY2}"
  fill="#6b7280"
/>

<!-- Define arrow marker for reuse -->
<defs>
  <marker
    id="arrowhead"
    markerWidth="10"
    markerHeight="7"
    refX="9"
    refY="3.5"
    orient="auto"
  >
    <polygon points="0 0, 10 3.5, 0 7" fill="#6b7280" />
  </marker>
</defs>