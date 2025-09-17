<script lang="ts">
	import PropertyValueInput from './PropertyValueInput.svelte';
	import type { FlowProperty, PropertyOverride } from '$lib/types';
	import { validatePropertyOverrides } from '$lib/validation';

	export let flowProperties: FlowProperty[] = [];
	export let nodeOverrides: PropertyOverride[] = [];
	export let onOverridesChange: (overrides: PropertyOverride[]) => void = () => {};

	// Validation state
	let validationErrors: { [propertyId: string]: string } = {};
	let hasValidationErrors = false;
	let showHelpDialog = false;

	// Get the effective value for a property (override value or default)
	function getEffectiveValue(property: FlowProperty): string {
		const override = nodeOverrides.find(o => o.propertyId === property.id);
		return override?.isOverridden ? override.value : property.defaultValue;
	}

	// Check if a property is currently overridden
	function isPropertyOverridden(property: FlowProperty): boolean {
		const override = nodeOverrides.find(o => o.propertyId === property.id);
		return override?.isOverridden || false;
	}

	// Toggle override for a property
	function toggleOverride(property: FlowProperty) {
		const existingOverrideIndex = nodeOverrides.findIndex(o => o.propertyId === property.id);
		let updatedOverrides = [...nodeOverrides];

		if (existingOverrideIndex >= 0) {
			// Override exists, toggle its state
			const existingOverride = updatedOverrides[existingOverrideIndex];
			if (existingOverride.isOverridden) {
				// Currently overridden, disable override (but keep the override record)
				updatedOverrides[existingOverrideIndex] = {
					...existingOverride,
					isOverridden: false,
					value: property.defaultValue
				};
			} else {
				// Currently using default, enable override
				updatedOverrides[existingOverrideIndex] = {
					...existingOverride,
					isOverridden: true,
					value: existingOverride.value || property.defaultValue
				};
			}
		} else {
			// No override exists, create new one
			const newOverride: PropertyOverride = {
				id: `override-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
				propertyId: property.id,
				value: property.defaultValue,
				isOverridden: true
			};
			updatedOverrides.push(newOverride);
		}

		onOverridesChange(updatedOverrides);
	}

	// Reset property to default value
	function resetToDefault(property: FlowProperty) {
		const updatedOverrides = nodeOverrides.map(override => {
			if (override.propertyId === property.id) {
				return {
					...override,
					isOverridden: false,
					value: property.defaultValue
				};
			}
			return override;
		});

		onOverridesChange(updatedOverrides);
	}

	// Handle value change for an overridden property
	function handleValueChange(property: FlowProperty, newValue: string) {
		const existingOverrideIndex = nodeOverrides.findIndex(o => o.propertyId === property.id);
		let updatedOverrides = [...nodeOverrides];

		if (existingOverrideIndex >= 0) {
			// Update existing override
			updatedOverrides[existingOverrideIndex] = {
				...updatedOverrides[existingOverrideIndex],
				value: newValue
			};
		} else {
			// Create new override (this shouldn't happen in normal flow, but handle it)
			const newOverride: PropertyOverride = {
				id: `override-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
				propertyId: property.id,
				value: newValue,
				isOverridden: true
			};
			updatedOverrides.push(newOverride);
		}

		onOverridesChange(updatedOverrides);
		validateOverrides(updatedOverrides);
	}

	// Validate all overrides
	function validateOverrides(overrides: PropertyOverride[]) {
		const overridesToValidate = overrides
			.filter(o => o.isOverridden)
			.map(o => ({ propertyId: o.propertyId, value: o.value }));

		const validation = validatePropertyOverrides(overridesToValidate, flowProperties);
		validationErrors = validation.errors;
		hasValidationErrors = !validation.isValid;
	}

	// Handle validation change from PropertyValueInput
	function handleValidationChange(propertyId: string, isValid: boolean, error: string) {
		if (isValid) {
			delete validationErrors[propertyId];
		} else {
			validationErrors[propertyId] = error;
		}
		validationErrors = { ...validationErrors };
		hasValidationErrors = Object.keys(validationErrors).length > 0;
	}

	// Reactive validation when overrides change
	$: validateOverrides(nodeOverrides);

	function closeHelpDialog() {
		showHelpDialog = false;
	}

	// Handle keyboard navigation for property cards
	function handlePropertyKeydown(event: KeyboardEvent, property: FlowProperty, index: number) {
		const currentCard = event.currentTarget as HTMLElement;
		const container = currentCard.closest('.space-y-3');
		if (!container) return;

		const cards = Array.from(container.querySelectorAll('[data-property-card]'));
		
		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				const nextCard = cards[index + 1] as HTMLElement;
				if (nextCard) {
					nextCard.focus();
				}
				break;
			case 'ArrowUp':
				event.preventDefault();
				const prevCard = cards[index - 1] as HTMLElement;
				if (prevCard) {
					prevCard.focus();
				}
				break;
			case 'Enter':
			case ' ':
				event.preventDefault();
				toggleOverride(property);
				break;
		}
	}
