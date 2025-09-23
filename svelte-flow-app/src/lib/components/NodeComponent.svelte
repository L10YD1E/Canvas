<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { browser } from '$app/environment';
  import type { Node } from '$lib/types';

  export let node: Node;
  export let isConnecting: boolean = false;
  export let isConnectionStart: boolean = false;
  export let isSelected: boolean = false;

  const dispatch = createEventDispatcher();

  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };
  let isCreatingConnection = false;

  function handleClick(event: MouseEvent) {
    event.stopPropagation();
    if (!isDragging && !isCreatingConnection) {
      dispatch('nodeSelect', { nodeId: node.id });
    }
  }

  function handleConnectionStart(event: MouseEvent, transitionId: string) {
    event.stopPropagation();
    event.preventDefault();
    isCreatingConnection = true;
    
    // Find the transition to get its position
    const transitionIndex = node.transitions.findIndex(t => t.id === transitionId);
    const anchorX = node.x + 160; // Right edge
    const anchorY = node.y - (Math.max(120, 60 + (node.transitions.length + 1) * 32) / 2) + 40 + (transitionIndex * 32) + 16; // Center of the transition row
    
    dispatch('connectionStart', { 
      nodeId: node.id, 
      transitionId,
      x: event.clientX, 
      y: event.clientY,
      anchorX,
      anchorY
    });
    
    // Add event listeners to handle connection creation
    document.addEventListener('mouseup', handleConnectionEnd);
  }

  function handleAddTransition() {
    dispatch('addTransition', { nodeId: node.id });
  }

  function handleDeleteClick(event: MouseEvent) {
    event.stopPropagation();
    event.preventDefault();
    dispatch('deleteNode', { nodeId: node.id });
  }

  function handleConnectionEnd() {
    isCreatingConnection = false;
    document.removeEventListener('mouseup', handleConnectionEnd);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      dispatch('nodeSelect', { nodeId: node.id });
    }
  }

  function handleMouseDown(event: MouseEvent) {
    // Don't start dragging if we're clicking on the connection handle
    if (isConnecting || !browser) return;
    
    // Check if the click is on the connection handle area
    const target = event.target as HTMLElement;
    if (target.classList.contains('connection-handle') || target.closest('.connection-handle')) {
      return;
    }
    
    isDragging = true;
    
    // Get the canvas element to calculate proper coordinates
    const canvasElement = event.currentTarget?.closest('[role="application"]');
    if (canvasElement) {
      const rect = canvasElement.getBoundingClientRect();
      const canvasX = event.clientX - rect.left;
      const canvasY = event.clientY - rect.top;
      
      dragOffset.x = canvasX - node.x;
      dragOffset.y = canvasY - node.y;
    } else {
      dragOffset.x = event.clientX - node.x;
      dragOffset.y = event.clientY - node.y;
    }
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    event.preventDefault();
  }

  function handleMouseMove(event: MouseEvent) {
    if (!isDragging || !browser) return;
    
    // Get the canvas element to calculate proper coordinates
    const canvasElement = document.querySelector('[role="application"]');
    if (canvasElement) {
      const rect = canvasElement.getBoundingClientRect();
      const canvasX = event.clientX - rect.left;
      const canvasY = event.clientY - rect.top;
      
      const newX = canvasX - dragOffset.x;
      const newY = canvasY - dragOffset.y;
      
      // Update immediately for smooth dragging
      dispatch('nodeMove', { nodeId: node.id, x: newX, y: newY });
    }
  }

  function handleMouseUp() {
    if (!browser) return;
    
    isDragging = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  }

  $: nodeClass = `absolute w-80 h-60 flex items-center justify-center
    ${isDragging ? '' : 'transition-all duration-200'}
    ${isConnecting ? 'cursor-crosshair hover:scale-105' : 'cursor-move hover:scale-102'}
    ${isConnectionStart ? 'ring-4 ring-blue-400 ring-opacity-50' : ''}
    ${isDragging ? 'scale-105 z-50' : 'z-10'}`;
</script>

<div
  class={nodeClass}
  style="left: {node.x - 160}px; top: {node.y - 120}px;"
  on:click={handleClick}
  on:keydown={handleKeydown}
  on:mousedown={handleMouseDown}
  role="button"
  tabindex="0"
  aria-label="Node {node.type}"
