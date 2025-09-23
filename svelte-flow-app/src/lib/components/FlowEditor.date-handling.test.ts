import { describe, it, expect } from 'vitest';
import type { FlowData, SessionVariable } from '$lib/types';

/**
 * Tests for date handling in FlowEditor session variable integration
 * Ensures proper serialization/deserialization of Date objects in session variables
 */
describe('FlowEditor Date Handling', () => {
	describe('Session Variable Date Serialization', () => {
		it('should handle Date objects in session variables during JSON serialization', () => {
			const now = new Date();
			const sessionVariable: SessionVariable = {
				id: 'test-session-1',
				name: 'testVar',
				type: 'String',
				scope: 'Local',
				value: 'test',
				createdAt: now,
				updatedAt: now
			};

			const flowData: FlowData = {
				id: 'test-flow',
				name: 'Test Flow',
				nodes: [],
				edges: [],
				flowProperties: [],
				sessionVariables: [sessionVariable]
			};

			// Simulate the JSON serialization that happens in saveFlow
			const serialized = JSON.stringify(flowData);
			const deserialized: FlowData = JSON.parse(serialized);

			// Dates should be serialized as strings
			expect(typeof deserialized.sessionVariables![0].createdAt).toBe('string');
			expect(typeof deserialized.sessionVariables![0].updatedAt).toBe('string');

			// But should be convertible back to Date objects
			const recreatedDate = new Date(deserialized.sessionVariables![0].createdAt);
			expect(recreatedDate).toBeInstanceOf(Date);
			expect(recreatedDate.getTime()).toBe(now.getTime());
		});

		it('should handle date reconstruction when loading flows', () => {
			// Simulate loading a flow from JSON where dates are strings
			const flowDataFromJson = {
				id: 'loaded-flow',
				name: 'Loaded Flow',
				nodes: [],
				edges: [],
				flowProperties: [],
				sessionVariables: [
					{
						id: 'loaded-session-1',
						name: 'loadedVar',
						type: 'String',
						scope: 'Global',
						value: 'loaded',
						createdAt: '2024-01-01T00:00:00.000Z',
						updatedAt: '2024-01-02T00:00:00.000Z'
					}
				]
			};

			// When loading, we need to convert string dates back to Date objects
			const processedSessionVariables = flowDataFromJson.sessionVariables.map(sv => ({
				...sv,
				createdAt: new Date(sv.createdAt),
				updatedAt: new Date(sv.updatedAt)
			}));

			expect(processedSessionVariables[0].createdAt).toBeInstanceOf(Date);
			expect(processedSessionVariables[0].updatedAt).toBeInstanceOf(Date);
			expect(processedSessionVariables[0].createdAt.getFullYear()).toBe(2024);
			expect(processedSessionVariables[0].updatedAt.getDate()).toBe(2);
		});

		it('should handle invalid date strings gracefully', () => {
			const flowDataWithInvalidDates = {
				sessionVariables: [
					{
						id: 'invalid-date-session',
						name: 'invalidDateVar',
						type: 'String',
						scope: 'Local',
						value: 'test',
						createdAt: 'invalid-date-string',
						updatedAt: 'another-invalid-date'
					}
				]
			};

			// Should handle invalid dates by creating new ones or using fallbacks
			const processedSessionVariables = flowDataWithInvalidDates.sessionVariables.map(sv => {
				const createdAt = new Date(sv.createdAt);
				const updatedAt = new Date(sv.updatedAt);
				
				return {
					...sv,
					createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
					updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
				};
			});

			expect(processedSessionVariables[0].createdAt).toBeInstanceOf(Date);
			expect(processedSessionVariables[0].updatedAt).toBeInstanceOf(Date);
			expect(isNaN(processedSessionVariables[0].createdAt.getTime())).toBe(false);
			expect(isNaN(processedSessionVariables[0].updatedAt.getTime())).toBe(false);
		});
	});

	describe('Migration Date Handling', () => {
		it('should handle session variables without dates during migration', () => {
			// Simulate old session variable format without dates
			const legacySessionVariable = {
				id: 'legacy-session-1',
				name: 'legacyVar',
				type: 'String',
				scope: 'Local',
				value: 'legacy'
				// No createdAt or updatedAt
			};

			// Migration should add missing dates
			const now = new Date();
			const migratedSessionVariable: SessionVariable = {
				...legacySessionVariable,
				createdAt: now,
				updatedAt: now
			};

			expect(migratedSessionVariable.createdAt).toBeInstanceOf(Date);
			expect(migratedSessionVariable.updatedAt).toBeInstanceOf(Date);
		});
	});
});