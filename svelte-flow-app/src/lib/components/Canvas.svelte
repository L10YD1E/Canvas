<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import NodeComponent from './NodeComponent.svelte';
  import type { Node, Edge, NodeType, Transition, Waypoint } from '$lib/types';

  export let nodes: Node[];
  export let edges: Edge[];
  export let draggedNodeType: NodeType | null;
  export let isConnecting: boolean;
  export let connectionStart: string | null;
  export let selectedNodeId: string | null = null;

  const dispatch = createEventDispatcher();

  let canvasElement: HTMLDivElement;
  let isDraggingEdge = false;
  let draggedEdge: { id: string; end: 'from' | 'to' } | null = null;
  let tempEdgeEnd = { x: 0, y: 0 };
  let isCreatingNewConnection = false;
  let newConnectionStart: string | null = null;
  let newConnectionTransitionId: string | null = null;
  let newConnectionEnd = { x: 0, y: 0 };
  let newConnectionStartAnchor = { x: 0, y: 0, position: 'center' };

  let selectedEdge: string | null = null;
  let editingEdgeLabel: string | null = null;
  let labelInput: HTMLInputElement;
  let draggingWaypoint: { edgeId: string; waypointId: string } | null = null;

  // Pan and zoom state
  let viewBox = { x: 0, y: 0, width: 1000, height: 800 };
  let zoom = 1;
  let isPanning = false;
  let panStart = { x: 0, y: 0 };
  let panOffset = { x: 0, y: 0 };
  let canvasContainer: HTMLDivElement;
  let previewCanvas: HTMLCanvasElement;
  let previewCtx: CanvasRenderingContext2D | null = null;
  let showPreview = true;

  // Touch and gesture state
  let touches: TouchList | null = null;
  let lastTouchDistance = 0;
  let lastTouchCenter = { x: 0, y: 0 };
  let isTouchPanning = false;
  let isTouchZooming = false;

  // Constants
  const MIN_ZOOM = 0.1;
  const MAX_ZOOM = 3;
  const ZOOM_STEP = 0.1;

  // Pan and zoom functions
  function screenToCanvas(screenX: number, screenY: number) {
    const rect = canvasElement.getBoundingClientRect();
    return {
      x: (screenX - rect.left - panOffset.x) / zoom,
      y: (screenY - rect.top - panOffset.y) / zoom
    };
  }

  function canvasToScreen(canvasX: number, canvasY: number) {
    return {
      x: canvasX * zoom + panOffset.x,
      y: canvasY * zoom + panOffset.y
    };
  }



  function handleMouseDown(event: MouseEvent) {
    if (event.button === 1 || (event.button === 0 && event.ctrlKey)) { // Middle mouse or Ctrl+click
      event.preventDefault();
      isPanning = true;
      panStart.x = event.clientX - panOffset.x;
      panStart.y = event.clientY - panOffset.y;
      canvasElement.style.cursor = 'grabbing';
    }
  }

  function handleMouseMove(event: MouseEvent) {
    if (isPanning) {
      panOffset.x = event.clientX - panStart.x;
      panOffset.y = event.clientY - panStart.y;
      updatePreview();
    }
  }

  function handleMouseUp(event: MouseEvent) {
    if (isPanning) {
      isPanning = false;
      canvasElement.style.cursor = '';
    }
  }

  // Touch and gesture handling
  function getTouchDistance(touches: TouchList): number {
    if (touches.length < 2) return 0;
    const touch1 = touches[0];
    const touch2 = touches[1];
    return Math.sqrt(
      Math.pow(touch2.clientX - touch1.clientX, 2) + 
      Math.pow(touch2.clientY - touch1.clientY, 2)
    );
  }

  function getTouchCenter(touches: TouchList): { x: number, y: number } {
    if (touches.length === 0) return { x: 0, y: 0 };
    
    let x = 0, y = 0;
    for (let i = 0; i < touches.length; i++) {
      x += touches[i].clientX;
      y += touches[i].clientY;
    }
    
    return {
      x: x / touches.length,
      y: y / touches.length
    };
  }

  function handleTouchStart(event: TouchEvent) {
    event.preventDefault();
    touches = event.touches;
    
    if (touches.length === 1) {
      // Single touch - start panning
      isTouchPanning = true;
      const rect = canvasContainer.getBoundingClientRect();
      panStart.x = touches[0].clientX - panOffset.x;
      panStart.y = touches[0].clientY - panOffset.y;
    } else if (touches.length === 2) {
      // Two touches - start zooming/panning
      isTouchZooming = true;
      isTouchPanning = false;
      lastTouchDistance = getTouchDistance(touches);
      lastTouchCenter = getTouchCenter(touches);
    }
  }

  function handleTouchMove(event: TouchEvent) {
    event.preventDefault();
    
    if (!touches) return;
    
    if (event.touches.length === 1 && isTouchPanning && !isTouchZooming) {
      // Single touch panning
      const touch = event.touches[0];
      panOffset.x = touch.clientX - panStart.x;
      panOffset.y = touch.clientY - panStart.y;
      updatePreview();
    } else if (event.touches.length === 2 && isTouchZooming) {
      // Two-finger pinch zoom and pan
      const currentDistance = getTouchDistance(event.touches);
      const currentCenter = getTouchCenter(event.touches);
      
      if (lastTouchDistance > 0) {
        // Calculate zoom
        const zoomFactor = currentDistance / lastTouchDistance;
        const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * zoomFactor));
        
        if (newZoom !== zoom) {
          // Get center point relative to canvas container
          const rect = canvasContainer.getBoundingClientRect();
          const centerX = currentCenter.x - rect.left;
          const centerY = currentCenter.y - rect.top;
          
          // Zoom towards the center of the pinch
          const zoomRatio = newZoom / zoom;
          panOffset.x = centerX - (centerX - panOffset.x) * zoomRatio;
          panOffset.y = centerY - (centerY - panOffset.y) * zoomRatio;
          zoom = newZoom;
        }
      }
      
      // Handle two-finger panning
      if (lastTouchCenter.x !== 0 && lastTouchCenter.y !== 0) {
        const deltaX = currentCenter.x - lastTouchCenter.x;
        const deltaY = currentCenter.y - lastTouchCenter.y;
        panOffset.x += deltaX;
        panOffset.y += deltaY;
      }
      
      lastTouchDistance = currentDistance;
      lastTouchCenter = currentCenter;
      updatePreview();
    }
  }

  function handleTouchEnd(event: TouchEvent) {
    event.preventDefault();
    
    if (event.touches.length === 0) {
      // All touches ended
      isTouchPanning = false;
      isTouchZooming = false;
      touches = null;
      lastTouchDistance = 0;
      lastTouchCenter = { x: 0, y: 0 };
    } else if (event.touches.length === 1 && isTouchZooming) {
      // Went from two touches to one - switch to panning
      isTouchZooming = false;
      isTouchPanning = true;
      const rect = canvasContainer.getBoundingClientRect();
      panStart.x = event.touches[0].clientX - panOffset.x;
      panStart.y = event.touches[0].clientY - panOffset.y;
    }
    
    touches = event.touches;
  }

  // Enhanced wheel handling for trackpad gestures
  function handleWheel(event: WheelEvent) {
    event.preventDefault();
    
    const rect = canvasElement.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;
    
    // Detect if this is a trackpad (more precise deltaY values) vs mouse wheel
    const isTrackpad = Math.abs(event.deltaY) < 50 && event.deltaY % 1 !== 0;
    
    if (event.ctrlKey || event.metaKey) {
      // Pinch zoom gesture on trackpad or Ctrl+scroll
      const zoomFactor = isTrackpad 
        ? 1 - (event.deltaY * 0.01) // More sensitive for trackpad
        : event.deltaY > 0 ? 1 - ZOOM_STEP : 1 + ZOOM_STEP; // Standard for mouse
      
      const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * zoomFactor));
      
      if (newZoom !== zoom) {
        // Zoom towards mouse position
        const zoomRatio = newZoom / zoom;
        panOffset.x = mouseX - (mouseX - panOffset.x) * zoomRatio;
        panOffset.y = mouseY - (mouseY - panOffset.y) * zoomRatio;
        zoom = newZoom;
        updatePreview();
      }
    } else if (event.shiftKey) {
      // Horizontal scrolling
      panOffset.x -= event.deltaY * (isTrackpad ? 1 : 10);
      updatePreview();
    } else {
      // Regular scrolling - pan vertically and horizontally
      const multiplier = isTrackpad ? 1 : 10;
      panOffset.x -= event.deltaX * multiplier;
      panOffset.y -= event.deltaY * multiplier;
      updatePreview();
    }
  }

  function zoomIn() {
    const rect = canvasContainer?.getBoundingClientRect();
    if (!rect) return;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const newZoom = Math.min(MAX_ZOOM, zoom * (1 + ZOOM_STEP));
    
    if (newZoom !== zoom) {
      const zoomRatio = newZoom / zoom;
      panOffset.x = centerX - (centerX - panOffset.x) * zoomRatio;
      panOffset.y = centerY - (centerY - panOffset.y) * zoomRatio;
      zoom = newZoom;
      updatePreview();
    }
  }

  function zoomOut() {
    const rect = canvasContainer?.getBoundingClientRect();
    if (!rect) return;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const newZoom = Math.max(MIN_ZOOM, zoom * (1 - ZOOM_STEP));
    
    if (newZoom !== zoom) {
      const zoomRatio = newZoom / zoom;
      panOffset.x = centerX - (centerX - panOffset.x) * zoomRatio;
      panOffset.y = centerY - (centerY - panOffset.y) * zoomRatio;
      zoom = newZoom;
      updatePreview();
    }
  }

  function resetView() {
    zoom = 1;
    panOffset = { x: 0, y: 0 };
    updatePreview();
  }

  function fitToContent() {
    if (nodes.length === 0) return;
    
    // Calculate bounds of all nodes
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    
    nodes.forEach(node => {
      const nodeWidth = 320;
      const nodeHeight = Math.max(120, 60 + (node.transitions.length + 1) * 32);
      minX = Math.min(minX, node.x - nodeWidth / 2);
      maxX = Math.max(maxX, node.x + nodeWidth / 2);
      minY = Math.min(minY, node.y - nodeHeight / 2);
      maxY = Math.max(maxY, node.y + nodeHeight / 2);
    });
    
    // Add padding
    const padding = 100;
    minX -= padding;
    minY -= padding;
    maxX += padding;
    maxY += padding;
    
    const contentWidth = maxX - minX;
    const contentHeight = maxY - minY;
    
    const rect = canvasElement.getBoundingClientRect();
    const scaleX = rect.width / contentWidth;
    const scaleY = rect.height / contentHeight;
    
    zoom = Math.min(scaleX, scaleY, MAX_ZOOM);
    
    // Center the content
    panOffset.x = (rect.width - contentWidth * zoom) / 2 - minX * zoom;
    panOffset.y = (rect.height - contentHeight * zoom) / 2 - minY * zoom;
    
    updatePreview();
  }

  function updatePreview() {
    if (!previewCtx || !canvasElement) return;
    
    const previewWidth = 200;
    const previewHeight = 150;
    
    // Clear preview
    previewCtx.clearRect(0, 0, previewWidth, previewHeight);
    
    // Draw background
    previewCtx.fillStyle = '#f9fafb';
    previewCtx.fillRect(0, 0, previewWidth, previewHeight);
    
    if (nodes.length === 0) return;
    
    // Calculate content bounds
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    
    nodes.forEach(node => {
      const nodeWidth = 320;
      const nodeHeight = Math.max(120, 60 + (node.transitions.length + 1) * 32);
      minX = Math.min(minX, node.x - nodeWidth / 2);
      maxX = Math.max(maxX, node.x + nodeWidth / 2);
      minY = Math.min(minY, node.y - nodeHeight / 2);
      maxY = Math.max(maxY, node.y + nodeHeight / 2);
    });
    
    const contentWidth = maxX - minX;
    const contentHeight = maxY - minY;
    
    if (contentWidth === 0 || contentHeight === 0) return;
    
    // Calculate scale to fit content in preview
    const scaleX = previewWidth / contentWidth;
    const scaleY = previewHeight / contentHeight;
    const scale = Math.min(scaleX, scaleY) * 0.9; // 90% to add some padding
    
    // Center content in preview
    const offsetX = (previewWidth - contentWidth * scale) / 2 - minX * scale;
    const offsetY = (previewHeight - contentHeight * scale) / 2 - minY * scale;
    
    // Draw nodes
    previewCtx.fillStyle = '#3b82f6';
    nodes.forEach(node => {
      const x = node.x * scale + offsetX;
      const y = node.y * scale + offsetY;
      const width = 320 * scale;
      const height = Math.max(120, 60 + (node.transitions.length + 1) * 32) * scale;
      
      previewCtx.fillRect(x - width / 2, y - height / 2, width, height);
    });
    
    // Draw edges
    previewCtx.strokeStyle = '#6b7280';
    previewCtx.lineWidth = 1;
    previewCtx.beginPath();
    
    edges.forEach(edge => {
      const fromNode = nodes.find(n => n.id === edge.from);
      const toNode = nodes.find(n => n.id === edge.to);
      
      if (fromNode && toNode) {
        const fromX = fromNode.x * scale + offsetX;
        const fromY = fromNode.y * scale + offsetY;
        const toX = toNode.x * scale + offsetX;
        const toY = toNode.y * scale + offsetY;
        
        previewCtx.moveTo(fromX, fromY);
        previewCtx.lineTo(toX, toY);
      }
    });
    
    previewCtx.stroke();
    
    // Draw viewport indicator
    const rect = canvasElement.getBoundingClientRect();
    const viewportX = (-panOffset.x / zoom) * scale + offsetX;
    const viewportY = (-panOffset.y / zoom) * scale + offsetY;
    const viewportWidth = (rect.width / zoom) * scale;
    const viewportHeight = (rect.height / zoom) * scale;
    
    previewCtx.strokeStyle = '#ef4444';
    previewCtx.lineWidth = 2;
    previewCtx.strokeRect(viewportX, viewportY, viewportWidth, viewportHeight);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    
    if (!canvasElement || !event.dataTransfer) return;
    
    const nodeType = event.dataTransfer.getData('text/plain') as NodeType;
    if (!nodeType) return;
    
    const canvasPos = screenToCanvas(event.clientX, event.clientY);
    
    dispatch('nodeDrop', { x: canvasPos.x, y: canvasPos.y, nodeType });
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
  }

  function handleDragEnter(event: DragEvent) {
    event.preventDefault();
  }

  function handleDragLeave(event: DragEvent) {
    event.preventDefault();
  }

  function handleCanvasClick(event: MouseEvent) {
    // Only dispatch if clicking on canvas container, not on nodes or other elements
    if (event.target === canvasContainer || event.target === canvasElement) {
      selectedEdge = null; // Deselect edge when clicking canvas
      dispatch('canvasClick');
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      if (selectedEdge && !editingEdgeLabel) {
        dispatch('deleteEdge', { edgeId: selectedEdge });
        selectedEdge = null;
      }
    }
    if (event.key === 'Escape') {
      editingEdgeLabel = null;
    }
  }

  function handleLabelSubmit(event: Event, edgeId: string) {
    const input = event.target as HTMLInputElement;
    const label = input.value.trim();
    
    dispatch('updateEdgeLabel', { edgeId, label });
    editingEdgeLabel = null;
  }

  function handleLabelKeyDown(event: KeyboardEvent, edgeId: string) {
    if (event.key === 'Enter') {
      handleLabelSubmit(event, edgeId);
    } else if (event.key === 'Escape') {
      editingEdgeLabel = null;
    }
  }

  function handleNodeSelect(event: CustomEvent<{ nodeId: string }>) {
    dispatch('nodeSelect', event.detail);
  }

  function handleNodeMove(event: CustomEvent<{ nodeId: string; x: number; y: number }>) {
    dispatch('nodeMove', event.detail);
  }

  function handleAddTransition(event: CustomEvent<{ nodeId: string }>) {
    dispatch('addTransition', event.detail);
  }

  function handleDeleteNode(event: CustomEvent<{ nodeId: string }>) {
    dispatch('deleteNode', event.detail);
  }

  // Waypoint manipulation functions
  function handleWaypointMouseDown(event: MouseEvent, edgeId: string, waypointId: string) {
    event.stopPropagation();
    draggingWaypoint = { edgeId, waypointId };
    document.addEventListener('mousemove', handleWaypointMouseMove);
    document.addEventListener('mouseup', handleWaypointMouseUp);
  }

  function handleWaypointMouseMove(event: MouseEvent) {
    if (!draggingWaypoint || !canvasElement) return;
    
    const canvasPos = screenToCanvas(event.clientX, event.clientY);
    
    dispatch('moveWaypoint', {
      edgeId: draggingWaypoint.edgeId,
      waypointId: draggingWaypoint.waypointId,
      x: canvasPos.x,
      y: canvasPos.y
    });
  }

  function handleWaypointMouseUp() {
    draggingWaypoint = null;
    document.removeEventListener('mousemove', handleWaypointMouseMove);
    document.removeEventListener('mouseup', handleWaypointMouseUp);
  }

  function handleAddWaypoint(event: MouseEvent, edgeId: string) {
    if (event.detail !== 2) return; // Only on double-click
    event.stopPropagation();
    
    const canvasPos = screenToCanvas(event.clientX, event.clientY);
    
    dispatch('addWaypoint', { edgeId, x: canvasPos.x, y: canvasPos.y });
  }

  function handleRemoveWaypoint(event: MouseEvent, edgeId: string, waypointId: string) {
    event.stopPropagation();
    dispatch('removeWaypoint', { edgeId, waypointId });
  }

  function handleConnectionStart(event: CustomEvent<{ nodeId: string; transitionId: string; x: number; y: number; anchorX: number; anchorY: number }>) {
    const { nodeId, transitionId, x, y, anchorX, anchorY } = event.detail;
    isCreatingNewConnection = true;
    newConnectionStart = nodeId;
    newConnectionTransitionId = transitionId;
    
    // Store the anchor information for better connection line positioning
    newConnectionStartAnchor = { x: anchorX, y: anchorY, position: 'right' };
    
    const rect = canvasElement.getBoundingClientRect();
    newConnectionEnd.x = x - rect.left;
    newConnectionEnd.y = y - rect.top;
    
    document.addEventListener('mousemove', handleNewConnectionMouseMove);
    document.addEventListener('mouseup', handleNewConnectionMouseUp);
  }

  function handleNewConnectionMouseMove(event: MouseEvent) {
    if (!isCreatingNewConnection || !canvasElement) return;
    
    const canvasPos = screenToCanvas(event.clientX, event.clientY);
    newConnectionEnd.x = canvasPos.x;
    newConnectionEnd.y = canvasPos.y;
  }

  // Helper function to get anchor position on a node
  function getNodeAnchorPosition(node: Node, anchor: 'top' | 'right' | 'bottom' | 'left' | 'center' = 'center') {
    const nodeWidth = 320;
    const nodeHeight = Math.max(120, 60 + (node.transitions.length + 1) * 32);
    
    switch (anchor) {
      case 'top':
        return { x: node.x, y: node.y - nodeHeight / 2 };
      case 'right':
        return { x: node.x + nodeWidth / 2, y: node.y };
      case 'bottom':
        return { x: node.x, y: node.y + nodeHeight / 2 };
      case 'left':
        return { x: node.x - nodeWidth / 2, y: node.y };
      case 'center':
      default:
        return { x: node.x, y: node.y };
    }
  }

  // Helper function to calculate edge intersection with node border
  function calculateBorderIntersection(fromPos: {x: number, y: number}, toNode: Node) {
    const nodeWidth = 320; // 80 * 4 (w-80)
    const nodeHeight = Math.max(120, 60 + (toNode.transitions.length + 1) * 32);
    
    // Calculate direction from fromPos to toNode center
    const dx = toNode.x - fromPos.x;
    const dy = toNode.y - fromPos.y;
    
    if (dx === 0 && dy === 0) return { x: toNode.x, y: toNode.y };
    
    // Calculate intersection with node rectangle
    const halfWidth = nodeWidth / 2;
    const halfHeight = nodeHeight / 2;
    
    // Calculate intersection points for each edge
    const intersections = [];
    
    // Left edge
    if (dx < 0) {
      const t = (toNode.x - halfWidth - fromPos.x) / dx;
      const y = fromPos.y + t * dy;
      if (y >= toNode.y - halfHeight && y <= toNode.y + halfHeight) {
        intersections.push({ x: toNode.x - halfWidth, y, distance: t });
      }
    }
    
    // Right edge
    if (dx > 0) {
      const t = (toNode.x + halfWidth - fromPos.x) / dx;
      const y = fromPos.y + t * dy;
      if (y >= toNode.y - halfHeight && y <= toNode.y + halfHeight) {
        intersections.push({ x: toNode.x + halfWidth, y, distance: t });
      }
    }
    
    // Top edge
    if (dy < 0) {
      const t = (toNode.y - halfHeight - fromPos.y) / dy;
      const x = fromPos.x + t * dx;
      if (x >= toNode.x - halfWidth && x <= toNode.x + halfWidth) {
        intersections.push({ x, y: toNode.y - halfHeight, distance: t });
      }
    }
    
    // Bottom edge
    if (dy > 0) {
      const t = (toNode.y + halfHeight - fromPos.y) / dy;
      const x = fromPos.x + t * dx;
      if (x >= toNode.x - halfWidth && x <= toNode.x + halfWidth) {
        intersections.push({ x, y: toNode.y + halfHeight, distance: t });
      }
    }
    
    // Find the closest valid intersection
    const validIntersections = intersections.filter(i => i.distance > 0);
    if (validIntersections.length > 0) {
      const closest = validIntersections.reduce((min, curr) => 
        curr.distance < min.distance ? curr : min
      );
      return { x: closest.x, y: closest.y };
    }
    
    // Fallback to node center
    return { x: toNode.x, y: toNode.y };
  }

  // Helper function to create path with waypoints
  function createPathWithWaypoints(fromPos: {x: number, y: number}, toPos: {x: number, y: number}, waypoints: Waypoint[] = []) {
    let path = `M ${fromPos.x} ${fromPos.y}`;
    
    if (waypoints.length === 0) {
      // Default elbow path
      const dx = toPos.x - fromPos.x;
      const midX = fromPos.x + Math.abs(dx) * 0.6;
      path += ` L ${midX} ${fromPos.y} L ${midX} ${toPos.y}`;
    } else {
      // Path through waypoints
      waypoints.forEach(waypoint => {
        path += ` L ${waypoint.x} ${waypoint.y}`;
      });
    }
    
    path += ` L ${toPos.x} ${toPos.y}`;
    return path;
  }

  function handleNewConnectionMouseUp(event: MouseEvent) {
    if (!isCreatingNewConnection || !newConnectionStart) return;
    
    // Check if we're dropping on a node
    const canvasPos = screenToCanvas(event.clientX, event.clientY);
    
    // Find node under cursor and determine best anchor
    let targetNode = null;
    let bestAnchor = 'center';
    let minDistance = Infinity;
    
    for (const node of nodes) {
      if (node.id === newConnectionStart) continue; // Don't connect to self
      
      // Check each anchor point
      const anchors: ('top' | 'right' | 'bottom' | 'left' | 'center')[] = ['top', 'right', 'bottom', 'left', 'center'];
      
      for (const anchor of anchors) {
        const anchorPos = getNodeAnchorPosition(node, anchor);
        const distance = Math.sqrt(
          Math.pow(anchorPos.x - canvasPos.x, 2) + Math.pow(anchorPos.y - canvasPos.y, 2)
        );
        
        if (distance < 50 / zoom && distance < minDistance) { // Adjust snap distance for zoom
          minDistance = distance;
          targetNode = node;
          bestAnchor = anchor;
        }
      }
    }
    
    if (targetNode && newConnectionTransitionId) {
      dispatch('createConnection', {
        fromNodeId: newConnectionStart,
        toNodeId: targetNode.id,
        transitionId: newConnectionTransitionId,
        toAnchor: bestAnchor
      });
    }
    
    // Clean up
    isCreatingNewConnection = false;
    newConnectionStart = null;
    newConnectionTransitionId = null;
    document.removeEventListener('mousemove', handleNewConnectionMouseMove);
    document.removeEventListener('mouseup', handleNewConnectionMouseUp);
  }

  function handleEdgeMouseDown(event: MouseEvent, edgeId: string, end: 'from' | 'to') {
    event.stopPropagation();
    
    // Right click to delete edge
    if (event.button === 2) {
      dispatch('deleteEdge', { edgeId });
      return;
    }
    
    isDraggingEdge = true;
    draggedEdge = { id: edgeId, end };
    
    const rect = canvasElement.getBoundingClientRect();
    tempEdgeEnd.x = event.clientX - rect.left;
    tempEdgeEnd.y = event.clientY - rect.top;
    
    document.addEventListener('mousemove', handleEdgeMouseMove);
    document.addEventListener('mouseup', handleEdgeMouseUp);
  }

  function handleEdgeDoubleClick(event: MouseEvent, edgeId: string) {
    event.stopPropagation();
    editingEdgeLabel = edgeId;
    // Focus the input after it's rendered
    setTimeout(() => {
      if (labelInput) {
        labelInput.focus();
        labelInput.select();
      }
    }, 0);
  }

  function handleEdgeRightClick(event: MouseEvent, edgeId: string) {
    event.preventDefault();
    event.stopPropagation();
    dispatch('deleteEdge', { edgeId });
  }

  function handleEdgeClick(event: MouseEvent, edgeId: string) {
    event.stopPropagation();
    selectedEdge = selectedEdge === edgeId ? null : edgeId;
  }

  function handleEdgeMouseMove(event: MouseEvent) {
    if (!isDraggingEdge || !canvasElement) return;
    
    const canvasPos = screenToCanvas(event.clientX, event.clientY);
    tempEdgeEnd.x = canvasPos.x;
    tempEdgeEnd.y = canvasPos.y;
  }

  function handleEdgeMouseUp(event: MouseEvent) {
    if (!isDraggingEdge || !draggedEdge) return;
    
    // Check if we're dropping on a node
    const canvasPos = screenToCanvas(event.clientX, event.clientY);
    
    // Find closest anchor point
    let targetNode = null;
    let bestAnchor = 'center';
    let minDistance = Infinity;
    
    for (const node of nodes) {
      const anchors: ('top' | 'right' | 'bottom' | 'left' | 'center')[] = ['top', 'right', 'bottom', 'left', 'center'];
      
      for (const anchor of anchors) {
        const anchorPos = getNodeAnchorPosition(node, anchor);
        const distance = Math.sqrt(
          Math.pow(anchorPos.x - canvasPos.x, 2) + Math.pow(anchorPos.y - canvasPos.y, 2)
        );
        
        if (distance < 30 / zoom && distance < minDistance) { // Adjust for zoom
          minDistance = distance;
          targetNode = node;
          bestAnchor = anchor;
        }
      }
    }
    
    if (targetNode) {
      dispatch('edgeReconnect', {
        edgeId: draggedEdge.id,
        end: draggedEdge.end,
        newNodeId: targetNode.id,
        newAnchor: draggedEdge.end === 'to' ? bestAnchor : undefined
      });
    }
    
    // Clean up
    isDraggingEdge = false;
    draggedEdge = null;
    document.removeEventListener('mousemove', handleEdgeMouseMove);
    document.removeEventListener('mouseup', handleEdgeMouseUp);
  }

  function getNodeById(nodeId: string): Node | undefined {
    return nodes.find(node => node.id === nodeId);
  }



  // Initialize preview canvas
  function initPreview() {
    if (previewCanvas) {
      previewCtx = previewCanvas.getContext('2d');
      updatePreview();
    }
  }

  // Initialize on mount
  onMount(() => {
    initPreview();
  });

  // Update preview when nodes or edges change
  $: if (nodes || edges) {
    setTimeout(updatePreview, 0);
  }

  // Create a reactive statement to ensure edges update when nodes change
  $: edgeData = edges.map(edge => {
    const fromNode = nodes.find(node => node.id === edge.from);
    const toNode = nodes.find(node => node.id === edge.to);
    
    if (!fromNode || !toNode) return null;
    
    // Find the transition that this edge represents
    const transition = fromNode.transitions.find(t => t.id === edge.transitionId);
    if (!transition) return null;
    
    // Calculate the position of the transition row
    const transitionIndex = fromNode.transitions.findIndex(t => t.id === edge.transitionId);
    const nodeHeight = Math.max(120, 60 + (fromNode.transitions.length + 1) * 32);
    const fromY = fromNode.y - (nodeHeight / 2) + 40 + (transitionIndex * 32) + 16;
    
    // From position (right side of the transition row)
    const fromPos = { x: fromNode.x + 160, y: fromY };
    
    // Get target position based on stored anchor or calculate intersection
    const toPos = edge.toAnchor 
      ? getNodeAnchorPosition(toNode, edge.toAnchor)
      : calculateBorderIntersection(fromPos, toNode);
    
    // Create path with waypoints
    const pathData = createPathWithWaypoints(fromPos, toPos, edge.waypoints || []);
    
    return {
      ...edge,
      fromNode,
      toNode,
      transition,
      fromBorder: fromPos,
      toBorder: toPos,
      fromAnchorHandle: fromPos,
      toAnchorHandle: toPos,
      pathData
    };
  }).filter(edge => edge !== null) as Array<{
    id: string;
    from: string;
    to: string;
    transitionId: string;
    fromNode: Node;
    toNode: Node;
    transition: Transition;
    fromBorder: { x: number; y: number };
    toBorder: { x: number; y: number };
    fromAnchorHandle: { x: number; y: number };
    toAnchorHandle: { x: number; y: number };
    pathData: string;
  }>;


