import { describe, it, expect } from 'vitest';

// Test the ObjectEditor logic functions that would be used in the component
describe('ObjectEditor Logic', () => {
	// Initialize JSON value function
	function initializeJsonValue(initialValue: string): string {
		try {
			// Parse and re-stringify to format the JSON nicely
			const parsed = JSON.parse(initialValue);
			return JSON.stringify(parsed, null, 2);
		} catch {
			// If initial value is invalid JSON, start with empty object
			return '{}';
		}
	}

	// JSON validation function
	function validateJson(jsonValue: string): {
		isValid: boolean;
		errors: string[];
		hasValidationErrors: boolean;
	} {
		const errors: string[] = [];
		let isValid = false;
		let hasValidationErrors = false;

		if (!jsonValue.trim()) {
			errors.push('JSON cannot be empty');
			hasValidationErrors = true;
			return { isValid, errors, hasValidationErrors };
		}

		try {
			JSON.parse(jsonValue);
			isValid = true;
		} catch (error) {
			isValid = false;
			hasValidationErrors = true;
			
			if (error instanceof SyntaxError) {
				// Extract line number from error message if possible
				const match = error.message.match(/at position (\d+)/);
				if (match) {
					const position = parseInt(match[1]);
					const lines = jsonValue.substring(0, position).split('\n');
					const lineNumber = lines.length;
					const columnNumber = lines[lines.length - 1].length + 1;
					errors.push(`Invalid JSON syntax at line ${lineNumber}, column ${columnNumber}: ${error.message}`);
				} else {
					errors.push(`Invalid JSON syntax: ${error.message}`);
				}
			} else {
				errors.push('Invalid JSON format');
			}
		}

		return { isValid, errors, hasValidationErrors };
	}

	// Format JSON function
	function formatJson(jsonValue: string): string {
		try {
			const parsed = JSON.parse(jsonValue);
			return JSON.stringify(parsed, null, 2);
		} catch {
			// If JSON is invalid, don't format
			return jsonValue;
		}
	}

	// Minify JSON for storage
	function minifyJson(jsonValue: string): string {
		try {
			const parsed = JSON.parse(jsonValue);
			return JSON.stringify(parsed);
		} catch {
			throw new Error('Cannot minify invalid JSON');
		}
	}

	describe('Initial Value Processing', () => {
		it('should format valid JSON object nicely', () => {
			const initialValue = '{"name":"John","age":30}';
			const result = initializeJsonValue(initialValue);
			
			expect(result).toBe('{\n  "name": "John",\n  "age": 30\n}');
		});

		it('should format nested objects correctly', () => {
			const initialValue = '{"user":{"id":1,"profile":{"email":"john@example.com"}}}';
			const result = initializeJsonValue(initialValue);
			
			expect(result).toBe('{\n  "user": {\n    "id": 1,\n    "profile": {\n      "email": "john@example.com"\n    }\n  }\n}');
		});

		it('should handle arrays in objects', () => {
			const initialValue = '{"items":["apple","banana"],"count":2}';
			const result = initializeJsonValue(initialValue);
			
			expect(result).toBe('{\n  "items": [\n    "apple",\n    "banana"\n  ],\n  "count": 2\n}');
		});

		it('should handle empty object', () => {
			const initialValue = '{}';
			const result = initializeJsonValue(initialValue);
			expect(result).toBe('{}');
		});

		it('should handle invalid JSON by returning empty object', () => {
			const initialValue = 'invalid json';
			const result = initializeJsonValue(initialValue);
			expect(result).toBe('{}');
		});

		it('should handle malformed JSON gracefully', () => {
			const initialValue = '{"name": "John", "age":}';
			const result = initializeJsonValue(initialValue);
			expect(result).toBe('{}');
		});

		it('should handle primitive values by formatting them', () => {
			const initialValue = '"just a string"';
			const result = initializeJsonValue(initialValue);
			expect(result).toBe('"just a string"');
		});

		it('should handle null value', () => {
			const initialValue = 'null';
			const result = initializeJsonValue(initialValue);
			expect(result).toBe('null');
		});

		it('should handle boolean values', () => {
			const initialValue = 'true';
			const result = initializeJsonValue(initialValue);
			expect(result).toBe('true');
		});

		it('should handle number values', () => {
			const initialValue = '42';
			const result = initializeJsonValue(initialValue);
			expect(result).toBe('42');
		});
	});

	describe('JSON Validation', () => {
		it('should validate correct JSON object', () => {
			const jsonValue = '{"name": "John", "age": 30}';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(true);
			expect(result.hasValidationErrors).toBe(false);
			expect(result.errors).toHaveLength(0);
		});

		it('should validate correct JSON array', () => {
			const jsonValue = '["apple", "banana", "cherry"]';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(true);
			expect(result.hasValidationErrors).toBe(false);
			expect(result.errors).toHaveLength(0);
		});

		it('should validate primitive JSON values', () => {
			const primitives = ['"string"', '42', 'true', 'false', 'null'];
			
			primitives.forEach(primitive => {
				const result = validateJson(primitive);
				expect(result.isValid).toBe(true);
				expect(result.hasValidationErrors).toBe(false);
				expect(result.errors).toHaveLength(0);
			});
		});

		it('should reject empty JSON', () => {
			const jsonValue = '';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(false);
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors).toContain('JSON cannot be empty');
		});

		it('should reject whitespace-only JSON', () => {
			const jsonValue = '   \n\t  ';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(false);
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors).toContain('JSON cannot be empty');
		});

		it('should detect syntax errors with helpful messages', () => {
			const jsonValue = '{"name": "John", "age":}';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(false);
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors[0]).toMatch(/Invalid JSON syntax:/);
		});

		it('should handle syntax errors without position information', () => {
			const jsonValue = '{invalid}';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(false);
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors.length).toBeGreaterThan(0);
		});

		it('should handle unclosed objects', () => {
			const jsonValue = '{"name": "John"';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(false);
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors.length).toBeGreaterThan(0);
		});

		it('should handle unclosed arrays', () => {
			const jsonValue = '["apple", "banana"';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(false);
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors.length).toBeGreaterThan(0);
		});

		it('should handle trailing commas', () => {
			const jsonValue = '{"name": "John", "age": 30,}';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(false);
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors.length).toBeGreaterThan(0);
		});

		it('should handle unquoted keys', () => {
			const jsonValue = '{name: "John", age: 30}';
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(false);
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors.length).toBeGreaterThan(0);
		});

		it('should handle single quotes', () => {
			const jsonValue = "{'name': 'John', 'age': 30}";
			const result = validateJson(jsonValue);
			
			expect(result.isValid).toBe(false);
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors.length).toBeGreaterThan(0);
		});
	});

	describe('JSON Formatting', () => {
		it('should format minified JSON with proper indentation', () => {
			const jsonValue = '{"name":"John","age":30,"address":{"street":"123 Main St","city":"Anytown"}}';
			const result = formatJson(jsonValue);
			
			const expected = '{\n  "name": "John",\n  "age": 30,\n  "address": {\n    "street": "123 Main St",\n    "city": "Anytown"\n  }\n}';
			expect(result).toBe(expected);
		});

		it('should format arrays correctly', () => {
			const jsonValue = '["apple","banana","cherry"]';
			const result = formatJson(jsonValue);
			
			const expected = '[\n  "apple",\n  "banana",\n  "cherry"\n]';
			expect(result).toBe(expected);
		});

		it('should not format invalid JSON', () => {
			const jsonValue = '{"name": "John", "age":}';
			const result = formatJson(jsonValue);
			
			expect(result).toBe(jsonValue); // Should return original
		});

		it('should handle already formatted JSON', () => {
			const jsonValue = '{\n  "name": "John",\n  "age": 30\n}';
			const result = formatJson(jsonValue);
			
			expect(result).toBe(jsonValue); // Should be the same
		});

		it('should format complex nested structures', () => {
			const jsonValue = '{"users":[{"id":1,"name":"John","roles":["admin","user"]},{"id":2,"name":"Jane","roles":["user"]}],"meta":{"total":2,"page":1}}';
			const result = formatJson(jsonValue);
			
			// Should be properly formatted with indentation
			expect(result).toContain('  "users": [');
			expect(result).toContain('    {');
			expect(result).toContain('      "id": 1,');
			expect(result).toContain('      "roles": [');
			expect(result).toContain('        "admin",');
		});
	});

	describe('JSON Minification', () => {
		it('should minify formatted JSON', () => {
			const jsonValue = '{\n  "name": "John",\n  "age": 30\n}';
			const result = minifyJson(jsonValue);
			
			expect(result).toBe('{"name":"John","age":30}');
		});

		it('should handle already minified JSON', () => {
			const jsonValue = '{"name":"John","age":30}';
			const result = minifyJson(jsonValue);
			
			expect(result).toBe('{"name":"John","age":30}');
		});

		it('should minify complex nested structures', () => {
			const jsonValue = '{\n  "users": [\n    {\n      "id": 1,\n      "name": "John"\n    }\n  ]\n}';
			const result = minifyJson(jsonValue);
			
			expect(result).toBe('{"users":[{"id":1,"name":"John"}]}');
		});

		it('should throw error for invalid JSON', () => {
			const jsonValue = '{"name": "John", "age":}';
			
			expect(() => minifyJson(jsonValue)).toThrow('Cannot minify invalid JSON');
		});

		it('should preserve data types during minification', () => {
			const jsonValue = '{\n  "string": "text",\n  "number": 42,\n  "boolean": true,\n  "null": null,\n  "array": [1, 2, 3]\n}';
			const result = minifyJson(jsonValue);
			const parsed = JSON.parse(result);
			
			expect(parsed.string).toBe('text');
			expect(parsed.number).toBe(42);
			expect(parsed.boolean).toBe(true);
			expect(parsed.null).toBe(null);
			expect(parsed.array).toEqual([1, 2, 3]);
		});
	});

	describe('Edge Cases', () => {
		it('should handle very large JSON objects', () => {
			const largeObject: any = {};
			for (let i = 0; i < 1000; i++) {
				largeObject[`key${i}`] = `value${i}`;
			}
			const jsonValue = JSON.stringify(largeObject);
			
			const validation = validateJson(jsonValue);
			expect(validation.isValid).toBe(true);
			
			const formatted = formatJson(jsonValue);
			expect(formatted).toContain('"key0": "value0"');
			expect(formatted).toContain('"key999": "value999"');
		});

		it('should handle deeply nested objects', () => {
			let nested: any = {};
			let current = nested;
			for (let i = 0; i < 100; i++) {
				current.level = i;
				current.next = {};
				current = current.next;
			}
			const jsonValue = JSON.stringify(nested);
			
			const validation = validateJson(jsonValue);
			expect(validation.isValid).toBe(true);
			
			const minified = minifyJson(jsonValue);
			expect(minified).toContain('"level":0');
			expect(minified).toContain('"level":99');
		});

		it('should handle unicode characters', () => {
			const jsonValue = '{"emoji": "🎯", "accents": "café naïve", "chinese": "你好"}';
			
			const validation = validateJson(jsonValue);
			expect(validation.isValid).toBe(true);
			
			const formatted = formatJson(jsonValue);
			expect(formatted).toContain('"emoji": "🎯"');
			expect(formatted).toContain('"accents": "café naïve"');
			expect(formatted).toContain('"chinese": "你好"');
		});

		it('should handle escaped characters', () => {
			const jsonValue = '{"quotes": "He said \\"Hello\\"", "newlines": "Line 1\\nLine 2", "tabs": "Col1\\tCol2"}';
			
			const validation = validateJson(jsonValue);
			expect(validation.isValid).toBe(true);
			
			const parsed = JSON.parse(jsonValue);
			expect(parsed.quotes).toBe('He said "Hello"');
			expect(parsed.newlines).toBe('Line 1\nLine 2');
			expect(parsed.tabs).toBe('Col1\tCol2');
		});

		it('should handle numbers with various formats', () => {
			const jsonValue = '{"integer": 42, "float": 3.14, "scientific": 1.23e-4, "negative": -123}';
			
			const validation = validateJson(jsonValue);
			expect(validation.isValid).toBe(true);
			
			const parsed = JSON.parse(jsonValue);
			expect(parsed.integer).toBe(42);
			expect(parsed.float).toBe(3.14);
			expect(parsed.scientific).toBe(1.23e-4);
			expect(parsed.negative).toBe(-123);
		});

		it('should handle mixed data types in arrays', () => {
			const jsonValue = '["string", 42, true, null, {"nested": "object"}, [1, 2, 3]]';
			
			const validation = validateJson(jsonValue);
			expect(validation.isValid).toBe(true);
			
			const parsed = JSON.parse(jsonValue);
			expect(parsed).toHaveLength(6);
			expect(parsed[0]).toBe('string');
			expect(parsed[1]).toBe(42);
			expect(parsed[2]).toBe(true);
			expect(parsed[3]).toBe(null);
			expect(parsed[4]).toEqual({ nested: 'object' });
			expect(parsed[5]).toEqual([1, 2, 3]);
		});

		it('should handle empty strings and whitespace in values', () => {
			const jsonValue = '{"empty": "", "spaces": "   ", "mixed": "  text  "}';
			
			const validation = validateJson(jsonValue);
			expect(validation.isValid).toBe(true);
			
			const parsed = JSON.parse(jsonValue);
			expect(parsed.empty).toBe('');
			expect(parsed.spaces).toBe('   ');
			expect(parsed.mixed).toBe('  text  ');
		});
	});

	describe('Error Message Quality', () => {
		it('should provide helpful error messages for common mistakes', () => {
			const testCases = [
				{ json: '{"name": "John",}', expectedPattern: /syntax/i },
				{ json: '{name: "John"}', expectedPattern: /syntax/i },
				{ json: '{"name": John}', expectedPattern: /syntax/i },
				{ json: '{"name": "John"', expectedPattern: /syntax/i },
				{ json: '', expectedPattern: /empty/i }
			];

			testCases.forEach(({ json, expectedPattern }) => {
				const result = validateJson(json);
				expect(result.hasValidationErrors).toBe(true);
				expect(result.errors.some(error => expectedPattern.test(error))).toBe(true);
			});
		});

		it('should provide helpful error messages for syntax errors', () => {
			const jsonValue = '{\n  "name": "John",\n  "age": \n}';
			const result = validateJson(jsonValue);
			
			expect(result.hasValidationErrors).toBe(true);
			expect(result.errors[0]).toMatch(/Invalid JSON syntax:/);
		});
	});
});