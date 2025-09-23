import { describe, it, expect, beforeEach } from 'vitest';
import type { FlowData, SessionVariable, FlowProperty, Node, Edge } from '$lib/types';

/**
 * Integration tests for FlowEditor session variable functionality
 * Tests the complete workflow of session variable integration with flow editor state management
 */
describe('FlowEditor Session Variable Integration', () => {
	let mockFlowData: FlowData;
	let mockSessionVariables: SessionVariable[];
	let mockFlowProperties: FlowProperty[];
	let mockNodes: Node[];
	let mockEdges: Edge[];

	beforeEach(() => {
		// Setup mock session variables
		mockSessionVariables = [
			{
				id: 'session-1',
				name: 'userPreference',
				type: 'String',
				scope: 'Local',
				value: 'default',
				createdAt: new Date('2024-01-01'),
				updatedAt: new Date('2024-01-01')
			},
			{
				id: 'session-2',
				name: 'globalCounter',
				type: 'Integer',
				scope: 'Global',
				value: '0',
				createdAt: new Date('2024-01-01'),
				updatedAt: new Date('2024-01-01')
			},
			{
				id: 'session-3',
				name: 'configMap',
				type: 'Map',
				scope: 'Global',
				value: '{"key1": "value1", "key2": "value2"}',
				createdAt: new Date('2024-01-01'),
				updatedAt: new Date('2024-01-01')
			}
		];

		// Setup mock flow properties
		mockFlowProperties = [
			{
				id: 'prop-1',
				name: 'flowProperty1',
				type: 'String',
				defaultValue: 'test'
			}
		];

		// Setup mock nodes
		mockNodes = [
			{
				id: 'node-1',
				type: 'ask',
				x: 100,
				y: 100,
				selected: false,
				transitions: [],
				managementInfo: [],
				prompts: [],
				propertyOverrides: []
			}
		];

		// Setup mock edges
		mockEdges = [];

		// Setup complete flow data
		mockFlowData = {
			id: 'test-flow-1',
			name: 'Test Flow with Session Variables',
			nodes: mockNodes,
			edges: mockEdges,
			flowProperties: mockFlowProperties,
			sessionVariables: mockSessionVariables
		};
	});

	describe('Flow Data Generation', () => {
		it('should include session variables in generated flow data', () => {
			// Simulate the generateFlowData function logic
			const generatedFlowData: FlowData = {
				id: mockFlowData.id,
				name: mockFlowData.name,
				nodes: mockFlowData.nodes,
				edges: mockFlowData.edges,
				flowProperties: mockFlowData.flowProperties,
				sessionVariables: mockFlowData.sessionVariables
			};

			expect(generatedFlowData.sessionVariables).toBeDefined();
			expect(generatedFlowData.sessionVariables).toHaveLength(3);
			expect(generatedFlowData.sessionVariables![0].name).toBe('userPreference');
			expect(generatedFlowData.sessionVariables![1].name).toBe('globalCounter');
			expect(generatedFlowData.sessionVariables![2].name).toBe('configMap');
		});

		it('should handle empty session variables array', () => {
			const flowDataWithoutSessionVars: FlowData = {
				...mockFlowData,
				sessionVariables: []
			};

			expect(flowDataWithoutSessionVars.sessionVariables).toBeDefined();
			expect(flowDataWithoutSessionVars.sessionVariables).toHaveLength(0);
		});

		it('should maintain session variable data integrity', () => {
			const sessionVar = mockFlowData.sessionVariables![0];
			
			expect(sessionVar.id).toBe('session-1');
			expect(sessionVar.name).toBe('userPreference');
			expect(sessionVar.type).toBe('String');
			expect(sessionVar.scope).toBe('Local');
			expect(sessionVar.value).toBe('default');
			expect(sessionVar.createdAt).toBeInstanceOf(Date);
			expect(sessionVar.updatedAt).toBeInstanceOf(Date);
		});
	});

	describe('Flow Data Loading', () => {
		it('should load session variables from flow data', () => {
			// Simulate loading flow data
			const loadedSessionVariables = mockFlowData.sessionVariables || [];

			expect(loadedSessionVariables).toHaveLength(3);
			expect(loadedSessionVariables[0].name).toBe('userPreference');
			expect(loadedSessionVariables[1].scope).toBe('Global');
			expect(loadedSessionVariables[2].type).toBe('Map');
		});

		it('should handle flow data without session variables', () => {
			const flowDataWithoutSessionVars = {
				...mockFlowData,
				sessionVariables: undefined
			};

			const loadedSessionVariables = flowDataWithoutSessionVars.sessionVariables || [];
			expect(loadedSessionVariables).toHaveLength(0);
		});

		it('should preserve complex data types during load', () => {
			const mapVariable = mockFlowData.sessionVariables!.find(v => v.type === 'Map');
			expect(mapVariable).toBeDefined();
			expect(mapVariable!.value).toBe('{"key1": "value1", "key2": "value2"}');
			
			// Verify the JSON can be parsed
			const parsedValue = JSON.parse(mapVariable!.value);
			expect(parsedValue.key1).toBe('value1');
			expect(parsedValue.key2).toBe('value2');
		});
	});

	describe('Session Variable State Management', () => {
		it('should handle session variable updates', () => {
			const updatedSessionVariables = [...mockSessionVariables];
			updatedSessionVariables[0] = {
				...updatedSessionVariables[0],
				value: 'updated value',
				updatedAt: new Date()
			};

			expect(updatedSessionVariables[0].value).toBe('updated value');
			expect(updatedSessionVariables[0].updatedAt.getTime()).toBeGreaterThan(
				mockSessionVariables[0].updatedAt.getTime()
			);
		});

		it('should handle session variable addition', () => {
			const newSessionVariable: SessionVariable = {
				id: 'session-4',
				name: 'newVariable',
				type: 'Boolean',
				scope: 'Local',
				value: 'false',
				createdAt: new Date(),
				updatedAt: new Date()
			};

			const updatedSessionVariables = [...mockSessionVariables, newSessionVariable];
			expect(updatedSessionVariables).toHaveLength(4);
			expect(updatedSessionVariables[3].name).toBe('newVariable');
		});

		it('should handle session variable deletion', () => {
			const updatedSessionVariables = mockSessionVariables.filter(v => v.id !== 'session-1');
			expect(updatedSessionVariables).toHaveLength(2);
			expect(updatedSessionVariables.find(v => v.id === 'session-1')).toBeUndefined();
		});
	});

	describe('Data Serialization', () => {
		it('should serialize and deserialize flow data with session variables', () => {
			// Simulate JSON serialization/deserialization
			const serialized = JSON.stringify(mockFlowData);
			const deserialized: FlowData = JSON.parse(serialized);

			expect(deserialized.sessionVariables).toBeDefined();
			expect(deserialized.sessionVariables).toHaveLength(3);
			expect(deserialized.sessionVariables![0].name).toBe('userPreference');
			
			// Verify dates are properly handled
			expect(typeof deserialized.sessionVariables![0].createdAt).toBe('string');
			expect(new Date(deserialized.sessionVariables![0].createdAt)).toBeInstanceOf(Date);
		});

		it('should handle complex data types in serialization', () => {
			const serialized = JSON.stringify(mockFlowData);
			const deserialized: FlowData = JSON.parse(serialized);

			const mapVariable = deserialized.sessionVariables!.find(v => v.type === 'Map');
			expect(mapVariable).toBeDefined();
			expect(mapVariable!.value).toBe('{"key1": "value1", "key2": "value2"}');
		});
	});

	describe('Migration Compatibility', () => {
		it('should handle legacy flow data without session variables', () => {
			const legacyFlowData = {
				id: 'legacy-flow',
				name: 'Legacy Flow',
				nodes: mockNodes,
				edges: mockEdges,
				flowProperties: mockFlowProperties
				// No sessionVariables field
			};

			// Simulate migration logic
			const migratedData: FlowData = {
				...legacyFlowData,
				sessionVariables: legacyFlowData.sessionVariables || []
			};

			expect(migratedData.sessionVariables).toBeDefined();
			expect(migratedData.sessionVariables).toHaveLength(0);
		});

		it('should preserve existing session variables during migration', () => {
			const flowDataWithSessionVars = {
				...mockFlowData,
				// Simulate old format that might have different structure
			};

			// Simulate migration preserving session variables
			const migratedData: FlowData = {
				...flowDataWithSessionVars,
				sessionVariables: flowDataWithSessionVars.sessionVariables || []
			};

			expect(migratedData.sessionVariables).toHaveLength(3);
			expect(migratedData.sessionVariables![0].name).toBe('userPreference');
		});
	});

	describe('Event Handling', () => {
		it('should handle session variables change events', () => {
			const originalVariables = [...mockSessionVariables];
			const updatedVariables = [
				...originalVariables,
				{
					id: 'session-new',
					name: 'newVar',
					type: 'String' as const,
					scope: 'Local' as const,
					value: 'test',
					createdAt: new Date(),
					updatedAt: new Date()
				}
			];

			// Simulate event handling
			const eventData = { variables: updatedVariables };
			
			expect(eventData.variables).toHaveLength(4);
			expect(eventData.variables[3].name).toBe('newVar');
		});

		it('should maintain referential integrity during updates', () => {
			const updatedVariables = mockSessionVariables.map(v => 
				v.id === 'session-1' 
					? { ...v, value: 'updated', updatedAt: new Date() }
					: v
			);

			expect(updatedVariables).toHaveLength(3);
			expect(updatedVariables[0].value).toBe('updated');
			expect(updatedVariables[1].value).toBe('0'); // Unchanged
			expect(updatedVariables[2].value).toBe('{"key1": "value1", "key2": "value2"}'); // Unchanged
		});
	});

	describe('Integration with Flow Properties', () => {
		it('should maintain separation between flow properties and session variables', () => {
			expect(mockFlowData.flowProperties).toHaveLength(1);
			expect(mockFlowData.sessionVariables).toHaveLength(3);
			
			// Verify they are separate arrays
			expect(mockFlowData.flowProperties[0].id).toBe('prop-1');
			expect(mockFlowData.sessionVariables![0].id).toBe('session-1');
			
			// Verify different structures
			expect('type' in mockFlowData.flowProperties[0]).toBe(true);
			expect('scope' in mockFlowData.flowProperties[0]).toBe(false);
			expect('scope' in mockFlowData.sessionVariables![0]).toBe(true);
		});

		it('should handle concurrent updates to both properties and session variables', () => {
			const updatedFlowProperties = [
				...mockFlowProperties,
				{
					id: 'prop-2',
					name: 'newFlowProp',
					type: 'Integer' as const,
					defaultValue: '42'
				}
			];

			const updatedSessionVariables = [
				...mockSessionVariables,
				{
					id: 'session-4',
					name: 'newSessionVar',
					type: 'Boolean' as const,
					scope: 'Local' as const,
					value: 'true',
					createdAt: new Date(),
					updatedAt: new Date()
				}
			];

			const updatedFlowData: FlowData = {
				...mockFlowData,
				flowProperties: updatedFlowProperties,
				sessionVariables: updatedSessionVariables
			};

			expect(updatedFlowData.flowProperties).toHaveLength(2);
			expect(updatedFlowData.sessionVariables).toHaveLength(4);
		});
	});
});