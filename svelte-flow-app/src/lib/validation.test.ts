import { describe, it, expect } from 'vitest';
import {
	validatePropertyValue,
	validateIntegerValue,
	validateBooleanValue,
	validateStringValue,
	validateFloatValue,
	validateMapValue,
	validateObjectValue,
	validatePropertyName,
	validateSessionVariableName,
	validateSessionVariableScope,
	validateSessionVariableValue,
	validateProperty,
	validateSessionVariable,
	validatePropertiesForSubmission,
	validateSessionVariablesForSubmission,
	validatePropertyOverrides,
	getDefaultValueForType,
	getDefaultValueForSessionVariableType
} from './validation';
import type { FlowProperty, SessionVariable, SessionVariableType, SessionScope } from './types';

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
		expect(getDefaultValueForType('Map')).toBe('{}');
		expect(getDefaultValueForType('Object')).toBe('{}');
	});
});

// Session Variable Validation Tests
describe('validateFloatValue', () => {
	it('should validate positive float values', () => {
		expect(validateFloatValue('123.45')).toEqual({ isValid: true, error: '' });
		expect(validateFloatValue('0.0')).toEqual({ isValid: true, error: '' });
		expect(validateFloatValue('3.14159')).toEqual({ isValid: true, error: '' });
	});

	it('should validate negative float values', () => {
		expect(validateFloatValue('-123.45')).toEqual({ isValid: true, error: '' });
		expect(validateFloatValue('-0.1')).toEqual({ isValid: true, error: '' });
	});

	it('should validate integer values as floats', () => {
		expect(validateFloatValue('123')).toEqual({ isValid: true, error: '' });
		expect(validateFloatValue('-456')).toEqual({ isValid: true, error: '' });
		expect(validateFloatValue('0')).toEqual({ isValid: true, error: '' });
	});

	it('should reject non-numeric values', () => {
		expect(validateFloatValue('abc')).toEqual({ isValid: false, error: 'Must be a valid decimal number' });
		expect(validateFloatValue('12.34abc')).toEqual({ isValid: false, error: 'Must be a valid decimal number' });
		expect(validateFloatValue('not-a-number')).toEqual({ isValid: false, error: 'Must be a valid decimal number' });
	});

	it('should handle empty values', () => {
		expect(validateFloatValue('')).toEqual({ isValid: true, error: '' });
		expect(validateFloatValue('   ')).toEqual({ isValid: true, error: '' });
	});

	it('should reject infinite values', () => {
		expect(validateFloatValue('Infinity')).toEqual({ isValid: false, error: 'Number value must be finite' });
		expect(validateFloatValue('-Infinity')).toEqual({ isValid: false, error: 'Number value must be finite' });
	});

	it('should reject extremely large values', () => {
		const largeNumber = (Number.MAX_SAFE_INTEGER + 1).toString();
		expect(validateFloatValue(largeNumber)).toEqual({ isValid: false, error: 'Number value is out of safe range' });
	});
});

