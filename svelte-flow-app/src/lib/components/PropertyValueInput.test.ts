import { describe, it, expect } from 'vitest';
import type { FlowProperty, SessionVariable } from '$lib/types';
import { validatePropertyValue, validateSessionVariableValue as validateSessionVarValue } from '$lib/validation';

// Test the validation logic that would be used in the PropertyValueInput component
describe('PropertyValueInput Validation Logic', () => {
	const stringProperty: FlowProperty = {
		id: 'prop1',
		name: 'Test String',
		type: 'String',
		defaultValue: 'default',
		description: 'A test string property'
	};

	const integerProperty: FlowProperty = {
		id: 'prop2',
		name: 'Test Integer',
		type: 'Integer',
		defaultValue: '0'
	};

	const booleanProperty: FlowProperty = {
		id: 'prop3',
		name: 'Test Boolean',
		type: 'Boolean',
		defaultValue: 'false'
	};

	const floatSessionVariable: SessionVariable = {
		id: 'var1',
		name: 'Test Float',
		type: 'Float',
		scope: 'Local',
		value: '0.0',
		createdAt: new Date(),
		updatedAt: new Date()
	};

	const mapSessionVariable: SessionVariable = {
		id: 'var2',
		name: 'Test Map',
		type: 'Map',
		scope: 'Global',
		value: '{}',
		createdAt: new Date(),
		updatedAt: new Date()
	};

	const objectSessionVariable: SessionVariable = {
		id: 'var3',
		name: 'Test Object',
		type: 'Object',
		scope: 'Local',
		value: '{}',
		createdAt: new Date(),
		updatedAt: new Date()
	};

	// Validation function for flow properties
	function validateFlowPropertyValue(property: FlowProperty, value: string): { isValid: boolean; error: string } {
		return validatePropertyValue(value, property.type, true);
	}

	// Validation function for session variables
	function validateSessionVariableValue(variable: SessionVariable, value: string): { isValid: boolean; error: string } {
		return validateSessionVarValue(value, variable.type, true);
	}

	describe('Flow Property Validation', () => {
		it('validates string values correctly', () => {
			expect(validateFlowPropertyValue(stringProperty, 'test')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(stringProperty, '')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(stringProperty, '123')).toEqual({ isValid: true, error: '' });
		});

		it('validates integer values correctly', () => {
			expect(validateFlowPropertyValue(integerProperty, '42')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(integerProperty, '0')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(integerProperty, '-5')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(integerProperty, '')).toEqual({ isValid: true, error: '' });
			
			expect(validateFlowPropertyValue(integerProperty, 'invalid')).toEqual({ 
				isValid: false, 
				error: 'Must be a valid integer' 
			});
			expect(validateFlowPropertyValue(integerProperty, '3.14')).toEqual({ 
				isValid: false, 
				error: 'Must be a valid integer without decimals' 
			});
		});

		it('validates boolean values correctly', () => {
			expect(validateFlowPropertyValue(booleanProperty, 'true')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(booleanProperty, 'false')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(booleanProperty, '')).toEqual({ isValid: true, error: '' });
			
			expect(validateFlowPropertyValue(booleanProperty, 'invalid')).toEqual({ 
				isValid: false, 
				error: 'Must be "true" or "false"' 
			});
			expect(validateFlowPropertyValue(booleanProperty, 'True')).toEqual({ 
				isValid: true, 
				error: '' 
			});
			expect(validateFlowPropertyValue(booleanProperty, '1')).toEqual({ 
				isValid: false, 
				error: 'Must be "true" or "false"' 
			});
		});

		it('validates map values correctly', () => {
			const mapProperty: FlowProperty = {
				id: 'prop-map',
				name: 'Test Map',
				type: 'Map',
				defaultValue: '{}'
			};

			expect(validateFlowPropertyValue(mapProperty, '{}')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(mapProperty, '{"key": "value"}')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(mapProperty, '')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(mapProperty, 'invalid json').isValid).toBe(false);
		});

		it('validates object values correctly', () => {
			const objectProperty: FlowProperty = {
				id: 'prop-object',
				name: 'Test Object',
				type: 'Object',
				defaultValue: '{}'
			};

			expect(validateFlowPropertyValue(objectProperty, '{}')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(objectProperty, '{"name": "test", "value": 42}')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(objectProperty, '[]')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(objectProperty, '')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(objectProperty, 'invalid json').isValid).toBe(false);
		});

		it('handles edge cases correctly', () => {
			expect(validateFlowPropertyValue(stringProperty, '   ')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(integerProperty, '   ')).toEqual({ isValid: true, error: '' });
			expect(validateFlowPropertyValue(booleanProperty, '   ')).toEqual({ isValid: true, error: '' });
		});
	});

	describe('Session Variable Validation', () => {
		it('validates float values correctly', () => {
			expect(validateSessionVariableValue(floatSessionVariable, '3.14')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(floatSessionVariable, '0')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(floatSessionVariable, '-2.5')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(floatSessionVariable, '42')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(floatSessionVariable, '')).toEqual({ isValid: true, error: '' });
			
			expect(validateSessionVariableValue(floatSessionVariable, 'invalid')).toEqual({ 
				isValid: false, 
				error: 'Must be a valid decimal number' 
			});
			expect(validateSessionVariableValue(floatSessionVariable, '3.14abc')).toEqual({ 
				isValid: false, 
				error: 'Must be a valid decimal number' 
			});
		});

		it('validates map values correctly', () => {
			expect(validateSessionVariableValue(mapSessionVariable, '{}')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(mapSessionVariable, '{"key1": "value1"}')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(mapSessionVariable, '{"key1": "value1", "key2": "value2"}')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(mapSessionVariable, '')).toEqual({ isValid: true, error: '' });
			
			expect(validateSessionVariableValue(mapSessionVariable, 'invalid json')).toEqual({ 
				isValid: false, 
				error: 'Must be valid JSON' 
			});
			expect(validateSessionVariableValue(mapSessionVariable, '[]')).toEqual({ 
				isValid: false, 
				error: 'Must be a JSON object with key-value pairs' 
			});
			expect(validateSessionVariableValue(mapSessionVariable, '{"": "value"}')).toEqual({ 
				isValid: false, 
				error: 'Keys cannot be empty strings' 
			});
			expect(validateSessionVariableValue(mapSessionVariable, '{"key": 123}')).toEqual({ 
				isValid: false, 
				error: 'All values must be strings' 
			});
		});

		it('validates object values correctly', () => {
			expect(validateSessionVariableValue(objectSessionVariable, '{}')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(objectSessionVariable, '{"name": "test", "age": 25}')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(objectSessionVariable, '[]')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(objectSessionVariable, 'null')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(objectSessionVariable, '')).toEqual({ isValid: true, error: '' });
			
			expect(validateSessionVariableValue(objectSessionVariable, 'invalid json')).toEqual({ 
				isValid: false, 
				error: expect.stringContaining('Invalid JSON') 
			});
			expect(validateSessionVariableValue(objectSessionVariable, '{"unclosed": ')).toEqual({ 
				isValid: false, 
				error: expect.stringContaining('Invalid JSON') 
			});
		});

		it('handles session variable edge cases correctly', () => {
			expect(validateSessionVariableValue(floatSessionVariable, '   ')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(mapSessionVariable, '   ')).toEqual({ isValid: true, error: '' });
			expect(validateSessionVariableValue(objectSessionVariable, '   ')).toEqual({ isValid: true, error: '' });
		});
	});

	describe('Display Value Formatting', () => {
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

		it('formats map display values correctly', () => {
			expect(getDisplayValue('{}', 'Map')).toBe('0 entries');
			expect(getDisplayValue('{"key1": "value1"}', 'Map')).toBe('1 entry');
			expect(getDisplayValue('{"key1": "value1", "key2": "value2"}', 'Map')).toBe('2 entries');
			expect(getDisplayValue('invalid json', 'Map')).toBe('Invalid data');
			expect(getDisplayValue('', 'Map')).toBe('');
		});

		it('formats object display values correctly', () => {
			expect(getDisplayValue('{}', 'Object')).toBe('JSON object');
			expect(getDisplayValue('{"name": "test"}', 'Object')).toBe('JSON object');
			expect(getDisplayValue('[]', 'Object')).toBe('JSON object');
			expect(getDisplayValue('null', 'Object')).toBe('JSON object');
			expect(getDisplayValue('invalid json', 'Object')).toBe('Invalid data');
			expect(getDisplayValue('', 'Object')).toBe('');
		});

		it('returns original value for other types', () => {
			expect(getDisplayValue('test', 'String')).toBe('test');
			expect(getDisplayValue('42', 'Integer')).toBe('42');
			expect(getDisplayValue('3.14', 'Float')).toBe('3.14');
		});
	});
});