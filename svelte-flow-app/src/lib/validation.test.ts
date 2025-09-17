import { describe, it, expect } from 'vitest';
import {
	validatePropertyValue,
	validateIntegerValue,
	validateBooleanValue,
	validateStringValue,
	validatePropertyName,
	validateProperty,
	validatePropertiesForSubmission,
	validatePropertyOverrides,
	getDefaultValueForType
} from './validation';
import type { FlowProperty } from './types';

describe('validatePropertyValue', () => {
	it('should validate integer values correctly', () => {
		expect(validatePropertyValue('123', 'Integer')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('-456', 'Integer')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('0', 'Integer')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('abc', 'Integer')).toEqual({ isValid: false, error: 'Must be a valid integer' });
		expect(validatePropertyValue('12.34', 'Integer')).toEqual({ isValid: false, error: 'Must be a valid integer without decimals' });
		expect(validatePropertyValue('', 'Integer', true)).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('', 'Integer', false)).toEqual({ isValid: false, error: 'Value is required' });
	});

	it('should validate boolean values correctly', () => {
		expect(validatePropertyValue('true', 'Boolean')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('false', 'Boolean')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('TRUE', 'Boolean')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('yes', 'Boolean')).toEqual({ isValid: false, error: 'Must be "true" or "false"' });
		expect(validatePropertyValue('', 'Boolean', true)).toEqual({ isValid: true, error: '' });
	});

	it('should validate string values correctly', () => {
		expect(validatePropertyValue('hello', 'String')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('', 'String')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('a'.repeat(10000), 'String')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyValue('a'.repeat(10001), 'String')).toEqual({ isValid: false, error: 'String value is too long (maximum 10,000 characters)' });
	});
});

describe('validateIntegerValue', () => {
	it('should validate positive integers', () => {
		expect(validateIntegerValue('123')).toEqual({ isValid: true, error: '' });
		expect(validateIntegerValue('0')).toEqual({ isValid: true, error: '' });
	});

	it('should validate negative integers', () => {
		expect(validateIntegerValue('-123')).toEqual({ isValid: true, error: '' });
	});

	it('should reject decimal numbers', () => {
		expect(validateIntegerValue('12.34')).toEqual({ isValid: false, error: 'Must be a valid integer without decimals' });
		expect(validateIntegerValue('12.0')).toEqual({ isValid: false, error: 'Must be a valid integer without decimals' });
	});

	it('should reject non-numeric values', () => {
		expect(validateIntegerValue('abc')).toEqual({ isValid: false, error: 'Must be a valid integer' });
		expect(validateIntegerValue('12abc')).toEqual({ isValid: false, error: 'Must be a valid integer without decimals' });
	});

	it('should handle empty values', () => {
		expect(validateIntegerValue('')).toEqual({ isValid: true, error: '' });
		expect(validateIntegerValue('   ')).toEqual({ isValid: true, error: '' });
	});

	it('should reject out-of-range values', () => {
		expect(validateIntegerValue('2147483648')).toEqual({ isValid: false, error: 'Integer value is out of range' });
		expect(validateIntegerValue('-2147483649')).toEqual({ isValid: false, error: 'Integer value is out of range' });
	});
});

describe('validateBooleanValue', () => {
	it('should validate true/false values', () => {
		expect(validateBooleanValue('true')).toEqual({ isValid: true, error: '' });
		expect(validateBooleanValue('false')).toEqual({ isValid: true, error: '' });
	});

	it('should handle case sensitivity', () => {
		expect(validateBooleanValue('TRUE')).toEqual({ isValid: true, error: '' });
		expect(validateBooleanValue('FALSE')).toEqual({ isValid: true, error: '' });
		expect(validateBooleanValue('True')).toEqual({ isValid: true, error: '' });
	});

	it('should reject invalid boolean values', () => {
		expect(validateBooleanValue('yes')).toEqual({ isValid: false, error: 'Must be "true" or "false"' });
		expect(validateBooleanValue('1')).toEqual({ isValid: false, error: 'Must be "true" or "false"' });
		expect(validateBooleanValue('0')).toEqual({ isValid: false, error: 'Must be "true" or "false"' });
	});

	it('should handle empty values', () => {
		expect(validateBooleanValue('')).toEqual({ isValid: true, error: '' });
		expect(validateBooleanValue('   ')).toEqual({ isValid: true, error: '' });
	});
});

