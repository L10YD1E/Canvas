<script lang="ts">
	import type { FlowProperty, SessionVariable } from '$lib/types';
	import { validatePropertyValue, validateSessionVariableValue } from '$lib/validation';
	import MapEditor from './MapEditor.svelte';
	import ObjectEditor from './ObjectEditor.svelte';

	export let property: FlowProperty | SessionVariable;
	export let value: string = '';
	export let isOverridden: boolean = false;
	export let isReadOnly: boolean = false;
	export let onValueChange: (value: string) => void = () => {};
	export let showValidationError: boolean = false;
	export let validationError: string = '';
	export let allowEmpty: boolean = true;
	export let onValidationChange: (isValid: boolean, error: string) => void = () => {};

	// Modal state for complex types
	let showMapEditor = false;
	let showObjectEditor = false;

	let inputElement: HTMLInputElement | HTMLSelectElement;
	let isValid = true;
	let internalError = '';

	// Determine if this is a session variable or flow property
	$: isSessionVariable = 'scope' in property;

	// Handle value changes with validation
	function handleValueChange(newValue: string) {
		const validation = isSessionVariable 
			? validateSessionVariableValue(newValue, property.type as any, allowEmpty)
			: validatePropertyValue(newValue, property.type as any, allowEmpty);
		isValid = validation.isValid;
		internalError = validation.error;
		
		// Notify parent of validation state change
		onValidationChange(isValid, internalError);
		
		if (onValueChange) {
			onValueChange(newValue);
		}
	}

	// Reactive validation when value or property changes
	$: {
		const validation = isSessionVariable 
			? validateSessionVariableValue(value, property.type as any, allowEmpty)
			: validatePropertyValue(value, property.type as any, allowEmpty);
		isValid = validation.isValid;
		internalError = validation.error;
		
		// Use external validation error if provided, otherwise use internal
		if (showValidationError && validationError) {
			internalError = validationError;
			isValid = false;
		}
		
		// Notify parent of validation state change
		onValidationChange(isValid, internalError);
	}

	// Handle Map editor save
	function handleMapSave(event: CustomEvent<{ value: string }>) {
		handleValueChange(event.detail.value);
		showMapEditor = false;
	}

	// Handle Object editor save
	function handleObjectSave(event: CustomEvent<{ value: string }>) {
		handleValueChange(event.detail.value);
		showObjectEditor = false;
	}

	// Get display value for complex types
	function getDisplayValue(value: string, type: string): string {
		if (!value.trim()) return '';
		
		try {
			if (type === 'Map') {
				const parsed = JSON.parse(value);
				const entryCount = Object.keys(parsed).length;
				return entryCount === 1 ? '1 entry' : `${entryCount} entries`;
			} else if (type === 'Object') {
				JSON.parse(value); // Validate it's valid JSON
				return 'JSON object';
			}
		} catch {
			return 'Invalid data';
		}
		
		return value;
	}

	// Get input classes based on state
	$: inputClasses = `
		w-full px-3 py-2 text-sm border rounded-md transition-colors
		focus:outline-none focus:ring-2 focus:ring-blue-500
		${isReadOnly ? 'bg-gray-50 text-gray-600 cursor-not-allowed' : 'bg-white'}
		${isOverridden && !isReadOnly ? 'border-blue-400 bg-blue-50' : 'border-gray-300'}
		${(!isValid || showValidationError) && internalError ? 'border-red-400 bg-red-50' : ''}
	`.trim().replace(/\s+/g, ' ');

	// Get the error message to display
	$: displayError = showValidationError && validationError ? validationError : internalError;
	$: shouldShowError = (!isValid || showValidationError) && displayError;
</script>

