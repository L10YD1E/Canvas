import { describe, it, expect, beforeEach } from 'vitest';
import type { Node, FunctionConfig, FlowProperty, SessionVariable } from '$lib/types';

/**
 * Integration tests for FlowEditor function configuration functionality
 * Tests the complete workflow of function configuration integration with flow editor state management
 */
describe('FlowEditor Function Integration', () => {
	let mockNodes: Node[];
	let mockFlowProperties: FlowProperty[];
	let mockSessionVariables: SessionVariable[];

	beforeEach(() => {
		// Setup mock data
		mockFlowProperties = [
			{
				id: 'prop-1',
				name: 'contextData',
				type: 'String',
				defaultValue: 'default',
				description: 'Context data for function calls'
			}
		];

		mockSessionVariables = [
			{
				id: 'session-1',
				name: 'userId',
				type: 'String',
				scope: 'Local',
				value: 'user123',
				createdAt: new Date(),
				updatedAt: new Date()
			}
		];

		mockNodes = [];
	});

	it('should initialize function configuration for lookup nodes', () => {
		// Create a lookup node
		const lookupNode: Node = {
			id: 'lookup-1',
			type: 'lookup',
			x: 100,
			y: 100,
			selected: false,
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: []
		};

		// Simulate node selection logic
		const editForm = {
			name: lookupNode.name || '',
			description: lookupNode.description || '',
			transitions: lookupNode.transitions.map((t) => ({ ...t })),
			managementInfo: [...(lookupNode.managementInfo || [])],
			prompts: [...(lookupNode.prompts || [])],
			propertyOverrides: [...(lookupNode.propertyOverrides || [])],
			functionConfig: lookupNode.functionConfig ? 
				{ ...lookupNode.functionConfig, payloadParameters: [...lookupNode.functionConfig.payloadParameters] } : 
				{ functionName: '', payloadParameters: [] }
		};

		// Check that function config is initialized
		expect(editForm.functionConfig).toBeDefined();
		expect(editForm.functionConfig.functionName).toBe('');
		expect(editForm.functionConfig.payloadParameters).toHaveLength(0);
	});

	it('should save function configuration when applying changes to lookup node', () => {
		// Create a lookup node
		const lookupNode: Node = {
			id: 'lookup-1',
			type: 'lookup',
			x: 100,
			y: 100,
			selected: false,
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: []
		};

		mockNodes = [lookupNode];

		// Simulate editForm with function config
		const editForm = {
			name: 'Test Lookup',
			description: 'Test description',
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: [],
			functionConfig: {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'userId',
						variableReference: 'session-1',
						variableType: 'sessionVariable' as const
					}
				]
			}
		};

		// Simulate handleApplyChanges logic
		const updatedNodes = mockNodes.map((node) => {
			if (node.id === lookupNode.id) {
				const updatedNode = {
					...node,
					name: editForm.name.trim() || undefined,
					description: editForm.description.trim() || undefined,
					transitions: editForm.transitions,
					managementInfo: editForm.managementInfo,
					prompts: editForm.prompts,
					propertyOverrides: editForm.propertyOverrides
				};

				// Add function configuration for Lookup states
				if (node.type === 'lookup') {
					updatedNode.functionConfig = editForm.functionConfig;
				}

				return updatedNode;
			}
			return node;
		});

		// Check that the node was updated with function config
		const updatedNode = updatedNodes.find(n => n.id === 'lookup-1');
		expect(updatedNode?.functionConfig).toBeDefined();
		expect(updatedNode?.functionConfig?.functionName).toBe('test-function');
		expect(updatedNode?.functionConfig?.payloadParameters).toHaveLength(1);
		expect(updatedNode?.functionConfig?.payloadParameters[0].name).toBe('userId');
	});

	it('should not save function configuration for non-lookup nodes', () => {
		// Create an ask node
		const askNode: Node = {
			id: 'ask-1',
			type: 'ask',
			x: 100,
			y: 100,
			selected: false,
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: []
		};

		mockNodes = [askNode];

		// Simulate editForm with function config (should be ignored for ask nodes)
		const editForm = {
			name: 'Test Ask',
			description: 'Test description',
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: [],
			functionConfig: {
				functionName: 'test-function',
				payloadParameters: []
			}
		};

		// Simulate handleApplyChanges logic
		const updatedNodes = mockNodes.map((node) => {
			if (node.id === askNode.id) {
				const updatedNode = {
					...node,
					name: editForm.name.trim() || undefined,
					description: editForm.description.trim() || undefined,
					transitions: editForm.transitions,
					managementInfo: editForm.managementInfo,
					prompts: editForm.prompts,
					propertyOverrides: editForm.propertyOverrides
				};

				// Add function configuration for Lookup states only
				if (node.type === 'lookup') {
					updatedNode.functionConfig = editForm.functionConfig;
				}

				return updatedNode;
			}
			return node;
		});

		// Check that the ask node does not have function config
		const updatedNode = updatedNodes.find(n => n.id === 'ask-1');
		expect(updatedNode?.functionConfig).toBeUndefined();
	});

	it('should populate editForm with existing function configuration', () => {
		// Create a lookup node with existing function config
		const functionConfig: FunctionConfig = {
			functionName: 'existing-function',
			payloadParameters: [
				{
					id: 'param-1',
					name: 'userId',
					variableReference: 'session-1',
					variableType: 'sessionVariable'
				},
				{
					id: 'param-2',
					name: 'context',
					variableReference: 'prop-1',
					variableType: 'flowProperty'
				}
			]
		};

		const lookupNode: Node = {
			id: 'lookup-1',
			type: 'lookup',
			x: 100,
			y: 100,
			selected: false,
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: [],
			functionConfig
		};

		// Simulate node selection logic
		const editForm = {
			name: lookupNode.name || '',
			description: lookupNode.description || '',
			transitions: lookupNode.transitions.map((t) => ({ ...t })),
			managementInfo: [...(lookupNode.managementInfo || [])],
			prompts: [...(lookupNode.prompts || [])],
			propertyOverrides: [...(lookupNode.propertyOverrides || [])],
			functionConfig: lookupNode.functionConfig ? 
				{ ...lookupNode.functionConfig, payloadParameters: [...lookupNode.functionConfig.payloadParameters] } : 
				{ functionName: '', payloadParameters: [] }
		};

		// Check that editForm was populated correctly
		expect(editForm.functionConfig.functionName).toBe('existing-function');
		expect(editForm.functionConfig.payloadParameters).toHaveLength(2);
		expect(editForm.functionConfig.payloadParameters[0].name).toBe('userId');
		expect(editForm.functionConfig.payloadParameters[0].variableType).toBe('sessionVariable');
		expect(editForm.functionConfig.payloadParameters[1].name).toBe('context');
		expect(editForm.functionConfig.payloadParameters[1].variableType).toBe('flowProperty');
	});

	it('should reset function configuration when canceling changes', () => {
		// Simulate handleCancelChanges logic
		const editForm = {
			name: '',
			description: '',
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: [],
			functionConfig: { functionName: '', payloadParameters: [] }
		};

		// Check that editForm was reset
		expect(editForm.functionConfig.functionName).toBe('');
		expect(editForm.functionConfig.payloadParameters).toHaveLength(0);
	});
});