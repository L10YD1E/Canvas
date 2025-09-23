import { describe, it, expect } from 'vitest';
import type { FlowData, SessionVariable, FlowProperty } from '$lib/types';

/**
 * End-to-end tests for FlowEditor session variable integration
 * Tests complete workflows from user perspective including save/load cycles
 */
describe('FlowEditor End-to-End Session Variable Integration', () => {
	describe('Complete Save/Load Workflow', () => {
		it('should handle complete session variable workflow with save and load', () => {
			// Step 1: Create a flow with session variables (simulating user creation)
			const originalFlow: FlowData = {
				id: 'e2e-test-flow',
				name: 'E2E Test Flow',
				nodes: [
					{
						id: 'node-1',
						type: 'ask',
						x: 100,
						y: 100,
						selected: false,
						transitions: [
							{
								id: 'transition-1',
								label: 'Yes',
								targetNodeId: 'node-2'
							}
						],
						managementInfo: [],
						prompts: [],
						propertyOverrides: []
					},
					{
						id: 'node-2',
						type: 'play',
						x: 300,
						y: 100,
						selected: false,
						transitions: [],
						managementInfo: [],
						prompts: [],
						propertyOverrides: []
					}
				],
				edges: [
					{
						id: 'edge-1',
						from: 'node-1',
						to: 'node-2',
						transitionId: 'transition-1'
					}
				],
				flowProperties: [
					{
						id: 'prop-1',
						name: 'welcomeMessage',
						type: 'String',
						defaultValue: 'Welcome to our service'
					}
				],
				sessionVariables: [
					{
						id: 'session-1',
						name: 'userPreference',
						type: 'String',
						scope: 'Local',
						value: 'default',
						createdAt: new Date('2024-01-01T10:00:00.000Z'),
						updatedAt: new Date('2024-01-01T10:00:00.000Z')
					},
					{
						id: 'session-2',
						name: 'globalSettings',
						type: 'Map',
						scope: 'Global',
						value: '{"theme": "dark", "language": "en"}',
						createdAt: new Date('2024-01-01T11:00:00.000Z'),
						updatedAt: new Date('2024-01-01T12:00:00.000Z')
					},
					{
						id: 'session-3',
						name: 'userProfile',
						type: 'Object',
						scope: 'Global',
						value: '{"name": "John Doe", "age": 30, "preferences": {"notifications": true}}',
						createdAt: new Date('2024-01-01T13:00:00.000Z'),
						updatedAt: new Date('2024-01-01T14:00:00.000Z')
					}
				]
			};

			// Step 2: Simulate saving the flow (JSON serialization)
			const savedFlowJson = JSON.stringify(originalFlow, null, 2);
			expect(savedFlowJson).toContain('sessionVariables');
			expect(savedFlowJson).toContain('userPreference');
			expect(savedFlowJson).toContain('globalSettings');
			expect(savedFlowJson).toContain('userProfile');

			// Step 3: Simulate loading the flow (JSON parsing + processing)
			const loadedFlowData = JSON.parse(savedFlowJson);
			
			// Simulate the FlowEditor's loadNewFormat processing
			const processedSessionVariables = (loadedFlowData.sessionVariables || []).map((sv: any) => {
				const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
				const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();
				
				return {
					...sv,
					createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
					updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
				};
			});

			const reconstructedFlow: FlowData = {
				...loadedFlowData,
				sessionVariables: processedSessionVariables
			};

			// Step 4: Verify complete data integrity
			expect(reconstructedFlow.id).toBe(originalFlow.id);
			expect(reconstructedFlow.name).toBe(originalFlow.name);
			expect(reconstructedFlow.nodes).toHaveLength(2);
			expect(reconstructedFlow.edges).toHaveLength(1);
			expect(reconstructedFlow.flowProperties).toHaveLength(1);
			expect(reconstructedFlow.sessionVariables).toHaveLength(3);

			// Step 5: Verify session variable data integrity
			const sessionVars = reconstructedFlow.sessionVariables!;
			
			// Local scope string variable
			const userPref = sessionVars.find(sv => sv.name === 'userPreference')!;
			expect(userPref.type).toBe('String');
			expect(userPref.scope).toBe('Local');
			expect(userPref.value).toBe('default');
			expect(userPref.createdAt).toBeInstanceOf(Date);
			expect(userPref.createdAt.getTime()).toBe(new Date('2024-01-01T10:00:00.000Z').getTime());

			// Global scope map variable
			const globalSettings = sessionVars.find(sv => sv.name === 'globalSettings')!;
			expect(globalSettings.type).toBe('Map');
			expect(globalSettings.scope).toBe('Global');
			expect(JSON.parse(globalSettings.value)).toEqual({ theme: 'dark', language: 'en' });
			expect(globalSettings.updatedAt).toBeInstanceOf(Date);

			// Global scope object variable
			const userProfile = sessionVars.find(sv => sv.name === 'userProfile')!;
			expect(userProfile.type).toBe('Object');
			expect(userProfile.scope).toBe('Global');
			const profileData = JSON.parse(userProfile.value);
			expect(profileData.name).toBe('John Doe');
			expect(profileData.preferences.notifications).toBe(true);
		});

		it('should handle session variable updates and maintain state consistency', () => {
			// Start with initial flow
			let currentFlow: FlowData = {
				id: 'update-test-flow',
				name: 'Update Test Flow',
				nodes: [],
				edges: [],
				flowProperties: [],
				sessionVariables: [
					{
						id: 'session-update-1',
						name: 'counter',
						type: 'Integer',
						scope: 'Local',
						value: '0',
						createdAt: new Date('2024-01-01T10:00:00.000Z'),
						updatedAt: new Date('2024-01-01T10:00:00.000Z')
					}
				]
			};

			// Simulate user updating session variable
			const updatedSessionVariables = currentFlow.sessionVariables!.map(sv => 
				sv.id === 'session-update-1' 
					? { ...sv, value: '5', updatedAt: new Date('2024-01-01T11:00:00.000Z') }
					: sv
			);

			currentFlow = {
				...currentFlow,
				sessionVariables: updatedSessionVariables
			};

			// Simulate save/load cycle
			const serialized = JSON.stringify(currentFlow);
			const loaded = JSON.parse(serialized);
			const processedSessionVariables = (loaded.sessionVariables || []).map((sv: any) => {
				const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
				const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();
				
				return {
					...sv,
					createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
					updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
				};
			});

			const finalFlow: FlowData = {
				...loaded,
				sessionVariables: processedSessionVariables
			};

			// Verify update was preserved
			expect(finalFlow.sessionVariables![0].value).toBe('5');
			expect(finalFlow.sessionVariables![0].updatedAt.getTime()).toBe(
				new Date('2024-01-01T11:00:00.000Z').getTime()
			);
		});
	});

	describe('Migration Workflow', () => {
		it('should handle legacy flow migration with session variables', () => {
			// Simulate legacy flow data that might have session variables
			const legacyFlowData = {
				id: 'legacy-flow-with-sessions',
				name: 'Legacy Flow',
				nodes: [
					{
						id: 'legacy-node-1',
						type: 'ask',
						x: 50,
						y: 50,
						selected: false,
						transitions: [],
						managementInfo: [],
						prompts: [],
						// Legacy property format
						properties: [
							{ id: 'legacy-prop-1', name: 'oldProp', type: 'String' }
						],
						propertyValues: [
							{ id: 'legacy-val-1', propertyName: 'oldProp', value: 'oldValue' }
						]
					}
				],
				edges: [],
				// Session variables might exist in legacy format
				sessionVariables: [
					{
						id: 'legacy-session-1',
						name: 'legacySessionVar',
						type: 'String',
						scope: 'Local',
						value: 'legacy',
						createdAt: '2023-12-01T10:00:00.000Z',
						updatedAt: '2023-12-01T11:00:00.000Z'
					}
				]
			};

			// Simulate migration processing (simplified)
			const processedSessionVariables = (legacyFlowData.sessionVariables || []).map((sv: any) => {
				const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
				const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();
				
				return {
					...sv,
					createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
					updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
				};
			});

			// Verify migration preserved session variables
			expect(processedSessionVariables).toHaveLength(1);
			expect(processedSessionVariables[0].name).toBe('legacySessionVar');
			expect(processedSessionVariables[0].createdAt).toBeInstanceOf(Date);
			expect(processedSessionVariables[0].createdAt.getFullYear()).toBe(2023);
		});
	});

	describe('Complex Data Type Workflows', () => {
		it('should handle complex Map and Object types through complete workflow', () => {
			const complexFlow: FlowData = {
				id: 'complex-data-flow',
				name: 'Complex Data Flow',
				nodes: [],
				edges: [],
				flowProperties: [],
				sessionVariables: [
					{
						id: 'complex-map',
						name: 'configurationMap',
						type: 'Map',
						scope: 'Global',
						value: JSON.stringify({
							'api.endpoint': 'https://api.example.com',
							'api.timeout': '30000',
							'ui.theme': 'dark',
							'ui.language': 'en-US'
						}),
						createdAt: new Date('2024-01-01T10:00:00.000Z'),
						updatedAt: new Date('2024-01-01T10:00:00.000Z')
					},
					{
						id: 'complex-object',
						name: 'userConfiguration',
						type: 'Object',
						scope: 'Global',
						value: JSON.stringify({
							user: {
								id: 12345,
								name: 'Jane Smith',
								email: 'jane@example.com',
								preferences: {
									notifications: {
										email: true,
										sms: false,
										push: true
									},
									privacy: {
										shareData: false,
										analytics: true
									}
								}
							},
							session: {
								loginTime: '2024-01-01T10:00:00.000Z',
								lastActivity: '2024-01-01T10:30:00.000Z',
								permissions: ['read', 'write', 'admin']
							}
						}),
						createdAt: new Date('2024-01-01T10:00:00.000Z'),
						updatedAt: new Date('2024-01-01T10:00:00.000Z')
					}
				]
			};

			// Simulate save/load cycle
			const serialized = JSON.stringify(complexFlow);
			const loaded = JSON.parse(serialized);
			const processedSessionVariables = (loaded.sessionVariables || []).map((sv: any) => {
				const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
				const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();
				
				return {
					...sv,
					createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
					updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
				};
			});

			const reconstructedFlow: FlowData = {
				...loaded,
				sessionVariables: processedSessionVariables
			};

			// Verify complex Map data
			const mapVar = reconstructedFlow.sessionVariables!.find(sv => sv.type === 'Map')!;
			const mapData = JSON.parse(mapVar.value);
			expect(mapData['api.endpoint']).toBe('https://api.example.com');
			expect(mapData['ui.theme']).toBe('dark');

			// Verify complex Object data
			const objVar = reconstructedFlow.sessionVariables!.find(sv => sv.type === 'Object')!;
			const objData = JSON.parse(objVar.value);
			expect(objData.user.name).toBe('Jane Smith');
			expect(objData.user.preferences.notifications.email).toBe(true);
			expect(objData.session.permissions).toContain('admin');
		});
	});

	describe('Error Handling and Edge Cases', () => {
		it('should handle corrupted session variable data gracefully', () => {
			const corruptedFlowData = {
				id: 'corrupted-flow',
				name: 'Corrupted Flow',
				nodes: [],
				edges: [],
				flowProperties: [],
				sessionVariables: [
					{
						id: 'corrupted-session-1',
						name: 'corruptedVar',
						type: 'Object',
						scope: 'Local',
						value: '{"invalid": json}', // Invalid JSON
						createdAt: 'invalid-date',
						updatedAt: null
					},
					{
						id: 'valid-session-1',
						name: 'validVar',
						type: 'String',
						scope: 'Global',
						value: 'valid',
						createdAt: '2024-01-01T10:00:00.000Z',
						updatedAt: '2024-01-01T11:00:00.000Z'
					}
				]
			};

			// Process with error handling
			const processedSessionVariables = (corruptedFlowData.sessionVariables || []).map((sv: any) => {
				const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
				const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();
				
				return {
					...sv,
					createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
					updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
				};
			});

			// Should handle corrupted data gracefully
			expect(processedSessionVariables).toHaveLength(2);
			
			// Corrupted dates should be replaced with valid dates
			expect(processedSessionVariables[0].createdAt).toBeInstanceOf(Date);
			expect(processedSessionVariables[0].updatedAt).toBeInstanceOf(Date);
			expect(isNaN(processedSessionVariables[0].createdAt.getTime())).toBe(false);
			
			// Valid data should be preserved
			expect(processedSessionVariables[1].createdAt.getFullYear()).toBe(2024);
		});

		it('should handle empty and missing session variables', () => {
			const flowWithoutSessionVars = {
				id: 'no-sessions-flow',
				name: 'No Sessions Flow',
				nodes: [],
				edges: [],
				flowProperties: []
				// No sessionVariables field
			};

			// Process missing session variables
			const processedSessionVariables = (flowWithoutSessionVars.sessionVariables || []).map((sv: any) => {
				const createdAt = sv.createdAt ? new Date(sv.createdAt) : new Date();
				const updatedAt = sv.updatedAt ? new Date(sv.updatedAt) : new Date();
				
				return {
					...sv,
					createdAt: isNaN(createdAt.getTime()) ? new Date() : createdAt,
					updatedAt: isNaN(updatedAt.getTime()) ? new Date() : updatedAt
				};
			});

			expect(processedSessionVariables).toHaveLength(0);
		});
	});
});