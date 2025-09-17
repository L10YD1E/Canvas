import { describe, it, expect, vi } from 'vitest';
import type { FlowProperty, PropertyOverride } from '$lib/types';

describe('PropertyOverrides Component Logic', () => {
	const mockFlowProperties: FlowProperty[] = [
		{
			id: 'prop1',
			name: 'Test Property',
			type: 'String',
			defaultValue: 'default value',
			description: 'A test property'
		},
		{
			id: 'prop2',
			name: 'Number Property',
			type: 'Integer',
			defaultValue: '42'
		},
		{
			id: 'prop3',
			name: 'Boolean Property',
			type: 'Boolean',
			defaultValue: 'false'
		}
	];

	const mockNodeOverrides: PropertyOverride[] = [
		{
			id: 'override1',
			propertyId: 'prop1',
			value: 'overridden value',
			isOverridden: true
		}
	];

	// Test the logic functions that would be used in the component
	function getEffectiveValue(property: FlowProperty, overrides: PropertyOverride[]): string {
		const override = overrides.find(o => o.propertyId === property.id && o.isOverridden);
		return override ? override.value : property.defaultValue;
	}

	function isPropertyOverridden(property: FlowProperty, overrides: PropertyOverride[]): boolean {
		const override = overrides.find(o => o.propertyId === property.id);
		return override ? override.isOverridden : false;
	}

	function toggleOverride(property: FlowProperty, overrides: PropertyOverride[]): PropertyOverride[] {
		const existingOverrideIndex = overrides.findIndex(o => o.propertyId === property.id);
		
		if (existingOverrideIndex >= 0) {
			// Toggle existing override
			const updatedOverrides = [...overrides];
			updatedOverrides[existingOverrideIndex] = {
				...updatedOverrides[existingOverrideIndex],
				isOverridden: !updatedOverrides[existingOverrideIndex].isOverridden,
				value: updatedOverrides[existingOverrideIndex].isOverridden ? property.defaultValue : updatedOverrides[existingOverrideIndex].value
			};
			return updatedOverrides;
		} else {
			// Create new override
			return [...overrides, {
				id: `override-${Date.now()}`,
				propertyId: property.id,
				value: property.defaultValue,
				isOverridden: true
			}];
		}
	}

	function resetToDefault(property: FlowProperty, overrides: PropertyOverride[]): PropertyOverride[] {
		return overrides.map(override => 
			override.propertyId === property.id 
				? { ...override, isOverridden: false, value: property.defaultValue }
				: override
		);
	}

	it('gets effective values correctly', () => {
		// Test with no overrides
		expect(getEffectiveValue(mockFlowProperties[0], [])).toBe('default value');
		
		// Test with override
		expect(getEffectiveValue(mockFlowProperties[0], mockNodeOverrides)).toBe('overridden value');
		
		// Test with non-overridden property
		expect(getEffectiveValue(mockFlowProperties[1], mockNodeOverrides)).toBe('42');
	});

	it('detects overridden properties correctly', () => {
		expect(isPropertyOverridden(mockFlowProperties[0], mockNodeOverrides)).toBe(true);
		expect(isPropertyOverridden(mockFlowProperties[1], mockNodeOverrides)).toBe(false);
	});

	it('toggles overrides correctly', () => {
		// Toggle on a property with no override
		const result1 = toggleOverride(mockFlowProperties[1], []);
		expect(result1).toHaveLength(1);
		expect(result1[0].propertyId).toBe('prop2');
		expect(result1[0].isOverridden).toBe(true);
		expect(result1[0].value).toBe('42');

		// Toggle off an existing override
		const result2 = toggleOverride(mockFlowProperties[0], mockNodeOverrides);
		expect(result2[0].isOverridden).toBe(false);
	});

	it('resets to default correctly', () => {
		const result = resetToDefault(mockFlowProperties[0], mockNodeOverrides);
		expect(result[0].isOverridden).toBe(false);
		expect(result[0].value).toBe('default value');
	});

	it('handles empty property lists', () => {
		expect(getEffectiveValue(mockFlowProperties[0], [])).toBe('default value');
		expect(isPropertyOverridden(mockFlowProperties[0], [])).toBe(false);
	});

	it('handles multiple overrides', () => {
		const multipleOverrides: PropertyOverride[] = [
			{
				id: 'override1',
				propertyId: 'prop1',
				value: 'overridden value 1',
				isOverridden: true
			},
			{
				id: 'override2',
				propertyId: 'prop2',
				value: '100',
				isOverridden: true
			},
			{
				id: 'override3',
				propertyId: 'prop3',
				value: 'true',
				isOverridden: false // Not actually overridden
			}
		];

		expect(getEffectiveValue(mockFlowProperties[0], multipleOverrides)).toBe('overridden value 1');
		expect(getEffectiveValue(mockFlowProperties[1], multipleOverrides)).toBe('100');
		expect(getEffectiveValue(mockFlowProperties[2], multipleOverrides)).toBe('false'); // Uses default because override is disabled
		
		expect(isPropertyOverridden(mockFlowProperties[0], multipleOverrides)).toBe(true);
		expect(isPropertyOverridden(mockFlowProperties[1], multipleOverrides)).toBe(true);
		expect(isPropertyOverridden(mockFlowProperties[2], multipleOverrides)).toBe(false);
	});
});