describe('validateStringValue', () => {
	it('should validate normal strings', () => {
		expect(validateStringValue('hello world')).toEqual({ isValid: true, error: '' });
		expect(validateStringValue('')).toEqual({ isValid: true, error: '' });
		expect(validateStringValue('123')).toEqual({ isValid: true, error: '' });
	});

	it('should reject extremely long strings', () => {
		const longString = 'a'.repeat(10001);
		expect(validateStringValue(longString)).toEqual({ isValid: false, error: 'String value is too long (maximum 10,000 characters)' });
	});

	it('should accept strings at the limit', () => {
		const limitString = 'a'.repeat(10000);
		expect(validateStringValue(limitString)).toEqual({ isValid: true, error: '' });
	});
});

describe('validatePropertyName', () => {
	it('should validate valid property names', () => {
		expect(validatePropertyName('validName')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyName('_private')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyName('name123')).toEqual({ isValid: true, error: '' });
		expect(validatePropertyName('CONSTANT_VALUE')).toEqual({ isValid: true, error: '' });
	});

	it('should reject empty names', () => {
		expect(validatePropertyName('')).toEqual({ isValid: false, error: 'Property name is required' });
		expect(validatePropertyName('   ')).toEqual({ isValid: false, error: 'Property name is required' });
	});

	it('should reject names starting with numbers', () => {
		expect(validatePropertyName('123name')).toEqual({ isValid: false, error: 'Property name must start with a letter or underscore and contain only letters, numbers, and underscores' });
	});

	it('should reject names with special characters', () => {
		expect(validatePropertyName('name-with-dashes')).toEqual({ isValid: false, error: 'Property name must start with a letter or underscore and contain only letters, numbers, and underscores' });
		expect(validatePropertyName('name.with.dots')).toEqual({ isValid: false, error: 'Property name must start with a letter or underscore and contain only letters, numbers, and underscores' });
		expect(validatePropertyName('name with spaces')).toEqual({ isValid: false, error: 'Property name must start with a letter or underscore and contain only letters, numbers, and underscores' });
	});

	it('should reject reserved words', () => {
		expect(validatePropertyName('if')).toEqual({ isValid: false, error: 'Property name cannot be a reserved word' });
		expect(validatePropertyName('function')).toEqual({ isValid: false, error: 'Property name cannot be a reserved word' });
		expect(validatePropertyName('true')).toEqual({ isValid: false, error: 'Property name cannot be a reserved word' });
		expect(validatePropertyName('IF')).toEqual({ isValid: false, error: 'Property name cannot be a reserved word' });
	});

	it('should reject extremely long names', () => {
		const longName = 'a'.repeat(101);
		expect(validatePropertyName(longName)).toEqual({ isValid: false, error: 'Property name is too long (maximum 100 characters)' });
	});
});

describe('validateProperty', () => {
	const createProperty = (overrides: Partial<FlowProperty> = {}): FlowProperty => ({
		id: 'test-id',
		name: 'testProperty',
		type: 'String',
		defaultValue: 'test',
		...overrides
	});

	it('should validate a complete valid property', () => {
		const property = createProperty();
		const result = validateProperty(property);
		
		expect(result.overall.isValid).toBe(true);
		expect(result.name.isValid).toBe(true);
		expect(result.defaultValue.isValid).toBe(true);
	});

	it('should detect invalid property names', () => {
		const property = createProperty({ name: '123invalid' });
		const result = validateProperty(property);
		
		expect(result.overall.isValid).toBe(false);
		expect(result.name.isValid).toBe(false);
		expect(result.name.error).toContain('must start with a letter or underscore');
	});

	it('should detect invalid default values', () => {
		const property = createProperty({ type: 'Integer', defaultValue: 'not-a-number' });
		const result = validateProperty(property);
		
		expect(result.overall.isValid).toBe(false);
		expect(result.defaultValue.isValid).toBe(false);
		expect(result.defaultValue.error).toContain('Must be a valid integer');
	});

	it('should detect duplicate property names', () => {
		const property1 = createProperty({ id: '1', name: 'duplicate' });
		const property2 = createProperty({ id: '2', name: 'duplicate' });
		const existingProperties = [property1];
		
		const result = validateProperty(property2, existingProperties);
		
		expect(result.overall.isValid).toBe(false);
		expect(result.name.isValid).toBe(false);
		expect(result.name.error).toBe('Property name already exists');
	});

	it('should handle case-insensitive duplicate detection', () => {
		const property1 = createProperty({ id: '1', name: 'TestProperty' });
		const property2 = createProperty({ id: '2', name: 'testproperty' });
		const existingProperties = [property1];
		
		const result = validateProperty(property2, existingProperties);
		
		expect(result.overall.isValid).toBe(false);
		expect(result.name.error).toBe('Property name already exists');
	});
});

