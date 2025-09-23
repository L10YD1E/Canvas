import { describe, it, expect } from 'vitest';

// Test the MapEditor logic functions that would be used in the component
describe('MapEditor Logic', () => {
	// Helper interface for testing
	interface MapEntry {
		id: string;
		key: string;
		value: string;
	}

	// Parse initial value function
	function parseInitialValue(initialValue: string): MapEntry[] {
		try {
			const parsed = JSON.parse(initialValue);
			if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
				return Object.entries(parsed).map(([key, value], index) => ({
					id: `entry-${Date.now()}-${index}`,
					key,
					value: String(value)
				}));
			} else {
				return [];
			}
		} catch {
			return [];
		}
	}

	// Validation function
	function validateEntries(entries: MapEntry[]): { [entryId: string]: string } {
		const validationErrors: { [entryId: string]: string } = {};
		const keys = new Set<string>();
		
		entries.forEach(entry => {
			const errors: string[] = [];
			
			// Check for empty key
			if (!entry.key.trim()) {
				errors.push('Key cannot be empty');
			}
			
			// Check for duplicate keys
			if (entry.key.trim() && keys.has(entry.key.trim())) {
				errors.push('Key must be unique');
			}
			
			if (entry.key.trim()) {
				keys.add(entry.key.trim());
			}
			
			if (errors.length > 0) {
				validationErrors[entry.id] = errors.join(', ');
			}
		});
		
		return validationErrors;
	}

	// Serialization function
	function serializeEntries(entries: MapEntry[]): string {
		const mapObject: { [key: string]: string } = {};
		entries.forEach(entry => {
			if (entry.key.trim()) {
				mapObject[entry.key.trim()] = entry.value;
			}
		});
		return JSON.stringify(mapObject);
	}

	describe('Initial Value Parsing', () => {
		it('should parse valid JSON object into entries', () => {
			const initialValue = '{"key1": "value1", "key2": "value2"}';
			const entries = parseInitialValue(initialValue);
			
			expect(entries).toHaveLength(2);
			expect(entries[0].key).toBe('key1');
			expect(entries[0].value).toBe('value1');
			expect(entries[1].key).toBe('key2');
			expect(entries[1].value).toBe('value2');
		});

		it('should handle empty object', () => {
			const initialValue = '{}';
			const entries = parseInitialValue(initialValue);
			expect(entries).toHaveLength(0);
		});

		it('should handle invalid JSON gracefully', () => {
			const initialValue = 'invalid json';
			const entries = parseInitialValue(initialValue);
			expect(entries).toHaveLength(0);
		});

		it('should handle non-object JSON gracefully', () => {
			const initialValue = '["array", "values"]';
			const entries = parseInitialValue(initialValue);
			expect(entries).toHaveLength(0);
		});

		it('should handle null value gracefully', () => {
			const initialValue = 'null';
			const entries = parseInitialValue(initialValue);
			expect(entries).toHaveLength(0);
		});

		it('should convert non-string values to strings', () => {
			const initialValue = '{"key1": 123, "key2": true, "key3": null}';
			const entries = parseInitialValue(initialValue);
			
			expect(entries).toHaveLength(3);
			expect(entries[0].value).toBe('123');
			expect(entries[1].value).toBe('true');
			expect(entries[2].value).toBe('null');
		});
	});

	describe('Validation Logic', () => {
		it('should validate entries with no errors', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'key1', value: 'value1' },
				{ id: '2', key: 'key2', value: 'value2' }
			];
			
			const errors = validateEntries(entries);
			expect(Object.keys(errors)).toHaveLength(0);
		});

		it('should detect empty keys', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: '', value: 'value1' },
				{ id: '2', key: '   ', value: 'value2' }
			];
			
			const errors = validateEntries(entries);
			expect(errors['1']).toBe('Key cannot be empty');
			expect(errors['2']).toBe('Key cannot be empty');
		});

		it('should detect duplicate keys', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'duplicate', value: 'value1' },
				{ id: '2', key: 'duplicate', value: 'value2' }
			];
			
			const errors = validateEntries(entries);
			expect(errors['2']).toBe('Key must be unique');
		});

		it('should detect duplicate keys after trimming', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'duplicate', value: 'value1' },
				{ id: '2', key: '  duplicate  ', value: 'value2' }
			];
			
			const errors = validateEntries(entries);
			expect(errors['2']).toBe('Key must be unique');
		});

		it('should combine multiple errors', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: '', value: 'value1' },
				{ id: '2', key: '', value: 'value2' }
			];
			
			const errors = validateEntries(entries);
			expect(errors['1']).toBe('Key cannot be empty');
			expect(errors['2']).toBe('Key cannot be empty');
		});

		it('should allow empty values', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'key1', value: '' },
				{ id: '2', key: 'key2', value: '   ' }
			];
			
			const errors = validateEntries(entries);
			expect(Object.keys(errors)).toHaveLength(0);
		});
	});

	describe('Serialization Logic', () => {
		it('should serialize entries correctly', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'key1', value: 'value1' },
				{ id: '2', key: 'key2', value: 'value2' }
			];
			
			const result = serializeEntries(entries);
			expect(result).toBe('{"key1":"value1","key2":"value2"}');
		});

		it('should handle empty values', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'keyWithEmptyValue', value: '' }
			];
			
			const result = serializeEntries(entries);
			expect(result).toBe('{"keyWithEmptyValue":""}');
		});

		it('should trim whitespace from keys', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: '  trimmedKey  ', value: 'value' }
			];
			
			const result = serializeEntries(entries);
			expect(result).toBe('{"trimmedKey":"value"}');
		});

		it('should skip entries with empty keys', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'validKey', value: 'value1' },
				{ id: '2', key: '', value: 'value2' },
				{ id: '3', key: '   ', value: 'value3' }
			];
			
			const result = serializeEntries(entries);
			expect(result).toBe('{"validKey":"value1"}');
		});

		it('should handle special characters in values', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'key1', value: 'value with "quotes" and \n newlines' }
			];
			
			const result = serializeEntries(entries);
			const parsed = JSON.parse(result);
			expect(parsed.key1).toBe('value with "quotes" and \n newlines');
		});

		it('should preserve value order based on entry order', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'z', value: 'last' },
				{ id: '2', key: 'a', value: 'first' }
			];
			
			const result = serializeEntries(entries);
			expect(result).toBe('{"z":"last","a":"first"}');
		});
	});

	describe('Edge Cases', () => {
		it('should handle entries with same trimmed key but different original keys', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: 'key', value: 'value1' },
				{ id: '2', key: ' key ', value: 'value2' }
			];
			
			const errors = validateEntries(entries);
			expect(errors['2']).toBe('Key must be unique');
			
			const result = serializeEntries(entries);
			expect(result).toBe('{"key":"value2"}'); // Last one wins after trimming
		});

		it('should handle very long keys and values', () => {
			const longKey = 'a'.repeat(1000);
			const longValue = 'b'.repeat(1000);
			const entries: MapEntry[] = [
				{ id: '1', key: longKey, value: longValue }
			];
			
			const errors = validateEntries(entries);
			expect(Object.keys(errors)).toHaveLength(0);
			
			const result = serializeEntries(entries);
			const parsed = JSON.parse(result);
			expect(parsed[longKey]).toBe(longValue);
		});

		it('should handle unicode characters', () => {
			const entries: MapEntry[] = [
				{ id: '1', key: '🔑', value: '🎯' },
				{ id: '2', key: 'café', value: 'naïve' }
			];
			
			const errors = validateEntries(entries);
			expect(Object.keys(errors)).toHaveLength(0);
			
			const result = serializeEntries(entries);
			const parsed = JSON.parse(result);
			expect(parsed['🔑']).toBe('🎯');
			expect(parsed['café']).toBe('naïve');
		});
	});
});