</script>

<div class="space-y-4">
	<div class="flex items-center justify-between">
		<div class="flex items-center gap-2">
			<h4 class="text-sm font-medium text-gray-700">Property Overrides</h4>
			<button
				class="rounded-full bg-gray-200 p-1 text-gray-600 hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
				title="Property Overrides Help"
				aria-label="Show help information about property overrides"
				on:click={() => showHelpDialog = true}
			>
				<svg class="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
					<path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd" />
				</svg>
			</button>
		</div>
		<div class="text-xs text-gray-500">
			{flowProperties.length} properties available
		</div>
	</div>

	<!-- Validation Summary -->
	{#if hasValidationErrors}
		<div class="rounded-md border border-red-200 bg-red-50 p-3">
			<div class="flex items-start">
				<div class="flex-shrink-0">
					<svg class="h-4 w-4 text-red-400" viewBox="0 0 20 20" fill="currentColor">
						<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
					</svg>
				</div>
				<div class="ml-2">
					<h5 class="text-sm font-medium text-red-800">Invalid Property Values</h5>
					<p class="mt-1 text-xs text-red-700">
						Some property overrides have invalid values. Please fix them before saving.
					</p>
				</div>
			</div>
		</div>
	{/if}

	{#if flowProperties.length === 0}
		<div class="rounded-md bg-gray-50 p-4 text-center">
			<p class="text-sm text-gray-600">
				No flow-level properties defined yet. 
				<br />
				Go to the Data Dictionary tab to create properties.
			</p>
		</div>
	{:else}
		<div class="space-y-3">
			{#each flowProperties as property, index (property.id)}
				{@const isOverridden = isPropertyOverridden(property)}
				{@const effectiveValue = getEffectiveValue(property)}
				
				<div 
					class="rounded-md border border-gray-200 bg-white p-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
					role="region"
					aria-label="Property: {property.name} - {isOverridden ? 'Overridden' : 'Using default value'}"
					data-property-card
				>
					<div class="mb-3 flex items-start justify-between">
						<div class="flex-1">
							<div class="flex items-center gap-2">
								<h5 class="font-medium text-gray-900">{property.name}</h5>
								<span class="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600">
									{property.type}
								</span>
								{#if isOverridden}
									<span class="rounded-full bg-blue-100 px-2 py-1 text-xs text-blue-700">
										Overridden
									</span>
								{:else}
									<span class="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600">
										Default
									</span>
								{/if}
							</div>
							{#if property.description}
								<p class="mt-1 text-sm text-gray-600">{property.description}</p>
							{/if}
						</div>
						
						<div class="flex gap-2">
							{#if isOverridden}
								<button
									class="rounded bg-gray-100 px-3 py-1 text-xs text-gray-700 transition-colors hover:bg-gray-200"
									on:click={() => resetToDefault(property)}
									title="Reset to default value"
								>
									Reset to Default
								</button>
							{/if}
							
							<button
								class="rounded px-3 py-1 text-xs transition-colors
									{isOverridden 
										? 'bg-blue-100 text-blue-700 hover:bg-blue-200' 
										: 'bg-green-100 text-green-700 hover:bg-green-200'}"
								on:click={() => toggleOverride(property)}
								title={isOverridden ? 'Disable override' : 'Enable override'}
							>
								{isOverridden ? 'Disable Override' : 'Override'}
							</button>
						</div>
					</div>

					<div class="space-y-2">
						{#if !isOverridden}
							<!-- Show default value (read-only) -->
							<div>
								<div class="block text-xs font-medium text-gray-500 mb-1">
									Default Value
								</div>
								<PropertyValueInput
									{property}
									value={property.defaultValue}
									isOverridden={false}
									isReadOnly={true}
									onValueChange={() => {}}
								/>
							</div>
						{:else}
							<!-- Show both default and override value -->
							<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
								<div>
									<div class="block text-xs font-medium text-gray-500 mb-1">
										Default Value
									</div>
									<div id="default-{property.id}">
										<PropertyValueInput
											{property}
											value={property.defaultValue}
											isOverridden={false}
											isReadOnly={true}
											onValueChange={() => {}}
										/>
									</div>
								</div>
								<div>
									<div class="block text-xs font-medium text-gray-700 mb-1">
										Override Value
									</div>
									<div id="override-{property.id}">
										<PropertyValueInput
											{property}
											value={effectiveValue}
											isOverridden={true}
											isReadOnly={false}
											allowEmpty={false}
											onValueChange={(newValue: string) => handleValueChange(property, newValue)}
											onValidationChange={(isValid, error) => handleValidationChange(property.id, isValid, error)}
											showValidationError={!!validationErrors[property.id]}
											validationError={validationErrors[property.id] || ''}
										/>
									</div>
								</div>
							</div>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<!-- Help Dialog -->
{#if showHelpDialog}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" role="dialog" aria-labelledby="overrides-help-dialog-title" aria-modal="true">
		<div class="mx-4 max-w-2xl rounded-lg bg-white p-6 shadow-xl">
			<div class="mb-4 flex items-center justify-between">
				<h3 id="overrides-help-dialog-title" class="text-lg font-semibold text-gray-900">Property Overrides Help</h3>
				<button
					class="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
					on:click={closeHelpDialog}
					aria-label="Close help dialog"
				>
					<svg class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
						<path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
					</svg>
				</button>
			</div>

			<div class="space-y-4 text-sm text-gray-600">
				<div>
					<h4 class="font-medium text-gray-900 mb-2">What are Property Overrides?</h4>
					<p>Property overrides allow you to customize the value of flow-level properties for this specific state. By default, states use the flow-level default values, but you can override them when needed.</p>
				</div>

				<div>
					<h4 class="font-medium text-gray-900 mb-2">How to Override Properties</h4>
					<ul class="list-disc list-inside space-y-1 ml-2">
						<li><strong>Override:</strong> Click "Override" to customize the property value for this state</li>
						<li><strong>Reset to Default:</strong> Click "Reset to Default" to remove the override and use the flow-level default</li>
						<li><strong>Disable Override:</strong> Click "Disable Override" to temporarily disable the override without losing the custom value</li>
					</ul>
				</div>

				<div>
					<h4 class="font-medium text-gray-900 mb-2">Visual Indicators</h4>
					<ul class="list-disc list-inside space-y-1 ml-2">
						<li><strong>Blue "Overridden" badge:</strong> Property has a custom value for this state</li>
						<li><strong>Gray "Default" badge:</strong> Property is using the flow-level default value</li>
						<li><strong>Blue input border:</strong> Input field contains an overridden value</li>
						<li><strong>Red border:</strong> Input contains an invalid value that needs to be fixed</li>
					</ul>
				</div>

				<div>
					<h4 class="font-medium text-gray-900 mb-2">Keyboard Navigation</h4>
					<ul class="list-disc list-inside space-y-1 ml-2">
						<li><strong>Arrow Keys:</strong> Navigate between property cards</li>
						<li><strong>Enter/Space:</strong> Toggle override for the focused property</li>
						<li><strong>Tab:</strong> Navigate to buttons and input fields within cards</li>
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