<div class="relative">
	{#if property.type === 'Boolean'}
		<!-- Boolean dropdown -->
		<select
			bind:this={inputElement}
			bind:value={value}
			on:change={(e) => handleValueChange(e.currentTarget.value)}
			disabled={isReadOnly}
			class={inputClasses}
			aria-label={`${property.name} (Boolean)`}
			aria-describedby={validationError ? `${property.id}-error` : undefined}
			aria-invalid={!isValid || showValidationError}
		>
			<option value="">Select value...</option>
			<option value="true">True</option>
			<option value="false">False</option>
		</select>
	{:else if property.type === 'Integer'}
		<!-- Integer number input -->
		<input
			bind:this={inputElement}
			type="number"
			step="1"
			bind:value={value}
			on:input={(e) => handleValueChange(e.currentTarget.value)}
			readonly={isReadOnly}
			placeholder={isReadOnly ? '' : 'Enter integer...'}
			class={inputClasses}
			aria-label={`${property.name} (Integer)`}
			aria-describedby={validationError ? `${property.id}-error` : undefined}
			aria-invalid={!isValid || showValidationError}
		/>
	{:else if property.type === 'Float'}
		<!-- Float number input -->
		<input
			bind:this={inputElement}
			type="number"
			step="any"
			bind:value={value}
			on:input={(e) => handleValueChange(e.currentTarget.value)}
			readonly={isReadOnly}
			placeholder={isReadOnly ? '' : 'Enter decimal number...'}
			class={inputClasses}
			aria-label={`${property.name} (Float)`}
			aria-describedby={validationError ? `${property.id}-error` : undefined}
			aria-invalid={!isValid || showValidationError}
		/>
	{:else if property.type === 'Map'}
		<!-- Map type with configure button -->
		<div class="flex gap-2">
			<input
				type="text"
				value={getDisplayValue(value, 'Map')}
				readonly
				placeholder="No entries"
				class={`${inputClasses} flex-1 cursor-default`}
				aria-label={`${property.name} (Map) - ${getDisplayValue(value, 'Map')}`}
				aria-describedby={validationError ? `${property.id}-error` : undefined}
				aria-invalid={!isValid || showValidationError}
			/>
			<button
				type="button"
				on:click={() => showMapEditor = true}
				disabled={isReadOnly}
				class="px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
				aria-label="Configure Map"
			>
				Configure Map
			</button>
		</div>
	{:else if property.type === 'Object'}
		<!-- Object type with configure button -->
		<div class="flex gap-2">
			<input
				type="text"
				value={getDisplayValue(value, 'Object')}
				readonly
				placeholder="Empty object"
				class={`${inputClasses} flex-1 cursor-default`}
				aria-label={`${property.name} (Object) - ${getDisplayValue(value, 'Object')}`}
				aria-describedby={validationError ? `${property.id}-error` : undefined}
				aria-invalid={!isValid || showValidationError}
			/>
			<button
				type="button"
				on:click={() => showObjectEditor = true}
				disabled={isReadOnly}
				class="px-3 py-2 text-sm font-medium text-green-600 bg-green-50 border border-green-200 rounded-md hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
				aria-label="Configure Object"
			>
				Configure Object
			</button>
		</div>
	{:else}
		<!-- String text input -->
		<input
			bind:this={inputElement}
			type="text"
			bind:value={value}
			on:input={(e) => handleValueChange(e.currentTarget.value)}
			readonly={isReadOnly}
			placeholder={isReadOnly ? '' : 'Enter text...'}
			class={inputClasses}
			aria-label={`${property.name} (String)`}
			aria-describedby={validationError ? `${property.id}-error` : undefined}
			aria-invalid={!isValid || showValidationError}
		/>
	{/if}

	<!-- Override indicator -->
	{#if isOverridden && !isReadOnly}
		<div 
			class="absolute right-2 top-1/2 -translate-y-1/2 text-blue-600"
			title="This value is overridden from the default"
			aria-label="Overridden value indicator"
		>
			<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
				<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
			</svg>
		</div>
	{/if}

	<!-- Default value indicator -->
	{#if isReadOnly}
		<div 
			class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
			title="This is the default value"
			aria-label="Default value indicator"
		>
			<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
				<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clip-rule="evenodd" />
			</svg>
		</div>
	{/if}
</div>

<!-- Validation error message -->
{#if shouldShowError}
	<div 
		id="{property.id}-error"
		class="mt-1 text-sm text-red-600"
		role="alert"
		aria-live="polite"
	>
		{displayError}
	</div>
{/if}

<!-- Property description tooltip -->
{#if property.description}
	<div class="mt-1 text-xs text-gray-500" role="note" aria-label="Property description">
		{property.description}
	</div>
{/if}

<!-- Map Editor Modal -->
{#if showMapEditor}
	<MapEditor
		isOpen={showMapEditor}
		initialValue={value}
		on:save={handleMapSave}
		on:cancel={() => showMapEditor = false}
	/>
{/if}

<!-- Object Editor Modal -->
{#if showObjectEditor}
	<ObjectEditor
		isOpen={showObjectEditor}
		initialValue={value}
		on:save={handleObjectSave}
		on:cancel={() => showObjectEditor = false}
	/>
{/if}