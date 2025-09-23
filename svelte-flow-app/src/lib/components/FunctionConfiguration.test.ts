import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, screen, waitFor } from '@testing-library/svelte';
import FunctionConfiguration from './FunctionConfiguration.svelte';
import type { FunctionConfig, SessionVariable, FlowProperty } from '$lib/types';

describe('FunctionConfiguration', () => {
	const mockSessionVariables: SessionVariable[] = [
		{
			id: 'session-1',
			name: 'userId',
			type: 'String',
			scope: 'Local',
			value: 'test-user',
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

	const mockFlowProperties: FlowProperty[] = [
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

	const defaultFunctionConfig: FunctionConfig = {
		functionName: '',
		payloadParameters: []
	};

	let mockOnConfigChange: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		mockOnConfigChange = vi.fn();
	});

	describe('Function Name Input and Validation', () => {
		it('should render function name input with correct attributes', () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			expect(input).toBeInTheDocument();
			expect(input).toHaveAttribute('placeholder', 'Enter function name (optional)');
			expect(input).toHaveAttribute('type', 'text');
			expect(input).toHaveAttribute('id', 'function-name');
		});

		it('should allow empty function name without validation errors', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			await fireEvent.input(input, { target: { value: '' } });

			expect(screen.queryByRole('alert')).not.toBeInTheDocument();
			expect(mockOnConfigChange).toHaveBeenCalledWith({
				functionName: '',
				payloadParameters: []
			});
		});

		it('should accept valid function names with alphanumeric, hyphens, and underscores', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			const validNames = [
				'user-lookup',
				'user_lookup',
				'userLookup123',
				'user-lookup-service',
				'UserService',
				'user123',
				'a',
				'A-B_C-123'
			];

			for (const validName of validNames) {
				mockOnConfigChange.mockClear();
				await fireEvent.input(input, { target: { value: validName } });
				
				expect(screen.queryByRole('alert')).not.toBeInTheDocument();
				expect(mockOnConfigChange).toHaveBeenCalledWith({
					functionName: validName,
					payloadParameters: []
				});
			}
		});

		it('should reject function names with invalid characters', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			const invalidNames = [
				'user lookup',
				'user@lookup',
				'user.lookup',
				'user/lookup',
				'user#lookup',
				'user$lookup',
				'user%lookup',
				'user+lookup',
				'user=lookup',
				'user!lookup'
			];

			for (const invalidName of invalidNames) {
				mockOnConfigChange.mockClear();
				await fireEvent.input(input, { target: { value: invalidName } });
				
				const errorMessage = screen.getByRole('alert');
				expect(errorMessage).toBeInTheDocument();
				expect(errorMessage).toHaveTextContent('Function name can only contain letters, numbers, hyphens, and underscores');
				
				// Should still call onConfigChange with the invalid name
				expect(mockOnConfigChange).toHaveBeenCalledWith({
					functionName: invalidName,
					payloadParameters: []
				});
			}
		});

		it('should reject function names that exceed 100 characters', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			const longName = 'a'.repeat(101); // 101 characters

			await fireEvent.input(input, { target: { value: longName } });

			const errorMessage = screen.getByRole('alert');
			expect(errorMessage).toBeInTheDocument();
			expect(errorMessage).toHaveTextContent('Function name must be 100 characters or less');
		});

		it('should accept function names with exactly 100 characters', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			const maxLengthName = 'a'.repeat(100); // Exactly 100 characters

			await fireEvent.input(input, { target: { value: maxLengthName } });

			expect(screen.queryByRole('alert')).not.toBeInTheDocument();
			expect(mockOnConfigChange).toHaveBeenCalledWith({
				functionName: maxLengthName,
				payloadParameters: []
			});
		});

		it('should show red border styling when function name is invalid', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			await fireEvent.input(input, { target: { value: 'invalid name' } });

			expect(input).toHaveClass('border-red-300', 'focus:border-red-500', 'focus:ring-red-500');
		});

		it('should not show red border styling when function name is valid', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			await fireEvent.input(input, { target: { value: 'valid-name' } });

			expect(input).not.toHaveClass('border-red-300', 'focus:border-red-500', 'focus:ring-red-500');
		});

		it('should display existing function name from props', () => {
			const configWithName: FunctionConfig = {
				functionName: 'existing-function',
				payloadParameters: []
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithName,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name') as HTMLInputElement;
			expect(input.value).toBe('existing-function');
		});

		it('should have proper ARIA attributes for accessibility', () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			expect(input).toHaveAttribute('id', 'function-name');
			
			// Should not have aria-describedby when no error
			expect(input).not.toHaveAttribute('aria-describedby');
		});

		it('should associate error message with input using aria-describedby', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const input = screen.getByLabelText('Function Name');
			await fireEvent.input(input, { target: { value: 'invalid name' } });

			expect(input).toHaveAttribute('aria-describedby', 'function-name-error');
			
			const errorElement = screen.getByRole('alert');
			expect(errorElement).toHaveAttribute('id', 'function-name-error');
		});
	});

	describe('Payload Parameter CRUD Operations', () => {
		it('should add new parameter when Add Parameter button is clicked', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const addButton = screen.getByText('+ Add Parameter');
			await fireEvent.click(addButton);

			expect(mockOnConfigChange).toHaveBeenCalledWith({
				functionName: '',
				payloadParameters: [
					expect.objectContaining({
						id: expect.any(String),
						name: '',
						variableReference: '',
						variableType: 'sessionVariable'
					})
				]
			});
		});

		it('should generate unique IDs for new parameters', async () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const addButton = screen.getByText('+ Add Parameter');
			
			// Add first parameter
			await fireEvent.click(addButton);
			const firstCall = mockOnConfigChange.mock.calls[0][0];
			const firstParameterId = firstCall.payloadParameters[0].id;

			// Add second parameter
			await fireEvent.click(addButton);
			const secondCall = mockOnConfigChange.mock.calls[1][0];
			const secondParameterId = secondCall.payloadParameters[1].id;

			expect(firstParameterId).not.toBe(secondParameterId);
			expect(firstParameterId).toMatch(/^param-\d+-[a-z0-9]+$/);
			expect(secondParameterId).toMatch(/^param-\d+-[a-z0-9]+$/);
		});

		it('should remove parameter when Remove button is clicked', async () => {
			const configWithParams: FunctionConfig = {
				functionName: 'test-function',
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

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParams,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const removeButtons = screen.getAllByText('Remove');
			expect(removeButtons).toHaveLength(2);

			// Remove first parameter
			await fireEvent.click(removeButtons[0]);

			expect(mockOnConfigChange).toHaveBeenCalledWith({
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-2',
						name: 'context',
						variableReference: 'prop-1',
						variableType: 'flowProperty'
					}
				]
			});
		});

		it('should update parameter name when input changes', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'oldName',
						variableReference: 'session-1',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const nameInput = screen.getByDisplayValue('oldName');
			await fireEvent.input(nameInput, { target: { value: 'newName' } });

			expect(mockOnConfigChange).toHaveBeenCalledWith({
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'newName',
						variableReference: 'session-1',
						variableType: 'sessionVariable'
					}
				]
			});
		});

		it('should update parameter variable type when dropdown changes', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: 'session-1',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const typeSelect = screen.getByDisplayValue('Session Variable');
			await fireEvent.change(typeSelect, { target: { value: 'flowProperty' } });

			expect(mockOnConfigChange).toHaveBeenCalledWith({
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: '', // Should reset variable reference
						variableType: 'flowProperty'
					}
				]
			});
		});

		it('should update parameter variable reference when selection changes', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const variableSelect = screen.getByDisplayValue('-- Select a variable --');
			await fireEvent.change(variableSelect, { target: { value: 'session-1' } });

			expect(mockOnConfigChange).toHaveBeenCalledWith({
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: 'session-1',
						variableType: 'sessionVariable'
					}
				]
			});
		});

		it('should display parameter count correctly', () => {
			const configWithParams: FunctionConfig = {
				functionName: 'test-function',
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

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParams,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('2 parameters')).toBeInTheDocument();
		});

		it('should show empty state when no parameters exist', () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('No payload parameters configured yet.')).toBeInTheDocument();
			expect(screen.getByText('Add parameters to pass data to your function.')).toBeInTheDocument();
			expect(screen.getByText('0 parameters')).toBeInTheDocument();
		});

		it('should render parameter form fields with correct labels and attributes', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: 'session-1',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			// Check parameter name input
			const nameInput = screen.getByLabelText('Parameter Name');
			expect(nameInput).toHaveAttribute('id', 'param-name-param-1');
			expect(nameInput).toHaveAttribute('placeholder', 'Enter parameter name');

			// Check variable type select
			const typeSelect = screen.getByLabelText('Variable Type');
			expect(typeSelect).toHaveAttribute('id', 'var-type-param-1');

			// Check variable selection select
			const variableSelect = screen.getByLabelText('Select Variable');
			expect(variableSelect).toHaveAttribute('id', 'var-select-param-1');
		});
	});

	describe('Variable Selection and Reference Creation', () => {
		it('should display session variables in dropdown with correct format', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const variableSelect = screen.getByLabelText('Select Variable');
			
			// Check that session variables are displayed with correct format
			expect(screen.getByText('userId (String, Local)')).toBeInTheDocument();
			expect(screen.getByText('userEmail (String, Global)')).toBeInTheDocument();
		});

		it('should display flow properties in dropdown with correct format', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: '',
						variableType: 'flowProperty'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			// Change to flow property type
			const typeSelect = screen.getByDisplayValue('Session Variable');
			await fireEvent.change(typeSelect, { target: { value: 'flowProperty' } });

			// Check that flow properties are displayed with correct format
			expect(screen.getByText('contextData (String) - Context information')).toBeInTheDocument();
			expect(screen.getByText('maxRetries (Integer)')).toBeInTheDocument();
		});

		it('should show "No session variables available" when session variables list is empty', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: [], // Empty array
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('No session variables available')).toBeInTheDocument();
		});

		it('should show "No flow properties available" when flow properties list is empty', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: '',
						variableType: 'flowProperty'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: [], // Empty array
					onConfigChange: mockOnConfigChange
				}
			});

			// Change to flow property type
			const typeSelect = screen.getByDisplayValue('Session Variable');
			await fireEvent.change(typeSelect, { target: { value: 'flowProperty' } });

			expect(screen.getByText('No flow properties available')).toBeInTheDocument();
		});

		it('should display selected variable information correctly', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: 'session-1',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			// Should show selected variable information
			expect(screen.getByText('Selected: userId (String, Local)')).toBeInTheDocument();
			expect(screen.getByText('User identifier')).toBeInTheDocument(); // Description
		});

		it('should display selected flow property information correctly', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: 'prop-1',
						variableType: 'flowProperty'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			// Should show selected property information
			expect(screen.getByText('Selected: contextData (String)')).toBeInTheDocument();
			expect(screen.getByText('Context information')).toBeInTheDocument(); // Description
		});

		it('should handle unknown variable references gracefully', async () => {
			const configWithUnknownRef: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: 'unknown-variable',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithUnknownRef,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('Selected: Unknown variable')).toBeInTheDocument();
		});

		it('should handle unknown flow property references gracefully', async () => {
			const configWithUnknownRef: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: 'unknown-property',
						variableType: 'flowProperty'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithUnknownRef,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('Selected: Unknown property')).toBeInTheDocument();
		});

		it('should show "Not selected" when no variable is selected', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			// Should not show selected variable section when no variable is selected
			expect(screen.queryByText(/Selected:/)).not.toBeInTheDocument();
		});

		it('should create proper variable references when session variable is selected', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const variableSelect = screen.getByLabelText('Select Variable');
			await fireEvent.change(variableSelect, { target: { value: 'session-2' } });

			expect(mockOnConfigChange).toHaveBeenCalledWith({
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: 'session-2',
						variableType: 'sessionVariable'
					}
				]
			});
		});

		it('should create proper variable references when flow property is selected', async () => {
			const configWithParam: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: '',
						variableType: 'flowProperty'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithParam,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			// Change to flow property type first
			const typeSelect = screen.getByDisplayValue('Session Variable');
			await fireEvent.change(typeSelect, { target: { value: 'flowProperty' } });

			const variableSelect = screen.getByLabelText('Select Variable');
			await fireEvent.change(variableSelect, { target: { value: 'prop-2' } });

			expect(mockOnConfigChange).toHaveBeenCalledWith({
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'testParam',
						variableReference: 'prop-2',
						variableType: 'flowProperty'
					}
				]
			});
		});
	});

	describe('Validation Error Display and Behavior', () => {
		it('should validate duplicate parameter names and show errors', async () => {
			const configWithDuplicates: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'userId',
						variableReference: 'session-1',
						variableType: 'sessionVariable'
					},
					{
						id: 'param-2',
						name: 'userId', // Duplicate name
						variableReference: 'prop-1',
						variableType: 'flowProperty'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithDuplicates,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			// Should show validation error for duplicate names
			const errorMessages = screen.getAllByText('Duplicate parameter name');
			expect(errorMessages).toHaveLength(2);
		});

		it('should validate empty parameter names and show warnings', async () => {
			const configWithEmptyName: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: '', // Empty name
						variableReference: 'session-1',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithEmptyName,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('Parameter name is empty')).toBeInTheDocument();
		});

		it('should validate missing variable selection and show warnings', async () => {
			const configWithMissingVariable: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'userId',
						variableReference: '', // No variable selected
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithMissingVariable,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('No variable selected')).toBeInTheDocument();
		});

		it('should validate non-existent session variable references and show warnings', async () => {
			const configWithInvalidRef: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'userId',
						variableReference: 'non-existent-session',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithInvalidRef,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('Referenced session variable no longer exists')).toBeInTheDocument();
		});

		it('should validate non-existent flow property references and show warnings', async () => {
			const configWithInvalidRef: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'context',
						variableReference: 'non-existent-property',
						variableType: 'flowProperty'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithInvalidRef,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('Referenced flow property no longer exists')).toBeInTheDocument();
		});

		it('should show validation summary when errors exist', async () => {
			const configWithErrors: FunctionConfig = {
				functionName: 'invalid name', // Invalid function name
				payloadParameters: [
					{
						id: 'param-1',
						name: 'test',
						variableReference: '',
						variableType: 'sessionVariable'
					},
					{
						id: 'param-2',
						name: 'test', // Duplicate name
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithErrors,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('Configuration Errors')).toBeInTheDocument();
			expect(screen.getByText('Please fix the validation errors before saving.')).toBeInTheDocument();
		});

		it('should not show validation summary when only warnings exist', async () => {
			const configWithWarnings: FunctionConfig = {
				functionName: 'valid-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: '', // Empty name (warning)
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithWarnings,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.queryByText('Configuration Errors')).not.toBeInTheDocument();
			expect(screen.getByText('Parameter name is empty')).toBeInTheDocument();
		});

		it('should associate validation messages with parameter inputs using aria-describedby', async () => {
			const configWithErrors: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'duplicate',
						variableReference: '',
						variableType: 'sessionVariable'
					},
					{
						id: 'param-2',
						name: 'duplicate', // Duplicate name
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithErrors,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const firstNameInput = screen.getByDisplayValue('duplicate');
			expect(firstNameInput).toHaveAttribute('aria-describedby', 'param-validation-param-1');
			
			const validationDiv = screen.getByText('Duplicate parameter name').closest('div');
			expect(validationDiv).toHaveAttribute('id', 'param-validation-param-1');
		});

		it('should show red border on parameter inputs with errors', async () => {
			const configWithErrors: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: 'duplicate',
						variableReference: '',
						variableType: 'sessionVariable'
					},
					{
						id: 'param-2',
						name: 'duplicate', // Duplicate name
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithErrors,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const nameInputs = screen.getAllByDisplayValue('duplicate');
			nameInputs.forEach(input => {
				expect(input).toHaveClass('border-red-300', 'focus:border-red-500', 'focus:ring-red-500');
			});
		});

		it('should not show red border on parameter inputs with only warnings', async () => {
			const configWithWarnings: FunctionConfig = {
				functionName: 'test-function',
				payloadParameters: [
					{
						id: 'param-1',
						name: '', // Empty name (warning only)
						variableReference: '',
						variableType: 'sessionVariable'
					}
				]
			};

			render(FunctionConfiguration, {
				props: {
					functionConfig: configWithWarnings,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const nameInput = screen.getByLabelText('Parameter Name');
			expect(nameInput).not.toHaveClass('border-red-300', 'focus:border-red-500', 'focus:ring-red-500');
		});
	});

	describe('Basic Component Structure', () => {
		it('should render function configuration section', () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('Function Configuration')).toBeInTheDocument();
			expect(screen.getByText('Payload Configuration')).toBeInTheDocument();
		});

		it('should render add parameter button with correct attributes', () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			const addButton = screen.getByText('+ Add Parameter');
			expect(addButton).toBeInTheDocument();
			expect(addButton.tagName).toBe('BUTTON');
			expect(addButton).toHaveClass('w-full', 'rounded-md', 'border', 'border-dashed');
		});

		it('should display helpful text for function name input', () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: mockSessionVariables,
					flowProperties: mockFlowProperties,
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('Leave empty if no function should be called. Only letters, numbers, hyphens, and underscores are allowed.')).toBeInTheDocument();
		});

		it('should handle component with no session variables or flow properties', () => {
			render(FunctionConfiguration, {
				props: {
					functionConfig: defaultFunctionConfig,
					sessionVariables: [],
					flowProperties: [],
					onConfigChange: mockOnConfigChange
				}
			});

			expect(screen.getByText('Function Configuration')).toBeInTheDocument();
			expect(screen.getByText('Payload Configuration')).toBeInTheDocument();
		});
	});
});