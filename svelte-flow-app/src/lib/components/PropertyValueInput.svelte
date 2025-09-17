<script lang="ts">
	import type { FlowProperty } from '$lib/types';
	import { validatePropertyValue } from '$lib/validation';

	export let property: FlowProperty;
	export let value: string = '';
	export let isOverridden: boolean = false;
	export let isReadOnly: boolean = false;
	export let onValueChange: (value: string) => void = () => {};
	export let showValidationError: boolean = false;
	export let validationError: string = '';
	export let allowEmpty: boolean = true;
	export let onValidationChange: (isValid: boolean, error: string) => void = () => {};

	let inputElement: HTMLInputElement | HTMLSelectElement;
	let isValid = true;
	let internalError = '';

	// Handle value changes with validation
	function handleValueChange(newValue: string) {
		const validation = validatePropertyValue(newValue, property.type, allowEmpty);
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
		const validation = validatePropertyValue(value, property.type, allowEmpty);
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