<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { NodeType } from '$lib/types';

  export let selectedNodeType: NodeType;

  const dispatch = createEventDispatcher();

  const nodeTypes: { type: NodeType; label: string; color: string; icon: string }[] = [
    { type: 'ask', label: 'Ask', color: 'bg-blue-500', icon: '👂' },
    { type: 'play', label: 'Play', color: 'bg-green-500', icon: '🔊' },
    { type: 'decision', label: 'Decision', color: 'bg-yellow-500', icon: '❓' },
    { type: 'lookup', label: 'Lookup', color: 'bg-purple-500', icon: '💻' },
    { type: 'step', label: 'Step', color: 'bg-orange-500', icon: '👣' },
    { type: 'group', label: 'Group', color: 'bg-indigo-500', icon: '📁' },
    { type: 'endgroup', label: 'End Group', color: 'bg-gray-500', icon: '📂' }
  ];

  function selectNodeType(nodeType: NodeType) {
    dispatch('nodeTypeSelect', { nodeType });
  }

  function handleDragStart(event: DragEvent, nodeType: NodeType) {
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', nodeType);
      event.dataTransfer.effectAllowed = 'copy';
      dispatch('dragStart', { nodeType });
    }
  }

  function handleDragEnd(event: DragEvent) {
    dispatch('dragEnd');
  }
</script>

<div class="w-64 bg-gray-100 border-r border-gray-300 p-4">
  <h3 class="text-lg font-semibold mb-4">State Palette</h3>
  
  <div class="space-y-2">
    {#each nodeTypes as nodeType}
      <div
        class="flex items-center p-3 border rounded cursor-pointer transition-colors
               {selectedNodeType === nodeType.type ? 'bg-blue-100 border-blue-300' : 'bg-white border-gray-200 hover:bg-gray-50'}"
        draggable="true"
        on:click={() => selectNodeType(nodeType.type)}
        on:dragstart={(e) => handleDragStart(e, nodeType.type)}
        on:dragend={handleDragEnd}
        role="button"
        tabindex="0"
      >
        <div class="w-12 h-10 mr-3 flex items-center justify-center">
          <div class="w-10 h-8 bg-white border border-gray-400 rounded-sm overflow-hidden shadow-sm">
            <div class="w-full h-2 {nodeType.color} flex items-center justify-center">
              <span class="text-xs">{nodeType.icon}</span>
            </div>
            <div class="w-full h-6 bg-white"></div>
          </div>
        </div>
        <span class="text-sm font-medium">{nodeType.label}</span>
      </div>
    {/each}
  </div>
  
  <div class="mt-6 p-3 bg-blue-50 rounded text-sm">
    <p class="font-medium text-blue-800">Instructions:</p>
    <ul class="mt-2 text-blue-700 space-y-1">
      <li>• Drag states to canvas</li>
      <li>• Click "+ Add Transition" to create rows</li>
      <li>• Drag orange handles to connect</li>
      <li>• Transitions show as labeled rows</li>
      <li>• Right-click edges to delete</li>
    </ul>
  </div>
</div>