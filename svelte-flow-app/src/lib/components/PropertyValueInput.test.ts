import { describe, it, expect } from 'vitest';
import type { FlowProperty } from '$lib/types';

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

	// Validation function extracted from component logic
	function validateValue(property: FlowProperty, value: string): { isValid: boolean; error: string } {
		if (!value.trim()) {
			return { isValid: true, error: '' }; // Empty values are allowed
		}

		switch (property.type) {
			case 'Integer':
				const num = parseInt(value);
				if (isNaN(num) || value !== num.toString()) {
					return { isValid: false, error: 'Must be a valid integer' };
				}
				return { isValid: true, error: '' };
			
			case 'Boolean':
				if (value !== 'true' && value !== 'false' && value.trim() !== '') {
					return { isValid: false, error: 'Must be true or false' };
				}
				return { isValid: true, error: '' };
			
			case 'String':
			default:
				return { isValid: true, error: '' };
		}
	}

	it('validates string values correctly', () => {
		expect(validateValue(stringProperty, 'test')).toEqual({ isValid: true, error: '' });
		expect(validateValue(stringProperty, '')).toEqual({ isValid: true, error: '' });
		expect(validateValue(stringProperty, '123')).toEqual({ isValid: true, error: '' });
	});

	it('validates integer values correctly', () => {
		expect(validateValue(integerProperty, '42')).toEqual({ isValid: true, error: '' });
		expect(validateValue(integerProperty, '0')).toEqual({ isValid: true, error: '' });
		expect(validateValue(integerProperty, '-5')).toEqual({ isValid: true, error: '' });
		expect(validateValue(integerProperty, '')).toEqual({ isValid: true, error: '' });
		
		expect(validateValue(integerProperty, 'invalid')).toEqual({ 
			isValid: false, 
			error: 'Must be a valid integer' 
		});
		expect(validateValue(integerProperty, '3.14')).toEqual({ 
			isValid: false, 
			error: 'Must be a valid integer' 
		});
	});

	it('validates boolean values correctly', () => {
		expect(validateValue(booleanProperty, 'true')).toEqual({ isValid: true, error: '' });
		expect(validateValue(booleanProperty, 'false')).toEqual({ isValid: true, error: '' });
		expect(validateValue(booleanProperty, '')).toEqual({ isValid: true, error: '' });
		
		expect(validateValue(booleanProperty, 'invalid')).toEqual({ 
			isValid: false, 
			error: 'Must be true or false' 
		});
		expect(validateValue(booleanProperty, 'True')).toEqual({ 
			isValid: false, 
			error: 'Must be true or false' 
		});
		expect(validateValue(booleanProperty, '1')).toEqual({ 
			isValid: false, 
			error: 'Must be true or false' 
		});
	});

	it('handles edge cases correctly', () => {
		expect(validateValue(stringProperty, '   ')).toEqual({ isValid: true, error: '' });
		expect(validateValue(integerProperty, '   ')).toEqual({ isValid: true, error: '' });
		expect(validateValue(booleanProperty, '   ')).toEqual({ isValid: true, error: '' });
	});
});