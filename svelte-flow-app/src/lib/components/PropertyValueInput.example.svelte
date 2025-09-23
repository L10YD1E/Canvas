<script lang="ts">
	import PropertyValueInput from './PropertyValueInput.svelte';
	import type { FlowProperty, SessionVariable } from '$lib/types';

	// Example flow properties
	const stringProperty: FlowProperty = {
		id: 'prop1',
		name: 'User Name',
		type: 'String',
		defaultValue: 'John Doe',
		description: 'The name of the user'
	};

	const integerProperty: FlowProperty = {
		id: 'prop2',
		name: 'Age',
		type: 'Integer',
		defaultValue: '25'
	};

	const booleanProperty: FlowProperty = {
		id: 'prop3',
		name: 'Is Active',
		type: 'Boolean',
		defaultValue: 'true'
	};

	// Example session variables with new types
	const floatSessionVariable: SessionVariable = {
		id: 'var1',
		name: 'Temperature',
		type: 'Float',
		scope: 'Local',
		value: '98.6',
		createdAt: new Date(),
		updatedAt: new Date(),
		description: 'Current temperature reading'
	};

	const mapSessionVariable: SessionVariable = {
		id: 'var2',
		name: 'User Preferences',
		type: 'Map',
		scope: 'Global',
		value: '{"theme": "dark", "language": "en"}',
		createdAt: new Date(),
		updatedAt: new Date(),
		description: 'User preference settings'
	};

	const objectSessionVariable: SessionVariable = {
		id: 'var3',
		name: 'User Profile',
		type: 'Object',
		scope: 'Local',
		value: '{"name": "John", "age": 30, "skills": ["JavaScript", "Svelte"]}',
		createdAt: new Date(),
		updatedAt: new Date(),
		description: 'Complete user profile data'
	};

	// State for each input
	let stringValue = stringProperty.defaultValue;
	let integerValue = integerProperty.defaultValue;
	let booleanValue = booleanProperty.defaultValue;
	let floatValue = floatSessionVariable.value;
	let mapValue = mapSessionVariable.value;
	let objectValue = objectSessionVariable.value;

	// Validation states
	let validationStates: Record<string, { isValid: boolean; error: string }> = {};

	function handleValueChange(id: string, value: string) {
		console.log(`Value changed for ${id}:`, value);
	}

	function handleValidationChange(id: string, isValid: boolean, error: string) {
		validationStates[id] = { isValid, error };
		console.log(`Validation changed for ${id}:`, { isValid, error });
	}
</script>

<div class="p-6 max-w-4xl mx-auto space-y-8">
	<h1 class="text-2xl font-bold text-gray-900">PropertyValueInput Component Examples</h1>
	
	<div class="space-y-6">
		<h2 class="text-xl font-semibold text-gray-800">Flow Properties</h2>
		
		<div class="grid gap-4">
			<div class="space-y-2">
				<label class="block text-sm font-medium text-gray-700">String Property</label>
				<PropertyValueInput
					property={stringProperty}
					bind:value={stringValue}
					onValueChange={(value) => handleValueChange('string', value)}
					onValidationChange={(isValid, error) => handleValidationChange('string', isValid, error)}
				/>
				{#if validationStates.string && !validationStates.string.isValid}
					<p class="text-sm text-red-600">{validationStates.string.error}</p>
				{/if}
			</div>

			<div class="space-y-2">
				<label class="block text-sm font-medium text-gray-700">Integer Property</label>
				<PropertyValueInput
					property={integerProperty}
					bind:value={integerValue}
					onValueChange={(value) => handleValueChange('integer', value)}
					onValidationChange={(isValid, error) => handleValidationChange('integer', isValid, error)}
				/>
				{#if validationStates.integer && !validationStates.integer.isValid}
					<p class="text-sm text-red-600">{validationStates.integer.error}</p>
				{/if}
			</div>

			<div class="space-y-2">
				<label class="block text-sm font-medium text-gray-700">Boolean Property</label>
				<PropertyValueInput
					property={booleanProperty}
					bind:value={booleanValue}
					onValueChange={(value) => handleValueChange('boolean', value)}
					onValidationChange={(isValid, error) => handleValidationChange('boolean', isValid, error)}
				/>
				{#if validationStates.boolean && !validationStates.boolean.isValid}
					<p class="text-sm text-red-600">{validationStates.boolean.error}</p>
				{/if}
			</div>
		</div>
	</div>

	<div class="space-y-6">
		<h2 class="text-xl font-semibold text-gray-800">Session Variables (New Types)</h2>
		
		<div class="grid gap-4">
			<div class="space-y-2">
				<label class="block text-sm font-medium text-gray-700">Float Session Variable</label>
				<PropertyValueInput
					property={floatSessionVariable}
					bind:value={floatValue}
					onValueChange={(value) => handleValueChange('float', value)}
					onValidationChange={(isValid, error) => handleValidationChange('float', isValid, error)}
				/>
				{#if validationStates.float && !validationStates.float.isValid}
					<p class="text-sm text-red-600">{validationStates.float.error}</p>
				{/if}
			</div>

			<div class="space-y-2">
				<label class="block text-sm font-medium text-gray-700">Map Session Variable</label>
				<PropertyValueInput
					property={mapSessionVariable}
					bind:value={mapValue}
					onValueChange={(value) => handleValueChange('map', value)}
					onValidationChange={(isValid, error) => handleValidationChange('map', isValid, error)}
				/>
				{#if validationStates.map && !validationStates.map.isValid}
					<p class="text-sm text-red-600">{validationStates.map.error}</p>
				{/if}
			</div>

			<div class="space-y-2">
				<label class="block text-sm font-medium text-gray-700">Object Session Variable</label>
				<PropertyValueInput
					property={objectSessionVariable}
					bind:value={objectValue}
					onValueChange={(value) => handleValueChange('object', value)}
					onValidationChange={(isValid, error) => handleValidationChange('object', isValid, error)}
				/>
				{#if validationStates.object && !validationStates.object.isValid}
					<p class="text-sm text-red-600">{validationStates.object.error}</p>
				{/if}
			</div>
		</div>
	</div>

	<div class="space-y-6">
		<h2 class="text-xl font-semibold text-gray-800">Read-Only Examples</h2>
		
		<div class="grid gap-4">
			<div class="space-y-2">
				<label class="block text-sm font-medium text-gray-700">Read-Only Map</label>
				<PropertyValueInput
					property={mapSessionVariable}
					value={mapValue}
					isReadOnly={true}
				/>
			</div>

			<div class="space-y-2">
				<label class="block text-sm font-medium text-gray-700">Read-Only Object</label>
				<PropertyValueInput
					property={objectSessionVariable}
					value={objectValue}
					isReadOnly={true}
				/>
			</div>
		</div>
	</div>

	<div class="space-y-4">
		<h2 class="text-xl font-semibold text-gray-800">Current Values</h2>
		<div class="bg-gray-50 p-4 rounded-lg">
			<pre class="text-sm text-gray-700">{JSON.stringify({
				string: stringValue,
				integer: integerValue,
				boolean: booleanValue,
				float: floatValue,
				map: mapValue,
				object: objectValue
			}, null, 2)}</pre>
		</div>
	</div>

	<div class="space-y-4">
		<h2 class="text-xl font-semibold text-gray-800">Validation States</h2>
		<div class="bg-gray-50 p-4 rounded-lg">
			<pre class="text-sm text-gray-700">{JSON.stringify(validationStates, null, 2)}</pre>
		</div>
	</div>
</div>