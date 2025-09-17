import { describe, it, expect } from 'vitest';
import { validateProperty, validatePropertyOverrides, validatePropertiesForSubmission } from './validation';
import type { FlowProperty, PropertyOverride } from './types';

describe('Validation Integration Tests', () => {
	describe('End-to-end property validation workflow', () => {
		it('should validate a complete property creation workflow', () => {
			// Step 1: Create a new property
			const newProperty: FlowProperty = {
				id: 'prop-1',
				name: 'userAge',
				type: 'Integer',
				defaultValue: '18'
			};

			// Step 2: Validate the property
			const validation = validateProperty(newProperty, []);
			expect(validation.overall.isValid).toBe(true);

			// Step 3: Add it to a list and validate for submission
			const properties = [newProperty];
			const submissionValidation = validatePropertiesForSubmission(properties);
			expect(submissionValidation.isValid).toBe(true);
		});

		it('should prevent saving properties with validation errors', () => {
			// Create properties with various errors
			const properties: FlowProperty[] = [
				{
					id: 'prop-1',
					name: '123invalid', // Invalid name
					type: 'String',
					defaultValue: 'test'
				},
				{
					id: 'prop-2',
					name: 'validName',
					type: 'Integer',
					defaultValue: 'not-a-number' // Invalid default value
				},
				{
					id: 'prop-3',
					name: 'duplicate',
					type: 'String',
					defaultValue: 'test'
				},
				{
					id: 'prop-4',
					name: 'duplicate', // Duplicate name
					type: 'Boolean',
					defaultValue: 'true'
				}
			];

			const validation = validatePropertiesForSubmission(properties);
			expect(validation.isValid).toBe(false);
			expect(Object.keys(validation.errors)).toHaveLength(4);
		});

		it('should validate property overrides workflow', () => {
			// Step 1: Create flow properties
			const flowProperties: FlowProperty[] = [
				{
					id: 'prop-1',
					name: 'userName',
					type: 'String',
					defaultValue: 'Anonymous'
				},
				{
					id: 'prop-2',
					name: 'maxRetries',
					type: 'Integer',
					defaultValue: '3'
				},
				{
					id: 'prop-3',
					name: 'isEnabled',
					type: 'Boolean',
					defaultValue: 'true'
				}
			];

			// Step 2: Create valid overrides
			const validOverrides = [
				{ propertyId: 'prop-1', value: 'John Doe' },
				{ propertyId: 'prop-2', value: '5' },
				{ propertyId: 'prop-3', value: 'false' }
			];

			const validValidation = validatePropertyOverrides(validOverrides, flowProperties);
			expect(validValidation.isValid).toBe(true);

			// Step 3: Create invalid overrides
			const invalidOverrides = [
				{ propertyId: 'prop-1', value: 'Valid String' }, // Valid
				{ propertyId: 'prop-2', value: 'not-a-number' }, // Invalid integer
				{ propertyId: 'prop-3', value: 'maybe' }, // Invalid boolean
				{ propertyId: 'non-existent', value: 'test' } // Non-existent property
			];

			const invalidValidation = validatePropertyOverrides(invalidOverrides, flowProperties);
			expect(invalidValidation.isValid).toBe(false);
			expect(invalidValidation.errors['prop-2']).toContain('Must be a valid integer');
			expect(invalidValidation.errors['prop-3']).toContain('Must be "true" or "false"');
			expect(invalidValidation.errors['non-existent']).toBe('Property not found');
		});

		it('should handle complex validation scenarios', () => {
			// Test edge cases and complex scenarios
			const properties: FlowProperty[] = [
				{
					id: 'prop-1',
					name: '_validPrivate',
					type: 'String',
					defaultValue: ''
				},
				{
					id: 'prop-2',
					name: 'CONSTANT_VALUE',
					type: 'Integer',
					defaultValue: '0'
				},
				{
					id: 'prop-3',
					name: 'mixedCase123',
					type: 'Boolean',
					defaultValue: 'false'
				}
			];

			// All should be valid
			properties.forEach(property => {
				const validation = validateProperty(property, properties);
				expect(validation.overall.isValid).toBe(true);
			});

			// Test submission validation
			const submissionValidation = validatePropertiesForSubmission(properties);
			expect(submissionValidation.isValid).toBe(true);

			// Test overrides with edge cases
			const overrides = [
				{ propertyId: 'prop-1', value: 'a'.repeat(9999) }, // Long but valid string
				{ propertyId: 'prop-2', value: '-2147483648' }, // Minimum integer
				{ propertyId: 'prop-3', value: 'TRUE' } // Case insensitive boolean
			];

			const overrideValidation = validatePropertyOverrides(overrides, properties);
			expect(overrideValidation.isValid).toBe(true);
		});

		it('should validate real-world property scenarios', () => {
			// Simulate a real flow with various property types
			const flowProperties: FlowProperty[] = [
				{
					id: 'user-id',
					name: 'userId',
					type: 'String',
					defaultValue: '',
					description: 'Unique identifier for the user'
				},
				{
					id: 'retry-count',
					name: 'retryCount',
					type: 'Integer',
					defaultValue: '3',
					description: 'Number of retry attempts'
				},
				{
					id: 'debug-mode',
					name: 'debugMode',
					type: 'Boolean',
					defaultValue: 'false',
					description: 'Enable debug logging'
				},
				{
					id: 'api-endpoint',
					name: 'apiEndpoint',
					type: 'String',
					defaultValue: 'https://api.example.com',
					description: 'API endpoint URL'
				}
			];

			// Validate all properties
			const submissionValidation = validatePropertiesForSubmission(flowProperties);
			expect(submissionValidation.isValid).toBe(true);

			// Test various override scenarios
			const scenarios = [
				// Valid overrides
				{
					overrides: [
						{ propertyId: 'user-id', value: 'user-12345' },
						{ propertyId: 'retry-count', value: '5' },
						{ propertyId: 'debug-mode', value: 'true' }
					],
					shouldBeValid: true
				},
				// Invalid integer
				{
					overrides: [
						{ propertyId: 'retry-count', value: '3.5' }
					],
					shouldBeValid: false
				},
				// Invalid boolean
				{
					overrides: [
						{ propertyId: 'debug-mode', value: 'yes' }
					],
					shouldBeValid: false
				},
				// Empty values (should be valid for strings, invalid for required overrides)
				{
					overrides: [
						{ propertyId: 'user-id', value: '' }
					],
					shouldBeValid: false // Empty not allowed for overrides
				}
			];

			scenarios.forEach((scenario, index) => {
				const validation = validatePropertyOverrides(scenario.overrides, flowProperties);
				expect(validation.isValid).toBe(scenario.shouldBeValid, 
					`Scenario ${index + 1} validation result should be ${scenario.shouldBeValid}`);
			});
		});
	});
});