describe('validatePropertiesForSubmission', () => {
	const createProperty = (overrides: Partial<FlowProperty> = {}): FlowProperty => ({
		id: `test-id-${Math.random()}`,
		name: 'testProperty',
		type: 'String',
		defaultValue: 'test',
		...overrides
	});

	it('should validate multiple valid properties', () => {
		const properties = [
			createProperty({ name: 'prop1' }),
			createProperty({ name: 'prop2' }),
			createProperty({ name: 'prop3' })
		];
		
		const result = validatePropertiesForSubmission(properties);
		
		expect(result.isValid).toBe(true);
		expect(Object.keys(result.errors)).toHaveLength(0);
		expect(result.globalErrors).toHaveLength(0);
	});

	it('should detect multiple validation errors', () => {
		const properties = [
			createProperty({ name: '123invalid', defaultValue: 'invalid-int', type: 'Integer' }),
			createProperty({ name: 'duplicate' }),
			createProperty({ name: 'duplicate' })
		];
		
		const result = validatePropertiesForSubmission(properties);
		
		expect(result.isValid).toBe(false);
		expect(Object.keys(result.errors).length).toBeGreaterThan(0);
	});

	it('should handle empty property list', () => {
		const result = validatePropertiesForSubmission([]);
		
		expect(result.isValid).toBe(false);
		expect(result.globalErrors).toContain('At least one property is required');
	});
});

describe('validatePropertyOverrides', () => {
	const flowProperties: FlowProperty[] = [
		{ id: '1', name: 'stringProp', type: 'String', defaultValue: 'default' },
		{ id: '2', name: 'intProp', type: 'Integer', defaultValue: '0' },
		{ id: '3', name: 'boolProp', type: 'Boolean', defaultValue: 'false' }
	];

	it('should validate valid overrides', () => {
		const overrides = [
			{ propertyId: '1', value: 'custom string' },
			{ propertyId: '2', value: '42' },
			{ propertyId: '3', value: 'true' }
		];
		
		const result = validatePropertyOverrides(overrides, flowProperties);
		
		expect(result.isValid).toBe(true);
		expect(Object.keys(result.errors)).toHaveLength(0);
	});

	it('should detect invalid override values', () => {
		const overrides = [
			{ propertyId: '2', value: 'not-a-number' },
			{ propertyId: '3', value: 'maybe' }
		];
		
		const result = validatePropertyOverrides(overrides, flowProperties);
		
		expect(result.isValid).toBe(false);
		expect(result.errors['2']).toContain('Must be a valid integer');
		expect(result.errors['3']).toContain('Must be "true" or "false"');
	});

	it('should handle missing properties', () => {
		const overrides = [
			{ propertyId: 'non-existent', value: 'some value' }
		];
		
		const result = validatePropertyOverrides(overrides, flowProperties);
		
		expect(result.isValid).toBe(false);
		expect(result.errors['non-existent']).toBe('Property not found');
	});
});

describe('getDefaultValueForType', () => {
	it('should return correct default values', () => {
		expect(getDefaultValueForType('String')).toBe('');
		expect(getDefaultValueForType('Integer')).toBe('0');
		expect(getDefaultValueForType('Boolean')).toBe('false');
	});
});