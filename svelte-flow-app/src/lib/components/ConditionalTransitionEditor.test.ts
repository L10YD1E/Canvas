import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/svelte';
import '@testing-library/jest-dom';
import ConditionalTransitionEditor from './ConditionalTransitionEditor.svelte';
import type { ConditionalExpression, FlowProperty, SessionVariable } from '../types';

// Note: Component rendering tests are temporarily disabled due to environment setup issues
// These tests focus on the data structures and logic instead
describe('ConditionalTransitionEditor Logic', () => {
  const mockFlowProperties: FlowProperty[] = [
    {
      id: 'prop1',
      name: 'userName',
      type: 'String',
      defaultValue: '',
      description: 'User name property'
    },
    {
      id: 'prop2',
      name: 'userAge',
      type: 'Integer',
      defaultValue: '0'
    }
  ];

  const mockSessionVariables: SessionVariable[] = [
    {
      id: 'sv1',
      name: 'currentUser',
      type: 'String',
      scope: 'Local',
      value: '',
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'sv2',
      name: 'isLoggedIn',
      type: 'Boolean',
      scope: 'Global',
      value: 'false',
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  const mockCondition: ConditionalExpression = {
    id: 'cond1',
    leftOperand: 'userName',
    operator: 'equals',
    rightOperand: 'admin'
  };

  it('validates condition structure', () => {
    expect(mockCondition.id).toBe('cond1');
    expect(mockCondition.leftOperand).toBe('userName');
    expect(mockCondition.operator).toBe('equals');
    expect(mockCondition.rightOperand).toBe('admin');
  });

  it('shows available variables in left operand dropdown', () => {
    render(ConditionalTransitionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const leftOperandSelect = screen.getByLabelText('Variable');
    expect(leftOperandSelect).toBeInTheDocument();

    // Check that options include both properties and session variables
    const options = leftOperandSelect.querySelectorAll('option');
    const optionTexts = Array.from(options).map(option => option.textContent);

    expect(optionTexts).toContain('Property: userName');
    expect(optionTexts).toContain('Property: userAge');
    expect(optionTexts).toContain('Session: currentUser');
    expect(optionTexts).toContain('Session: isLoggedIn');
  });

  it('shows all available operators', () => {
    render(ConditionalTransitionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const operatorSelect = screen.getByLabelText('Operator');
    const options = operatorSelect.querySelectorAll('option');
    const optionValues = Array.from(options).map(option => (option as HTMLOptionElement).value);

    expect(optionValues).toContain('equals');
    expect(optionValues).toContain('not_equals');
    expect(optionValues).toContain('greater_than');
    expect(optionValues).toContain('less_than');
    expect(optionValues).toContain('contains');
    expect(optionValues).toContain('is_empty');
    expect(optionValues).toContain('is_not_empty');
  });

  it('hides right operand for empty/not empty operators', async () => {
    const condition = { ...mockCondition, operator: 'is_empty' as const };

    render(ConditionalTransitionEditor, {
      props: {
        condition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    // Right operand input should not be visible
    expect(screen.queryByLabelText('Value')).not.toBeInTheDocument();
  });

  it('shows right operand for operators that require it', async () => {
    render(ConditionalTransitionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    // Right operand input should be visible
    expect(screen.getByLabelText('Value')).toBeInTheDocument();
  });

  it('allows changing left operand value', async () => {
    render(ConditionalTransitionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const leftOperandSelect = screen.getByLabelText('Variable');
    expect(leftOperandSelect).toHaveValue('userName');

    await fireEvent.change(leftOperandSelect, { target: { value: 'userAge' } });
    expect(leftOperandSelect).toHaveValue('userAge');
  });

  it('allows changing operator value', async () => {
    render(ConditionalTransitionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const operatorSelect = screen.getByLabelText('Operator');
    expect(operatorSelect).toHaveValue('equals');

    await fireEvent.change(operatorSelect, { target: { value: 'greater_than' } });
    expect(operatorSelect).toHaveValue('greater_than');
  });

  it('allows changing right operand value', async () => {
    render(ConditionalTransitionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const rightOperandInput = screen.getByLabelText('Value');
    expect(rightOperandInput).toHaveValue('admin');

    await fireEvent.input(rightOperandInput, { target: { value: 'newValue' } });
    expect(rightOperandInput).toHaveValue('newValue');
  });

  it('displays condition preview correctly', () => {
    render(ConditionalTransitionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const preview = screen.getByText(/Preview:/);
    expect(preview.textContent).toContain('userName equals admin');
  });

  it('handles empty condition values in preview', () => {
    const emptyCondition: ConditionalExpression = {
      id: 'cond1',
      leftOperand: '',
      operator: 'equals',
      rightOperand: ''
    };

    render(ConditionalTransitionEditor, {
      props: {
        condition: emptyCondition,
        flowProperties: mockFlowProperties,
        sessionVariables: mockSessionVariables
      }
    });

    const preview = screen.getByText(/Preview:/);
    expect(preview.textContent).toContain('[variable] equals [value]');
  });

  it('works with empty properties and session variables arrays', () => {
    render(ConditionalTransitionEditor, {
      props: {
        condition: mockCondition,
        flowProperties: [],
        sessionVariables: []
      }
    });

    const leftOperandSelect = screen.getByLabelText('Variable');
    const options = leftOperandSelect.querySelectorAll('option');

    // Should only have the placeholder option
    expect(options).toHaveLength(1);
    expect(options[0].textContent).toBe('Select variable...');
  });
});