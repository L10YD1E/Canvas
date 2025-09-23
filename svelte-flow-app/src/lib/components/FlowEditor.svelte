<script lang="ts">
	import Canvas from './Canvas.svelte';
	import NodePalette from './NodePalette.svelte';
	import DataDictionary from './DataDictionary.svelte';
	import PropertyOverrides from './PropertyOverrides.svelte';
	import FunctionConfiguration from './FunctionConfiguration.svelte';
	import ConditionalTransitionEditor from './ConditionalTransitionEditor.svelte';
	import ConditionEditor from './ConditionEditor.svelte';
	import CompactConditionEditor from './CompactConditionEditor.svelte';
	import type {
		Node,
		Edge,
		NodeType,
		Transition,
		TransitionType,
		ConditionalExpression,
		ConditionExpression,
		ConditionType,
		ManagementInfoRow,
		PromptRow,
		PromptGroup,
		Waypoint,
		FlowProperty,
		PropertyOverride,
		PropertyType,
		FlowData,
		SessionVariable,
		FunctionConfig
	} from '$lib/types';
	import { validatePropertyOverrides } from '$lib/validation';
	import {
		migrateStatePropertiesToFlow,
		needsMigration,
		validateMigratedData
	} from '$lib/migration';
	import { onMount } from 'svelte';

	let nodes: Node[] = [];
	let edges: Edge[] = [];
	let flowProperties: FlowProperty[] = [];
	let sessionVariables: SessionVariable[] = [];
	let selectedNodeType: NodeType = 'ask';
	let draggedNodeType: NodeType | null = null;
	let isConnecting = false;
	let connectionStart: string | null = null;
	let selectedNodeId: string | null = null;
	let editingNode: Node | null = null;
	let activeMainTab: 'canvas' | 'dataDictionary' = 'canvas';
	let editForm = {
		name: '',
		description: '',
		transitions: [] as Transition[],
		managementInfo: [] as ManagementInfoRow[],
		prompts: [] as PromptRow[],
		propertyOverrides: [] as PropertyOverride[],
		functionConfig: { functionName: '', payloadParameters: [] } as FunctionConfig
	};
	let activeTab = 'info';
	let editingPaneHeight = 320; // Default height in pixels
	let isResizing = false;
	let showDeleteConfirm = false;
	let nodeToDelete: string | null = null;

	// Validation state
	let hasValidationErrors = false;
	let validationErrors: string[] = [];

	// Flow persistence state
	let flowId: string = `flow-${Date.now()}`;
	let flowName: string = 'Untitled Flow';
	let isSaving = false;
	let isLoading = false;
	let saveError: string | null = null;
	let loadError: string | null = null;
	let saveSuccess = false;
	let autoSaveEnabled = true;
	let migrationBackup: FlowData | null = null;
	let showMigrationDialog = false;
	let migrationReport: {
		propertiesFound: number;
		propertiesMigrated: number;
		overridesCreated: number;
		validationErrors: string[];
	} | null = null;
	let migrationProgress = {
		stage: '',
		progress: 0,
		isActive: false
	};

	// Handle main tab switching
	function switchToTab(tab: 'canvas' | 'dataDictionary') {
		// Close editing pane when switching away from canvas
		if (tab !== 'canvas' && editingNode) {
			selectedNodeId = null;
			editingNode = null;
		}
		activeMainTab = tab;
	}

	// Handle keyboard navigation for main tabs
	function handleMainTabKeydown(event: KeyboardEvent) {
		switch (event.key) {
			case 'ArrowLeft':
				event.preventDefault();
				if (activeMainTab === 'dataDictionary') {
					switchToTab('canvas');
				}
				break;
			case 'ArrowRight':
				event.preventDefault();
				if (activeMainTab === 'canvas') {
					switchToTab('dataDictionary');
				}
				break;
		}
	}

	function handleNodeDrop(event: CustomEvent<{ x: number; y: number; nodeType: NodeType }>) {
		const { x, y, nodeType } = event.detail;
		const newNode: Node = {
			id: `node-${Date.now()}`,
			type: nodeType,
			x,
			y,
			selected: false,
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: []
		};
		nodes = [...nodes, newNode];
		draggedNodeType = null; // Reset after drop
	}

	function handleAddTransition(event: CustomEvent<{ nodeId: string }>) {
		const { nodeId } = event.detail;
		nodes = nodes.map((node) => {
			if (node.id === nodeId) {
				const newTransition: Transition = {
					id: `transition-${Date.now()}`,
					label: `Transition ${node.transitions.length + 1}`,
					type: 'Always',
					targetNodeId: undefined
				};
				return {
					...node,
					transitions: [...node.transitions, newTransition]
				};
			}
			return node;
		});
	}

	function handleNodeSelect(event: CustomEvent<{ nodeId: string }>) {
		const { nodeId } = event.detail;
		const node = nodes.find((n) => n.id === nodeId);

		if (node) {
			selectedNodeId = nodeId;
			editingNode = node;
			activeTab = 'info'; // Reset to info tab

			// Populate the edit form
			editForm.name = node.name || '';
			editForm.description = node.description || '';
			editForm.transitions = node.transitions.map((t) => ({ ...t }));
			editForm.managementInfo = [...(node.managementInfo || [])];
			editForm.prompts = [...(node.prompts || [])];
			editForm.propertyOverrides = [...(node.propertyOverrides || [])];
			editForm.functionConfig = node.functionConfig ? 
				{ ...node.functionConfig, payloadParameters: [...node.functionConfig.payloadParameters] } : 
				{ functionName: '', payloadParameters: [] };
		}
	}

	function handleNodeMove(event: CustomEvent<{ nodeId: string; x: number; y: number }>) {
		const { nodeId, x, y } = event.detail;
		// Find and update the specific node
		const nodeIndex = nodes.findIndex((node) => node.id === nodeId);
		if (nodeIndex !== -1) {
			// Create a new array with the updated node to trigger reactivity
			nodes = [
				...nodes.slice(0, nodeIndex),
				{ ...nodes[nodeIndex], x, y },
				...nodes.slice(nodeIndex + 1)
			];
		}
	}

	function handleCanvasClick() {
		if (isConnecting) {
			isConnecting = false;
			connectionStart = null;
		}
	}

	function handleEdgeReconnect(
		event: CustomEvent<{
			edgeId: string;
			end: 'from' | 'to';
			newNodeId: string;
			newAnchor?: string;
		}>
	) {
		const { edgeId, end, newNodeId, newAnchor } = event.detail;

		edges = edges.map((edge) => {
			if (edge.id === edgeId) {
				const updatedEdge = {
					...edge,
					[end]: newNodeId
				};

				// Update anchor if provided and it's the 'to' end
				if (end === 'to' && newAnchor) {
					updatedEdge.toAnchor = newAnchor as 'top' | 'right' | 'bottom' | 'left' | 'center';
				}

				return updatedEdge;
			}
			return edge;
		});
	}

	function handleCreateConnection(
		event: CustomEvent<{
			fromNodeId: string;
			toNodeId: string;
			transitionId: string;
			toAnchor?: string;
		}>
	) {
		const { fromNodeId, toNodeId, transitionId, toAnchor } = event.detail;

		// Update the transition to link to the target node
		nodes = nodes.map((node) => {
			if (node.id === fromNodeId) {
				return {
					...node,
					transitions: node.transitions.map((transition) =>
						transition.id === transitionId ? { ...transition, targetNodeId: toNodeId } : transition
					)
				};
			}
			return node;
		});

		// Create the visual edge
		const newEdge: Edge = {
			id: `edge-${Date.now()}`,
			from: fromNodeId,
			to: toNodeId,
			transitionId: transitionId,
			toAnchor: (toAnchor as 'top' | 'right' | 'bottom' | 'left' | 'center') || 'center'
		};
		edges = [...edges, newEdge];
	}

	function handleDeleteEdge(event: CustomEvent<{ edgeId: string }>) {
		const { edgeId } = event.detail;
		edges = edges.filter((edge) => edge.id !== edgeId);
	}

	function handleUpdateEdgeLabel(event: CustomEvent<{ edgeId: string; label: string }>) {
		const { edgeId, label } = event.detail;
		edges = edges.map((edge) =>
			edge.id === edgeId ? { ...edge, label: label || undefined } : edge
		);
	}

	function handleNodeTypeSelect(event: CustomEvent<{ nodeType: NodeType }>) {
		selectedNodeType = event.detail.nodeType;
	}

	function handleDragStart(event: CustomEvent<{ nodeType: NodeType }>) {
		draggedNodeType = event.detail.nodeType;
	}

	function handleDragEnd() {
		draggedNodeType = null;
	}

	function handleApplyChanges() {
		if (!editingNode) return;

		// Validate property overrides before saving
		const overridesToValidate = editForm.propertyOverrides
			.filter((o) => o.isOverridden)
			.map((o) => ({ propertyId: o.propertyId, value: o.value }));

		const validation = validatePropertyOverrides(overridesToValidate, flowProperties);

		if (!validation.isValid) {
			hasValidationErrors = true;
			validationErrors = Object.values(validation.errors);
			return; // Don't save if there are validation errors
		}

		// Clear validation errors
		hasValidationErrors = false;
		validationErrors = [];

		// Update the node
		nodes = nodes.map((node) => {
			if (node.id === editingNode!.id) {
				const updatedNode = {
					...node,
					name: editForm.name.trim() || undefined,
					description: editForm.description.trim() || undefined,
					transitions: editForm.transitions,
					managementInfo: editForm.managementInfo,
					prompts: editForm.prompts,
					propertyOverrides: editForm.propertyOverrides
				};

				// Add function configuration for Lookup states
				if (node.type === 'lookup') {
					updatedNode.functionConfig = editForm.functionConfig;
				}

				return updatedNode;
			}
			return node;
		});

		// Close the editing pane
		selectedNodeId = null;
		editingNode = null;
	}

	function handleCancelChanges() {
		selectedNodeId = null;
		editingNode = null;
		editForm.name = '';
		editForm.description = '';
		editForm.transitions = [];
		editForm.managementInfo = [];
		editForm.prompts = [];
		editForm.propertyOverrides = [];
		editForm.functionConfig = { functionName: '', payloadParameters: [] };
	}

	function handleCanvasClickWrapper() {
		// Close editing pane when clicking canvas
		if (selectedNodeId) {
			selectedNodeId = null;
			editingNode = null;
		}
		handleCanvasClick();
	}

	function handleDeleteNode(event: CustomEvent<{ nodeId: string }>) {
		const { nodeId } = event.detail;
		nodeToDelete = nodeId;
		showDeleteConfirm = true;
	}

	function confirmDelete() {
		if (!nodeToDelete) return;

		// Remove all edges connected to this node
		edges = edges.filter((edge) => edge.from !== nodeToDelete && edge.to !== nodeToDelete);

		// Remove the node
		nodes = nodes.filter((node) => node.id !== nodeToDelete);

		// Close editing pane if this node was being edited
		if (selectedNodeId === nodeToDelete) {
			selectedNodeId = null;
			editingNode = null;
		}

		// Clean up
		showDeleteConfirm = false;
		nodeToDelete = null;
	}

	function cancelDelete() {
		showDeleteConfirm = false;
		nodeToDelete = null;
	}

	// Management Info functions
	function addManagementInfoRow() {
		editForm.managementInfo = [
			...editForm.managementInfo,
			{
				id: `mi-${Date.now()}`,
				condition: { type: 'Always' } as ConditionExpression,
				event: '',
				eventData: ''
			}
		];
	}

	function removeManagementInfoRow(id: string) {
		editForm.managementInfo = editForm.managementInfo.filter((row) => row.id !== id);
	}

	// Prompt functions
	function addPromptRow() {
		const defaultGroup: PromptGroup =
			editingNode?.type === 'lookup'
				? 'Audio-Initial'
				: editingNode?.type === 'play'
					? 'Audio-Initial'
					: 'Audio-Initial';
		editForm.prompts = [
			...editForm.prompts,
			{
				id: `prompt-${Date.now()}`,
				promptGroup: defaultGroup,
				condition: { type: 'Always' } as ConditionExpression,
				prompt: ''
			}
		];
	}

	function removePromptRow(id: string) {
		editForm.prompts = editForm.prompts.filter((row) => row.id !== id);
	}

	// Get available prompt groups based on state type
	function getAvailablePromptGroups(nodeType: NodeType): PromptGroup[] {
		switch (nodeType) {
			case 'lookup':
				return ['Audio-Initial', 'Audio-Cover'];
			case 'play':
				return ['Audio-Initial'];
			case 'ask':
				return ['Audio-Initial', 'Audio-NM1', 'Audio-NM2', 'Audio-NI1', 'Audio-NI2', 'Audio-Ack'];
			default:
				return [];
		}
	}

	// Flow-level property management functions
	function createFlowProperty(
		name: string,
		type: PropertyType,
		defaultValue: string,
		description?: string
	): FlowProperty {
		return {
			id: `prop-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
			name,
			type,
			defaultValue,
			description
		};
	}

	function deleteFlowProperty(propertyId: string) {
		// Remove the property from flowProperties
		flowProperties = flowProperties.filter((prop) => prop.id !== propertyId);

		// Remove property overrides from all nodes
		nodes = nodes.map((node) => ({
			...node,
			propertyOverrides:
				node.propertyOverrides?.filter((override) => override.propertyId !== propertyId) || []
		}));

		// Update editForm if currently editing a node
		if (editingNode) {
			editForm.propertyOverrides = editForm.propertyOverrides.filter(
				(override) => override.propertyId !== propertyId
			);
		}
	}

	function handlePropertiesChange(event: CustomEvent<{ properties: FlowProperty[] }>) {
		flowProperties = event.detail.properties;
	}

	function handleSessionVariablesChange(event: CustomEvent<{ variables: SessionVariable[] }>) {
		sessionVariables = event.detail.variables;
	}

	function handlePropertyDelete(event: CustomEvent<{ propertyId: string }>) {
		deleteFlowProperty(event.detail.propertyId);
	}

	// Transition handlers
	function handleTransitionTypeChange(transition: Transition) {
		if (transition.type === 'Conditional' && !transition.condition) {
			// Create a new condition when switching to conditional
			transition.condition = {
				id: `condition-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
				leftOperand: '',
				operator: 'equals',
				rightOperand: ''
			};
		} else if (transition.type !== 'Conditional') {
			// Remove condition when switching away from conditional
			delete transition.condition;
		}
		// Trigger reactivity
		editForm.transitions = [...editForm.transitions];
	}

	function handleConditionChange(transition: Transition) {
		// Trigger reactivity when condition changes
		editForm.transitions = [...editForm.transitions];
	}

	function handleManagementConditionChange(managementInfo: ManagementInfoRow) {
		// Trigger reactivity when management condition changes
		editForm.managementInfo = [...editForm.managementInfo];
	}

	function handlePromptConditionChange(prompt: PromptRow) {
		// Trigger reactivity when prompt condition changes
		editForm.prompts = [...editForm.prompts];
	}

	// Flow persistence functions
	function generateFlowData(): FlowData {
		return {
			id: flowId,
			name: flowName,
			nodes,
			edges,
			flowProperties,
			sessionVariables
		};
	}

	// Auto-save to localStorage
	function saveToLocalStorage(): void {
		if (!autoSaveEnabled) return;

		try {
			const flowData = generateFlowData();
			localStorage.setItem('flowEditor_autoSave', JSON.stringify(flowData));
			localStorage.setItem('flowEditor_lastSaved', new Date().toISOString());
		} catch (error) {
			console.warn('Failed to auto-save to localStorage:', error);
		}
	}

	// Load from localStorage
	function loadFromLocalStorage(): boolean {
		try {
			const savedData = localStorage.getItem('flowEditor_autoSave');
			if (!savedData) return false;

			const flowData = JSON.parse(savedData);

			// Process session variables to convert date strings back to Date objects
			const processedSessionVariables = (flowData.sessionVariables || []).map((sv: any) => {
				const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
				const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();

				return {
					...sv,
					createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
					updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
				};
			});

			// Load the data
			flowId = flowData.id || `flow-${Date.now()}`;
			flowName = flowData.name || 'Untitled Flow';
			nodes = flowData.nodes || [];
			edges = flowData.edges || [];
			flowProperties = flowData.flowProperties || [];
			sessionVariables = processedSessionVariables;

			return true;
		} catch (error) {
			console.warn('Failed to load from localStorage:', error);
			return false;
		}
	}

	// Clear localStorage
	function clearLocalStorage(): void {
		localStorage.removeItem('flowEditor_autoSave');
		localStorage.removeItem('flowEditor_lastSaved');
	}

	async function saveFlow(): Promise<void> {
		if (isSaving) return;

		try {
			isSaving = true;
			saveError = null;
			saveSuccess = false;

			const flowData = generateFlowData();
			const jsonData = JSON.stringify(flowData, null, 2);

			// Create a blob and download link
			const blob = new Blob([jsonData], { type: 'application/json' });
			const url = URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.href = url;
			link.download = `${flowName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			URL.revokeObjectURL(url);

			// Show success feedback
			saveSuccess = true;
			setTimeout(() => {
				saveSuccess = false;
			}, 3000);
		} catch (error) {
			console.error('Error saving flow:', error);
			saveError = error instanceof Error ? error.message : 'Unknown error occurred while saving';
		} finally {
			isSaving = false;
		}
	}

	async function loadFlow(file: File): Promise<void> {
		if (isLoading) return;

		try {
			isLoading = true;
			loadError = null;
			migrationReport = null;

			const text = await file.text();
			const data = JSON.parse(text);

			// Validate basic structure
			if (!data || typeof data !== 'object') {
				throw new Error('Invalid flow file format');
			}

			if (!Array.isArray(data.nodes)) {
				throw new Error('Flow file missing nodes array');
			}

			if (!Array.isArray(data.edges)) {
				throw new Error('Flow file missing edges array');
			}

			// Check if migration is needed
			if (needsMigration(data.nodes)) {
				await handleMigration(data);
			} else {
				// Load new format directly
				await loadNewFormat(data);
			}
		} catch (error) {
			console.error('Error loading flow:', error);
			loadError = error instanceof Error ? error.message : 'Unknown error occurred while loading';
		} finally {
			isLoading = false;
		}
	}

	async function handleMigration(data: any): Promise<void> {
		try {
			// Start migration progress
			migrationProgress = {
				stage: 'Creating backup...',
				progress: 10,
				isActive: true
			};

			// Create backup before migration
			migrationBackup = {
				id: data.id || `backup-${Date.now()}`,
				name: (data.name || 'Backup') + ' (Pre-Migration)',
				nodes: data.nodes,
				edges: data.edges || [],
				flowProperties: data.flowProperties || []
			};

			// Update progress
			migrationProgress = {
				stage: 'Analyzing properties...',
				progress: 30,
				isActive: true
			};

			// Small delay to show progress
			await new Promise((resolve) => setTimeout(resolve, 200));

			// Perform migration
			migrationProgress = {
				stage: 'Migrating properties...',
				progress: 60,
				isActive: true
			};

			const migrationResult = migrateStatePropertiesToFlow(data.nodes);
			migrationReport = migrationResult.migrationReport;

			// Update progress
			migrationProgress = {
				stage: 'Validating migrated data...',
				progress: 80,
				isActive: true
			};

			// Validate migrated data
			const validation = validateMigratedData(
				migrationResult.flowProperties,
				migrationResult.updatedNodes
			);

			if (!validation.isValid) {
				throw new Error(`Migration validation failed: ${validation.errors.join(', ')}`);
			}

			// Show migration dialog if there are warnings
			if (migrationResult.migrationReport.validationErrors.length > 0) {
				showMigrationDialog = true;
			}

			// Apply migrated data
			migrationProgress = {
				stage: 'Finalizing migration...',
				progress: 95,
				isActive: true
			};

			// Process session variables to convert date strings back to Date objects
			const processedSessionVariables = (data.sessionVariables || []).map((sv: any) => {
				const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
				const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();

				return {
					...sv,
					createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
					updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
				};
			});

			flowId = data.id || `flow-${Date.now()}`;
			flowName = data.name || 'Migrated Flow';
			nodes = migrationResult.updatedNodes;
			edges = data.edges || [];
			flowProperties = migrationResult.flowProperties;
			sessionVariables = processedSessionVariables;

			// Reset editing state
			selectedNodeId = null;
			editingNode = null;

			// Complete migration
			migrationProgress = {
				stage: 'Migration complete!',
				progress: 100,
				isActive: false
			};
		} catch (error) {
			console.error('Migration failed:', error);
			migrationProgress = {
				stage: 'Migration failed',
				progress: 0,
				isActive: false
			};
			throw new Error(
				`Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
			);
		}
	}

	async function loadNewFormat(data: any): Promise<void> {
		// Validate new format structure
		if (data.flowProperties && !Array.isArray(data.flowProperties)) {
			throw new Error('Invalid flowProperties format');
		}

		// Validate nodes have propertyOverrides instead of legacy properties
		for (const node of data.nodes) {
			if (node.properties || node.propertyValues) {
				throw new Error('Flow contains legacy property format but migration detection failed');
			}
			if (node.propertyOverrides && !Array.isArray(node.propertyOverrides)) {
				throw new Error('Invalid propertyOverrides format in node');
			}
		}

		// Process session variables to convert date strings back to Date objects
		const processedSessionVariables = (data.sessionVariables || []).map((sv: any) => {
			const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
			const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();

			return {
				...sv,
				createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
				updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
			};
		});

		// Load the data
		flowId = data.id || `flow-${Date.now()}`;
		flowName = data.name || 'Untitled Flow';
		nodes = data.nodes;
		edges = data.edges;
		flowProperties = data.flowProperties || [];
		sessionVariables = processedSessionVariables;

		// Reset editing state
		selectedNodeId = null;
		editingNode = null;
	}

	function handleFileInput(event: Event): void {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		if (file) {
			loadFlow(file);
		}
		// Reset input so same file can be loaded again
		input.value = '';
	}

	function downloadBackup(): void {
		if (!migrationBackup) return;

		const jsonData = JSON.stringify(migrationBackup, null, 2);
		const blob = new Blob([jsonData], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = `${migrationBackup.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);
	}

	function closeMigrationDialog(): void {
		showMigrationDialog = false;
		migrationReport = null;
		migrationBackup = null;
	}

	// Load saved data on component mount
	onMount(() => {
		loadFromLocalStorage();
	});

	// Auto-save when data changes (debounced)
	let autoSaveTimeout: number;
	$: if (
		autoSaveEnabled &&
		(nodes.length > 0 ||
			edges.length > 0 ||
			flowProperties.length > 0 ||
			sessionVariables.length > 0)
	) {
		clearTimeout(autoSaveTimeout);
		autoSaveTimeout = setTimeout(() => {
			saveToLocalStorage();
		}, 1000); // Save 1 second after last change
	}

	// Resize functionality
	function handleResizeStart(event: MouseEvent) {
		isResizing = true;
		document.addEventListener('mousemove', handleResize);
		document.addEventListener('mouseup', handleResizeEnd);
		event.preventDefault();
	}

	function handleResize(event: MouseEvent) {
		if (!isResizing) return;

		const windowHeight = window.innerHeight;
		const newHeight = windowHeight - event.clientY;
		editingPaneHeight = Math.max(200, Math.min(600, newHeight)); // Min 200px, max 600px
	}

	function handleResizeEnd() {
		isResizing = false;
		document.removeEventListener('mousemove', handleResize);
		document.removeEventListener('mouseup', handleResizeEnd);
	}

	// Waypoint management functions
	function handleAddWaypoint(event: CustomEvent<{ edgeId: string; x: number; y: number }>) {
		const { edgeId, x, y } = event.detail;

		edges = edges.map((edge) => {
			if (edge.id === edgeId) {
				const newWaypoint: Waypoint = {
					id: `waypoint-${Date.now()}`,
					x,
					y
				};
				return {
					...edge,
					waypoints: [...(edge.waypoints || []), newWaypoint]
				};
			}
			return edge;
		});
	}

	function handleMoveWaypoint(
		event: CustomEvent<{ edgeId: string; waypointId: string; x: number; y: number }>
	) {
		const { edgeId, waypointId, x, y } = event.detail;

		edges = edges.map((edge) => {
			if (edge.id === edgeId) {
				return {
					...edge,
					waypoints: (edge.waypoints || []).map((waypoint) =>
						waypoint.id === waypointId ? { ...waypoint, x, y } : waypoint
					)
				};
			}
			return edge;
		});
	}

	function handleRemoveWaypoint(event: CustomEvent<{ edgeId: string; waypointId: string }>) {
		const { edgeId, waypointId } = event.detail;

		edges = edges.map((edge) => {
			if (edge.id === edgeId) {
				return {
					...edge,
					waypoints: (edge.waypoints || []).filter((waypoint) => waypoint.id !== waypointId)
				};
			}
			return edge;
		});
	}
</script>

<div class="flex h-full">
	<NodePalette
		{selectedNodeType}
		on:nodeTypeSelect={handleNodeTypeSelect}
		on:dragStart={handleDragStart}
		on:dragEnd={handleDragEnd}
	/>

	<div class="relative flex flex-1 flex-col">
		<!-- Header with Flow Name and Actions -->
		<div class="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-2">
			<div class="flex items-center gap-4">
				<input
					type="text"
					bind:value={flowName}
					placeholder="Flow Name"
					class="rounded border-none bg-transparent px-2 py-1 text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
				/>
				{#if saveError}
					<div
						class="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2"
						role="alert"
						aria-live="polite"
					>
						<svg class="h-4 w-4 flex-shrink-0 text-red-400" fill="currentColor" viewBox="0 0 20 20">
							<path
								fill-rule="evenodd"
								d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
								clip-rule="evenodd"
							/>
						</svg>
						<div>
							<span class="text-sm font-medium text-red-800">Save Failed</span>
							<p class="text-sm text-red-700">{saveError}</p>
						</div>
						<button
							class="ml-auto rounded text-red-400 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
							on:click={() => (saveError = null)}
							aria-label="Dismiss error"
						>
							<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
								<path
									fill-rule="evenodd"
									d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
									clip-rule="evenodd"
								/>
							</svg>
						</button>
					</div>
				{/if}
				{#if loadError}
					<div
						class="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2"
						role="alert"
						aria-live="polite"
					>
						<svg class="h-4 w-4 flex-shrink-0 text-red-400" fill="currentColor" viewBox="0 0 20 20">
							<path
								fill-rule="evenodd"
								d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
								clip-rule="evenodd"
							/>
						</svg>
						<div>
							<span class="text-sm font-medium text-red-800">Load Failed</span>
							<p class="text-sm text-red-700">{loadError}</p>
						</div>
						<button
							class="ml-auto rounded text-red-400 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
							on:click={() => (loadError = null)}
							aria-label="Dismiss error"
						>
							<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
								<path
									fill-rule="evenodd"
									d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
									clip-rule="evenodd"
								/>
							</svg>
						</button>
					</div>
				{/if}
				{#if saveSuccess}
					<div
						class="flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2"
						role="alert"
						aria-live="polite"
					>
						<svg
							class="h-4 w-4 flex-shrink-0 text-green-400"
							fill="currentColor"
							viewBox="0 0 20 20"
						>
							<path
								fill-rule="evenodd"
								d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
								clip-rule="evenodd"
							/>
						</svg>
						<div>
							<span class="text-sm font-medium text-green-800">Flow Saved Successfully</span>
							<p class="text-sm text-green-700">Your flow has been downloaded to your computer.</p>
						</div>
						<button
							class="ml-auto rounded text-green-400 hover:text-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1"
							on:click={() => (saveSuccess = false)}
							aria-label="Dismiss success message"
						>
							<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
								<path
									fill-rule="evenodd"
									d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
									clip-rule="evenodd"
								/>
							</svg>
						</button>
					</div>
				{/if}
			</div>
			<div class="flex items-center gap-2">
				<input
					type="file"
					accept=".json"
					on:change={handleFileInput}
					class="hidden"
					id="flow-file-input"
				/>
				<label
					for="flow-file-input"
					class="cursor-pointer rounded bg-gray-500 px-3 py-1 text-sm text-white transition-colors hover:bg-gray-600 disabled:opacity-50"
					class:opacity-50={isLoading}
					class:cursor-not-allowed={isLoading}
				>
					{isLoading ? 'Loading...' : 'Load Flow'}
				</label>
				<button
					class="rounded bg-blue-500 px-3 py-1 text-sm text-white transition-colors hover:bg-blue-600 disabled:opacity-50"
					on:click={saveFlow}
					disabled={isSaving}
				>
					{isSaving ? 'Saving...' : 'Save Flow'}
				</button>
				<button
					class="rounded px-3 py-1 text-sm text-white transition-colors"
					class:bg-green-500={autoSaveEnabled}
					class:hover:bg-green-600={autoSaveEnabled}
					class:bg-gray-500={!autoSaveEnabled}
					class:hover:bg-gray-600={!autoSaveEnabled}
					on:click={() => (autoSaveEnabled = !autoSaveEnabled)}
					title={autoSaveEnabled ? 'Auto-save enabled' : 'Auto-save disabled'}
				>
					{autoSaveEnabled ? '💾 Auto' : '💾 Off'}
				</button>
				<button
					class="rounded bg-red-500 px-3 py-1 text-sm text-white transition-colors hover:bg-red-600"
					on:click={() => {
						if (confirm('Clear all data and start fresh? This cannot be undone.')) {
							nodes = [];
							edges = [];
							flowProperties = [];
							sessionVariables = [];
							flowName = 'Untitled Flow';
							clearLocalStorage();
						}
					}}
					title="Clear all data"
				>
					Clear
				</button>
			</div>
		</div>

		<!-- Main Tabs -->
		<div class="flex overflow-x-auto border-b border-gray-300 bg-white">
			<button
				class="flex-shrink-0 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:px-6
				{activeMainTab === 'canvas'
					? 'border-blue-500 bg-blue-50 text-blue-600'
					: 'border-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-700'}"
				on:click={() => switchToTab('canvas')}
				on:keydown={handleMainTabKeydown}
				role="tab"
				aria-selected={activeMainTab === 'canvas'}
				aria-controls="canvas-panel"
				tabindex={activeMainTab === 'canvas' ? 0 : -1}
				title="Switch to Canvas view to design your flow"
			>
				<span class="flex items-center gap-2">
					<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
						<path
							fill-rule="evenodd"
							d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 4a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1V8zm8 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V8zm0 4a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1v-2z"
							clip-rule="evenodd"
						/>
					</svg>
					Canvas
				</span>
			</button>
			<button
				class="flex-shrink-0 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:px-6
				{activeMainTab === 'dataDictionary'
					? 'border-blue-500 bg-blue-50 text-blue-600'
					: 'border-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-700'}"
				on:click={() => switchToTab('dataDictionary')}
				on:keydown={handleMainTabKeydown}
				role="tab"
				aria-selected={activeMainTab === 'dataDictionary'}
				aria-controls="data-dictionary-panel"
				tabindex={activeMainTab === 'dataDictionary' ? 0 : -1}
				title="Switch to Data Dictionary to manage flow-level properties"
			>
				<span class="flex items-center gap-2">
					<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
						<path
							fill-rule="evenodd"
							d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 4a1 1 0 011-1h12a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1V8z"
							clip-rule="evenodd"
						/>
					</svg>
					Data Dictionary
				</span>
			</button>
		</div>

		<!-- Main Content Area -->
		<div class="flex-1" role="tabpanel">
			{#if activeMainTab === 'canvas'}
				<div id="canvas-panel" role="tabpanel" aria-labelledby="canvas-tab" class="h-full">
					<Canvas
						{nodes}
						{edges}
						{draggedNodeType}
						{isConnecting}
						{connectionStart}
						{selectedNodeId}
						on:nodeDrop={handleNodeDrop}
						on:nodeSelect={handleNodeSelect}
						on:nodeMove={handleNodeMove}
						on:addTransition={handleAddTransition}
						on:edgeReconnect={handleEdgeReconnect}
						on:createConnection={handleCreateConnection}
						on:deleteEdge={handleDeleteEdge}
						on:updateEdgeLabel={handleUpdateEdgeLabel}
						on:deleteNode={handleDeleteNode}
						on:addWaypoint={handleAddWaypoint}
						on:moveWaypoint={handleMoveWaypoint}
						on:removeWaypoint={handleRemoveWaypoint}
						on:canvasClick={handleCanvasClickWrapper}
					/>
				</div>
			{:else if activeMainTab === 'dataDictionary'}
				<div
					id="data-dictionary-panel"
					role="tabpanel"
					aria-labelledby="data-dictionary-tab"
					class="h-full"
				>
					<DataDictionary
						{flowProperties}
						{nodes}
						{sessionVariables}
						on:propertiesChange={handlePropertiesChange}
						on:propertyDelete={handlePropertyDelete}
						on:sessionVariablesChange={handleSessionVariablesChange}
					/>
				</div>
			{/if}
		</div>

		<!-- Editing Pane -->
		{#if editingNode}
			<div
				class="relative flex flex-col border-t border-gray-300 bg-gray-50"
				style="height: {editingPaneHeight}px;"
			>
				<!-- Resize Handle -->
				<button
					class="absolute left-0 right-0 top-0 z-10 h-1 cursor-ns-resize border-0 bg-gray-400 p-0 transition-colors hover:bg-blue-500"
					on:mousedown={handleResizeStart}
					title="Drag to resize"
					role="separator"
					aria-orientation="horizontal"
					aria-label="Resize editing pane"
					tabindex="0"
				></button>
				<!-- Header -->
				<div class="flex items-center justify-between border-b border-gray-300 bg-white p-4">
					<h3 class="text-lg font-semibold text-gray-800">
						Edit {editingNode.type.charAt(0).toUpperCase() + editingNode.type.slice(1)} State
					</h3>
					<div class="flex gap-2">
						<button
							class="rounded px-4 py-2 text-white transition-colors"
							class:bg-blue-500={!hasValidationErrors}
							class:hover:bg-blue-600={!hasValidationErrors}
							class:bg-gray-400={hasValidationErrors}
							class:cursor-not-allowed={hasValidationErrors}
							disabled={hasValidationErrors}
							on:click={handleApplyChanges}
							title={hasValidationErrors
								? 'Fix validation errors before applying'
								: 'Apply changes'}
						>
							Apply
						</button>
						<button
							class="rounded bg-gray-500 px-4 py-2 text-white transition-colors hover:bg-gray-600"
							on:click={handleCancelChanges}
						>
							Cancel
						</button>
					</div>
				</div>

				<!-- Validation Errors -->
				{#if hasValidationErrors}
					<div class="border-b border-red-200 bg-red-50 p-3">
						<div class="flex items-start">
							<div class="flex-shrink-0">
								<svg class="h-4 w-4 text-red-400" viewBox="0 0 20 20" fill="currentColor">
									<path
										fill-rule="evenodd"
										d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
										clip-rule="evenodd"
									/>
								</svg>
							</div>
							<div class="ml-2">
								<h4 class="text-sm font-medium text-red-800">Cannot Save Changes</h4>
								<div class="mt-1 text-xs text-red-700">
									<p>Please fix the following validation errors:</p>
									<ul class="mt-1 list-inside list-disc">
										{#each validationErrors as error}
											<li>{error}</li>
										{/each}
									</ul>
								</div>
							</div>
						</div>
					</div>
				{/if}

				<!-- Tabs -->
				<div class="flex border-b border-gray-300 bg-white">
					<button
						class="border-b-2 px-4 py-2 text-sm font-medium transition-colors
                   {activeTab === 'info'
							? 'border-blue-500 text-blue-600'
							: 'border-transparent text-gray-500 hover:text-gray-700'}"
						on:click={() => (activeTab = 'info')}
					>
						State Information
					</button>
					<button
						class="border-b-2 px-4 py-2 text-sm font-medium transition-colors
                   {activeTab === 'transitions'
							? 'border-blue-500 text-blue-600'
							: 'border-transparent text-gray-500 hover:text-gray-700'}"
						on:click={() => (activeTab = 'transitions')}
					>
						Transitions
					</button>
					<button
						class="border-b-2 px-4 py-2 text-sm font-medium transition-colors
                   {activeTab === 'management'
							? 'border-blue-500 text-blue-600'
							: 'border-transparent text-gray-500 hover:text-gray-700'}"
						on:click={() => (activeTab = 'management')}
					>
						Management Information
					</button>
					<button
						class="border-b-2 px-4 py-2 text-sm font-medium transition-colors
                   {activeTab === 'propertyOverrides'
							? 'border-blue-500 text-blue-600'
							: 'border-transparent text-gray-500 hover:text-gray-700'}"
						on:click={() => (activeTab = 'propertyOverrides')}
					>
						Property Overrides
					</button>

					{#if editingNode && editingNode.type === 'lookup'}
						<button
							class="border-b-2 px-4 py-2 text-sm font-medium transition-colors
                     {activeTab === 'function'
								? 'border-blue-500 text-blue-600'
								: 'border-transparent text-gray-500 hover:text-gray-700'}"
							on:click={() => (activeTab = 'function')}
						>
							Function
						</button>
					{/if}

					{#if editingNode && ['ask', 'play', 'lookup'].includes(editingNode.type)}
						<button
							class="border-b-2 px-4 py-2 text-sm font-medium transition-colors
                     {activeTab === 'prompts'
								? 'border-blue-500 text-blue-600'
								: 'border-transparent text-gray-500 hover:text-gray-700'}"
							on:click={() => (activeTab = 'prompts')}
						>
							Prompts
						</button>
					{/if}
				</div>

				<!-- Tab Content -->
				<div class="flex-1 overflow-y-auto p-4">
					{#if activeTab === 'info'}
						<!-- State Information Tab -->
						<div class="space-y-4">
							<div>
								<label for="state-name" class="mb-2 block text-sm font-medium text-gray-700"
									>State Name</label
								>
								<input
									id="state-name"
									type="text"
									bind:value={editForm.name}
									placeholder="Enter custom state name..."
									class="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
								/>
							</div>
							<div>
								<label for="state-description" class="mb-2 block text-sm font-medium text-gray-700"
									>Description</label
								>
								<textarea
									id="state-description"
									bind:value={editForm.description}
									placeholder="Enter state description..."
									rows="4"
									class="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
								></textarea>
							</div>
						</div>
					{/if}

					{#if activeTab === 'transitions'}
						<!-- Transitions Tab -->
						<div class="space-y-4">
							<div class="flex items-center justify-between">
								<h4 class="text-sm font-medium text-gray-700">Transitions</h4>
							</div>
							<div class="space-y-4">
								{#each editForm.transitions as transition, index}
									<div class="space-y-3 rounded-lg border border-gray-200 p-4">
										<div class="flex items-center justify-between">
											<span class="text-sm font-medium text-gray-700">Transition #{index + 1}</span>
											<div class="flex items-center gap-2">
												{#if transition.type === 'Always'}
													<span class="rounded bg-green-100 px-2 py-1 text-xs text-green-800"
														>Always</span
													>
												{:else if transition.type === 'Otherwise'}
													<span class="rounded bg-yellow-100 px-2 py-1 text-xs text-yellow-800"
														>Otherwise</span
													>
												{:else if transition.type === 'Conditional'}
													<span class="rounded bg-blue-100 px-2 py-1 text-xs text-blue-800"
														>Conditional</span
													>
												{/if}
											</div>
										</div>

										<!-- Transition Label -->
										<div>
											<label class="mb-1 block text-xs font-medium text-gray-600">Label</label>
											<input
												type="text"
												bind:value={transition.label}
												placeholder="Transition label..."
												class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
											/>
										</div>

										<!-- Transition Type -->
										<div>
											<label class="mb-1 block text-xs font-medium text-gray-600">Type</label>
											<select
												bind:value={transition.type}
												on:change={() => handleTransitionTypeChange(transition)}
												class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
											>
												<option value="Always">Always</option>
												<option value="Otherwise">Otherwise</option>
												<option value="Conditional">Conditional</option>
											</select>
										</div>

										<!-- Conditional Logic -->
										{#if transition.type === 'Conditional'}
											{#if transition.condition}
												<ConditionalTransitionEditor
													bind:condition={transition.condition}
													{flowProperties}
													{sessionVariables}
													on:change={() => handleConditionChange(transition)}
												/>
											{/if}
										{/if}
									</div>
								{/each}
								{#if editForm.transitions.length === 0}
									<p class="text-sm italic text-gray-500">
										No transitions yet. Click "Add Transition" on the state to create some.
									</p>
								{/if}
							</div>
						</div>
					{/if}

					{#if activeTab === 'management'}
						<!-- Management Information Tab -->
						<div class="space-y-4">
							<div class="flex items-center justify-between">
								<h4 class="text-sm font-medium text-gray-700">Management Information</h4>
								<button
									class="rounded bg-green-500 px-3 py-1 text-sm text-white hover:bg-green-600"
									on:click={addManagementInfoRow}
								>
									Add Row
								</button>
							</div>

							{#if editForm.managementInfo.length > 0}
								<div class="overflow-x-auto">
									<table class="w-full text-sm">
										<thead>
											<tr class="bg-gray-100">
												<th class="border p-2 text-left">Condition</th>
												<th class="border p-2 text-left">Event</th>
												<th class="border p-2 text-left">Event Data</th>
												<th class="w-16 border p-2 text-left">Actions</th>
											</tr>
										</thead>
										<tbody>
											{#each editForm.managementInfo as row}
												<tr>
													<td class="border p-2">
														<CompactConditionEditor
															bind:condition={row.condition}
															{flowProperties}
															{sessionVariables}
															on:change={() => handleManagementConditionChange(row)}
														/>
													</td>
													<td class="border p-2">
														<input
															type="text"
															bind:value={row.event}
															placeholder="Event..."
															maxlength="10"
															class="w-full rounded border border-gray-300 px-2 py-1 text-sm"
														/>
													</td>
													<td class="border p-2">
														<input
															type="text"
															bind:value={row.eventData}
															placeholder="Event data..."
															class="w-full rounded border border-gray-300 px-2 py-1 text-sm"
														/>
													</td>
													<td class="border p-2 text-center">
														<button
															class="text-red-500 hover:text-red-700"
															on:click={() => removeManagementInfoRow(row.id)}
															title="Delete row"
														>
															×
														</button>
													</td>
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
							{:else}
								<p class="text-sm italic text-gray-500">No management information rows yet.</p>
							{/if}
						</div>
					{/if}

					{#if activeTab === 'propertyOverrides'}
						<!-- Property Overrides Tab -->
						<PropertyOverrides
							{flowProperties}
							nodeOverrides={editForm.propertyOverrides}
							on:overridesChange={(event) => {
								editForm.propertyOverrides = event.detail.overrides;
							}}
						/>
					{/if}

					{#if activeTab === 'function' && editingNode && editingNode.type === 'lookup'}
						<!-- Function Tab -->
						<FunctionConfiguration
							functionConfig={editForm.functionConfig}
							{sessionVariables}
							{flowProperties}
							onConfigChange={(config) => {
								editForm.functionConfig = config;
							}}
						/>
					{/if}

					{#if activeTab === 'prompts' && editingNode && ['ask', 'play', 'lookup'].includes(editingNode.type)}
						<!-- Prompts Tab -->
						<div class="space-y-4">
							<div class="flex items-center justify-between">
								<h4 class="text-sm font-medium text-gray-700">Prompts</h4>
								<button
									class="rounded bg-green-500 px-3 py-1 text-sm text-white hover:bg-green-600"
									on:click={addPromptRow}
								>
									Add Row
								</button>
							</div>

							{#if editForm.prompts.length > 0}
								<div class="overflow-x-auto">
									<table class="w-full text-sm">
										<thead>
											<tr class="bg-gray-100">
												<th class="border p-2 text-left">Prompt Group</th>
												<th class="border p-2 text-left">Condition</th>
												<th class="border p-2 text-left">Prompt</th>
												<th class="w-16 border p-2 text-left">Actions</th>
											</tr>
										</thead>
										<tbody>
											{#each editForm.prompts as row}
												<tr>
													<td class="border p-2">
														<select
															bind:value={row.promptGroup}
															class="w-full rounded border border-gray-300 px-2 py-1 text-sm"
														>
															{#each getAvailablePromptGroups(editingNode?.type || 'ask') as group}
																<option value={group}>{group}</option>
															{/each}
														</select>
													</td>
													<td class="border p-2">
														<CompactConditionEditor
															bind:condition={row.condition}
															{flowProperties}
															{sessionVariables}
															on:change={() => handlePromptConditionChange(row)}
														/>
													</td>
													<td class="border p-2">
														<input
															type="text"
															bind:value={row.prompt}
															placeholder="Prompt text..."
															class="w-full rounded border border-gray-300 px-2 py-1 text-sm"
														/>
													</td>
													<td class="border p-2 text-center">
														<button
															class="text-red-500 hover:text-red-700"
															on:click={() => removePromptRow(row.id)}
															title="Delete row"
														>
															×
														</button>
													</td>
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
							{:else}
								<p class="text-sm italic text-gray-500">No prompt rows yet.</p>
							{/if}
						</div>
					{/if}
				</div>
			</div>
		{/if}
	</div>

	<!-- Delete Confirmation Dialog -->
	{#if showDeleteConfirm}
		<div class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
			<div class="mx-4 max-w-sm rounded-lg bg-white p-6 shadow-xl">
				<div class="mb-4 flex items-center">
					<div class="mr-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
						<span class="text-xl text-red-600">⚠️</span>
					</div>
					<h3 class="text-lg font-semibold text-gray-900">Delete State</h3>
				</div>

				<p class="mb-6 text-gray-600">
					Are you sure you want to delete this state? This action cannot be undone and will also
					remove all connected transitions.
				</p>

				<div class="flex justify-end gap-3">
					<button
						class="rounded bg-gray-100 px-4 py-2 text-gray-600 transition-colors hover:bg-gray-200"
						on:click={cancelDelete}
					>
						Cancel
					</button>
					<button
						class="rounded bg-red-500 px-4 py-2 text-white transition-colors hover:bg-red-600"
						on:click={confirmDelete}
					>
						Delete
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Loading/Migration Progress Dialog -->
	{#if isLoading && migrationProgress.isActive}
		<div
			class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
			role="dialog"
			aria-labelledby="migration-progress-title"
			aria-modal="true"
		>
			<div class="mx-4 max-w-md rounded-lg bg-white p-6 shadow-xl">
				<div class="mb-4 flex items-center">
					<div class="mr-3 flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
						<div
							class="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
						></div>
					</div>
					<h3 id="migration-progress-title" class="text-lg font-semibold text-gray-900">
						Migrating Flow
					</h3>
				</div>

				<div class="mb-4">
					<p class="mb-3 text-sm text-gray-600">
						Converting your flow from the old property system to the new flow-level properties
						system.
					</p>

					<div class="mb-2">
						<div class="flex justify-between text-sm">
							<span class="text-gray-700">{migrationProgress.stage}</span>
							<span class="text-gray-500">{migrationProgress.progress}%</span>
						</div>
						<div class="mt-1 h-2 w-full rounded-full bg-gray-200">
							<div
								class="h-2 rounded-full bg-blue-600 transition-all duration-300 ease-out"
								style="width: {migrationProgress.progress}%"
								role="progressbar"
								aria-valuenow={migrationProgress.progress}
								aria-valuemin="0"
								aria-valuemax="100"
								aria-label="Migration progress"
							></div>
						</div>
					</div>

					<p class="mt-2 text-xs text-gray-500">
						Please wait while we migrate your flow. This process is automatic and will preserve all
						your data.
					</p>
				</div>
			</div>
		</div>
	{/if}

	<!-- General Loading Dialog -->
	{#if isLoading && !migrationProgress.isActive}
		<div
			class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
			role="dialog"
			aria-labelledby="loading-title"
			aria-modal="true"
		>
			<div class="mx-4 max-w-md rounded-lg bg-white p-6 shadow-xl">
				<div class="flex items-center">
					<div class="mr-3 flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
						<div
							class="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
						></div>
					</div>
					<div>
						<h3 id="loading-title" class="text-lg font-semibold text-gray-900">Loading Flow</h3>
						<p class="text-sm text-gray-600">Please wait while we load your flow...</p>
					</div>
				</div>
			</div>
		</div>
	{/if}

	<!-- Migration Dialog -->
	{#if showMigrationDialog && migrationReport}
		<div class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
			<div class="mx-4 max-w-2xl rounded-lg bg-white p-6 shadow-xl">
				<div class="mb-4 flex items-center">
					<div class="mr-3 flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
						<span class="text-xl text-blue-600">🔄</span>
					</div>
					<h3 class="text-lg font-semibold text-gray-900">Flow Migration Complete</h3>
				</div>

				<div class="mb-6">
					<p class="mb-4 text-gray-600">
						Your flow has been successfully migrated from the old property system to the new
						flow-level properties system.
					</p>

					<div class="rounded-lg bg-gray-50 p-4">
						<h4 class="mb-2 font-medium text-gray-900">Migration Summary:</h4>
						<ul class="space-y-1 text-sm text-gray-600">
							<li>• Properties found: {migrationReport.propertiesFound}</li>
							<li>• Flow-level properties created: {migrationReport.propertiesMigrated}</li>
							<li>• Property overrides created: {migrationReport.overridesCreated}</li>
						</ul>
					</div>

					{#if migrationReport.validationErrors.length > 0}
						<div class="mt-4 rounded-lg bg-yellow-50 p-4">
							<h4 class="mb-2 font-medium text-yellow-800">Migration Warnings:</h4>
							<ul class="space-y-1 text-sm text-yellow-700">
								{#each migrationReport.validationErrors as error}
									<li>• {error}</li>
								{/each}
							</ul>
						</div>
					{/if}

					{#if migrationBackup}
						<div class="mt-4 rounded-lg bg-blue-50 p-4">
							<h4 class="mb-2 font-medium text-blue-800">Backup Available:</h4>
							<p class="mb-2 text-sm text-blue-700">
								A backup of your original flow has been created. You can download it for
								safekeeping.
							</p>
							<button
								class="rounded bg-blue-500 px-3 py-1 text-sm text-white transition-colors hover:bg-blue-600"
								on:click={downloadBackup}
							>
								Download Backup
							</button>
						</div>
					{/if}
				</div>

				<div class="flex justify-end">
					<button
						class="rounded bg-gray-500 px-4 py-2 text-white transition-colors hover:bg-gray-600"
						on:click={closeMigrationDialog}
					>
						Continue
					</button>
				</div>
			</div>
		</div>
	{/if}
</div>
