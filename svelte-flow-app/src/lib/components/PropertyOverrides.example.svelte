<script lang="ts">
	import PropertyOverrides from './PropertyOverrides.svelte';
	import type { FlowProperty, PropertyOverride } from '$lib/types';

	// Example flow properties
	let flowProperties: FlowProperty[] = [
		{
			id: 'prop1',
			name: 'User Name',
			type: 'String',
			defaultValue: 'Anonymous',
			description: 'The name of the current user'
		},
		{
			id: 'prop2',
			name: 'Max Attempts',
			type: 'Integer',
			defaultValue: '3',
			description: 'Maximum number of retry attempts'
		},
		{
			id: 'prop3',
			name: 'Debug Mode',
			type: 'Boolean',
			defaultValue: 'false',
			description: 'Enable debug logging'
		},
		{
			id: 'prop4',
			name: 'Welcome Message',
			type: 'String',
			defaultValue: 'Welcome to our service!'
		}
	];

	// Example node overrides (some properties overridden, some not)
	let nodeOverrides: PropertyOverride[] = [
		{
			id: 'override1',
			propertyId: 'prop1',
			value: 'John Doe',
			isOverridden: true
		},
		{
			id: 'override2',
			propertyId: 'prop3',
			value: 'true',
			isOverridden: true
		}
	];

	function handleOverridesChange(newOverrides: PropertyOverride[]) {
		nodeOverrides = newOverrides;
		console.log('Overrides changed:', newOverrides);
	}
</script>

<div class="p-6 max-w-4xl mx-auto">
	<h1 class="text-2xl font-bold mb-6">PropertyOverrides Component Example</h1>
	
	<div class="bg-white border border-gray-200 rounded-lg p-4">
		<PropertyOverrides
			{flowProperties}
			{nodeOverrides}
			onOverridesChange={handleOverridesChange}
		/>
	</div>

	<div class="mt-6 p-4 bg-gray-100 rounded-lg">
		<h2 class="text-lg font-semibold mb-2">Current State:</h2>
		<div class="space-y-2">
			<div>
				<strong>Flow Properties:</strong>
				<pre class="text-sm bg-white p-2 rounded mt-1">{JSON.stringify(flowProperties, null, 2)}</pre>
			</div>
			<div>
				<strong>Node Overrides:</strong>
				<pre class="text-sm bg-white p-2 rounded mt-1">{JSON.stringify(nodeOverrides, null, 2)}</pre>
			</div>
		</div>
	</div>
</div>