describe('validateMapValue', () => {
	it('should validate valid map JSON', () => {
		expect(validateMapValue('{"key1": "value1", "key2": "value2"}')).toEqual({ isValid: true, error: '' });
		expect(validateMapValue('{}')).toEqual({ isValid: true, error: '' });
		expect(validateMapValue('{"single": "entry"}')).toEqual({ isValid: true, error: '' });
	});

	it('should handle empty values', () => {
		expect(validateMapValue('')).toEqual({ isValid: true, error: '' });
		expect(validateMapValue('   ')).toEqual({ isValid: true, error: '' });
	});

	it('should reject invalid JSON', () => {
		expect(validateMapValue('{"invalid": json}')).toEqual({ isValid: false, error: 'Must be valid JSON' });
		expect(validateMapValue('not json at all')).toEqual({ isValid: false, error: 'Must be valid JSON' });
		expect(validateMapValue('{"unclosed": "quote}')).toEqual({ isValid: false, error: 'Must be valid JSON' });
	});

	it('should reject non-object JSON', () => {
		expect(validateMapValue('["array", "not", "object"]')).toEqual({ isValid: false, error: 'Must be a JSON object with key-value pairs' });
		expect(validateMapValue('null')).toEqual({ isValid: false, error: 'Must be a JSON object with key-value pairs' });
		expect(validateMapValue('"just a string"')).toEqual({ isValid: false, error: 'Must be a JSON object with key-value pairs' });
		expect(validateMapValue('123')).toEqual({ isValid: false, error: 'Must be a JSON object with key-value pairs' });
	});

	it('should reject non-string values', () => {
		expect(validateMapValue('{"key": 123}')).toEqual({ isValid: false, error: 'All values must be strings' });
		expect(validateMapValue('{"key": true}')).toEqual({ isValid: false, error: 'All values must be strings' });
		expect(validateMapValue('{"key": null}')).toEqual({ isValid: false, error: 'All values must be strings' });
		expect(validateMapValue('{"key": {"nested": "object"}}')).toEqual({ isValid: false, error: 'All values must be strings' });
	});

	it('should reject empty keys', () => {
		expect(validateMapValue('{"": "value"}')).toEqual({ isValid: false, error: 'Keys cannot be empty strings' });
		expect(validateMapValue('{"  ": "value"}')).toEqual({ isValid: false, error: 'Keys cannot be empty strings' });
	});

	it('should reject maps with too many entries', () => {
		const largeMap: Record<string, string> = {};
		for (let i = 0; i <= 1000; i++) {
			largeMap[`key${i}`] = `value${i}`;
		}
		expect(validateMapValue(JSON.stringify(largeMap))).toEqual({ isValid: false, error: 'Map cannot have more than 1000 entries' });
	});
});

describe('validateObjectValue', () => {
	it('should validate valid JSON objects', () => {
		expect(validateObjectValue('{"key": "value"}')).toEqual({ isValid: true, error: '' });
		expect(validateObjectValue('{}')).toEqual({ isValid: true, error: '' });
		expect(validateObjectValue('{"nested": {"object": "value"}}')).toEqual({ isValid: true, error: '' });
	});

	it('should validate JSON arrays', () => {
		expect(validateObjectValue('["array", "values"]')).toEqual({ isValid: true, error: '' });
		expect(validateObjectValue('[]')).toEqual({ isValid: true, error: '' });
	});

	it('should validate primitive JSON values', () => {
		expect(validateObjectValue('"string value"')).toEqual({ isValid: true, error: '' });
		expect(validateObjectValue('123')).toEqual({ isValid: true, error: '' });
		expect(validateObjectValue('true')).toEqual({ isValid: true, error: '' });
		expect(validateObjectValue('null')).toEqual({ isValid: true, error: '' });
	});

	it('should handle empty values', () => {
		expect(validateObjectValue('')).toEqual({ isValid: true, error: '' });
		expect(validateObjectValue('   ')).toEqual({ isValid: true, error: '' });
	});

	it('should reject invalid JSON', () => {
		expect(validateObjectValue('{"invalid": json}')).toEqual({ isValid: false, error: expect.stringContaining('Invalid JSON:') });
		expect(validateObjectValue('not json at all')).toEqual({ isValid: false, error: expect.stringContaining('Invalid JSON:') });
		expect(validateObjectValue('{"unclosed": "quote}')).toEqual({ isValid: false, error: expect.stringContaining('Invalid JSON:') });
	});

	it('should reject extremely large JSON', () => {
		const largeJson = '{"data": "' + 'a'.repeat(100001) + '"}';
		expect(validateObjectValue(largeJson)).toEqual({ isValid: false, error: 'JSON object is too large (maximum 100,000 characters)' });
	});
});

