<script lang="ts">
	import type { FlowProperty, PropertyType, Node, SessionVariable } from '$lib/types';
	import { createEventDispatcher } from 'svelte';
	import {
		validateProperty,
		validatePropertiesForSubmission,
		getDefaultValueForType
	} from '$lib/validation';
	import {
		findAllPropertyReferences,
		getPropertyReferenceCount,
		canDeleteProperty,
		getPropertyUsageDetails,
		updatePropertyReferences,
		type PropertyUsage
	} from '$lib/propertyReferences';
	import PropertyValueInput from './PropertyValueInput.svelte';
	import SessionDataSection from './SessionDataSection.svelte';

	export let flowProperties: FlowProperty[] = [];
	export let nodes: Node[] = [];
	export let sessionVariables: SessionVariable[] = [];

	const dispatch = createEventDispatcher<{
		propertiesChange: { properties: FlowProperty[] };
		propertyDelete: { propertyId: string };
		nodesChange: { nodes: Node[] };
		propertyRename: { oldName: string; newName: string; propertyId: string };
		sessionVariablesChange: { variables: SessionVariable[] };
	}>();

	let editingPropertyId: string | null = null;
	let showDeleteConfirm = false;
	let showRenameDialog = false;
	let showUsageDialog = false;
	let propertyToDelete: FlowProperty | null = null;
	let propertyToRename: FlowProperty | null = null;
	let propertyUsageDetails: PropertyUsage | null = null;
	let newPropertyName = '';
	let propertyReferences: { [propertyId: string]: number } = {};
	let propertyUsages: PropertyUsage[] = [];
	let showHelpDialog = false;

	// Form validation state
	let validationErrors: {
		[propertyId: string]: { name?: string; defaultValue?: string; general?: string };
	} = {};
	let hasValidationErrors = false;
	let globalValidationErrors: string[] = [];

	// Calculate property references and usage
	$: {
		propertyUsages = findAllPropertyReferences(nodes, flowProperties);
		propertyReferences = {};
		propertyUsages.forEach((usage) => {
			propertyReferences[usage.propertyId] = usage.totalCount;
		});
	}

	function generateId(): string {
		return `property-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
	}

	function addProperty() {
		const newProperty: FlowProperty = {
			id: generateId(),
			name: '',
			type: 'String',
			defaultValue: '',
			description: ''
		};

		flowProperties = [...flowProperties, newProperty];
		editingPropertyId = newProperty.id;
		dispatch('propertiesChange', { properties: flowProperties });
	}

	function startEdit(propertyId: string) {
		editingPropertyId = propertyId;
		// Clear any existing validation errors for this property
		delete validationErrors[propertyId];
		validationErrors = { ...validationErrors };
		updateValidationState();
	}

	function cancelEdit() {
		editingPropertyId = null;
		validationErrors = {};
		globalValidationErrors = [];
		updateValidationState();
	}

	function saveEdit(property: FlowProperty) {
		// Validate the property using the new validation system
		const validation = validateProperty(property, flowProperties);

		if (!validation.overall.isValid) {
			validationErrors = {
				...validationErrors,
				[property.id]: {
					name: validation.name.error,
					defaultValue: validation.defaultValue.error,
					general: validation.overall.error
				}
			};
			updateValidationState();
			return;
		}

		// Update the property
		flowProperties = flowProperties.map((p) =>
			p.id === property.id ? { ...property, name: property.name.trim() } : p
		);

		editingPropertyId = null;
		delete validationErrors[property.id];
		validationErrors = { ...validationErrors };
		updateValidationState();
		dispatch('propertiesChange', { properties: flowProperties });
	}

	// Update validation state
	function updateValidationState() {
		hasValidationErrors =
			Object.keys(validationErrors).length > 0 || globalValidationErrors.length > 0;
	}

	// Real-time validation for all properties
	function validateAllProperties() {
		const validation = validatePropertiesForSubmission(flowProperties);

		// Update validation errors
		validationErrors = {};
		Object.entries(validation.errors).forEach(([propertyId, error]) => {
			validationErrors[propertyId] = {
				name: error.name.error,
				defaultValue: error.defaultValue.error,
				general: error.overall.error
			};
		});

		globalValidationErrors = validation.globalErrors;
		updateValidationState();

		return validation.isValid;
	}

	// Handle property name change with real-time validation
	function handlePropertyNameChange(property: FlowProperty, newName: string) {
		property.name = newName;

		// Trigger real-time validation
		const validation = validateProperty(property, flowProperties);
		if (!validation.name.isValid) {
			validationErrors = {
				...validationErrors,
				[property.id]: {
					...validationErrors[property.id],
					name: validation.name.error
				}
			};
		} else {
			// Clear name error if valid
			if (validationErrors[property.id]) {
				delete validationErrors[property.id].name;
				if (!validationErrors[property.id].defaultValue && !validationErrors[property.id].general) {
					delete validationErrors[property.id];
				}
			}
		}
		updateValidationState();
	}

	// Handle default value change with real-time validation
	function handleDefaultValueChange(property: FlowProperty, newValue: string) {
		property.defaultValue = newValue;

		// Trigger real-time validation
		const validation = validateProperty(property, flowProperties);
		if (!validation.defaultValue.isValid) {
			validationErrors = {
				...validationErrors,
				[property.id]: {
					...validationErrors[property.id],
					defaultValue: validation.defaultValue.error
				}
			};
		} else {
			// Clear default value error if valid
			if (validationErrors[property.id]) {
				delete validationErrors[property.id].defaultValue;
				if (!validationErrors[property.id].name && !validationErrors[property.id].general) {
					delete validationErrors[property.id];
				}
			}
		}
		updateValidationState();
	}

	function handleTypeChange(property: FlowProperty, newType: PropertyType) {
		// Update the property type and reset default value to appropriate type default
		const updatedProperty = {
			...property,
			type: newType,
			defaultValue: getDefaultValueForType(newType)
		};

		flowProperties = flowProperties.map((p) => (p.id === property.id ? updatedProperty : p));
	}

	function confirmDelete(property: FlowProperty) {
		propertyToDelete = property;
		showDeleteConfirm = true;
	}

	function executeDelete() {
		if (!propertyToDelete) return;

		flowProperties = flowProperties.filter((p) => p.id !== propertyToDelete!.id);
		dispatch('propertyDelete', { propertyId: propertyToDelete!.id });
		dispatch('propertiesChange', { properties: flowProperties });

		showDeleteConfirm = false;
		propertyToDelete = null;
	}

	function cancelDelete() {
		showDeleteConfirm = false;
		propertyToDelete = null;
	}

	function showPropertyUsage(property: FlowProperty) {
		propertyUsageDetails = getPropertyUsageDetails(property.id, nodes, flowProperties);
		showUsageDialog = true;
	}

	function closeUsageDialog() {
		showUsageDialog = false;
		propertyUsageDetails = null;
	}

	function startRename(property: FlowProperty) {
		propertyToRename = property;
		newPropertyName = property.name;
		showRenameDialog = true;
	}

	function executeRename() {
		if (!propertyToRename || !newPropertyName.trim()) return;

		// Store reference to avoid null checks throughout function
		const currentProperty = propertyToRename;
		const oldName = currentProperty.name;
		const trimmedNewName = newPropertyName.trim();

		// Validate the new name
		const validation = validateProperty(
			{ ...currentProperty, name: trimmedNewName },
			flowProperties
		);

		if (!validation.name.isValid) {
			// Show validation error
			validationErrors = {
				...validationErrors,
				[currentProperty.id]: {
					...validationErrors[currentProperty.id],
					name: validation.name.error
				}
			};
			updateValidationState();
			return;
		}

		// Update property name
		flowProperties = flowProperties.map((p) =>
			p.id === currentProperty.id ? { ...p, name: trimmedNewName } : p
		);

		// Update all references in nodes
		const updatedNodes = updatePropertyReferences(nodes, oldName, trimmedNewName);

		dispatch('propertiesChange', { properties: flowProperties });
		dispatch('nodesChange', { nodes: updatedNodes });
		dispatch('propertyRename', {
			oldName,
			newName: trimmedNewName,
			propertyId: currentProperty.id
		});

		showRenameDialog = false;
		propertyToRename = null;
		newPropertyName = '';
	}

	function cancelRename() {
		showRenameDialog = false;
		propertyToRename = null;
		newPropertyName = '';
	}

	function handleKeydown(event: KeyboardEvent, property: FlowProperty) {
		if (event.key === 'Enter') {
			event.preventDefault();
			saveEdit(property);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelEdit();
		}
	}

	function closeHelpDialog() {
		showHelpDialog = false;
	}

	// Handle keyboard navigation for table rows
	function handleRowKeydown(event: KeyboardEvent, property: FlowProperty, index: number) {
		const currentRow = event.currentTarget as HTMLTableRowElement;
		const table = currentRow.closest('table');
		if (!table) return;

		const rows = Array.from(table.querySelectorAll('tbody tr'));

		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				const nextRow = rows[index + 1] as HTMLTableRowElement;
				if (nextRow) {
					nextRow.focus();
				}
				break;
			case 'ArrowUp':
				event.preventDefault();
				const prevRow = rows[index - 1] as HTMLTableRowElement;
				if (prevRow) {
					prevRow.focus();
				}
				break;
			case 'Enter':
			case ' ':
				event.preventDefault();
				if (editingPropertyId !== property.id) {
					startEdit(property.id);
				}
				break;
		}
	}

	function handleSessionVariablesChange(event: CustomEvent<{ variables: SessionVariable[] }>) {
		sessionVariables = event.detail.variables;
		dispatch('sessionVariablesChange', { variables: sessionVariables });
	}
</script>

<div class="flex h-full flex-col bg-white">
	<!-- Header -->
	<div
		class="flex flex-col justify-between gap-3 border-b border-gray-300 bg-gray-50 p-3 sm:flex-row sm:items-center sm:gap-0 sm:p-4"
	>
		<div class="flex items-center gap-2">
			<h2 class="text-lg font-semibold text-gray-800">Data Dictionary</h2>
			<button
				class="rounded-full bg-gray-200 p-1 text-gray-600 hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
				title="Data Dictionary Help"
				aria-label="Show help information about the Data Dictionary"
				on:click={() => (showHelpDialog = true)}
			>
				<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
					<path
						fill-rule="evenodd"
						d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z"
						clip-rule="evenodd"
					/>
				</svg>
			</button>
		</div>
		<button
			class="rounded bg-blue-500 px-4 py-2 text-sm text-white transition-colors hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
			on:click={addProperty}
			aria-label="Add new property to the data dictionary"
			title="Create a new flow-level property"
		>
			<span class="flex items-center gap-2">
				<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
					<path
						fill-rule="evenodd"
						d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
						clip-rule="evenodd"
					/>
				</svg>
				Add Property
			</span>
		</button>
	</div>

	<!-- Validation Summary -->
	{#if hasValidationErrors}
		<div class="border-b border-red-200 bg-red-50 p-3">
			<div class="flex items-start">
				<div class="flex-shrink-0">
					<svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
						<path
							fill-rule="evenodd"
							d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
							clip-rule="evenodd"
						/>
					</svg>
				</div>
				<div class="ml-3">
					<h3 class="text-sm font-medium text-red-800">Validation Errors</h3>
					<div class="mt-2 text-sm text-red-700">
						<p>Please fix the following errors before saving:</p>
						{#if globalValidationErrors.length > 0}
							<ul class="mt-1 list-inside list-disc">
								{#each globalValidationErrors as error}
									<li>{error}</li>
								{/each}
							</ul>
						{/if}
					</div>
				</div>
			</div>
		</div>
	{/if}

	<!-- Content -->
	<div class="flex-1 overflow-auto p-2 sm:p-4">
		{#if flowProperties.length > 0}
			<div class="overflow-x-auto">
				<table class="w-full min-w-[800px] border-collapse border border-gray-300">
					<thead>
						<tr class="bg-gray-100">
							<th
								class="border border-gray-300 p-2 text-left text-xs font-medium text-gray-700 sm:p-3 sm:text-sm"
								>Name</th
							>
							<th
								class="border border-gray-300 p-2 text-left text-xs font-medium text-gray-700 sm:p-3 sm:text-sm"
								>Type</th
							>
							<th
								class="border border-gray-300 p-2 text-left text-xs font-medium text-gray-700 sm:p-3 sm:text-sm"
								>Default Value</th
							>
							<th
								class="hidden border border-gray-300 p-2 text-left text-xs font-medium text-gray-700 sm:p-3 sm:text-sm md:table-cell"
								>Description</th
							>
							<th
								class="border border-gray-300 p-2 text-left text-xs font-medium text-gray-700 sm:p-3 sm:text-sm"
								>References</th
							>
							<th
								class="border border-gray-300 p-2 text-center text-xs font-medium text-gray-700 sm:p-3 sm:text-sm"
								>Actions</th
							>
						</tr>
					</thead>
					<tbody>
						{#each flowProperties as property, index (property.id)}
							<tr
								class="hover:bg-gray-50 focus:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
								tabindex={editingPropertyId === property.id ? -1 : 0}
								aria-label="Property: {property.name || 'Unnamed Property'}"
								on:keydown={(e) => handleRowKeydown(e, property, index)}
							>
								<!-- Name Column -->
								<td class="border border-gray-300 p-2 sm:p-3">
									{#if editingPropertyId === property.id}
										<input
											type="text"
											value={property.name}
											on:input={(e) => handlePropertyNameChange(property, e.currentTarget.value)}
											placeholder="Property name"
											class="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
											class:border-red-500={validationErrors[property.id]?.name}
											on:keydown={(e) => handleKeydown(e, property)}
											aria-label="Property name"
											aria-invalid={!!validationErrors[property.id]?.name}
											aria-describedby={validationErrors[property.id]?.name
												? `${property.id}-name-error`
												: undefined}
										/>
										{#if validationErrors[property.id]?.name}
											<div
												id="{property.id}-name-error"
												class="mt-1 text-xs text-red-600"
												role="alert"
											>
												{validationErrors[property.id].name}
											</div>
										{/if}
									{:else}
										<span class="font-medium text-gray-900">
											{property.name || 'Unnamed Property'}
										</span>
									{/if}
								</td>

								<!-- Type Column -->
								<td class="border border-gray-300 p-2 sm:p-3">
									{#if editingPropertyId === property.id}
										<select
											bind:value={property.type}
											on:change={(e) => handleTypeChange(property, (e.target as HTMLSelectElement).value as PropertyType)}
											class="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
											aria-label="Property type"
										>
											<option value="String">String</option>
											<option value="Integer">Integer</option>
											<option value="Boolean">Boolean</option>
											<option value="Map">Map</option>
											<option value="Object">Object</option>
										</select>
									{:else}
										<span class="rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">
											{property.type}
										</span>
									{/if}
								</td>

								<!-- Default Value Column -->
								<td class="border border-gray-300 p-2 sm:p-3">
									{#if editingPropertyId === property.id}
										<div class="space-y-1">
											<PropertyValueInput
												{property}
												value={property.defaultValue}
												isOverridden={false}
												isReadOnly={false}
												allowEmpty={true}
												onValueChange={(newValue) => handleDefaultValueChange(property, newValue)}
												showValidationError={!!validationErrors[property.id]?.defaultValue}
												validationError={validationErrors[property.id]?.defaultValue || ''}
											/>
										</div>
									{:else}
										<span class="text-gray-600">
											{property.defaultValue || '(empty)'}
										</span>
									{/if}
								</td>

								<!-- Description Column -->
								<td class="hidden border border-gray-300 p-2 sm:p-3 md:table-cell">
									{#if editingPropertyId === property.id}
										<input
											type="text"
											bind:value={property.description}
											placeholder="Optional description"
											class="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
											on:keydown={(e) => handleKeydown(e, property)}
											aria-label="Property description"
										/>
									{:else}
										<span class="text-sm text-gray-600">
											{property.description || ''}
										</span>
									{/if}
								</td>

								<!-- References Column -->
								<td class="border border-gray-300 p-2 text-center sm:p-3">
									{#if propertyReferences[property.id] > 0}
										<button
											class="rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800 transition-colors hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
											on:click={() => showPropertyUsage(property)}
											title="Click to view usage details"
										>
											{propertyReferences[property.id]}
										</button>
									{:else}
										<span class="rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">
											0
										</span>
									{/if}
								</td>

								<!-- Actions Column -->
								<td class="border border-gray-300 p-2 sm:p-3">
									<div class="flex flex-wrap items-center justify-center gap-1 sm:gap-2">
										{#if editingPropertyId === property.id}
											<button
												class="rounded px-2 py-1 text-xs text-white transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1"
												class:bg-green-500={!validationErrors[property.id]}
												class:hover:bg-green-600={!validationErrors[property.id]}
												class:focus:ring-green-500={!validationErrors[property.id]}
												class:bg-gray-400={validationErrors[property.id]}
												class:cursor-not-allowed={validationErrors[property.id]}
												disabled={!!validationErrors[property.id]}
												on:click={() => saveEdit(property)}
												aria-label="Save changes"
												title={validationErrors[property.id]
													? 'Fix validation errors before saving'
													: 'Save changes'}
											>
												Save
											</button>
											<button
												class="rounded bg-gray-500 px-2 py-1 text-xs text-white transition-colors hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-1"
												on:click={cancelEdit}
												aria-label="Cancel editing"
											>
												Cancel
											</button>
										{:else}
											<button
												class="rounded bg-blue-500 px-2 py-1 text-xs text-white transition-colors hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
												on:click={() => startEdit(property.id)}
												aria-label="Edit property"
											>
												Edit
											</button>
											<button
												class="rounded bg-green-500 px-2 py-1 text-xs text-white transition-colors hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1"
												on:click={() => startRename(property)}
												aria-label="Rename property"
											>
												Rename
											</button>
											<button
												class="rounded bg-red-500 px-2 py-1 text-xs text-white transition-colors hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
												on:click={() => confirmDelete(property)}
												aria-label="Delete property"
											>
												Delete
											</button>
										{/if}
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<div class="flex flex-col items-center justify-center py-12 text-center">
				<div class="mb-4 text-4xl text-gray-400">📊</div>
				<h3 class="mb-2 text-lg font-medium text-gray-900">No Properties Yet</h3>
				<p class="mb-4 text-gray-600">
					Create your first property to start building your flow's data dictionary.
				</p>
				<button
					class="rounded bg-blue-500 px-4 py-2 text-white transition-colors hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
					on:click={addProperty}
				>
					Add Your First Property
				</button>
			</div>
		{/if}

		<!-- Session Variables Section -->
		<SessionDataSection 
			{sessionVariables} 
			on:sessionVariablesChange={handleSessionVariablesChange}
		/>
	</div>
</div>

<!-- Delete Confirmation Dialog -->
{#if showDeleteConfirm && propertyToDelete}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
		<div class="mx-4 max-w-md rounded-lg bg-white p-6 shadow-xl">
			<div class="mb-4 flex items-center">
				<div class="mr-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
					<span class="text-xl text-red-600">⚠️</span>
				</div>
				<h3 class="text-lg font-semibold text-gray-900">Delete Property</h3>
			</div>

			<div class="mb-6">
				<p class="mb-2 text-gray-600">
					Are you sure you want to delete the property "<strong>{propertyToDelete.name}</strong>"?
				</p>

				{#if propertyReferences[propertyToDelete.id] > 0}
					<div class="rounded-md border border-yellow-200 bg-yellow-50 p-3">
						<div class="flex">
							<div class="flex-shrink-0">
								<span class="text-yellow-400">⚠️</span>
							</div>
							<div class="ml-3">
								<h4 class="text-sm font-medium text-yellow-800">Warning</h4>
								<p class="mt-1 text-sm text-yellow-700">
									This property is currently used in {propertyReferences[propertyToDelete.id]} state
									override(s). Deleting it will remove all associated overrides.
								</p>
							</div>
						</div>
					</div>
				{/if}

				<p class="mt-3 text-sm text-gray-500">This action cannot be undone.</p>
			</div>

			<div class="flex justify-end gap-3">
				<button
					class="rounded bg-gray-100 px-4 py-2 text-gray-600 transition-colors hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
					on:click={cancelDelete}
				>
					Cancel
				</button>
				<button
					class="rounded bg-red-500 px-4 py-2 text-white transition-colors hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
					on:click={executeDelete}
				>
					Delete Property
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Help Dialog -->
{#if showHelpDialog}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
		role="dialog"
		aria-labelledby="help-dialog-title"
		aria-modal="true"
	>
		<div class="mx-4 max-w-2xl rounded-lg bg-white p-6 shadow-xl">
			<div class="mb-4 flex items-center justify-between">
				<h3 id="help-dialog-title" class="text-lg font-semibold text-gray-900">
					Data Dictionary Help
				</h3>
				<button
					class="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
					on:click={closeHelpDialog}
					aria-label="Close help dialog"
				>
					<svg class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
						<path
							fill-rule="evenodd"
							d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
							clip-rule="evenodd"
						/>
					</svg>
				</button>
			</div>

			<div class="space-y-4 text-sm text-gray-600">
				<div>
					<h4 class="mb-2 font-medium text-gray-900">What is the Data Dictionary?</h4>
					<p>
						The Data Dictionary is where you define flow-level properties that can be used
						throughout your entire flow. These properties have default values and can be overridden
						at individual states.
					</p>
				</div>

				<div>
					<h4 class="mb-2 font-medium text-gray-900">Property Types</h4>
					<ul class="ml-2 list-inside list-disc space-y-1">
						<li><strong>String:</strong> Text values (e.g., "Hello World")</li>
						<li><strong>Integer:</strong> Whole numbers (e.g., 42, -10)</li>
						<li><strong>Boolean:</strong> True or false values</li>
					</ul>
				</div>

				<div>
					<h4 class="mb-2 font-medium text-gray-900">Managing Properties</h4>
					<ul class="ml-2 list-inside list-disc space-y-1">
						<li><strong>Add:</strong> Click "Add Property" to create a new property</li>
						<li><strong>Edit:</strong> Click "Edit" to modify property details</li>
						<li>
							<strong>Rename:</strong> Click "Rename" to change the property name (updates all references)
						</li>
						<li><strong>Delete:</strong> Click "Delete" to remove a property (warns if in use)</li>
					</ul>
				</div>

				<div>
					<h4 class="mb-2 font-medium text-gray-900">References</h4>
					<p>
						The "References" column shows how many states are currently overriding each property.
						Click the number to see usage details.
					</p>
				</div>

				<div>
					<h4 class="mb-2 font-medium text-gray-900">Keyboard Navigation</h4>
					<ul class="ml-2 list-inside list-disc space-y-1">
						<li><strong>Arrow Keys:</strong> Navigate between property rows</li>
						<li><strong>Enter/Space:</strong> Start editing a property</li>
						<li><strong>Enter:</strong> Save changes when editing</li>
						<li><strong>Escape:</strong> Cancel editing</li>
					</ul>
				</div>
			</div>

			<div class="mt-6 flex justify-end">
				<button
					class="rounded bg-blue-500 px-4 py-2 text-white transition-colors hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
					on:click={closeHelpDialog}
				>
					Got it
				</button>
			</div>
		</div>
	</div>
{/if}
