import { describe, it, expect } from 'vitest';
import type { FlowProperty, Node } from '$lib/types';

describe('DataDictionary Component Logic', () => {
	// Test the validation logic that would be used in the component
	function validateProperty(property: FlowProperty): { [key: string]: string } {
		const errors: { [key: string]: string } = {};

		// Validate name
		if (!property.name.trim()) {
			errors.general = 'Property name is required';
			return errors;
		}

		// Validate name format (alphanumeric and underscores only)
		if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(property.name.trim())) {
			errors.general = 'Property name must start with a letter or underscore and contain only letters, numbers, and underscores';
			return errors;
		}

		// Validate default value based on type
		if (property.defaultValue.trim()) {
			switch (property.type) {
				case 'Integer':
					if (isNaN(parseInt(property.defaultValue.trim()))) {
						errors.general = 'Default value must be a valid integer';
					}
					break;
				case 'Boolean':
					if (property.defaultValue.trim() !== 'true' && property.defaultValue.trim() !== 'false') {
						errors.general = 'Default value must be "true" or "false"';
					}
					break;
				// String type accepts any value
			}
		}

		return errors;
	}

	function calculatePropertyReferences(flowProperties: FlowProperty[], nodes: Node[]): { [propertyId: string]: number } {
		const propertyReferences: { [propertyId: string]: number } = {};
		
		flowProperties.forEach(property => {
			let refCount = 0;
			nodes.forEach(node => {
				// Count overrides for this property
				const overrides = node.propertyOverrides?.filter(override => 
					override.propertyId === property.id
				) || [];
				refCount += overrides.length;
			});
			propertyReferences[property.id] = refCount;
		});

		return propertyReferences;
	}

	it('validates property names correctly', () => {
		const validProperty: FlowProperty = {
			id: 'test',
			name: 'validName',
			type: 'String',
			defaultValue: 'test'
		};

		const invalidProperty: FlowProperty = {
			id: 'test',
			name: '123invalid',
			type: 'String',
			defaultValue: 'test'
		};

		const emptyProperty: FlowProperty = {
			id: 'test',
			name: '',
			type: 'String',
			defaultValue: 'test'
		};

		expect(Object.keys(validateProperty(validProperty))).toHaveLength(0);
		expect(validateProperty(invalidProperty).general).toContain('must start with a letter');
		expect(validateProperty(emptyProperty).general).toBe('Property name is required');
	});

	it('validates integer default values', () => {
		const validIntProperty: FlowProperty = {
			id: 'test',
			name: 'testInt',
			type: 'Integer',
			defaultValue: '42'
		};

		const invalidIntProperty: FlowProperty = {
			id: 'test',
			name: 'testInt',
			type: 'Integer',
			defaultValue: 'not a number'
		};

		expect(Object.keys(validateProperty(validIntProperty))).toHaveLength(0);
		expect(validateProperty(invalidIntProperty).general).toContain('valid integer');
	});

	it('validates boolean default values', () => {
		const validBoolProperty: FlowProperty = {
			id: 'test',
			name: 'testBool',
			type: 'Boolean',
			defaultValue: 'true'
		};

		const invalidBoolProperty: FlowProperty = {
			id: 'test',
			name: 'testBool',
			type: 'Boolean',
			defaultValue: 'yes'
		};

		expect(Object.keys(validateProperty(validBoolProperty))).toHaveLength(0);
		expect(validateProperty(invalidBoolProperty).general).toContain('"true" or "false"');
	});

	it('calculates property references correctly', () => {
		const flowProperties: FlowProperty[] = [
			{
				id: 'prop1',
				name: 'testProperty',
				type: 'String',
				defaultValue: 'default'
			},
			{
				id: 'prop2',
				name: 'unusedProperty',
				type: 'String',
				defaultValue: 'default'
			}
		];

		const nodes: Node[] = [
			{
				id: 'node1',
				type: 'ask',
				x: 0,
				y: 0,
				selected: false,
				transitions: [],
				managementInfo: [],
				prompts: [],
				propertyOverrides: [
					{
						id: 'override1',
						propertyId: 'prop1',
						value: 'overridden',
						isOverridden: true
					}
				]
			},
			{
				id: 'node2',
				type: 'play',
				x: 100,
				y: 100,
				selected: false,
				transitions: [],
				managementInfo: [],
				prompts: [],
				propertyOverrides: [
					{
						id: 'override2',
						propertyId: 'prop1',
						value: 'another override',
						isOverridden: true
					}
				]
			}
		];

		const references = calculatePropertyReferences(flowProperties, nodes);

		expect(references['prop1']).toBe(2); // Used in 2 nodes
		expect(references['prop2']).toBe(0); // Not used
	});
});