describe('validateSessionVariableValue', () => {
	it('should validate String type values', () => {
		expect(validateSessionVariableValue('hello', 'String')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableValue('', 'String', true)).toEqual({ isValid: true, error: '' });
	});

	it('should validate Boolean type values', () => {
		expect(validateSessionVariableValue('true', 'Boolean')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableValue('false', 'Boolean')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableValue('maybe', 'Boolean')).toEqual({ isValid: false, error: 'Must be "true" or "false"' });
	});

	it('should validate Integer type values', () => {
		expect(validateSessionVariableValue('123', 'Integer')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableValue('12.34', 'Integer')).toEqual({ isValid: false, error: 'Must be a valid integer without decimals' });
	});

	it('should validate Float type values', () => {
		expect(validateSessionVariableValue('123.45', 'Float')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableValue('123', 'Float')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableValue('abc', 'Float')).toEqual({ isValid: false, error: 'Must be a valid decimal number' });
	});

	it('should validate Map type values', () => {
		expect(validateSessionVariableValue('{"key": "value"}', 'Map')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableValue('invalid json', 'Map')).toEqual({ isValid: false, error: 'Must be valid JSON' });
	});

	it('should validate Object type values', () => {
		expect(validateSessionVariableValue('{"key": "value"}', 'Object')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableValue('invalid json', 'Object')).toEqual({ isValid: false, error: expect.stringContaining('Invalid JSON:') });
	});

	it('should handle empty values based on allowEmpty parameter', () => {
		expect(validateSessionVariableValue('', 'String', true)).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableValue('', 'String', false)).toEqual({ isValid: false, error: 'Value is required' });
	});

	it('should reject unknown types', () => {
		expect(validateSessionVariableValue('value', 'UnknownType' as SessionVariableType)).toEqual({ isValid: false, error: 'Unknown session variable type' });
	});
});

describe('validateSessionVariableName', () => {
	it('should validate valid session variable names', () => {
		expect(validateSessionVariableName('validName')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableName('_private')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableName('name123')).toEqual({ isValid: true, error: '' });
	});

	it('should reject invalid session variable names', () => {
		expect(validateSessionVariableName('')).toEqual({ isValid: false, error: 'Property name is required' });
		expect(validateSessionVariableName('123name')).toEqual({ isValid: false, error: expect.stringContaining('must start with a letter or underscore') });
		expect(validateSessionVariableName('if')).toEqual({ isValid: false, error: 'Property name cannot be a reserved word' });
	});
});

describe('validateSessionVariableScope', () => {
	it('should validate valid scopes', () => {
		expect(validateSessionVariableScope('Local')).toEqual({ isValid: true, error: '' });
		expect(validateSessionVariableScope('Global')).toEqual({ isValid: true, error: '' });
	});

	it('should reject invalid scopes', () => {
		expect(validateSessionVariableScope('Invalid')).toEqual({ isValid: false, error: 'Scope must be either "Local" or "Global"' });
		expect(validateSessionVariableScope('local')).toEqual({ isValid: false, error: 'Scope must be either "Local" or "Global"' });
		expect(validateSessionVariableScope('')).toEqual({ isValid: false, error: 'Scope must be either "Local" or "Global"' });
	});
});

