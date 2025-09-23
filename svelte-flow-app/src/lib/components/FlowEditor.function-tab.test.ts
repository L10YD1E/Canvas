import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent, screen, waitFor } from '@testing-library/svelte';
import FlowEditor from './FlowEditor.svelte';
import type { FlowData, Node, FunctionConfig, SessionVariable, FlowProperty } from '$lib/types';

/**
 * Integration tests for FlowEditor function tab functionality
 * Tests the complete workflow of function tab integration with flow editor state management
 */
describe('FlowEditor Function Tab Integration', () => {
	let mockFlowData: FlowData;
	let mockSessionVariables: SessionVariable[];
	let mockFlowProperties: FlowProperty[];
	let mockLookupNode: Node;
	let mockAskNode: Node;

	beforeEach(() => {
		// Setup mock session variables
		mockSessionVariables = [
			{
				id: 'session-1',
				name: 'userId',
				type: 'String',
				scope: 'Local',
				value: 'user123',
				description: 'User identifier',
				createdAt: new Date(),
				updatedAt: new Date()
			},
			{
				id: 'session-2',
				name: 'userEmail',
				type: 'String',
				scope: 'Global',
				value: 'user@example.com',
				createdAt: new Date(),
				updatedAt: new Date()
			}
		];

		// Setup mock flow properties
		mockFlowProperties = [
			{
				id: 'prop-1',
				name: 'contextData',
				type: 'String',
				defaultValue: 'default-context',
				description: 'Context information'
			},
			{
				id: 'prop-2',
				name: 'maxRetries',
				type: 'Integer',
				defaultValue: '3'
			}
		];

		// Setup mock lookup node
		mockLookupNode = {
			id: 'lookup-1',
			type: 'lookup',
			name: 'Test Lookup',
			description: 'Test lookup node',
			x: 100,
			y: 100,
			selected: false,
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: []
		};

		// Setup mock ask node
		mockAskNode = {
			id: 'ask-1',
			type: 'ask',
			name: 'Test Ask',
			description: 'Test ask node',
			x: 200,
			y: 200,
			selected: false,
			transitions: [],
			managementInfo: [],
			prompts: [],
			propertyOverrides: []
		};

		// Setup complete flow data
		mockFlowData = {
			id: 'test-flow-1',
			name: 'Test Flow',
			nodes: [mockLookupNode, mockAskNode],
			edges: [],
			flowProperties: mockFlowProperties,
			sessionVariables: mockSessionVariables
		};
	});

	describe('Function Tab Visibility', () => {
		it('should show Function tab when editing a Lookup state', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Simulate selecting the lookup node
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			// Should show Function tab for lookup nodes
			expect(screen.getByText('Function')).toBeInTheDocument();
		});

		it('should not show Function tab when editing non-Lookup states', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Simulate selecting the ask node
			const askNodeElement = screen.getByText('Test Ask');
			await fireEvent.click(askNodeElement);

			// Should not show Function tab for non-lookup nodes
			expect(screen.queryByText('Function')).not.toBeInTheDocument();
		});

		it('should not show Function tab when no node is selected', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// No node selected initially
			expect(screen.queryByText('Function')).not.toBeInTheDocument();
		});

		it('should show Function tab alongside other tabs for Lookup states', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Simulate selecting the lookup node
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			// Should show all tabs including Function tab
			expect(screen.getByText('State Information')).toBeInTheDocument();
			expect(screen.getByText('Transitions')).toBeInTheDocument();
			expect(screen.getByText('Management Information')).toBeInTheDocument();
			expect(screen.getByText('Property Overrides')).toBeInTheDocument();
			expect(screen.getByText('Prompts')).toBeInTheDocument();
			expect(screen.getByText('Function')).toBeInTheDocument();
		});
	});

	describe('Tab Switching and Content Display', () => {
		it('should switch to Function tab when clicked', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			// Click Function tab
			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			// Should show function configuration content
			expect(screen.getByText('Function Configuration')).toBeInTheDocument();
			expect(screen.getByText('Payload Configuration')).toBeInTheDocument();
		});

		it('should display FunctionConfiguration component in Function tab', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node and switch to Function tab
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);
			
			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			// Should show function name input
			expect(screen.getByLabelText('Function Name')).toBeInTheDocument();
			expect(screen.getByText('+ Add Parameter')).toBeInTheDocument();
		});

		it('should pass correct props to FunctionConfiguration component', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node and switch to Function tab
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);
			
			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			// Add a parameter to test variable selection
			const addButton = screen.getByText('+ Add Parameter');
			await fireEvent.click(addButton);

			// Should show session variables and flow properties in dropdowns
			expect(screen.getByText('userId (String, Local)')).toBeInTheDocument();
			expect(screen.getByText('userEmail (String, Global)')).toBeInTheDocument();
		});

		it('should maintain tab state when switching between tabs', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			// Switch to Function tab and make changes
			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			const functionNameInput = screen.getByLabelText('Function Name');
			await fireEvent.input(functionNameInput, { target: { value: 'test-function' } });

			// Switch to another tab
			const stateInfoTab = screen.getByText('State Information');
			await fireEvent.click(stateInfoTab);

			// Switch back to Function tab
			await fireEvent.click(functionTab);

			// Function name should be preserved
			expect(screen.getByDisplayValue('test-function')).toBeInTheDocument();
		});
	});

	describe('Configuration Persistence in EditForm', () => {
		it('should initialize empty function config for new lookup nodes', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node without function config
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			// Should show empty function configuration
			const functionNameInput = screen.getByLabelText('Function Name') as HTMLInputElement;
			expect(functionNameInput.value).toBe('');
			expect(screen.getByText('0 parameters')).toBeInTheDocument();
		});

		it('should populate editForm with existing function configuration', async () => {
			// Add function config to lookup node
			const lookupNodeWithConfig: Node = {
				...mockLookupNode,
				functionConfig: {
					functionName: 'existing-function',
					payloadParameters: [
						{
							id: 'param-1',
							name: 'userId',
							variableReference: 'session-1',
							variableType: 'sessionVariable'
						}
					]
				}
			};

			const flowDataWithConfig: FlowData = {
				...mockFlowData,
				nodes: [lookupNodeWithConfig, mockAskNode]
			};

			render(FlowEditor, {
				props: {
					flowData: flowDataWithConfig,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node with existing config
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			// Should show existing function configuration
			expect(screen.getByDisplayValue('existing-function')).toBeInTheDocument();
			expect(screen.getByText('1 parameters')).toBeInTheDocument();
			expect(screen.getByDisplayValue('userId')).toBeInTheDocument();
		});

		it('should update editForm when function configuration changes', async () => {
			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			// Make changes to function configuration
			const functionNameInput = screen.getByLabelText('Function Name');
			await fireEvent.input(functionNameInput, { target: { value: 'updated-function' } });

			const addButton = screen.getByText('+ Add Parameter');
			await fireEvent.click(addButton);

			// Changes should be reflected in the form
			expect(screen.getByDisplayValue('updated-function')).toBeInTheDocument();
			expect(screen.getByText('1 parameters')).toBeInTheDocument();
		});

		it('should preserve function configuration when switching between nodes', async () => {
			// Add another lookup node
			const secondLookupNode: Node = {
				id: 'lookup-2',
				type: 'lookup',
				name: 'Second Lookup',
				x: 300,
				y: 300,
				selected: false,
				transitions: [],
				managementInfo: [],
				prompts: [],
				propertyOverrides: []
			};

			const flowDataWithTwoLookups: FlowData = {
				...mockFlowData,
				nodes: [mockLookupNode, secondLookupNode, mockAskNode]
			};

			render(FlowEditor, {
				props: {
					flowData: flowDataWithTwoLookups,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Configure first lookup node
			const firstLookupElement = screen.getByText('Test Lookup');
			await fireEvent.click(firstLookupElement);

			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			const functionNameInput = screen.getByLabelText('Function Name');
			await fireEvent.input(functionNameInput, { target: { value: 'first-function' } });

			// Switch to second lookup node
			const secondLookupElement = screen.getByText('Second Lookup');
			await fireEvent.click(secondLookupElement);

			// Should show empty config for second node
			expect(screen.getByDisplayValue('')).toBeInTheDocument();

			// Switch back to first lookup node
			await fireEvent.click(firstLookupElement);
			await fireEvent.click(functionTab);

			// Should preserve first node's configuration
			expect(screen.getByDisplayValue('first-function')).toBeInTheDocument();
		});
	});

	describe('Apply/Cancel Operations with Function Config', () => {
		it('should save function configuration when applying changes', async () => {
			const onFlowChange = vi.fn();

			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange,
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node and configure function
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			const functionNameInput = screen.getByLabelText('Function Name');
			await fireEvent.input(functionNameInput, { target: { value: 'applied-function' } });

			const addButton = screen.getByText('+ Add Parameter');
			await fireEvent.click(addButton);

			const paramNameInput = screen.getByLabelText('Parameter Name');
			await fireEvent.input(paramNameInput, { target: { value: 'testParam' } });

			const variableSelect = screen.getByLabelText('Select Variable');
			await fireEvent.change(variableSelect, { target: { value: 'session-1' } });

			// Apply changes
			const applyButton = screen.getByText('Apply');
			await fireEvent.click(applyButton);

			// Should call onFlowChange with updated node
			expect(onFlowChange).toHaveBeenCalled();
			const updatedFlowData = onFlowChange.mock.calls[0][0];
			const updatedNode = updatedFlowData.nodes.find((n: Node) => n.id === 'lookup-1');
			
			expect(updatedNode.functionConfig).toBeDefined();
			expect(updatedNode.functionConfig.functionName).toBe('applied-function');
			expect(updatedNode.functionConfig.payloadParameters).toHaveLength(1);
			expect(updatedNode.functionConfig.payloadParameters[0].name).toBe('testParam');
		});

		it('should not save function configuration for non-lookup nodes', async () => {
			const onFlowChange = vi.fn();

			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange,
					onSessionVariableChange: vi.fn()
				}
			});

			// Select ask node
			const askNodeElement = screen.getByText('Test Ask');
			await fireEvent.click(askNodeElement);

			// Make changes to state information
			const nameInput = screen.getByLabelText('Name');
			await fireEvent.input(nameInput, { target: { value: 'Updated Ask' } });

			// Apply changes
			const applyButton = screen.getByText('Apply');
			await fireEvent.click(applyButton);

			// Should call onFlowChange but without function config
			expect(onFlowChange).toHaveBeenCalled();
			const updatedFlowData = onFlowChange.mock.calls[0][0];
			const updatedNode = updatedFlowData.nodes.find((n: Node) => n.id === 'ask-1');
			
			expect(updatedNode.functionConfig).toBeUndefined();
			expect(updatedNode.name).toBe('Updated Ask');
		});

		it('should reset function configuration when canceling changes', async () => {
			// Start with a lookup node that has existing function config
			const lookupNodeWithConfig: Node = {
				...mockLookupNode,
				functionConfig: {
					functionName: 'original-function',
					payloadParameters: [
						{
							id: 'param-1',
							name: 'originalParam',
							variableReference: 'session-1',
							variableType: 'sessionVariable'
						}
					]
				}
			};

			const flowDataWithConfig: FlowData = {
				...mockFlowData,
				nodes: [lookupNodeWithConfig, mockAskNode]
			};

			render(FlowEditor, {
				props: {
					flowData: flowDataWithConfig,
					onFlowChange: vi.fn(),
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node and modify function config
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			const functionNameInput = screen.getByLabelText('Function Name');
			await fireEvent.input(functionNameInput, { target: { value: 'modified-function' } });

			// Cancel changes
			const cancelButton = screen.getByText('Cancel');
			await fireEvent.click(cancelButton);

			// Re-select the node to check if changes were reverted
			await fireEvent.click(lookupNodeElement);
			await fireEvent.click(functionTab);

			// Should show original function configuration
			expect(screen.getByDisplayValue('original-function')).toBeInTheDocument();
			expect(screen.getByDisplayValue('originalParam')).toBeInTheDocument();
		});

		it('should prevent saving when function configuration has validation errors', async () => {
			const onFlowChange = vi.fn();

			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange,
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node and create invalid function config
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			// Set invalid function name
			const functionNameInput = screen.getByLabelText('Function Name');
			await fireEvent.input(functionNameInput, { target: { value: 'invalid function name' } });

			// Add duplicate parameters
			const addButton = screen.getByText('+ Add Parameter');
			await fireEvent.click(addButton);
			await fireEvent.click(addButton);

			const paramNameInputs = screen.getAllByLabelText('Parameter Name');
			await fireEvent.input(paramNameInputs[0], { target: { value: 'duplicate' } });
			await fireEvent.input(paramNameInputs[1], { target: { value: 'duplicate' } });

			// Should show validation errors
			expect(screen.getByText('Configuration Errors')).toBeInTheDocument();
			expect(screen.getAllByText('Duplicate parameter name')).toHaveLength(2);

			// Try to apply changes
			const applyButton = screen.getByText('Apply');
			await fireEvent.click(applyButton);

			// Should not call onFlowChange due to validation errors
			expect(onFlowChange).not.toHaveBeenCalled();
		});

		it('should allow saving when function configuration has only warnings', async () => {
			const onFlowChange = vi.fn();

			render(FlowEditor, {
				props: {
					flowData: mockFlowData,
					onFlowChange,
					onSessionVariableChange: vi.fn()
				}
			});

			// Select lookup node and create config with warnings
			const lookupNodeElement = screen.getByText('Test Lookup');
			await fireEvent.click(lookupNodeElement);

			const functionTab = screen.getByText('Function');
			await fireEvent.click(functionTab);

			const functionNameInput = screen.getByLabelText('Function Name');
			await fireEvent.input(functionNameInput, { target: { value: 'valid-function' } });

			// Add parameter with empty name (warning)
			const addButton = screen.getByText('+ Add Parameter');
			await fireEvent.click(addButton);

			// Should show warning but not error summary
			expect(screen.getByText('Parameter name is empty')).toBeInTheDocument();
			expect(screen.queryByText('Configuration Errors')).not.toBeInTheDocument();

			// Apply changes should work
			const applyButton = screen.getByText('Apply');
			await fireEvent.click(applyButton);

			// Should call onFlowChange despite warnings
			expect(onFlowChange).toHaveBeenCalled();
		});
	});
});