>
  {#if node}
    {@const stateConfig = {
      ask: { color: 'bg-blue-500', ring: 'ring-blue-400', label: 'Ask', icon: '👂' },
      play: { color: 'bg-green-500', ring: 'ring-green-400', label: 'Play', icon: '🔊' },
      decision: { color: 'bg-yellow-500', ring: 'ring-yellow-400', label: 'Decision', icon: '❓' },
      lookup: { color: 'bg-purple-500', ring: 'ring-purple-400', label: 'Lookup', icon: '💻' },
      step: { color: 'bg-orange-500', ring: 'ring-orange-400', label: 'Step', icon: '👣' },
      group: { color: 'bg-indigo-500', ring: 'ring-indigo-400', label: 'Group', icon: '📁' },
      endgroup: { color: 'bg-gray-500', ring: 'ring-gray-400', label: 'End Group', icon: '📂' }
    }[node.type]}
    {@const headerColor = stateConfig.color}
    {@const ringColor = stateConfig.ring}
    {@const defaultLabel = stateConfig.label}
    {@const stateIcon = stateConfig.icon}
    {@const stateLabel = node.name || defaultLabel}
    
    <!-- State Block -->
    <div class="w-80 bg-white border-2 rounded-lg shadow-lg overflow-hidden
                {isSelected ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-300'}
                {isConnectionStart ? `ring-2 ${ringColor}` : ''}
                {isConnecting ? `hover:ring-2 ${ringColor}` : ''}"
         style="height: {Math.max(120, 60 + (node.transitions.length + 1) * 32)}px;">
    
    <!-- Header -->
    <div class="w-full h-8 {headerColor} flex items-center justify-between px-2">
      <div class="flex items-center gap-2 flex-1 justify-center">
        <span class="text-sm">{stateIcon}</span>
        <span class="text-sm font-semibold text-white">{stateLabel}</span>
      </div>
      
      <!-- Delete button -->
      <button
        class="w-5 h-5 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-xs font-bold transition-colors shadow-sm"
        on:click={handleDeleteClick}
        title="Delete state"
        aria-label="Delete state"
      >
        ×
      </button>
    </div>
    
    <!-- Transitions -->
    <div class="w-full bg-white">
      {#each node.transitions as transition, index}
        <div class="flex items-center h-8 border-b border-gray-200 hover:bg-gray-50">
          <!-- Transition type indicator -->
          <div class="w-2 h-8 flex items-center justify-center">
            {#if transition.type === 'Always'}
              <div class="w-1 h-4 bg-green-500 rounded-full" title="Always"></div>
            {:else if transition.type === 'Otherwise'}
              <div class="w-1 h-4 bg-yellow-500 rounded-full" title="Otherwise"></div>
            {:else if transition.type === 'Conditional'}
              <div class="w-1 h-4 bg-blue-500 rounded-full" title="Conditional"></div>
            {/if}
          </div>
          
          <!-- Transition label -->
          <div class="flex-1 px-2 text-sm text-gray-700">
            {transition.label || 'Untitled'}
          </div>
          
          <!-- Connection handle -->
          <div class="w-8 h-8 flex items-center justify-center">
            <div 
              class="connection-handle w-5 h-5 bg-orange-500 border border-orange-600 rounded-full cursor-crosshair hover:bg-orange-600 shadow-sm flex items-center justify-center"
              on:mousedown={(e) => handleConnectionStart(e, transition.id)}
              role="button"
              tabindex="0"
              aria-label="Create connection from {transition.label}"
            >
              <div class="w-1.5 h-1.5 bg-white rounded-full"></div>
            </div>
          </div>
        </div>
      {/each}
      
      <!-- Add transition button -->
      <div class="flex items-center h-8 hover:bg-gray-50">
        <button 
          class="flex-1 flex items-center justify-center text-sm text-gray-500 hover:text-gray-700"
          on:click={handleAddTransition}
        >
          <span class="text-lg mr-1">+</span>
          Add Transition
        </button>
      </div>
    </div>
    </div>
  {/if}
</div>