</script>

<div
  bind:this={canvasContainer}
  class="w-full h-full bg-white relative overflow-hidden touch-none"
  on:wheel={handleWheel}
  on:mousedown={handleMouseDown}
  on:mousemove={handleMouseMove}
  on:mouseup={handleMouseUp}
  on:touchstart={handleTouchStart}
  on:touchmove={handleTouchMove}
  on:touchend={handleTouchEnd}
  on:touchcancel={handleTouchEnd}
  on:drop={handleDrop}
  on:dragover={handleDragOver}
  on:dragenter={handleDragEnter}
  on:dragleave={handleDragLeave}
  on:click={handleCanvasClick}
>
  <!-- Grid background (fixed, not transformed) -->
  <svg class="absolute inset-0 w-full h-full pointer-events-none" style="z-index: 0;">
    <defs>
      <pattern id="grid" width="{20 * zoom}" height="{20 * zoom}" patternUnits="userSpaceOnUse" x="{panOffset.x % (20 * zoom)}" y="{panOffset.y % (20 * zoom)}">
        <path d="M {20 * zoom} 0 L 0 0 0 {20 * zoom}" fill="none" stroke="#e5e7eb" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#grid)" />
  </svg>

  <!-- Canvas with transform -->
  <div
    bind:this={canvasElement}
    class="w-full h-full relative cursor-crosshair select-none
           {isConnecting ? 'bg-blue-50' : ''}"
    style="transform: translate({panOffset.x}px, {panOffset.y}px) scale({zoom}); transform-origin: 0 0; touch-action: none;"
    on:keydown={handleKeyDown}
    role="application"
    aria-label="Flow canvas"
    tabindex="0"
  >

  <!-- Edges -->
  <svg class="absolute inset-0 w-full h-full" style="z-index: 1; pointer-events: none;">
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
    
    {#each edgeData as edge (edge.id)}
      {@const isDraggingThisEdge = draggedEdge?.id === edge.id}
      {@const x1 = isDraggingThisEdge && draggedEdge?.end === 'from' ? tempEdgeEnd.x : edge.fromBorder.x}
      {@const y1 = isDraggingThisEdge && draggedEdge?.end === 'from' ? tempEdgeEnd.y : edge.fromBorder.y}
      {@const x2 = isDraggingThisEdge && draggedEdge?.end === 'to' ? tempEdgeEnd.x : edge.toBorder.x}
      {@const y2 = isDraggingThisEdge && draggedEdge?.end === 'to' ? tempEdgeEnd.y : edge.toBorder.y}
      {@const dx = x2 - x1}
      {@const dy = y2 - y1}
      {@const angle = Math.atan2(dy, dx)}
      {@const arrowSize = 10}
      {@const arrowX1 = x2 - arrowSize * Math.cos(angle - Math.PI / 6)}
      {@const arrowY1 = y2 - arrowSize * Math.sin(angle - Math.PI / 6)}
      {@const arrowX2 = x2 - arrowSize * Math.cos(angle + Math.PI / 6)}
      {@const arrowY2 = y2 - arrowSize * Math.sin(angle + Math.PI / 6)}
      
      <!-- Main path -->
      <path
        d={edge.pathData}
        stroke={isDraggingThisEdge ? "#3b82f6" : selectedEdge === edge.id ? "#ef4444" : "#6b7280"}
        stroke-width={selectedEdge === edge.id ? "4" : "3"}
        fill="none"
        marker-end="url(#arrowhead)"
        class="cursor-pointer hover:stroke-blue-400"
        style="pointer-events: all;"
        on:click={(e) => handleEdgeClick(e, edge.id)}
        on:contextmenu={(e) => handleEdgeRightClick(e, edge.id)}
        on:dblclick={(e) => handleAddWaypoint(e, edge.id)}
      />
      
      <!-- Waypoints -->
      {#if selectedEdge === edge.id && (edge.waypoints || []).length > 0}
        {#each (edge.waypoints || []) as waypoint}
          <g>
            <!-- Waypoint handle -->
            <circle
              cx={waypoint.x}
              cy={waypoint.y}
              r="6"
              fill="#fbbf24"
              stroke="#f59e0b"
              stroke-width="2"
              class="cursor-move"
              style="pointer-events: all;"
              on:mousedown={(e) => handleWaypointMouseDown(e, edge.id, waypoint.id)}
            />
            <!-- Remove waypoint button -->
            <circle
              cx={waypoint.x + 8}
              cy={waypoint.y - 8}
              r="4"
              fill="#ef4444"
              class="cursor-pointer"
              style="pointer-events: all;"
              on:click={(e) => handleRemoveWaypoint(e, edge.id, waypoint.id)}
            />
            <text
              x={waypoint.x + 8}
              y={waypoint.y - 6}
              text-anchor="middle"
              class="text-xs fill-white pointer-events-none"
              style="user-select: none;"
            >
              ×
            </text>
          </g>
        {/each}
      {/if}
      
      <!-- Arrow head -->
      <polygon
        points="{x2},{y2} {arrowX1},{arrowY1} {arrowX2},{arrowY2}"
        fill={isDraggingThisEdge ? "#3b82f6" : selectedEdge === edge.id ? "#ef4444" : "#6b7280"}
      />
      
      <!-- Edge label -->
      {#if edge.label && editingEdgeLabel !== edge.id}
        {@const midX = (x1 + x2) / 2}
        {@const midY = (y1 + y2) / 2}
        {@const labelAngle = Math.atan2(dy, dx) * 180 / Math.PI}
        {@const adjustedAngle = labelAngle > 90 || labelAngle < -90 ? labelAngle + 180 : labelAngle}
        
        <g transform="translate({midX}, {midY}) rotate({adjustedAngle})">
          <rect
            x="-{edge.label.length * 4}"
            y="-10"
            width="{edge.label.length * 8}"
            height="20"
            fill="white"
            stroke="#d1d5db"
            stroke-width="1"
            rx="4"
          />
          <text
            x="0"
            y="4"
            text-anchor="middle"
            class="text-sm font-medium fill-gray-700 pointer-events-none"
            style="user-select: none;"
          >
            {edge.label}
          </text>
        </g>
      {/if}
    {/each}
    
    <!-- Temporary connection line while creating new connection -->
    {#if isCreatingNewConnection && newConnectionStart}
      <line
        x1={newConnectionStartAnchor.x}
        y1={newConnectionStartAnchor.y}
        x2={newConnectionEnd.x}
        y2={newConnectionEnd.y}
        stroke="#f59e0b"
        stroke-width="3"
        stroke-dasharray="5,5"
      />
      <circle
        cx={newConnectionEnd.x}
        cy={newConnectionEnd.y}
        r="4"
        fill="#f59e0b"
      />
    {/if}
  </svg>

  <!-- Connection points layer (separate SVG with pointer events) -->
  <svg class="absolute inset-0 w-full h-full" style="z-index: 20; pointer-events: none;">
    {#each edgeData as edge (edge.id)}
      {#if !isDraggingEdge}
        <!-- From connection point -->
        <circle
          cx={edge.fromAnchorHandle.x}
          cy={edge.fromAnchorHandle.y}
          r="8"
          fill="#ef4444"
          stroke="#dc2626"
          stroke-width="2"
          class="cursor-grab hover:fill-red-600"
          style="pointer-events: all;"
          on:mousedown={(e) => handleEdgeMouseDown(e, edge.id, 'from')}
          on:contextmenu={(e) => handleEdgeRightClick(e, edge.id)}
        />
        
        <!-- To connection point -->
        <circle
          cx={edge.toAnchorHandle.x}
          cy={edge.toAnchorHandle.y}
          r="8"
          fill="#10b981"
          stroke="#059669"
          stroke-width="2"
          class="cursor-grab hover:fill-green-600"
          style="pointer-events: all;"
          on:mousedown={(e) => handleEdgeMouseDown(e, edge.id, 'to')}
          on:contextmenu={(e) => handleEdgeRightClick(e, edge.id)}
        />
        
        <!-- Show available anchor points when dragging 'to' end -->
        {#if isDraggingEdge && draggedEdge?.id === edge.id && draggedEdge?.end === 'to'}
          {#each ['top', 'right', 'bottom', 'left', 'center'] as anchor}
            {@const anchorPos = getNodeAnchorPosition(edge.toNode, anchor)}
            {@const distance = Math.sqrt(Math.pow(anchorPos.x - tempEdgeEnd.x, 2) + Math.pow(anchorPos.y - tempEdgeEnd.y, 2))}
            {@const isNear = distance < 30}
            <circle
              cx={anchorPos.x}
              cy={anchorPos.y}
              r={isNear ? "10" : "6"}
              fill={isNear ? "#10b981" : "#6ee7b7"}
              stroke="#059669"
              stroke-width="2"
              opacity={isNear ? "1" : "0.7"}
            />
          {/each}
        {/if}
      {/if}
    {/each}
    
    <!-- Show anchor points during connection creation -->
    {#if isCreatingNewConnection}
      {#each nodes as node}
        {#if node.id !== newConnectionStart}
          {#each ['top', 'right', 'bottom', 'left', 'center'] as anchor}
            {@const anchorPos = getNodeAnchorPosition(node, anchor)}
            {@const distance = Math.sqrt(Math.pow(anchorPos.x - newConnectionEnd.x, 2) + Math.pow(anchorPos.y - newConnectionEnd.y, 2))}
            {@const isNear = distance < 50}
            <circle
              cx={anchorPos.x}
              cy={anchorPos.y}
              r={isNear ? "8" : "5"}
              fill={isNear ? "#f59e0b" : "#fbbf24"}
              stroke="#f59e0b"
              stroke-width="2"
              opacity={isNear ? "1" : "0.7"}
            />
          {/each}
        {/if}
      {/each}
    {/if}
  </svg>
  


  <!-- Nodes -->
  {#each nodes as node (node.id)}
    <NodeComponent 
      {node} 
      {isConnecting}
      isConnectionStart={connectionStart === node.id}
      isSelected={selectedNodeId === node.id}
      on:nodeSelect={handleNodeSelect}
      on:nodeMove={handleNodeMove}
      on:connectionStart={handleConnectionStart}
      on:addTransition={handleAddTransition}
      on:deleteNode={handleDeleteNode}
    />
  {/each}

  <!-- Connection indicator -->
  {#if isConnecting && connectionStart}
    <div class="absolute top-4 left-4 bg-blue-500 text-white px-3 py-1 rounded text-sm pointer-events-none">
      Click another node to connect
    </div>
  {/if}

  <!-- Label editing input -->
  {#if editingEdgeLabel}
    {@const editingEdge = edgeData.find(e => e.id === editingEdgeLabel)}
    {#if editingEdge}
      {@const midX = (editingEdge.fromBorder.x + editingEdge.toBorder.x) / 2}
      {@const midY = (editingEdge.fromBorder.y + editingEdge.toBorder.y) / 2}
      <input
        bind:this={labelInput}
        type="text"
        value={edges.find(e => e.id === editingEdgeLabel)?.label || ''}
        class="absolute bg-white border-2 border-blue-400 rounded px-2 py-1 text-sm font-medium text-gray-700 shadow-lg z-30"
        style="left: {midX - 50}px; top: {midY - 12}px; width: 100px;"
        placeholder="Enter label..."
        on:blur={(e) => handleLabelSubmit(e, editingEdgeLabel)}
        on:keydown={(e) => handleLabelKeyDown(e, editingEdgeLabel)}
      />
    {/if}
  {/if}
  </div>

  <!-- Zoom Controls -->
  <div class="absolute top-4 left-4 flex flex-col gap-2 bg-white rounded-lg shadow-lg p-2 z-50">
    <button
      class="w-8 h-8 flex items-center justify-center bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
      on:click={zoomIn}
      title="Zoom In"
    >
      +
    </button>
    <button
      class="w-8 h-8 flex items-center justify-center bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
      on:click={zoomOut}
      title="Zoom Out"
    >
      −
    </button>
    <button
      class="w-8 h-8 flex items-center justify-center bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors text-xs"
      on:click={resetView}
      title="Reset View"
    >
      ⌂
    </button>
    <button
      class="w-8 h-8 flex items-center justify-center bg-green-500 text-white rounded hover:bg-green-600 transition-colors text-xs"
      on:click={fitToContent}
      title="Fit to Content"
    >
      ⊞
    </button>
  </div>

  <!-- Zoom Level Indicator -->
  <div class="absolute top-4 right-4 bg-white rounded px-3 py-1 shadow-lg text-sm font-medium z-50">
    <div>{Math.round(zoom * 100)}%</div>
    {#if isTouchPanning || isTouchZooming}
      <div class="text-xs text-blue-600 mt-1">
        {isTouchZooming ? '🤏 Zooming' : '👆 Panning'}
      </div>
    {/if}
  </div>

  <!-- Preview Window -->
  {#if showPreview}
    <div class="absolute bottom-4 right-4 bg-white rounded-lg shadow-lg border border-gray-300 z-50">
      <div class="flex items-center justify-between p-2 border-b border-gray-200">
        <span class="text-xs font-medium text-gray-700">Preview</span>
        <button
          class="text-gray-400 hover:text-gray-600 text-xs"
          on:click={() => showPreview = false}
          title="Hide Preview"
        >
          ×
        </button>
      </div>
      <canvas
        bind:this={previewCanvas}
        width="200"
        height="150"
        class="block"
        on:load={initPreview}
      ></canvas>
    </div>
  {:else}
    <button
      class="absolute bottom-4 right-4 bg-white rounded-lg shadow-lg border border-gray-300 p-2 text-xs font-medium text-gray-700 hover:bg-gray-50 z-50"
      on:click={() => { showPreview = true; setTimeout(initPreview, 0); }}
      title="Show Preview"
    >
      Show Preview
    </button>
  {/if}

  <!-- Pan Instructions -->
  <div class="absolute bottom-4 left-4 bg-white rounded px-3 py-1 shadow-lg text-xs text-gray-600 z-50 max-w-xs">
    <div class="font-medium mb-1">Controls:</div>
    <div>• Middle-click or Ctrl+click to pan</div>
    <div>• Scroll or Ctrl+scroll to zoom</div>
    <div>• Touch: 1 finger pan, 2 finger zoom</div>
    <div>• Trackpad: 2 finger scroll, pinch zoom</div>
  </div>
</div>