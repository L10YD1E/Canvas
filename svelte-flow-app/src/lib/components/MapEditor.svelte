<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	export let isOpen: boolean = false;
	export let initialValue: string = '{}'; // JSON string representation of the map
	export let title: string = 'Configure Map';

	const dispatch = createEventDispatcher<{
		save: { value: string };
		cancel: void;
	}>();

	interface MapEntry {
		id: string;
		key: string;
		value: string;
	}

	let entries: MapEntry[] = [];
	let validationErrors: { [entryId: string]: string } = {};
	let hasValidationErrors = false;

	// Initialize entries from the initial value
	function initializeEntries() {
		try {
			const parsed = JSON.parse(initialValue);
			if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
				entries = Object.entries(parsed).map(([key, value], index) => ({
					id: `entry-${Date.now()}-${index}`,
					key,
					value: String(value)
				}));
			} else {
				entries = [];
			}
		} catch {
			entries = [];
		}
		validateAllEntries();
	}

	// Generate unique ID for new entries
	function generateId(): string {
		return `entry-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
	}

	// Add a new empty entry
	function addEntry() {
		const newEntry: MapEntry = {
			id: generateId(),
			key: '',
			value: ''
		};
		entries = [...entries, newEntry];
		validateAllEntries();
	}

	// Remove an entry by ID
	function removeEntry(entryId: string) {
		entries = entries.filter(entry => entry.id !== entryId);
		delete validationErrors[entryId];
		validationErrors = { ...validationErrors };
		validateAllEntries();
	}

	// Validate all entries
	function validateAllEntries() {
		validationErrors = {};
		const keys = new Set<string>();
		
		entries.forEach(entry => {
			const errors: string[] = [];
			
			// Check for empty key
			if (!entry.key.trim()) {
				errors.push('Key cannot be empty');
			}
			
			// Check for duplicate keys
			if (entry.key.trim() && keys.has(entry.key.trim())) {
				errors.push('Key must be unique');
			}
			
			if (entry.key.trim()) {
				keys.add(entry.key.trim());
			}
			
			if (errors.length > 0) {
				validationErrors[entry.id] = errors.join(', ');
			}
		});
		
		hasValidationErrors = Object.keys(validationErrors).length > 0;
	}

	// Handle key change with validation
	function handleKeyChange(entryId: string, newKey: string) {
		entries = entries.map(entry => 
			entry.id === entryId ? { ...entry, key: newKey } : entry
		);
		validateAllEntries();
	}

	// Handle value change
	function handleValueChange(entryId: string, newValue: string) {
		entries = entries.map(entry => 
			entry.id === entryId ? { ...entry, value: newValue } : entry
		);
	}

	// Save the map
	function handleSave() {
		validateAllEntries();
		
		if (hasValidationErrors) {
			return;
		}
		
		// Convert entries to object and serialize
		const mapObject: { [key: string]: string } = {};
		entries.forEach(entry => {
			if (entry.key.trim()) {
				mapObject[entry.key.trim()] = entry.value;
			}
		});
		
		const serializedValue = JSON.stringify(mapObject);
		dispatch('save', { value: serializedValue });
	}

	// Cancel editing
	function handleCancel() {
		dispatch('cancel');
	}

	// Handle keyboard events
	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			handleCancel();
		}
	}

	// Initialize when component opens
	$: if (isOpen) {
		initializeEntries();
	}
</script>

<svelte:window on:keydown={handleKeydown} />

{#if isOpen}
	<div 
		class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
		role="dialog"
		aria-labelledby="map-editor-title"
		aria-modal="true"
	>
		<div class="mx-4 max-w-4xl w-full max-h-[90vh] rounded-lg bg-white shadow-xl flex flex-col">
			<!-- Header -->
			<div class="flex items-center justify-between border-b border-gray-200 p-4">
				<h3 id="map-editor-title" class="text-lg font-semibold text-gray-900">
					{title}
				</h3>
				<button
					class="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
					on:click={handleCancel}
					aria-label="Close map editor"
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
							<h4 class="text-sm font-medium text-red-800">Validation Errors</h4>
							<p class="mt-1 text-sm text-red-700">
								Please fix the following errors before saving.
							</p>
						</div>
					</div>
				</div>
			{/if}

			<!-- Content -->
			<div class="flex-1 overflow-auto p-4">
				{#if entries.length > 0}
					<div class="space-y-3">
						{#each entries as entry (entry.id)}
							<div class="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 border border-gray-200 rounded-lg">
								<!-- Key Input -->
								<div>
									<label for="key-{entry.id}" class="block text-sm font-medium text-gray-700 mb-1">
										Key
									</label>
									<input
										id="key-{entry.id}"
										type="text"
										value={entry.key}
										on:input={(e) => handleKeyChange(entry.id, e.currentTarget.value)}
										placeholder="Enter key name"
										class="w-full px-3 py-2 text-sm border rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
										class:border-red-400={validationErrors[entry.id]}
										class:bg-red-50={validationErrors[entry.id]}
										aria-invalid={!!validationErrors[entry.id]}
										aria-describedby={validationErrors[entry.id] ? `error-${entry.id}` : undefined}
									/>
								</div>

								<!-- Value Input -->
								<div>
									<label for="value-{entry.id}" class="block text-sm font-medium text-gray-700 mb-1">
										Value
									</label>
									<div class="flex gap-2">
										<input
											id="value-{entry.id}"
											type="text"
											value={entry.value}
											on:input={(e) => handleValueChange(entry.id, e.currentTarget.value)}
											placeholder="Enter value"
											class="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
										/>
										<button
											class="px-2 py-2 text-red-600 hover:bg-red-50 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
											on:click={() => removeEntry(entry.id)}
											aria-label="Remove entry"
											title="Remove this key-value pair"
										>
											<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
												<path
													fill-rule="evenodd"
													d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"
													clip-rule="evenodd"
												/>
												<path
													fill-rule="evenodd"
													d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414L8.586 12l-1.293 1.293a1 1 0 101.414 1.414L10 13.414l1.293 1.293a1 1 0 001.414-1.414L11.414 12l1.293-1.293z"
													clip-rule="evenodd"
												/>
											</svg>
										</button>
									</div>
								</div>

								<!-- Error Message -->
								{#if validationErrors[entry.id]}
									<div 
										id="error-{entry.id}"
										class="col-span-1 md:col-span-2 text-sm text-red-600"
										role="alert"
									>
										{validationErrors[entry.id]}
									</div>
								{/if}
							</div>
						{/each}
					</div>
				{:else}
					<div class="text-center py-8">
						<div class="text-4xl text-gray-400 mb-4">🗂️</div>
						<h4 class="text-lg font-medium text-gray-900 mb-2">No Entries Yet</h4>
						<p class="text-gray-600 mb-4">
							Add your first key-value pair to get started.
						</p>
					</div>
				{/if}

				<!-- Add Entry Button -->
				<div class="mt-4 flex justify-center">
					<button
						class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
						on:click={addEntry}
					>
						<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
							<path
								fill-rule="evenodd"
								d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
								clip-rule="evenodd"
							/>
						</svg>
						Add Entry
					</button>
				</div>
			</div>

			<!-- Footer -->
			<div class="flex justify-end gap-3 border-t border-gray-200 p-4">
				<button
					class="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
					on:click={handleCancel}
				>
					Cancel
				</button>
				<button
					class="px-4 py-2 text-sm font-medium text-white rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
					class:bg-green-500={!hasValidationErrors}
					class:hover:bg-green-600={!hasValidationErrors}
					class:focus:ring-green-500={!hasValidationErrors}
					class:bg-gray-400={hasValidationErrors}
					class:cursor-not-allowed={hasValidationErrors}
					disabled={hasValidationErrors}
					on:click={handleSave}
					title={hasValidationErrors ? 'Fix validation errors before saving' : 'Save map configuration'}
				>
					Save
				</button>
			</div>
		</div>
	</div>
{/if}