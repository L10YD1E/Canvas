<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	export let isOpen: boolean = false;
	export let initialValue: string = '{}'; // JSON string representation of the object
	export let title: string = 'Configure Object';

	const dispatch = createEventDispatcher<{
		save: { value: string };
		cancel: void;
	}>();

	let jsonValue: string = '';
	let validationErrors: string[] = [];
	let hasValidationErrors = false;
	let isValidJson = false;

	// Initialize JSON value from the initial value
	function initializeJsonValue() {
		try {
			// Parse and re-stringify to format the JSON nicely
			const parsed = JSON.parse(initialValue);
			jsonValue = JSON.stringify(parsed, null, 2);
			validateJson();
		} catch {
			// If initial value is invalid JSON, start with empty object
			jsonValue = '{}';
			validateJson();
		}
	}

	// Validate JSON in real-time
	function validateJson() {
		validationErrors = [];
		hasValidationErrors = false;
		isValidJson = false;

		if (!jsonValue.trim()) {
			validationErrors = ['JSON cannot be empty'];
			hasValidationErrors = true;
			return;
		}

		try {
			JSON.parse(jsonValue);
			isValidJson = true;
		} catch (error) {
			isValidJson = false;
			hasValidationErrors = true;
			
			if (error instanceof SyntaxError) {
				// Extract line number from error message if possible
				const match = error.message.match(/at position (\d+)/);
				if (match) {
					const position = parseInt(match[1]);
					const lines = jsonValue.substring(0, position).split('\n');
					const lineNumber = lines.length;
					const columnNumber = lines[lines.length - 1].length + 1;
					validationErrors = [`Invalid JSON syntax at line ${lineNumber}, column ${columnNumber}: ${error.message}`];
				} else {
					validationErrors = [`Invalid JSON syntax: ${error.message}`];
				}
			} else {
				validationErrors = ['Invalid JSON format'];
			}
		}
	}

	// Handle JSON input change
	function handleJsonChange(event: Event) {
		const target = event.target as HTMLTextAreaElement;
		jsonValue = target.value;
		validateJson();
	}

	// Save the object
	function handleSave() {
		validateJson();
		
		if (hasValidationErrors || !isValidJson) {
			return;
		}
		
		// Minify the JSON for storage
		try {
			const parsed = JSON.parse(jsonValue);
			const minifiedJson = JSON.stringify(parsed);
			dispatch('save', { value: minifiedJson });
		} catch {
			// This shouldn't happen since we validated, but just in case
			validationErrors = ['Failed to process JSON'];
			hasValidationErrors = true;
		}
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

	// Format JSON (pretty print)
	function formatJson() {
		try {
			const parsed = JSON.parse(jsonValue);
			jsonValue = JSON.stringify(parsed, null, 2);
			validateJson();
		} catch {
			// If JSON is invalid, don't format
		}
	}

	// Initialize when component opens
	$: if (isOpen) {
		initializeJsonValue();
	}
</script>

<svelte:window on:keydown={handleKeydown} />

{#if isOpen}
	<div 
		class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
		role="dialog"
		aria-labelledby="object-editor-title"
		aria-modal="true"
	>
		<div class="mx-4 max-w-4xl w-full max-h-[90vh] rounded-lg bg-white shadow-xl flex flex-col">
			<!-- Header -->
			<div class="flex items-center justify-between border-b border-gray-200 p-4">
				<h3 id="object-editor-title" class="text-lg font-semibold text-gray-900">
					{title}
				</h3>
				<button
					class="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
					on:click={handleCancel}
					aria-label="Close object editor"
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
							<h4 class="text-sm font-medium text-red-800">JSON Validation Errors</h4>
							<div class="mt-1 text-sm text-red-700">
								{#each validationErrors as error}
									<p>{error}</p>
								{/each}
							</div>
						</div>
					</div>
				</div>
			{/if}

			<!-- Content -->
			<div class="flex-1 overflow-auto p-4">
				<div class="space-y-4">
					<!-- Toolbar -->
					<div class="flex items-center justify-between">
						<label for="json-editor" class="block text-sm font-medium text-gray-700">
							JSON Object
						</label>
						<button
							class="inline-flex items-center gap-2 px-3 py-1 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
							on:click={formatJson}
							disabled={!isValidJson}
							title={isValidJson ? 'Format JSON with proper indentation' : 'Fix JSON errors before formatting'}
						>
							<svg class="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
								<path
									fill-rule="evenodd"
									d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
									clip-rule="evenodd"
								/>
							</svg>
							Format
						</button>
					</div>

					<!-- JSON Editor -->
					<div class="relative">
						<textarea
							id="json-editor"
							bind:value={jsonValue}
							on:input={handleJsonChange}
							placeholder="Enter valid JSON object..."
							class="w-full h-96 px-3 py-2 text-sm font-mono border rounded-md resize-none transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
							class:border-red-400={hasValidationErrors}
							class:bg-red-50={hasValidationErrors}
							class:border-green-400={isValidJson && !hasValidationErrors}
							class:bg-green-50={isValidJson && !hasValidationErrors}
							aria-invalid={hasValidationErrors}
							aria-describedby={hasValidationErrors ? 'json-errors' : undefined}
							spellcheck="false"
						></textarea>
						
						<!-- Status Indicator -->
						<div class="absolute top-2 right-2">
							{#if isValidJson && !hasValidationErrors}
								<div class="flex items-center gap-1 px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
									<svg class="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
										<path
											fill-rule="evenodd"
											d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
											clip-rule="evenodd"
										/>
									</svg>
									Valid JSON
								</div>
							{:else if hasValidationErrors}
								<div class="flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-700 bg-red-100 rounded-full">
									<svg class="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
										<path
											fill-rule="evenodd"
											d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
											clip-rule="evenodd"
										/>
									</svg>
									Invalid JSON
								</div>
							{/if}
						</div>
					</div>

					<!-- Help Text -->
					<div class="text-sm text-gray-600">
						<p class="mb-2">Enter a valid JSON object. Examples:</p>
						<div class="bg-gray-50 p-3 rounded-md font-mono text-xs space-y-1">
							<div><span class="text-gray-500">Simple object:</span> {"{"}"name": "John", "age": 30{"}"}</div>
							<div><span class="text-gray-500">Nested object:</span> {"{"}"user": {"{"}"id": 1, "profile": {"{"}"email": "john@example.com"{"}"}{"}"}{"}"}{"}"}</div>
							<div><span class="text-gray-500">With array:</span> {"{"}"items": ["apple", "banana"], "count": 2{"}"}</div>
						</div>
					</div>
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
					class:bg-green-500={!hasValidationErrors && isValidJson}
					class:hover:bg-green-600={!hasValidationErrors && isValidJson}
					class:focus:ring-green-500={!hasValidationErrors && isValidJson}
					class:bg-gray-400={hasValidationErrors || !isValidJson}
					class:cursor-not-allowed={hasValidationErrors || !isValidJson}
					disabled={hasValidationErrors || !isValidJson}
					on:click={handleSave}
					title={hasValidationErrors || !isValidJson ? 'Fix JSON errors before saving' : 'Save object configuration'}
				>
					Save
				</button>
			</div>
		</div>
	</div>
{/if}