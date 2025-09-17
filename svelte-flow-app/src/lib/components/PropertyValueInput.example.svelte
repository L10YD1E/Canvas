<script lang="ts">
	import PropertyValueInput from './PropertyValueInput.svelte';
	import type { FlowProperty } from '$lib/types';

	// Example properties
	const stringProperty: FlowProperty = {
		id: 'prop1',
		name: 'User Name',
		type: 'String',
		defaultValue: 'Anonymous',
		description: 'The name of the user'
	};

	const integerProperty: FlowProperty = {
		id: 'prop2',
		name: 'Age',
		type: 'Integer',
		defaultValue: '0',
		description: 'User age in years'
	};

	const booleanProperty: FlowProperty = {
		id: 'prop3',
		name: 'Is Active',
		type: 'Boolean',
		defaultValue: 'false',
		description: 'Whether the user is currently active'
	};

	// Example values
	let stringValue = 'John Doe';
	let integerValue = '25';
	let booleanValue = 'true';
	let readOnlyValue = 'Default Value';

	function handleValueChange(propertyName: string) {
		return (newValue: string) => {
			console.log(`${propertyName} changed to:`, newValue);
		};
	}
</script>

<div class="p-6 space-y-6 max-w-2xl">
	<h2 class="text-2xl font-bold text-gray-800">PropertyValueInput Examples</h2>
	
	<div class="space-y-4">
		<h3 class="text-lg font-semibold text-gray-700">String Property</h3>
		<PropertyValueInput
			property={stringProperty}
			bind:value={stringValue}
			onValueChange={handleValueChange('User Name')}
		/>
		<p class="text-sm text-gray-600">Current value: "{stringValue}"</p>
	</div>

	<div class="space-y-4">
		<h3 class="text-lg font-semibold text-gray-700">Integer Property</h3>
		<PropertyValueInput
			property={integerProperty}
			bind:value={integerValue}
			onValueChange={handleValueChange('Age')}
		/>
		<p class="text-sm text-gray-600">Current value: "{integerValue}"</p>
	</div>

	<div class="space-y-4">
		<h3 class="text-lg font-semibold text-gray-700">Boolean Property</h3>
		<PropertyValueInput
			property={booleanProperty}
			bind:value={booleanValue}
			onValueChange={handleValueChange('Is Active')}
		/>
		<p class="text-sm text-gray-600">Current value: "{booleanValue}"</p>
	</div>

	<div class="space-y-4">
		<h3 class="text-lg font-semibold text-gray-700">Overridden Property</h3>
		<PropertyValueInput
			property={stringProperty}
			bind:value={stringValue}
			isOverridden={true}
			onValueChange={handleValueChange('Overridden User Name')}
		/>
		<p class="text-sm text-gray-600">This shows the override indicator</p>
	</div>

	<div class="space-y-4">
		<h3 class="text-lg font-semibold text-gray-700">Read-Only Property (Default Value)</h3>
		<PropertyValueInput
			property={stringProperty}
			bind:value={readOnlyValue}
			isReadOnly={true}
		/>
		<p class="text-sm text-gray-600">This shows the default value indicator</p>
	</div>

	<div class="space-y-4">
		<h3 class="text-lg font-semibold text-gray-700">Validation Error Example</h3>
		<PropertyValueInput
			property={integerProperty}
			value="invalid-number"
			showValidationError={true}
		/>
		<p class="text-sm text-gray-600">This shows validation error for invalid integer</p>
	</div>
</div>