describe('validateSessionVariable', () => {
	const createSessionVariable = (overrides: Partial<SessionVariable> = {}): SessionVariable => ({
		id: 'test-id',
		name: 'testVariable',
		type: 'String',
		scope: 'Local',
		value: 'test',
		createdAt: new Date(),
		updatedAt: new Date(),
		...overrides
	});

	it('should validate a complete valid session variable', () => {
		const variable = createSessionVariable();
		const result = validateSessionVariable(variable);
		
		expect(result.overall.isValid).toBe(true);
		expect(result.name.isValid).toBe(true);
		expect(result.value.isValid).toBe(true);
		expect(result.scope.isValid).toBe(true);
	});

	it('should detect invalid session variable names', () => {
		const variable = createSessionVariable({ name: '123invalid' });
		const result = validateSessionVariable(variable);
		
		expect(result.overall.isValid).toBe(false);
		expect(result.name.isValid).toBe(false);
		expect(result.name.error).toContain('must start with a letter or underscore');
	});

	it('should detect invalid values', () => {
		const variable = createSessionVariable({ type: 'Integer', value: 'not-a-number' });
		const result = validateSessionVariable(variable);
		
		expect(result.overall.isValid).toBe(false);
		expect(result.value.isValid).toBe(false);
		expect(result.value.error).toContain('Must be a valid integer');
	});

	it('should detect invalid scopes', () => {
		const variable = createSessionVariable({ scope: 'Invalid' as SessionScope });
		const result = validateSessionVariable(variable);
		
		expect(result.overall.isValid).toBe(false);
		expect(result.scope.isValid).toBe(false);
		expect(result.scope.error).toBe('Scope must be either "Local" or "Global"');
	});

	it('should detect duplicate session variable names', () => {
		const variable1 = createSessionVariable({ id: '1', name: 'duplicate' });
		const variable2 = createSessionVariable({ id: '2', name: 'duplicate' });
		const existingVariables = [variable1];
		
		const result = validateSessionVariable(variable2, existingVariables);
		
		expect(result.overall.isValid).toBe(false);
		expect(result.name.isValid).toBe(false);
		expect(result.name.error).toBe('Session variable name already exists');
	});

	it('should handle case-insensitive duplicate detection', () => {
		const variable1 = createSessionVariable({ id: '1', name: 'TestVariable' });
		const variable2 = createSessionVariable({ id: '2', name: 'testvariable' });
		const existingVariables = [variable1];
		
		const result = validateSessionVariable(variable2, existingVariables);
		
		expect(result.overall.isValid).toBe(false);
		expect(result.name.error).toBe('Session variable name already exists');
	});
});

describe('validateSessionVariablesForSubmission', () => {
	const createSessionVariable = (overrides: Partial<SessionVariable> = {}): SessionVariable => ({
		id: `test-id-${Math.random()}`,
		name: 'testVariable',
		type: 'String',
		scope: 'Local',
		value: 'test',
		createdAt: new Date(),
		updatedAt: new Date(),
		...overrides
	});

	it('should validate multiple valid session variables', () => {
		const variables = [
			createSessionVariable({ name: 'var1' }),
			createSessionVariable({ name: 'var2' }),
			createSessionVariable({ name: 'var3' })
		];
		
		const result = validateSessionVariablesForSubmission(variables);
		
		expect(result.isValid).toBe(true);
		expect(Object.keys(result.errors)).toHaveLength(0);
		expect(result.globalErrors).toHaveLength(0);
	});

	it('should detect multiple validation errors', () => {
		const variables = [
			createSessionVariable({ name: '123invalid', value: 'invalid-int', type: 'Integer' }),
			createSessionVariable({ name: 'duplicate' }),
			createSessionVariable({ name: 'duplicate' })
		];
		
		const result = validateSessionVariablesForSubmission(variables);
		
		expect(result.isValid).toBe(false);
		expect(Object.keys(result.errors).length).toBeGreaterThan(0);
	});

	it('should handle empty session variable list', () => {
		const result = validateSessionVariablesForSubmission([]);
		
		expect(result.isValid).toBe(true);
		expect(result.globalErrors).toHaveLength(0);
	});
});

describe('getDefaultValueForSessionVariableType', () => {
	it('should return correct default values for session variable types', () => {
		expect(getDefaultValueForSessionVariableType('String')).toBe('');
		expect(getDefaultValueForSessionVariableType('Boolean')).toBe('false');
		expect(getDefaultValueForSessionVariableType('Integer')).toBe('0');
		expect(getDefaultValueForSessionVariableType('Float')).toBe('0.0');
		expect(getDefaultValueForSessionVariableType('Map')).toBe('{}');
		expect(getDefaultValueForSessionVariableType('Object')).toBe('{}');
	});
});